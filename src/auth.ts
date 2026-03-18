import http from "node:http";
import { URL } from "node:url";
import { createOAuthClient } from "./google.js";

const port = 3000;
const redirectPath = "/oauth2callback";
const scopes = [
  "https://www.googleapis.com/auth/gmail.readonly",
  "https://www.googleapis.com/auth/calendar.events"
];

async function waitForCode(): Promise<string> {
  return await new Promise((resolve, reject) => {
    const server = http.createServer((request, response) => {
      if (!request.url) {
        response.statusCode = 400;
        response.end("Missing request URL");
        return;
      }

      const requestUrl = new URL(request.url, `http://127.0.0.1:${port}`);
      if (requestUrl.pathname !== redirectPath) {
        response.statusCode = 404;
        response.end("Not found");
        return;
      }

      const code = requestUrl.searchParams.get("code");
      const error = requestUrl.searchParams.get("error");

      if (error) {
        response.statusCode = 400;
        response.end(`Authorization failed: ${error}`);
        server.close();
        reject(new Error(`Authorization failed: ${error}`));
        return;
      }

      if (!code) {
        response.statusCode = 400;
        response.end("Missing authorization code");
        return;
      }

      response.statusCode = 200;
      response.setHeader("Content-Type", "text/html; charset=utf-8");
      response.end(`
        <html>
          <body style="font-family: sans-serif; padding: 24px;">
            <h2>Google authorization complete</h2>
            <p>Codex app terminal로 돌아가면 refresh token이 출력됩니다.</p>
          </body>
        </html>
      `);

      server.close();
      resolve(code);
    });

    server.listen(port, "127.0.0.1", () => {
      console.log(`[auth] Listening on http://127.0.0.1:${port}${redirectPath}`);
    });

    server.on("error", reject);
  });
}

async function main() {
  const auth = createOAuthClient();
  const url = auth.generateAuthUrl({
    access_type: "offline",
    prompt: "consent",
    scope: scopes
  });

  console.log("");
  console.log("1. 아래 URL을 브라우저에서 열어 Google 로그인을 진행하세요.");
  console.log(url);
  console.log("");
  console.log(
    "2. 승인 후 브라우저가 http://127.0.0.1:3000/oauth2callback 으로 돌아오면 토큰이 출력됩니다."
  );
  console.log("");

  const code = await waitForCode();
  const { tokens } = await auth.getToken(code);

  if (!tokens.refresh_token) {
    throw new Error(
      "refresh token을 받지 못했습니다. 이미 승인한 앱이면 Google 계정 연결을 해제한 뒤 다시 시도해 주세요."
    );
  }

  console.log("");
  console.log("GOOGLE_REFRESH_TOKEN=", tokens.refresh_token);
  console.log("");
  console.log(".env 파일의 GOOGLE_REFRESH_TOKEN 에 위 값을 넣어주세요.");
}

main().catch((error) => {
  console.error("[auth] failed", error);
  process.exitCode = 1;
});
