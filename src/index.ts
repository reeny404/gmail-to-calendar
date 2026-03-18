import { config } from "./config.js";
import { createCalendarEvent } from "./calendar.js";
import { fetchMailCandidates } from "./gmail.js";
import { parseScheduleFromMail } from "./parser.js";
import {
  loadProcessedMessageIds,
  saveProcessedMessageIds
} from "./state.js";

async function runSync() {
  console.log(`[sync] started at ${new Date().toISOString()}`);

  const processedMessageIds = await loadProcessedMessageIds();
  const mails = await fetchMailCandidates(config.mailQuery);

  let createdCount = 0;

  for (const mail of mails) {
    if (processedMessageIds.has(mail.id)) {
      continue;
    }

    const schedule = parseScheduleFromMail(mail);
    if (!schedule) {
      console.log(
        `[skip] no eligible keyword/date-time found in message ${mail.id}`
      );
      processedMessageIds.add(mail.id);
      continue;
    }

    await createCalendarEvent(schedule);
    processedMessageIds.add(mail.id);
    createdCount += 1;

    console.log(
      `[created] ${schedule.title} -> ${schedule.start.toISOString()} (${mail.id})`
    );
  }

  await saveProcessedMessageIds(processedMessageIds);
  console.log(`[sync] completed, created ${createdCount} event(s)`);
}

async function main() {
  await runSync();

  const intervalMs = config.pollIntervalHours * 60 * 60 * 1000;

  setInterval(() => {
    runSync().catch((error) => {
      console.error("[sync] failed", error);
    });
  }, intervalMs);

  console.log(`[scheduler] polling every ${config.pollIntervalHours} hour(s)`);
}

main().catch((error) => {
  console.error("[fatal]", error);
  process.exitCode = 1;
});
