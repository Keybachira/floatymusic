import { useState } from "react";
import type { Settings } from "@shared/types";
import { Header } from "./Header";

interface Props {
  settings: Settings;
  patch: (s: Partial<Settings>) => void;
  onDone: () => void;
}

export function Login({ settings, patch, onDone }: Props) {
  const [cid, setCid] = useState(settings.clientId);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const go = async () => {
    setBusy(true);
    setErr("");
    const r = await window.api.login(cid);
    setBusy(false);
    if (r.ok) onDone();
    else setErr(r.error ?? "Erro desconhecido");
  };

  return (
    <div className="card flex h-full flex-col gap-3 p-4">
      <Header settings={settings} patch={patch} title="Ligar ao Spotify" />
      <ol className="list-decimal space-y-1 pl-5 text-[13px] leading-snug muted">
        <li>
          Cria uma app em{" "}
          <a
            className="selectable accent underline"
            href="https://developer.spotify.com/dashboard"
            target="_blank"
            rel="noreferrer"
          >
            developer.spotify.com/dashboard
          </a>
        </li>
        <li>
          Em Redirect URI, junta{" "}
          <code className="selectable accent">
            http://127.0.0.1:53682/callback
          </code>
        </li>
        <li>Cola abaixo o Client ID da app</li>
      </ol>
      <input
        className="field selectable"
        placeholder="Client ID"
        value={cid}
        spellCheck={false}
        onChange={(e) => setCid(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && cid.trim() && !busy && go()}
      />
      {err && <div className="text-[12px] accent">{err}</div>}
      <button
        type="button"
        disabled={busy || !cid.trim()}
        onClick={go}
        className="no-drag mt-auto rounded-xl py-2.5 text-[15px] font-semibold text-black disabled:opacity-40"
        style={{ background: "var(--accent)" }}
      >
        {busy ? "A aguardar o browser…" : "Ligar ao Spotify"}
      </button>
    </div>
  );
}
