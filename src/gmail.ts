import { createGmailClient } from "./google.js";

export type MailCandidate = {
  id: string;
  threadId?: string;
  subject: string;
  from: string;
  snippet: string;
  body: string;
  internalDate?: string;
  internetMessageId?: string;
};

type MailPart = {
  mimeType?: string | null;
  body?: { data?: string | null } | null;
  parts?: MailPart[] | null;
};

function decodeBase64Url(value: string): string {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  return Buffer.from(normalized, "base64").toString("utf8");
}

function stripHtml(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function extractBodyFromPart(part?: MailPart): string {
  if (!part) {
    return "";
  }

  const data = part.body?.data;
  if (data) {
    const decoded = decodeBase64Url(data);
    if (part.mimeType === "text/html") {
      return stripHtml(decoded);
    }

    return decoded;
  }

  if (!part.parts?.length) {
    return "";
  }

  const preferred = part.parts.find(
    (child) => child.mimeType === "text/plain" || child.mimeType === "text/html"
  );

  if (preferred) {
    return extractBodyFromPart(preferred);
  }

  return part.parts.map((child) => extractBodyFromPart(child)).join("\n");
}

function headerValue(
  headers: Array<{ name?: string | null; value?: string | null }> | undefined,
  key: string
): string {
  return (
    headers?.find((header) => header.name?.toLowerCase() === key.toLowerCase())
      ?.value ?? ""
  );
}

export async function fetchMailCandidates(query: string): Promise<MailCandidate[]> {
  const gmail = createGmailClient();
  const listResponse = await gmail.users.messages.list({
    userId: "me",
    q: query,
    maxResults: 20
  });

  const messages = listResponse.data.messages ?? [];
  const results: MailCandidate[] = [];

  for (const message of messages) {
    if (!message.id) {
      continue;
    }

    const detail = await gmail.users.messages.get({
      userId: "me",
      id: message.id,
      format: "full"
    });

    const payload = detail.data.payload;
    const headers = payload?.headers ?? [];

    results.push({
      id: message.id,
      threadId: message.threadId ?? undefined,
      subject: headerValue(headers, "Subject"),
      from: headerValue(headers, "From"),
      snippet: detail.data.snippet ?? "",
      body: extractBodyFromPart(payload),
      internalDate: detail.data.internalDate ?? undefined,
      internetMessageId: headerValue(headers, "Message-ID") || undefined
    });
  }

  return results;
}
