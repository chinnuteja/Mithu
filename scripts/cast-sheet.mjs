import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const [base = "http://localhost:3000", output = "docs/screens/phase2-5/12-cast-sheet.png"] = process.argv.slice(2);
const browser = await chromium.launch(process.env.CHANNEL ? { channel: process.env.CHANNEL } : {});
try {
  const page = await browser.newPage({ viewport: { width: 1220, height: 1280 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
  const response = await page.goto(base + "/dev/cast");
  assert.equal(response?.status(), 200, "Run the development server to capture the cast sheet.");
  await page.getByRole("heading", { name: "On the same stage" }).waitFor();
  await page.evaluate(() => document.fonts.ready);
  assert.equal(await page.locator(".character-sheet").count(), 3);
  assert.equal(await page.locator(".character-sheet figure").count(), 39);
  mkdirSync(dirname(output), { recursive: true });
  await page.locator(".cast-lab").screenshot({ path: output, animations: "disabled" });
  assert.deepEqual(errors, []);
  console.log(output);
} finally {
  await browser.close();
}
