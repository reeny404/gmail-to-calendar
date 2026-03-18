import { google } from "googleapis";
import { config } from "./config.js";

export function createOAuthClient(refreshToken?: string) {
  const auth = new google.auth.OAuth2(
    config.googleClientId,
    config.googleClientSecret,
    config.googleRedirectUri
  );

  const token = refreshToken ?? config.googleRefreshToken;
  if (token) {
    auth.setCredentials({
      refresh_token: token
    });
  }

  return auth;
}

export function createGmailClient() {
  if (!config.googleRefreshToken) {
    throw new Error("Missing GOOGLE_REFRESH_TOKEN. Run `npm run auth` first.");
  }

  return google.gmail({
    version: "v1",
    auth: createOAuthClient()
  });
}

export function createCalendarClient() {
  if (!config.googleRefreshToken) {
    throw new Error("Missing GOOGLE_REFRESH_TOKEN. Run `npm run auth` first.");
  }

  return google.calendar({
    version: "v3",
    auth: createOAuthClient()
  });
}
