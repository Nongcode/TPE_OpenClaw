#!/usr/bin/env node

import fs from "node:fs";

function readPayloadArg() {
  const input = process.argv.slice(2).join(" ").trim();
  if (!input) {
    throw new Error("Missing schedule JSON or JSON file path");
  }

  if (fs.existsSync(input) && fs.statSync(input).isFile()) {
    return fs.readFileSync(input, "utf8");
  }

  return input;
}

async function main() {
  const rawPayload = readPayloadArg().replace(/^\uFEFF/, "");
  const payload = JSON.parse(rawPayload);
  const apiBase = (process.env.UPTEK_FE_API_URL || "http://localhost:3001/api").replace(/\/$/, "");
  const syncToken = process.env.AUTOMATION_SYNC_TOKEN || "";

  const response = await fetch(`${apiBase}/assistant/internal/schedules`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(syncToken ? { "x-automation-sync-token": syncToken } : {}),
    },
    body: JSON.stringify(payload),
  });

  const text = await response.text();
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    body = { raw: text };
  }

  if (!response.ok) {
    throw new Error(`Save schedule failed (${response.status}): ${JSON.stringify(body)}`);
  }

  const scheduleId = body?.schedule?.id || "";
  const reminderCount = Array.isArray(body?.reminders) ? body.reminders.length : 0;
  console.log(
    JSON.stringify(
      {
        success: true,
        scheduleId,
        reminderCount,
      },
      null,
      2,
    ),
  );
}

main().catch((error) => {
  console.error(error.message || error);
  process.exitCode = 1;
});
