# EffectCraft

Motion graphics and visual effects: titles, lower thirds, animated intros, compositing. Source:
https://github.com/storytold/effectcraft (0.27.1, MIT or Apache-2.0, alpha). The skill in
`.claude/skills/effectcraft/` is copied unchanged from the project, so parts of it mention OpenCode.

```sh
tools/effectcraft/install.sh             # once per machine; up to about 30 minutes, needs Rust 1.95+
tools/effectcraft/install.sh --app       # the desktop app too: ~/.cache/effectcraft/bin/effectcraft
tools/effectcraft/run.sh render --project projects/NAME/NAME.ecproj --comp Main --out out.mp4
tools/effectcraft/run.sh --help
```

`.mcp.json` registers the `effectcraft` MCP server, which runs `run.sh serve`. It needs the install
first; restart Claude Code or reconnect the server afterwards.

- The server works without a window and reads and writes files only inside `projects/`, which git
  ignores. Put footage there before importing it. The command line is not limited this way.
- Create a project's folder before saving into it; the server doesn't create folders.
- Unsaved work is checkpointed in `projects/EffectCraft Auto-Save/`.
- `scripts/probe.sh` in the skill needs `effectcraft-cli` on `PATH`; `run.sh info --empty --json` and
  `run.sh commands --filter TEXT --schemas --json` do the same.
