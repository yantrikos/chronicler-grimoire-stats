// Chronicler Grimoire community plugin: chat stats.
//
// Observes every assistant turn via afterWrite, accumulates session-
// scoped counters in plugin storage (turn count, total user/assistant
// words), adds /stats slash command + "stats" inspector tab.
//
// This plugin lives OUTSIDE the chronicler repo. It's loaded via the
// host's out-of-tree mechanism: drop it in ~/.chronicler/plugins/stats/
// and chronicler picks it up at startup. The server bundles index.ts
// via esbuild and the browser dynamic-imports the bundle.

// SDK is provided by the host via esbuild's @chronicler/grimoire shim.
// Plugin authors get type-safety through the SDK's typings; the runtime
// is a no-op identity function.
import { defineGrimoire } from "@chronicler/grimoire";
import { StatsPanel } from "./StatsPanel";

// Inlined manifest type (zero-runtime; just for editor support).
interface GrimoireManifest {
  id: string;
  name: string;
  version: string;
  apiVersion: string;
  description?: string;
  author?: string;
  license?: string;
  homepage?: string;
  keywords?: string[];
  permissions?: {
    network?: string[];
    filesystem?: "plugin-data-only" | "read-app-data" | false;
    llm?: boolean;
    memory?: false | "read" | "write";
  };
  contributes?: {
    hooks?: Array<{ point: string; type: "observer" | "augmenter" | "strategy" }>;
    commands?: string[];
    ui?: { slots?: string[] };
  };
}

export const manifest: GrimoireManifest = {
  id: "io.chronicler-community.stats",
  name: "Chat Stats",
  version: "0.1.0",
  apiVersion: "^0.1.0",
  description:
    "Counts turns, words, and reply latency across sessions. Adds /stats command and a 'stats' inspector tab.",
  author: "Chronicler community",
  license: "MIT",
  keywords: ["stats", "telemetry", "session", "observer"],
  permissions: {
    network: [],
    filesystem: "plugin-data-only",
    llm: false,
    memory: false,
  },
  contributes: {
    hooks: [{ point: "afterWrite", type: "observer" }],
    commands: ["stats"],
    ui: { slots: ["inspector:tab"] },
  },
};

export interface SessionStats {
  sessionId: string;
  turns: number;
  userWords: number;
  assistantWords: number;
  firstAt: string;
  lastAt: string;
}

const STORAGE_KEY = "stats:by-session";

function countWords(s: string): number {
  return s.trim().length === 0 ? 0 : s.trim().split(/\s+/).length;
}

export default defineGrimoire({
  id: "io.chronicler-community.stats",

  setup(ctx: any) {
    ctx.hooks.afterWrite.observe(async (event: any, api: any) => {
      const stored = await api.storage.get(STORAGE_KEY);
      const stats: Record<string, SessionStats> =
        stored && typeof stored === "object" ? stored : {};
      const cur =
        stats[event.sessionId] ?? {
          sessionId: event.sessionId,
          turns: 0,
          userWords: 0,
          assistantWords: 0,
          firstAt: event.assistantTurn.created_at,
          lastAt: event.assistantTurn.created_at,
        };
      cur.turns += 1;
      cur.lastAt = event.assistantTurn.created_at;
      if (event.userTurn) cur.userWords += countWords(event.userTurn.content);
      cur.assistantWords += countWords(event.assistantTurn.content);
      stats[event.sessionId] = cur;
      await api.storage.set(STORAGE_KEY, stats);
    });

    ctx.commands.register({
      name: "stats",
      description: "Show stats for the current session",
      run: async (args: string, api: any) => {
        const stored = await api.storage.get(STORAGE_KEY);
        const stats: Record<string, SessionStats> =
          stored && typeof stored === "object" ? stored : {};
        const all = Object.values(stats);
        if (all.length === 0) {
          return { kind: "system", content: "📊 No session stats yet." };
        }
        const filtered = args.trim()
          ? all.filter((s) =>
              s.sessionId.toLowerCase().includes(args.trim().toLowerCase())
            )
          : all.sort((a, b) => b.turns - a.turns).slice(0, 3);
        if (filtered.length === 0) {
          return {
            kind: "system",
            content: `📊 No sessions match "${args.trim()}".`,
          };
        }
        const lines = filtered.map(
          (s) =>
            `• **${s.sessionId.slice(0, 32)}** — ${s.turns} turns, ${s.userWords}w user / ${s.assistantWords}w assistant`
        );
        return {
          kind: "text",
          content: `📊 **Chat Stats**\n\n${lines.join("\n")}`,
        };
      },
    });

    ctx.ui.registerSlot("inspector:tab", StatsPanel, { title: "stats" });

    return {};
  },
});
