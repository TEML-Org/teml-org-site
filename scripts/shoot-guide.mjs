// Takes the Getting started screenshots (static/guide/*.png) with the live viewer at tools.teml.org,
// in Chrome, light mode, at 1x. The guide's models are served from this checkout, so a changed model
// is shot before it is published. The broken step 6 is made from 06-compliant.teml.yaml.
//
// Usage: npm install --no-save --no-package-lock puppeteer-core@24
//        node scripts/shoot-guide.mjs [name ...]     e.g. 08-specs 09-full-size; no names takes all
// Set CHROME to Chrome's path if it isn't in the usual macOS place.
import puppeteer from "puppeteer-core";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const only = process.argv.slice(2);
const site = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const guide = path.join(site, "static/guide");
const outDir = guide;
const sleep = ms => new Promise(r => setTimeout(r, ms));

// The broken step 6: two `title: string` and a misspelled aggregate (guide text, step 6).
function broken() {
  const lines = fs.readFileSync(path.join(guide, "06-compliant.teml.yaml"), "utf8").split("\n");
  const fix = (n, from, to) => { if (!lines[n - 1].includes(from)) throw new Error(`line ${n}: ${lines[n - 1]}`); lines[n - 1] = lines[n - 1].replace(from, to); };
  fix(20, "title: s", "title: string");
  fix(26, "title: s", "title: string");
  fix(44, "agg: BookAgg", "agg: BooksAgg");
  return lines.join("\n");
}

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  headless: true, args: ["--hide-scrollbars"],
});

async function open(file, width, height) {
  const page = await browser.newPage();
  await page.emulateMediaFeatures([{ name: "prefers-color-scheme", value: "light" }]);
  await page.setViewport({ width, height, deviceScaleFactor: 1 });
  // Serve the guide's files from the local site checkout, plus the broken step, which isn't published.
  await page.setRequestInterception(true);
  page.on("request", req => {
    const m = req.url().match(/^https:\/\/teml\.org\/guide\/(.+)$/);
    if (!m) return req.continue();
    const name = decodeURIComponent(m[1]);
    const body = name === "06-broken.teml.yaml" ? broken() : fs.readFileSync(path.join(guide, name));
    const type = name.endsWith(".svg") ? "image/svg+xml" : name.endsWith(".png") ? "image/png" : "text/yaml";
    req.respond({ status: 200, contentType: type, headers: { "Access-Control-Allow-Origin": "*" }, body });
  });
  await page.goto("https://tools.teml.org/?src=" + encodeURIComponent(`https://teml.org/guide/${file}`), { waitUntil: "networkidle0" });
  await sleep(800);
  return page;
}

// Elements inside <teml-board>'s shadow root.
const inBoard = (page, sel) => page.evaluateHandle(sel => document.querySelector("teml-board").shadowRoot.querySelector(sel), sel);
async function boardButton(page, text) {
  const h = await page.evaluateHandle(text => [...document.querySelector("teml-board").shadowRoot.querySelectorAll("button")]
    .find(b => b.textContent.trim() === text && b.offsetParent !== null) || null, text);
  return h.asElement();
}
async function details(page, show) {
  const b = await boardButton(page, show ? "Show details" : "Hide details");
  if (b) { await b.click(); await sleep(400); }
}
async function fit(page) { const b = await boardButton(page, "Fit"); await b.click(); await sleep(400); }
async function click(page, sel) { const h = (await inBoard(page, sel)).asElement(); if (!h) throw new Error("no " + sel); await h.click(); await sleep(500); }
// Drags the divider between the board and the details panel so its top sits at y.
async function splitTo(page, y) {
  const box = await (await inBoard(page, ".splitter")).asElement().boundingBox();
  const x = box.x + box.width / 2, from = box.y + box.height / 2;
  await page.mouse.move(x, from); await page.mouse.down();
  await page.mouse.move(x, y, { steps: 12 }); await page.mouse.up();
  await sleep(500);
}
async function settle(page) {
  await page.mouse.move(2, 2);
  await page.evaluate(() => Promise.all([...document.querySelector("teml-board").shadowRoot.querySelectorAll("img")]
    .map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; }))));
  await page.evaluate(() => document.activeElement?.blur());
  await sleep(500);
}

const shots = {
  "01-first-slice": async () => { const p = await open("01-first-slice.teml.yaml", 1280, 690); await details(p, false); return p; },
  "02-aggregate": async () => { const p = await open("02-aggregate.teml.yaml", 1280, 690); await details(p, false); return p; },
  "03-screen": async () => { const p = await open("03-screen.teml.yaml", 1280, 690); await details(p, false); return p; },
  "04-read-model": async () => { const p = await open("04-read-model.teml.yaml", 1280, 750); await details(p, false); return p; },
  "05-second-slice": async () => { const p = await open("05-second-slice.teml.yaml", 1600, 960); await details(p, true); await fit(p); await splitTo(p, 640); return p; },
  "06-compliant": async () => { const p = await open("06-compliant.teml.yaml", 1280, 760); await details(p, false); await fit(p); return p; },
  "06-broken": async () => { const p = await open("06-broken.teml.yaml", 1280, 760); await details(p, false); await fit(p); return p; },
  "07-track-work": async () => { const p = await open("07-track-work.teml.yaml", 1600, 760); await details(p, false); await fit(p); return p; },
  "08-specs": async () => { const p = await open("08-specs.teml.yaml", 1280, 1340); await details(p, true); await click(p, '[data-id="slice:2"]'); await splitTo(p, 395); return p; },
  "09-wireframes": async () => { const p = await open("09-wireframes.teml.yaml", 1600, 1200); await details(p, true); await click(p, '[data-id="3:trig"]'); return p; },
};

for (const [name, make] of Object.entries(shots)) {
  if (only.length && !only.includes(name) && !(name === "09-wireframes" && only.includes("09-full-size"))) continue;
  const page = await make();
  await settle(page);
  if (!only.length || only.includes(name)) {
    await page.screenshot({ path: path.join(outDir, `${name}.png`) });
    console.log("wrote", name);
  }
  if (name === "09-wireframes" && (!only.length || only.includes("09-full-size"))) {
    await page.keyboard.press("v");
    await sleep(800);
    const dlg = await page.evaluateHandle(() => document.querySelector("teml-board").shadowRoot.querySelector("dialog[open]") || document.querySelector("dialog[open]"));
    const el = dlg.asElement();
    if (!el) throw new Error("no full-size dialog");
    await page.evaluate(() => document.activeElement?.blur());
    await el.screenshot({ path: path.join(outDir, "09-full-size.png") });
    console.log("wrote 09-full-size");
  }
  await page.close();
}
await browser.close();
