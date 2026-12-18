import {
  ChevronDown,
  Music,
  Pause,
  Play,
  SkipBack,
  SkipForward,
} from "lucide-react";
import type { Settings } from "@shared/types";
import type { Player } from "../hooks/usePlayer";
import { Equalizer, IconBtn } from "./icons";

interface Props {
  p: Player;
  settings: Settings;
  patch: (s: Partial<Settings>) => void;
}

export function Compact({ p, settings, patch }: Props) {
  const { state, progress } = p;
  const t = state?.track;
  const dur = t?.durationMs ?? 0;

  return (
    <div
      className="card drag flex h-full items-center gap-3 overflow-hidden px-3"
      style={{ opacity: settings.opacity }}
    >
      {t?.cover ? (
        <img
          src={t.cover}
          alt=""
          draggable={false}
          className="h-[46px] w-[46px] flex-none rounded-lg object-cover"
        />
      ) : (
        <div
          className="grid h-[46px] w-[46px] flex-none place-items-center rounded-lg muted"
          style={{ background: "var(--hover)" }}
        >
          <Music size={20} />
        </div>
      )}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <Equalizer active={!!state?.playing} />
          <span className="truncate text-[14px] font-semibold" title={t?.name}>
            {t?.name ?? "Nada a tocar"}
          </span>
        </div>
        <div className={`truncate text-[12px] ${p.error ? "accent" : "muted"}`}>
          {p.error ?? t?.artists ?? "Abre o Spotify"}
        </div>
      </div>
      <div className="flex items-center">
        <IconBtn title="Anterior" onClick={p.prev} className="!h-8 !w-8">
          <SkipBack size={16} fill="currentColor" />
        </IconBtn>
        <button
          type="button"
          className="play-btn no-drag !h-9 !w-9 !border"
          title={state?.playing ? "Pausar" : "Tocar"}
          onClick={p.togglePlay}
        >
          {state?.playing ? (
            <Pause size={16} fill="currentColor" />
          ) : (
            <Play size={16} fill="currentColor" className="ml-0.5" />
          )}
        </button>
        <IconBtn title="Seguinte" onClick={p.next} className="!h-8 !w-8">
          <SkipForward size={16} fill="currentColor" />
        </IconBtn>
        <IconBtn
          title="Expandir"
          onClick={() => patch({ compact: false })}
          className="!h-8 !w-8"
        >
          <ChevronDown size={18} />
        </IconBtn>
      </div>
      <div
        className="absolute inset-x-3 bottom-0 h-[2px] rounded-full"
        style={{ background: "var(--track)" }}
      >
        <div
          className="h-full rounded-full"
          style={{
            width: `${dur ? (progress / dur) * 100 : 0}%`,
            background: "var(--accent)",
          }}
        />
      </div>
    </div>
  );
}
