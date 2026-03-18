import * as chrono from "chrono-node";
import type { MailCandidate } from "./gmail.js";
import type { ParsedSchedule } from "./types.js";

type DetectedDateTime = {
  date: Date;
  matchedText: string;
  index: number;
};

const SCHEDULE_KEYWORDS = ["예약", "미팅", "회의", "면접", "검토", "확인"] as const;

function buildSourceText(mail: MailCandidate): string {
  return [mail.subject, mail.snippet, mail.body].filter(Boolean).join("\n\n");
}

function normalizeTitle(mail: MailCandidate): string {
  return "[MTC] 일정 검토";
}

function containsScheduleKeyword(text: string): boolean {
  return SCHEDULE_KEYWORDS.some((keyword) => text.includes(keyword));
}

function hasExplicitTime(text: string): boolean {
  return /(\d{1,2}:\d{2})|(\d{1,2}\s*시(\s*\d{1,2}\s*분)?)|am|pm/i.test(text);
}

function defaultEnd(start: Date): Date {
  return new Date(start.getTime() + 60 * 60 * 1000);
}

function isPastSchedule(start: Date): boolean {
  return start.getTime() < Date.now();
}

function normalizeWhitespace(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function extractLocation(text: string): string | undefined {
  const locationMatch = text.match(
    /(?:^|\n)\s*(?:[-*•]\s*)?(?:장소|위치|location)\s*:\s*([^\n]+)/i
  );

  if (!locationMatch) {
    return undefined;
  }

  const location = normalizeWhitespace(locationMatch[1] ?? "");
  return location || undefined;
}

function buildMatchedContext(text: string, index: number, matchedText: string): string {
  const start = Math.max(0, index - 60);
  const end = Math.min(text.length, index + matchedText.length + 60);
  const prefix = start > 0 ? "..." : "";
  const suffix = end < text.length ? "..." : "";

  return `${prefix}${normalizeWhitespace(text.slice(start, end))}${suffix}`;
}

function createDate(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number
): Date {
  return new Date(year, month - 1, day, hour, minute, 0, 0);
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function parseKoreanDateTime(
  text: string,
  referenceDate: Date
): DetectedDateTime | null {
  const absoluteMatch = text.match(
    /(?:(\d{4})\s*년\s*)?(\d{1,2})\s*월\s*(\d{1,2})\s*일(?:\s*(?:\([^)]+\)|(?:월|화|수|목|금|토|일)(?:요일)?))?(?:\s*(오전|오후))?(?:\s*(\d{1,2})\s*시)?(?:\s*(\d{1,2})\s*분)?/i
  );

  if (absoluteMatch) {
    const [, rawYear, rawMonth, rawDay, meridiem, rawHour, rawMinute] =
      absoluteMatch;

    let hour = rawHour ? Number(rawHour) : 9;
    const minute = rawMinute ? Number(rawMinute) : 0;

    if (meridiem === "오후" && hour < 12) {
      hour += 12;
    }

    if (meridiem === "오전" && hour === 12) {
      hour = 0;
    }

    return {
      date: createDate(
        rawYear ? Number(rawYear) : referenceDate.getFullYear(),
        Number(rawMonth),
        Number(rawDay),
        hour,
        minute
      ),
      matchedText: absoluteMatch[0],
      index: absoluteMatch.index ?? 0
    };
  }

  const relativeMatch = text.match(
    /(오늘|내일|모레)(?:\s*(오전|오후))?(?:\s*(\d{1,2})\s*시)?(?:\s*(\d{1,2})\s*분)?/i
  );

  if (!relativeMatch) {
    return null;
  }

  const [, keyword, meridiem, rawHour, rawMinute] = relativeMatch;
  const baseDate =
    keyword === "내일"
      ? addDays(referenceDate, 1)
      : keyword === "모레"
        ? addDays(referenceDate, 2)
        : new Date(referenceDate);

  let hour = rawHour ? Number(rawHour) : 9;
  const minute = rawMinute ? Number(rawMinute) : 0;

  if (meridiem === "오후" && hour < 12) {
    hour += 12;
  }

  if (meridiem === "오전" && hour === 12) {
    hour = 0;
  }

  return {
    date: createDate(
      baseDate.getFullYear(),
      baseDate.getMonth() + 1,
      baseDate.getDate(),
      hour,
      minute
    ),
    matchedText: relativeMatch[0],
    index: relativeMatch.index ?? 0
  };
}

export function parseScheduleFromMail(
  mail: MailCandidate
): ParsedSchedule | null {
  const text = buildSourceText(mail);
  if (!text.trim()) {
    return null;
  }

  if (!containsScheduleKeyword(text)) {
    return null;
  }

  const referenceDate = mail.internalDate
    ? new Date(Number(mail.internalDate))
    : new Date();
  const location = extractLocation(text);

  const koreanDate = parseKoreanDateTime(text, referenceDate);
  if (koreanDate) {
    if (isPastSchedule(koreanDate.date)) {
      return null;
    }

    return {
      title: normalizeTitle(mail),
      mailSubject: mail.subject.trim(),
      mailFrom: mail.from.trim(),
      location,
      matchedText: koreanDate.matchedText,
      matchedContext: buildMatchedContext(
        text,
        koreanDate.index,
        koreanDate.matchedText
      ),
      start: koreanDate.date,
      end: defaultEnd(koreanDate.date),
      sourceMessageId: mail.id,
      sourceThreadId: mail.threadId,
      internetMessageId: mail.internetMessageId
    };
  }

  const fallbackResults = chrono.casual.parse(text, referenceDate, {
    forwardDate: true
  });

  const first = fallbackResults[0];
  if (!first) {
    return null;
  }

  const start = first.start.date();
  const sourceText = first.text;

  if (!hasExplicitTime(sourceText)) {
    start.setHours(9, 0, 0, 0);
  }

  if (isPastSchedule(start)) {
    return null;
  }

  const end = first.end?.date() ?? defaultEnd(start);

  return {
    title: normalizeTitle(mail),
    mailSubject: mail.subject.trim(),
    mailFrom: mail.from.trim(),
    location,
    matchedText: first.text,
    matchedContext: buildMatchedContext(text, first.index, first.text),
    start,
    end,
    sourceMessageId: mail.id,
    sourceThreadId: mail.threadId,
    internetMessageId: mail.internetMessageId
  };
}
