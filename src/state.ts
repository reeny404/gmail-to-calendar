import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const dataDir = path.resolve(process.cwd(), "data");
const processedMessagesFile = path.join(dataDir, "processed-messages.json");

type ProcessedState = {
  processedMessageIds: string[];
};

async function ensureDataDir() {
  await mkdir(dataDir, { recursive: true });
}

export async function loadProcessedMessageIds(): Promise<Set<string>> {
  await ensureDataDir();

  try {
    const raw = await readFile(processedMessagesFile, "utf8");
    const parsed = JSON.parse(raw) as ProcessedState;
    return new Set(parsed.processedMessageIds ?? []);
  } catch (error) {
    const typedError = error as NodeJS.ErrnoException;
    if (typedError.code === "ENOENT") {
      return new Set();
    }

    throw error;
  }
}

export async function saveProcessedMessageIds(messageIds: Iterable<string>) {
  await ensureDataDir();

  const payload: ProcessedState = {
    processedMessageIds: [...new Set(messageIds)].sort()
  };

  await writeFile(
    processedMessagesFile,
    JSON.stringify(payload, null, 2),
    "utf8"
  );
}
