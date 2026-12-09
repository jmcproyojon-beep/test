// usage: node stills.mjs <scale> <sec> <sec> ...  — bundle once, render many stills
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import fs from "node:fs";
const root = "/home/user/test";
const slug = process.env.SLUG; const proj = `${root}/projects/${slug}`;
const stage = `${root}/remotion-composer/projects/${slug}`; fs.mkdirSync(stage, { recursive: true });
for (const f of fs.readdirSync(proj)) if ((f.endsWith(".tsx")||f.endsWith(".ts"))) fs.copyFileSync(`${proj}/${f}`, `${stage}/${f}`);
const [scale, ...secs] = process.argv.slice(2);
const inputProps = JSON.parse(fs.readFileSync(`${proj}/artifacts/props.json`, "utf8"));
const serveUrl = await bundle({ entryPoint: `${stage}/index.tsx`, publicDir: `${proj}/public` });
const comp = await selectComposition({ serveUrl, id: process.env.COMP, inputProps });
for (const s of secs) {
  const frame = Math.round(Number(s) * comp.fps);
  await renderStill({ serveUrl, composition: comp, frame, output: `/tmp/claude-0/s/917588089842/scratchpad/stills3/t${s}.png`, inputProps, scale: Number(scale) });
  console.log("ok", s);
}
