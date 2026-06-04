# chronicler-grimoire-stats

A community Grimoire entry for [Chronicler](https://github.com/yantrikos/chronicler).

Counts turns, words, and timing across roleplay sessions. Adds:

- A `/stats` slash command — prints the top 3 sessions by turn count, or filter by session id substring
- A **stats** tab in the inspector — passive view of per-session totals, auto-refreshes every 2 seconds

## Surfaces used

- `afterWrite` observer hook (counts user + assistant words per turn)
- Slash command (`/stats`)
- UI slot (`inspector:tab`)

Nothing leaves your machine — no network, no LLM calls, no memory writes. Plugin-scoped localStorage only.

## Install

This is an **out-of-tree** Grimoire entry. Drop it into Chronicler's plugins directory and restart (or hot-reload if running dev mode):

```bash
git clone https://github.com/yantrikos/chronicler-grimoire-stats.git ~/.chronicler/plugins/stats
```

Then either restart `docker compose` or wait for the file watcher to pick up the change. The plugin loads automatically; you'll see `loaded io.chronicler-community.stats v0.1.0` in the server logs.

## Manifest

`grimoire.json` declares the capabilities upfront (zero-permission plugin — easy install dialog):

```json
{
  "id": "io.chronicler-community.stats",
  "permissions": {
    "network": [],
    "filesystem": "plugin-data-only",
    "llm": false,
    "memory": false
  }
}
```

## Compatibility

Targets `@chronicler/grimoire ^0.1.0`. Tested against Chronicler v0.2.1+.

## License

MIT
