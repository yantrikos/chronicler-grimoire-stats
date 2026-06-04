// React component mounted in Chronicler's inspector:tab slot.
//
// Pure presentation — reads the stats blob from plugin storage on mount
// and renders. No hooks into the orchestrator's runtime API for the
// browser-side component (which is the v0.2.1 limitation — UI slot
// components don't yet receive `api`). Live recall lands in v0.3.
//
// For now, we read the same localStorage key the afterWrite observer
// writes to. The storage scheme is "chronicler.grimoire.storage.<id>.<key>"
// per Chronicler's LocalStorageBackend; we hardcode that mapping
// since UI slot components don't get a typed storage helper yet.

import { useEffect, useState } from "react";
import type { SessionStats } from "./index";

interface Props {
  pluginId: string;
  characterId: string | null;
}

const STORAGE_PREFIX = "chronicler.grimoire.storage.io.chronicler-community.stats.";
const KEY = `${STORAGE_PREFIX}stats:by-session`;

export function StatsPanel({ pluginId, characterId }: Props) {
  const [stats, setStats] = useState<Record<string, SessionStats>>({});
  const [tick, setTick] = useState(0);

  useEffect(() => {
    function read(): void {
      try {
        const raw = localStorage.getItem(KEY);
        setStats(raw ? JSON.parse(raw) : {});
      } catch {
        setStats({});
      }
    }
    read();
    // Poll cheaply for updates — the afterWrite observer fires
    // every turn and writes to localStorage; a 2-second interval is
    // visually responsive without burning cycles.
    const id = setInterval(read, 2000);
    return () => clearInterval(id);
  }, [tick]);

  const sorted = Object.values(stats).sort(
    (a, b) => b.lastAt.localeCompare(a.lastAt)
  );

  return (
    <div className="h-full overflow-y-auto p-4 text-xs text-neutral-300">
      <header className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold text-neutral-100 mb-0.5">
            Chat Stats
          </h2>
          <p className="text-[11px] text-neutral-500">
            Out-of-tree plugin <code className="text-emerald-400">{pluginId}</code> · {characterId ? <span>active: <code className="text-neutral-200">{characterId}</code></span> : "no character loaded"}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setTick((t) => t + 1)}
          className="rounded border border-neutral-700 hover:border-neutral-500 px-2 py-0.5 text-[10px] text-neutral-300"
        >
          refresh
        </button>
      </header>

      {sorted.length === 0 ? (
        <p className="text-[12px] text-neutral-600 italic px-2 py-4 text-center">
          No turns observed yet. Send a chat message to start accumulating stats.
        </p>
      ) : (
        <ul className="space-y-2">
          {sorted.map((s) => (
            <li
              key={s.sessionId}
              className="rounded border border-neutral-800 bg-neutral-900/50 p-2.5"
            >
              <div className="flex items-baseline justify-between gap-2">
                <code className="text-emerald-400 font-mono text-[10px] truncate">
                  {s.sessionId}
                </code>
                <span className="text-[10px] font-mono text-neutral-500 whitespace-nowrap">
                  {s.turns} turn{s.turns === 1 ? "" : "s"}
                </span>
              </div>
              <div className="mt-1 grid grid-cols-2 gap-2 text-[11px]">
                <div className="text-neutral-400">
                  <span className="text-neutral-500">user:</span>{" "}
                  <span className="text-neutral-200">{s.userWords}w</span>
                </div>
                <div className="text-neutral-400">
                  <span className="text-neutral-500">assistant:</span>{" "}
                  <span className="text-neutral-200">{s.assistantWords}w</span>
                </div>
                <div className="text-neutral-500 text-[10px] col-span-2">
                  first {fmtTime(s.firstAt)} · last {fmtTime(s.lastAt)}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function fmtTime(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleString();
  } catch {
    return iso;
  }
}
