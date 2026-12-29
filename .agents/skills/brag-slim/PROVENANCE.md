# brag / brag-slim — Provenance

- **Source**: https://github.com/latent-spaces/brag @ `51a7c5a` (plugin version 0.6.0)
- **License**: MIT (`LICENSE`). Bundled music is CC BY 4.0 (Sascha Ende, ende.app; see `assets/music/README.md`), SFX by Kenney (CC0).
- **Vendored**: 2026-12-29 — `skills/brag/` and `skills/brag-slim/` copied verbatim into `.agents/skills/brag/` and `.agents/skills/brag-slim/`, symlinked from `.claude/skills/`.

## Readiness (checked 2026-12-29)

- `npx -y hyperframes@0.10.81 doctor`: all required checks pass (Node 22, FFmpeg 6.1, Chrome, fonts).
  Optional and not installed: Kokoro TTS (only for `/brag --voice`), MusicGen, a running Docker daemon.
- The Hyperframes skills that `/brag` step 3 reads (`hyperframes`, `hyperframes-cli`, `hyperframes-registry`, `media-use`) are already in `.agents/skills/`.
- `scripts/analyze_music_cues.py` needs librosa, which is not installed. It is optional: the five bundled tracks have precomputed cue presets in `assets/music/cues/`, and Hyperframes has `npx hyperframes beats` for other tracks.

## Model dispatch

On Opus 5.5, Sonnet 5.5, Fable 5.2, GPT‑6.3 Astra or later, `/brag` hands off to `/brag-slim` (`slim.md`), which builds the
whole video with local tools (ffmpeg plus a headless browser) and no Hyperframes. Say `/brag --full` or "use the full brag"
for the Hyperframes workflow, or `/brag --voice` for narration (full workflow only).
