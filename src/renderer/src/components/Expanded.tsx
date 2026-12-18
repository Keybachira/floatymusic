import { useState } from "react";
import {
  Heart,
  Monitor,
  Music,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Smartphone,
  Speaker,
  Volume1,
  Volume2,
  VolumeX,
  ChevronDown,
} from "lucide-react";
import type { Device, Settings } from "@shared/types";
import type { Player } from "../hooks/usePlayer";
import { Header } from "./Header";
import { Equalizer, IconBtn } from "./icons";
import { Slider } from "./Slider";

const fmt = (ms: number): string => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

function DeviceIcon({ type, size = 18 }: { type?: string; size?: number }) {
  if (type === "Smartphone") return <Smartphone size={size} />;
  if (type === "Computer") return <Monitor size={size} />;
  return <Speaker size={size} />;
}

interface Props {
  p: Player;
  settings: Settings;
  patch: (s: Partial<Settings>) => void;
  openSettings: () => void;
}

export function Expanded({ p, settings, patch, openSettings }: Props) {
  const { state, progress } = p;
  const t = state?.track;
  const dur = t?.durationMs ?? 0;
  const vol = state?.volume ?? null;
  const [devOpen, setDevOpen] = useState(false);
  const [devices, setDevices] = useState<Device[]>([]);

  const toggleDevices = async () => {
    if (!devOpen) {
      const r = await window.api.getDevices();
      if (r.ok) setDevices(r.data ?? []);
    }
    setDevOpen((o) => !o);
  };

  const VolIcon =
    vol === null || vol === 0 ? VolumeX : vol < 50 ? Volume1 : Volume2;

  return (
    <div
      className="card flex h-full flex-col gap-3 p-4"
      style={{ opacity: settings.opacity }}
    >
      <Header settings={settings} patch={patch} openSettings={openSettings} />

      {p.error && (
        <div className="absolute left-4 right-4 top-[58px] z-10 rounded-lg px-3 py-1.5 text-center text-[12px] popup">
          {p.error}
        </div>
      )}

      <div className="drag flex items-center gap-4">
        {t?.cover ? (
          <img
            src={t.cover}
            alt=""
            draggable={false}
            className="h-20 w-20 flex-none rounded-xl object-cover"
            style={{ boxShadow: "0 0 18px var(--glow)" }}
          />
        ) : (
          <div
            className="grid h-20 w-20 flex-none place-items-center rounded-xl muted"
            style={{ background: "var(--hover)" }}
          >
            <Music size={30} />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-[13px]">
            <Equalizer active={!!state?.playing} />
            <span className="accent">
              {state?.playing
                ? "A tocar agora"
                : t
                  ? "Em pausa"
                  : "Nada a tocar"}
            </span>
          </div>
          <div
            className="truncate text-[20px] font-semibold leading-tight"
            title={t?.name}
          >
            {t?.name ?? "Abre o Spotify"}
          </div>
          <div className="truncate text-[15px] muted" title={t?.artists}>
            {t?.artists ?? "e carrega em play"}
          </div>
        </div>
        <IconBtn
          title={
            state?.liked ? "Remover dos favoritos" : "Adicionar aos favoritos"
          }
          active={state?.liked}
          disabled={!t?.id || t.isEpisode}
          onClick={p.toggleLike}
          className="!h-10 !w-10"
        >
          <Heart size={24} fill={state?.liked ? "currentColor" : "none"} />
        </IconBtn>
      </div>

      <div>
        <Slider
          label="Progresso"
          value={dur ? progress / dur : 0}
          disabled={!t}
          onCommit={(v) => p.seek(v * dur)}
        />
        <div className="mt-0.5 flex justify-between text-[13px] muted tabular-nums">
          <span>{fmt(progress)}</span>
          <span>{fmt(dur)}</span>
        </div>
      </div>

      <div className="flex items-center justify-between px-2">
        <IconBtn
          title="Aleatório"
          active={state?.shuffle}
          onClick={p.toggleShuffle}
        >
          <Shuffle size={20} />
        </IconBtn>
        <IconBtn title="Anterior" onClick={p.prev}>
          <SkipBack size={24} fill="currentColor" />
        </IconBtn>
        <button
          type="button"
          className="play-btn no-drag"
          title={state?.playing ? "Pausar" : "Tocar"}
          onClick={p.togglePlay}
        >
          {state?.playing ? (
            <Pause size={26} fill="currentColor" />
          ) : (
            <Play size={26} fill="currentColor" className="ml-0.5" />
          )}
        </button>
        <IconBtn title="Seguinte" onClick={p.next}>
          <SkipForward size={24} fill="currentColor" />
        </IconBtn>
        <IconBtn
          title="Repetir"
          active={state?.repeat !== undefined && state.repeat !== "off"}
          onClick={p.cycleRepeat}
        >
          {state?.repeat === "track" ? (
            <Repeat1 size={20} />
          ) : (
            <Repeat size={20} />
          )}
        </IconBtn>
      </div>

      <div
        className="relative mt-auto flex items-center justify-between gap-4 border-t pt-2"
        style={{ borderColor: "var(--track)" }}
      >
        <button
          type="button"
          className="chip no-drag max-w-[170px]"
          onClick={toggleDevices}
        >
          <DeviceIcon type={state?.device?.type} />
          <span className="truncate">
            {state?.device?.name ?? "Sem dispositivo"}
          </span>
          <ChevronDown
            size={15}
            className={`flex-none transition-transform ${devOpen ? "rotate-180" : ""}`}
          />
        </button>

        <div className="flex flex-1 items-center gap-2.5">
          <VolIcon size={19} className="flex-none muted" />
          <Slider
            label="Volume"
            value={(vol ?? 0) / 100}
            disabled={vol === null}
            onCommit={(v) => p.setVolume(Math.round(v * 100))}
          />
        </div>

        {devOpen && (
          <div className="popup no-drag absolute bottom-full left-0 z-20 mb-2 w-[230px] p-1.5">
            {devices.length === 0 && (
              <div className="px-2 py-2 text-[13px] muted">
                Nenhum dispositivo encontrado
              </div>
            )}
            {devices.map((d) => (
              <button
                key={d.id}
                type="button"
                className={`chip w-full ${d.active ? "on" : ""}`}
                onClick={() => {
                  p.transfer(d.id);
                  setDevOpen(false);
                }}
              >
                <DeviceIcon type={d.type} size={16} />
                <span className="truncate">{d.name}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
