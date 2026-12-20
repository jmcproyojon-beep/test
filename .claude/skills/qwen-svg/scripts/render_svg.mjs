#!/usr/bin/env node
// Render a Qwen-SVG style document (CodeImage + CodeVideo + CodeLanguage + CodeAudio in one SVG) to MP4.
//   node render_svg.mjs scene.svg out.mp4 [--fps 30] [--dur 6] [--width 1080] [--no-audio] [--audio track.wav] [--still 1.5 out.png]
// Every animation is paused and seeked to each frame's time (SMIL via setCurrentTime, CSS keyframes and Web
// Animations via document.getAnimations()), so frames are exact. Duration: --dur, else the root's data-duration,
// else the CodeAudio length. The <audio> soundtrack is decoded by codeaudio.py and muxed in.
// Needs Playwright (the preinstalled one is found through NODE_PATH or the global npm root) and ffmpeg.
import { spawn, spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const req = createRequire(import.meta.url);
const globalRoot = spawnSync("npm", ["root", "-g"], { encoding: "utf8" }).stdout.trim();
const { chromium } = req(process.env.PLAYWRIGHT_PATH || (() => { try { return req.resolve("playwright"); } catch { return path.join(globalRoot, "playwright"); } })());

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const VALUED = ["--fps", "--dur", "--width", "--still", "--audio"];
const [src, out] = args.filter((a, i) => !a.startsWith("--") && !(i > 0 && VALUED.includes(args[i - 1])));
if (!src || !out) { console.error("usage: node render_svg.mjs scene.svg out.mp4 [--fps 30] [--dur s] [--width px] [--no-audio] [--audio file] [--still t]"); process.exit(1); }
const fps = parseFloat(opt("--fps", "30"));
const text = fs.readFileSync(src, "utf8");
const vb = (text.match(/viewBox="([^"]+)"/) || [])[1]?.trim().split(/[\s,]+/).map(Number);
const aspect = vb ? vb[3] / vb[2] : 1;
const width = Math.round(parseFloat(opt("--width", vb ? String(vb[2]) : "1080")) / 2) * 2;
const height = Math.round((width * aspect) / 2) * 2;
const num = (re) => { const m = text.match(re); return m ? parseFloat(m[1]) : 0; };
const audioSec = /<audio\b/.test(text) ? num(/<audio\b[^>]*\bsamples="(\d+)"/) / (num(/<audio\b[^>]*\brate="(\d+)"/) || 16000) : 0;
const dur = parseFloat(opt("--dur", (text.match(/data-duration="([\d.]+)"/) || [])[1] || String(audioSec || 5)));
const still = opt("--still", null);

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
await page.goto("file://" + path.resolve(src));
const parseError = await page.evaluate(() => { const e = document.getElementsByTagName("parsererror")[0]; return e ? e.textContent : (document.documentElement.localName === "svg" ? null : "root element is not <svg>"); });
if (parseError) { await browser.close(); console.error(`${src} is not valid SVG/XML: ${parseError.trim().split("\n")[0]}\n(Tip: wrap <style> and <script> bodies in <![CDATA[ ... ]]> and never put "--" inside a comment.)`); process.exit(1); }
await page.evaluate(([w, h]) => { const s = document.documentElement; s.setAttribute("width", w); s.setAttribute("height", h); }, [width, height]);
await page.evaluate(() => document.fonts && document.fonts.ready);
const seek = (t) => page.evaluate(async (t) => {
  const s = document.documentElement;
  if (s.pauseAnimations) { s.pauseAnimations(); s.setCurrentTime(t); }
  if (document.getAnimations) for (const a of document.getAnimations()) { a.pause(); a.currentTime = t * 1000; }
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
}, t);

if (still) {
  await seek(parseFloat(still));
  await page.screenshot({ path: out, type: out.endsWith(".jpg") ? "jpeg" : "png" });
  await browser.close();
  console.log(`${out}: still at ${still} s, ${width}x${height}`);
  process.exit(0);
}

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "qsvg-"));
const silent = path.join(tmp, "v.mp4");
const ff = spawn("ffmpeg", ["-v", "error", "-y", "-f", "image2pipe", "-framerate", String(fps), "-i", "-", "-c:v", "libx264", "-crf", "17", "-pix_fmt", "yuv420p", "-preset", "medium", silent], { stdio: ["pipe", "inherit", "inherit"] });
const frames = Math.round(dur * fps);
for (let i = 0; i < frames; i++) {
  await seek(i / fps);
  const png = await page.screenshot({ type: "png" });
  if (!ff.stdin.write(png)) await new Promise((r) => ff.stdin.once("drain", r));
  if (i % Math.round(fps * 2) === 0) process.stdout.write(`\rframe ${i}/${frames}`);
}
ff.stdin.end();
await new Promise((r) => ff.on("close", r));
await browser.close();
process.stdout.write(`\rframe ${frames}/${frames}\n`);

const extAudio = opt("--audio", null);   // a real recording (voiceover/mix) overrides the CodeAudio soundtrack
const hasCode = /<audio\b[^>]*profile="mdct-/.test(text) && !args.includes("--no-audio");
let wav = extAudio;
if (!wav && hasCode) {
  wav = path.join(tmp, "a.wav");
  const d = spawnSync("python3", [path.join(HERE, "codeaudio.py"), "decode", src, "-o", wav], { stdio: "inherit" });
  if (d.status !== 0) process.exit(d.status);
}
if (wav) {
  const m = spawnSync("ffmpeg", ["-v", "error", "-y", "-i", silent, "-i", wav, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-af", "apad", "-t", String(dur), "-movflags", "+faststart", out], { stdio: "inherit" });
  if (m.status !== 0) process.exit(m.status);
} else {
  fs.copyFileSync(silent, out);
}
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`${out}: ${dur.toFixed(2)} s, ${width}x${height} @ ${fps} fps${extAudio ? ", audio from " + path.basename(extAudio) : wav ? ", CodeAudio soundtrack" : ""}`);
