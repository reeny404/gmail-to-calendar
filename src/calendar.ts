import { config } from "./config.js";
import { createCalendarClient } from "./google.js";
import type { ParsedSchedule } from "./types.js";

function buildGmailSearchUrl(internetMessageId?: string): string | null {
  if (!internetMessageId) {
    return null;
  }

  const query = `rfc822msgid:${internetMessageId}`;
  return `https://mail.google.com/mail/u/0/#search/${encodeURIComponent(query)}`;
}

export function buildCalendarDescription(
  schedule: ParsedSchedule,
  gmailSearchUrl: string | null
): string {
  return [
    `메일 제목 : ${schedule.mailSubject}`,
    `발신인 : ${schedule.mailFrom}`,
    schedule.location ? `장소 : ${schedule.location}` : null,
    `일정 문맥 : ${schedule.matchedContext}`,
    `\n ---- \n - Mail Search URL: ${gmailSearchUrl}`,
  ]
    .filter(Boolean)
    .join("\n");
}

export async function createCalendarEvent(schedule: ParsedSchedule) {
  const calendar = createCalendarClient();
  const gmailSearchUrl = buildGmailSearchUrl(schedule.internetMessageId);
  const description = buildCalendarDescription(schedule, gmailSearchUrl);

  await calendar.events.insert({
    calendarId: config.calendarId,
    requestBody: {
      summary: schedule.title,
      description,
      start: {
        dateTime: schedule.start.toISOString(),
        timeZone: config.timezone
      },
      end: {
        dateTime: schedule.end.toISOString(),
        timeZone: config.timezone
      }
    }
  });
}
