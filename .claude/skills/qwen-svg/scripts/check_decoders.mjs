#!/usr/bin/env node
// Parity check: the browser player (codeaudio-player.js) and the reference decoder (codeaudio.py) must produce
// the same samples for a document's <audio>.   node check_decoders.mjs scene.svg|audio.xml
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const req = createRequire(import.meta.url);
const globalRoot = spawnSync("npm", ["root", "-g"], { encoding: "utf8" }).stdout.trim();
const { chromium } = req(process.env.PLAYWRIGHT_PATH || (() => { try { return req.resolve("playwright"); } catch { return path.join(globalRoot, "playwright"); } })());

const src = process.argv[2];
const text = fs.readFileSync(src, "utf8");
const audio = text.match(/<audio\b[\s\S]*?<\/audio>/)[0].replace(/<audio(?![^>]*xmlns)/, '<audio xmlns="http://www.w3.org/2000/svg"');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "qsvg-chk-"));
const wav = path.join(tmp, "py.wav");
spawnSync("python3", [path.join(HERE, "codeaudio.py"), "decode", src, "-o", wav], { stdio: "inherit" });
const pyBytes = fs.readFileSync(wav);
const py = new Int16Array(pyBytes.buffer.slice(pyBytes.byteOffset + 44));

const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent(`<svg xmlns="http://www.w3.org/2000/svg">${audio}</svg>`);
await page.addScriptTag({ path: path.join(HERE, "codeaudio-player.js") });
const js = await page.evaluate(() => Array.from(window.CodeAudio.decode(document.getElementsByTagName("audio")[0]).data));
await browser.close();
fs.rmSync(tmp, { recursive: true, force: true });

let maxDiff = 0, n = Math.min(py.length, js.length);
for (let i = 0; i < n; i++) maxDiff = Math.max(maxDiff, Math.abs(py[i] / 32767 - Math.max(-1, Math.min(1, js[i]))));
const ok = py.length === js.length && maxDiff < 2e-4;   // 16-bit WAV rounding is 1.5e-5
console.log(`python ${py.length} samples, browser ${js.length} samples, max difference ${maxDiff.toExponential(2)} -> ${ok ? "MATCH" : "MISMATCH"}`);
process.exit(ok ? 0 : 1);
