# OpenCut — setup & quick reference

OpenCut is a free, MIT-licensed, CapCut-style video editor that runs in the browser.
Upstream has two repos:

| Repo | State | Use it for |
|---|---|---|
| [OpenCut-app/OpenCut](https://github.com/OpenCut-app/OpenCut) | Ground-up rewrite (Rust core + GPUI desktop + TanStack Start web). The web app is currently a placeholder ("Editor — Coming soon"). | Following the new architecture |
| [OpenCut-app/opencut-classic](https://github.com/OpenCut-app/opencut-classic) | The working editor (Next.js 16 + Rust/WASM). What opencut.app runs. | **Actually editing video** |

## Run it

```bash
scripts/setup-opencut.sh            # classic editor -> http://localhost:3000
scripts/setup-opencut.sh rewrite    # rewrite web app -> http://localhost:5173
```

Requirements: Bun (tested with 1.4.x) and git. Docker is optional — Postgres/Redis only back
accounts and auth. The editor itself works without them: projects and media are stored in the
browser (IndexedDB + OPFS), nothing is uploaded.

Harmless warning offline: `Failed to download Inter from Google Fonts` (falls back to a system font).

## Using the editor (classic)

1. Open `http://localhost:3000/projects` → **New project** → the editor opens at `/editor/<id>`.
2. Drag media (video, audio, images) into the Media panel, then onto the timeline.
3. Panels: Media, Sounds, Text, Stickers, Effects, Transitions, Captions, Settings (left), preview (center), properties (right), timeline (bottom).
4. Export from the top-right **Export** button (rendered in the browser).

### Default shortcuts

| Action | Keys |
|---|---|
| Play / pause | `Space`, `K` |
| Seek back / forward | `J` / `L` |
| Frame step | `←` / `→` (jump: `Shift+←/→`) |
| Go to start / end | `Home` or `Enter` / `End` |
| Split at playhead | `S` (keep left: `Q`, keep right: `W`) |
| Delete | `Backspace` / `Delete` |
| Copy / paste / duplicate | `Ctrl+C` / `Ctrl+V` / `Ctrl+D` |
| Select all | `Ctrl+A` |
| Toggle snapping | `N` |
| Undo / redo | `Ctrl+Z` / `Ctrl+Shift+Z` or `Ctrl+Y` |

## Code map (classic, `apps/web/src`)

- `core/managers/` — editor engine: `timeline-manager`, `playback-manager`, `media-manager`,
  `project-manager`, `renderer-manager`, `save-manager`, `scenes-manager`, `commands` (undo/redo).
- `actions/` — every user operation; `definitions.ts` holds actions + default shortcuts
  (see upstream `docs/actions.md` for adding one).
- `services/storage/` — IndexedDB/OPFS persistence; `services/renderer/` — preview/export rendering.
- `export/`, `subtitles/`, `transcription/`, `effects/`, `masks/`, `text/`, `stickers/` — feature modules.
- `rust/` — business logic being migrated to Rust, shipped to web as the `opencut-wasm` package.

## Fit with OpenMontage

OpenCut is a manual, human-in-the-loop editor; it has no API/MCP yet (planned in the rewrite).
Use it to hand-polish OpenMontage renders: import the MP4/WAV outputs from `projects/<name>/`
into an OpenCut project, trim/caption/adjust, and export.
