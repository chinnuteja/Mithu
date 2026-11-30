// Saves review screenshots of the demo at key moments.
//
//   node scripts/screenshots.mjs [baseUrl] [outDir]
//
// Needs Playwright (not a project dependency, to keep the Docker image lean):
//   npx -y playwright@1.65.1 install chromium   # once
//   PLAYWRIGHT_PATH=<path to node_modules/playwright> node scripts/screenshots.mjs
import { createRequire } from "node:module";
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_PATH ?? "playwright");

const base = process.argv[2] ?? "http://localhost:3000";
const out = process.argv[3] ?? "docs/screens";
const width = Number(process.env.W ?? 1366);
const height = Number(process.env.H ?? 768);
mkdirSync(out, { recursive: true });

// Mirror of src/lib/timeline.ts: when each turn starts.
const call = JSON.parse(readFileSync("src/data/demoCall.json", "utf8"));
const starts = [];
let t = 0;
call.turns.forEach((turn, i) => {
  starts.push(t);
  t += turn.durationMs + (i < call.turns.length - 1 ? call.gapMs : 0);
});
const total = t;
const turnIndex = (id) => call.turns.findIndex((x) => x.id === id);
const at = (id, fraction, plusMs = 0) => starts[turnIndex(id)] + call.turns[turnIndex(id)].durationMs * fraction + plusMs;

const browser = await chromium.launch(process.env.CHANNEL ? { channel: process.env.CHANNEL } : {});
const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: Number(process.env.DPR ?? 1) });
const errors = [];
page.on("console", (m) => (m.type() === "error" || m.type() === "warning") && errors.push(`${m.type()}: ${m.text()}`));
page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));

const shot = async (name) => {
  await page.screenshot({ path: join(out, `${name}.png`) });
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
  ["03-rote-stamp", at("t3", 0.47, 450)],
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
}

await browser.close();
console.log(errors.length ? `console problems:\n${errors.join("\n")}` : "no console errors or warnings");
