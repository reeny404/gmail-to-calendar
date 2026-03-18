import dotenv from "dotenv";

dotenv.config();

function requireEnv(name: string): string {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Missing required env: ${name}`);
  }

  return value;
}

function numberFromEnv(name: string, fallback: number): number {
  const value = process.env[name];
  if (!value) {
    return fallback;
  }

  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    throw new Error(`Invalid numeric env: ${name}`);
  }

  return parsed;
}

export const config = {
  googleClientId: requireEnv("GOOGLE_CLIENT_ID"),
  googleClientSecret: requireEnv("GOOGLE_CLIENT_SECRET"),
  googleRefreshToken: process.env.GOOGLE_REFRESH_TOKEN ?? "",
  googleRedirectUri:
    process.env.GOOGLE_REDIRECT_URI ??
    "http://127.0.0.1:3000/oauth2callback",
  gmailUser: requireEnv("GMAIL_USER"),
  calendarId: process.env.GOOGLE_CALENDAR_ID ?? "primary",
  mailQuery: process.env.MAIL_QUERY ?? "newer_than:1d",
  pollIntervalHours: numberFromEnv("POLL_INTERVAL_HOURS", 12),
  timezone: process.env.TIMEZONE ?? "Asia/Seoul"
};
