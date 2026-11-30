// Saves review screenshots of the demo at key moments.
//
//   node scripts/screenshots.mjs [baseUrl] [outDir]
//
// Needs Playwright (not a project dependency, to keep the Docker image lean):
//   npx -y playwright@1.65.1 install chromium   # once
//   PLAYWRIGHT_PATH=<path to node_modules/playwright> node scripts/screenshots.mjs
import { createRequire } from "node:module";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_PATH ?? "playwright");

const base = process.argv[2] ?? "http://localhost:3000";
const out = process.argv[3] ?? "docs/screens";
const width = Number(process.env.W ?? 1366);
const height = Number(process.env.H ?? 768);
mkdirSync(out, { recursive: true });

// Mirror the timeline's initial durations, including measured voice clip lengths.
const call = JSON.parse(readFileSync("src/data/demoCall.json", "utf8"));
const durations = call.turns.map((turn) => turn.audioSrc && turn.audioDurationMs && existsSync(join("public", turn.audioSrc))
  ? turn.audioDurationMs
  : turn.durationMs);
const starts = [];
let t = 0;
call.turns.forEach((_, i) => {
  starts.push(t);
  t += durations[i] + (i < call.turns.length - 1 ? call.gapMs : 0);
});
const total = t;
const turnIndex = (id) => call.turns.findIndex((x) => x.id === id);
const at = (id, fraction, plusMs = 0) => starts[turnIndex(id)] + durations[turnIndex(id)] * fraction + plusMs;
const effect = (id, type) => call.turns[turnIndex(id)].sceneEffects.find((entry) => entry.type === type).at;

const browser = await chromium.launch(process.env.CHANNEL ? { channel: process.env.CHANNEL } : {});
const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: Number(process.env.DPR ?? 1) });
const errors = [];
page.on("console", (m) => (m.type() === "error" || m.type() === "warning") && errors.push(`${m.type()}: ${m.text()}`));
page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));

const shot = async (name, fullPage = false) => {
  await page.screenshot({ path: join(out, `${name}.png`), fullPage });
  console.log("saved", join(out, `${name}.png`));
};

async function seek(ms) {
  const ruler = page.getByRole("slider", { name: "Call position" }).first();
  const box = await ruler.boundingBox();
  const rulerWidth = Number(process.env.RULER ?? 752);
  const pad = 16;
  const x = ms >= total ? rulerWidth - 2 : pad + (ms / total) * (rulerWidth - pad * 2);
  await page.mouse.click(box.x + (x / rulerWidth) * box.width, box.y + box.height * 0.7);
  await page.waitForTimeout(700);
}

await page.goto(base, { waitUntil: "networkidle" });
await page.waitForTimeout(900);
await shot("01-ringing");

await page.getByRole("button", { name: "Answer call" }).first().click({ force: true });
await page.waitForTimeout(2400);
await page.keyboard.press("Space"); // pause: every moment below is a seek on a paused call
await page.waitForTimeout(300);

const moments = [
  ["02-call-0003", 3300],
  ["03-rote-stamp", at("t3", (effect("t3", "roteStamp") + effect("t3", "roteRip")) / 2)],
  ["04-ink-blot", at("t6", 0.55)],
  ["05-first-ideas-drawn", at("t4", 1, 3300)],
  ["06-whatif-sun-scribble", at("t12", 0.3)],
  ["07-full-diagram-end", total - 400],
];
for (const [name, ms] of moments) {
  await seek(ms);
  await shot(name);
}

// The end of the call, the self-rating, then the results.
await seek(total);
await page.waitForTimeout(800);
await shot("08-self-rating");
await page.getByRole("button", { name: "Bahut achha!" }).first().click({ force: true });
await page.waitForTimeout(3200);
await shot("09-results");

if (process.env.MOBILE !== "0") {
  const m = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  m.on("pageerror", (e) => errors.push(`mobile pageerror: ${e.message}`));
  await m.goto(base, { waitUntil: "networkidle" });
  await m.waitForTimeout(800);
  await m.screenshot({ path: join(out, "10-mobile-ringing.png") });
  await m.getByRole("button", { name: "Answer call" }).last().click({ force: true });
  await m.waitForTimeout(6000);
  await m.screenshot({ path: join(out, "11-mobile-call.png") });
  console.log("saved mobile screenshots");
  await m.close();
}

await page.getByRole("link", { name: "Send this page to Papa", exact: false }).first().click();
await page.waitForURL("**/parent");
await page.getByRole("heading", { name: "Papa's voice note" }).waitFor();
await page.evaluate(() => document.fonts.ready);
await shot("12-parent-hindi");
await page.getByRole("button", { name: "Open Meena's notebook page" }).click();
await page.getByRole("dialog", { name: "Meena's full notebook page" }).waitFor();
await page.getByRole("button", { name: "Close page" }).click();
await page.getByRole("button", { name: "ಕನ್ನಡ", exact: true }).click();
await page.locator(".voice-transcript[lang=kn]").waitFor();
await page.evaluate(() => document.fonts.ready);
await shot("13-parent-kannada");
await page.getByRole("link", { name: "Next: the teacher's morning", exact: false }).click();
await page.waitForURL("**/teacher");
await page.getByRole("heading", { name: "Water Cycle · Thursday" }).waitFor();
await page.evaluate(() => document.fonts.ready);
await shot("14-teacher-register", true);

await browser.close();
console.log(errors.length ? `console problems:\n${errors.join("\n")}` : "no console errors or warnings");
if (errors.length) process.exitCode = 1;
