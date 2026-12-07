import raw from "./cues.json";
// the client's SRT cues on the cleaned voiceover (client-builds/nikhoj-cv/sync.py: line spans read from Whisper and the take's silences), seconds
type Cue = { n: number; s: number; e: number; lines: string[] };
const D = raw as unknown as { dur: number; cues: Cue[]; ev: Record<string, number> };
/** named word onsets (client-builds/nikhoj-cv/sync.py), seconds in the cleaned take */
export const EV = D.ev;
export const CUES = D.cues;
export const VO_DUR = D.dur;
export const TOTAL = Math.ceil(VO_DUR + 2.4);
/** start / end of cue n (1-based, as in the SRT) */
export const S = (n: number) => CUES[n - 1].s;
export const E = (n: number) => CUES[n - 1].e;
/** the section boundary before cue n: the middle of the pause */
export const B = (n: number) => (n <= 1 ? 0 : n > CUES.length ? TOTAL : (E(n - 1) + S(n)) / 2);
