# Craft Anything

Study how a website, app, game or file works, and optionally have a coding agent build a new
version of it. Source: https://github.com/storytold/craft-anything (v0.7.0, MIT or Apache-2.0,
early alpha). The method is in `.claude/skills/craft-anything/SKILL.md`, copied unchanged from
the project.

```sh
tools/craft-anything/install.sh          # once per machine; compiles from source, needs Rust 1.97+
tools/craft-anything/run.sh doctor       # what works here and what is missing
tools/craft-anything/run.sh commands     # every tool
tools/craft-anything/run.sh triage FILE  # what is this file?
```

`.mcp.json` registers the `craft-anything` MCP server, which runs `run.sh mcp`. It needs the
install first; restart Claude Code or reconnect the server afterwards.

**Modes.** Clean room is the default: only what a visitor can see is used, and tools that read a
target's code or files are refused. For your own software, add `--deep` to one command
(`run.sh --deep ...`). Use it only on software you own or are allowed to examine.

**Consent.** Opening a website, running a target or changing a device returns `consent_required`
over MCP. Version 0.7.0 has no per-call prompt there: the only switch is starting the server with
`--allow-run` (`run.sh mcp --allow-run`), which allows every such tool without asking. It is on
in `.mcp.json`; remove it there to block these tools again.
