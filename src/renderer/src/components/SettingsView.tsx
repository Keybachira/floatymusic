import { ArrowLeft, LogOut } from "lucide-react";
import type { Settings, Theme } from "@shared/types";
import { IconBtn } from "./icons";
import { Slider } from "./Slider";

const THEMES: { id: Theme; label: string }[] = [
  { id: "cyber", label: "Cyber" },
  { id: "dark", label: "Dark" },
  { id: "glass", label: "Glass" },
];

function Toggle({
  label,
  on,
  onChange,
}: {
  label: string;
  on: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      className="no-drag flex w-full items-center justify-between py-1 text-[14px]"
    >
      <span>{label}</span>
      <span
        className="relative h-5 w-9 rounded-full transition-colors"
        style={{ background: on ? "var(--accent)" : "var(--track)" }}
      >
        <span
          className="absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all"
          style={{ left: on ? 18 : 2 }}
        />
      </span>
    </button>
  );
}

interface Props {
  settings: Settings;
  patch: (s: Partial<Settings>) => void;
  back: () => void;
  logout: () => void;
}

export function SettingsView({ settings, patch, back, logout }: Props) {
  return (
    <div
      className="card flex h-full flex-col gap-3 overflow-y-auto p-4"
      style={{ opacity: settings.opacity }}
    >
      <div className="drag flex items-center gap-1">
        <IconBtn title="Voltar" onClick={back}>
          <ArrowLeft size={19} />
        </IconBtn>
        <span className="text-[17px] font-semibold">Definições</span>
      </div>

      <div className="flex gap-2">
        {THEMES.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`chip no-drag flex-1 justify-center ${settings.theme === t.id ? "on" : ""}`}
            style={{ border: "1px solid var(--track)" }}
            onClick={() => patch({ theme: t.id })}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-3 text-[14px]">
        <span className="w-20 flex-none">Tamanho</span>
        <Slider
          label="Tamanho"
          value={(settings.scale - 0.8) / 0.6}
          onCommit={(v) =>
            patch({ scale: Math.round((0.8 + v * 0.6) * 20) / 20 })
          }
        />
        <span className="w-10 text-right tabular-nums muted">
          {Math.round(settings.scale * 100)}%
        </span>
      </div>
      <div className="flex items-center gap-3 text-[14px]">
        <span className="w-20 flex-none">Opacidade</span>
        <Slider
          label="Opacidade"
          value={(settings.opacity - 0.4) / 0.6}
          onCommit={(v) =>
            patch({ opacity: Math.round((0.4 + v * 0.6) * 20) / 20 })
          }
        />
        <span className="w-10 text-right tabular-nums muted">
          {Math.round(settings.opacity * 100)}%
        </span>
      </div>

      <div>
        <Toggle
          label="Sempre no topo"
          on={settings.alwaysOnTop}
          onChange={(v) => patch({ alwaysOnTop: v })}
        />
        <Toggle
          label="Cor dinâmica da capa"
          on={settings.dynamicAccent}
          onChange={(v) => patch({ dynamicAccent: v })}
        />
        <Toggle
          label="Iniciar com o Windows"
          on={settings.launchAtLogin}
          onChange={(v) => patch({ launchAtLogin: v })}
        />
      </div>

      <button
        type="button"
        className="chip no-drag mt-auto self-start muted"
        onClick={logout}
      >
        <LogOut size={16} /> Terminar sessão
      </button>
    </div>
  );
}
