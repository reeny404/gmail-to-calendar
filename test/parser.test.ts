import test from "node:test";
import assert from "node:assert/strict";
import { buildCalendarDescription } from "../src/calendar.js";
import { parseScheduleFromMail } from "../src/parser.js";
import type { MailCandidate } from "../src/gmail.js";

function createMailCandidate(overrides: Partial<MailCandidate> = {}): MailCandidate {
  return {
    id: "message-1",
    threadId: "thread-1",
    subject: "주간 업무 회의",
    from: "team@example.com",
    snippet: "",
    body: "",
    internalDate: new Date("2099-03-17T09:00:00+09:00").getTime().toString(),
    internetMessageId: "<message-1@example.com>",
    ...overrides
  };
}

type ScheduleExample = {
  name: string;
  mail: MailCandidate;
  expectedLocation: string;
  expectedStartIso: string;
  expectedMatchedText: string;
};

const examples: ScheduleExample[] = [
  {
    name: "한국어 불릿 메일에서 절대 날짜와 장소를 추출한다",
    mail: createMailCandidate({
      body: [
        "회의 안내",
        "",
        "- 시간: 3월 18일 수요일 오전10시",
        "- 장소: 사무실 1층 회의실 A",
        "- Agenda: 주간 진행사항 공유 및 다음 일정 확인",
        "",
        "회의 부탁드립니다."
      ].join("\n")
    }),
    expectedLocation: "사무실 1층 회의실 A",
    expectedStartIso: "2099-03-18T01:00:00.000Z",
    expectedMatchedText: "3월 18일 수요일 오전10시"
  },
  {
    name: "상대 날짜와 위치 라벨을 추출한다",
    mail: createMailCandidate({
      id: "message-2",
      threadId: "thread-2",
      subject: "운영 검토 미팅 요청",
      body: [
        "안녕하세요.",
        "내일 오후 2시 30분에 검토 미팅 진행 예정입니다.",
        "위치: 본사 2층 Innovation Room",
        "안건은 일반 운영 점검 사항입니다."
      ].join("\n")
    }),
    expectedLocation: "본사 2층 Innovation Room",
    expectedStartIso: "2099-03-18T05:30:00.000Z",
    expectedMatchedText: "내일 오후 2시 30분"
  },
  {
    name: "영문 날짜 표현과 location 라벨을 추출한다",
    mail: createMailCandidate({
      id: "message-3",
      threadId: "thread-3",
      subject: "외부 미팅 일정 확인",
      body: [
        "Please review the meeting details below.",
        "Date: March 20, 2099 2:30 PM",
        "location: Zoom Meeting Room A",
        "We will review the regular meeting checklist during the meeting."
      ].join("\n")
    }),
    expectedLocation: "Zoom Meeting Room A",
    expectedStartIso: "2099-03-20T05:30:00.000Z",
    expectedMatchedText: "March 20, 2099 2:30 PM"
  }
];

for (const example of examples) {
  test(example.name, () => {
    const schedule = parseScheduleFromMail(example.mail);

    assert.ok(schedule);
    assert.equal(schedule.location, example.expectedLocation);
    assert.equal(schedule.start.toISOString(), example.expectedStartIso);
    assert.equal(schedule.matchedText, example.expectedMatchedText);

    const description = buildCalendarDescription(
      schedule,
      "https://mail.google.com/mail/u/0/#search/mock"
    );

    assert.match(description, new RegExp(`장소 : ${example.expectedLocation}`));
    assert.match(description, /메일 제목 :/);
  });
}
