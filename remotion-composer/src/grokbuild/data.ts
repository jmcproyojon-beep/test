import raw from "./vo.json";
// line and word times of the voiceover (client-builds/grok-build/align_vo.py), seconds incl. the 0.6 s lead-in
type Ln = { i: number; text: string; s: number; e: number };
type Wd = { w: string; s: number; e: number; line: number };
const D = raw as unknown as { total: number; lines: Ln[]; words: Wd[] };
export const VO_END = D.lines[D.lines.length - 1].e;
export const TOTAL = Math.ceil(VO_END + 4.6);
/** line start / end */
export const Ls = (i: number) => D.lines[i].s;
export const Le = (i: number) => D.lines[i].e;
/** start of the k-th word of line i */
export const Wk = (i: number, k: number) => D.words.filter((w) => w.line === i)[k]?.s ?? Ls(i);
/** first word of line i that contains `sub` */
export const Wf = (i: number, sub: string) => D.words.find((w) => w.line === i && w.w.includes(sub))?.s ?? Ls(i);
/** section boundary before line i: midway through the pause */
export const B = (i: number) => (i <= 0 ? 0 : i >= D.lines.length ? VO_END + 0.4 : (Le(i - 1) + Ls(i)) / 2);
