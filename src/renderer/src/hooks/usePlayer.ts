import { useCallback, useEffect, useRef, useState } from "react";
import type { Cmd, PlayerState, RepeatMode } from "@shared/types";

type Patch = (s: PlayerState) => PlayerState;

export function usePlayer(active: boolean, onLoggedOut: () => void) {
  const [state, setState] = useState<PlayerState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const busy = useRef(false);
  const lockUntil = useRef(0);

  const poll = useCallback(async () => {
    if (busy.current || Date.now() < lockUntil.current) return;
    busy.current = true;
    try {
      const r = await window.api.getState();
      if (r.ok) {
        setState(r.data ?? null);
        setError(null);
      } else if (r.loggedOut) onLoggedOut();
      else setError(r.error ?? "Erro desconhecido");
    } finally {
      busy.current = false;
    }
  }, [onLoggedOut]);

  useEffect(() => {
    if (!active) {
      setState(null);
      return;
    }
    poll();
    const id = setInterval(poll, 2000);
    return () => clearInterval(id);
  }, [active, poll]);

  const playing = !!state?.playing;
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [playing]);

  useEffect(() => {
    if (!error) return;
    const id = setTimeout(() => setError(null), 4000);
    return () => clearTimeout(id);
  }, [error]);

  const progress = state
    ? Math.min(
        state.track?.durationMs ?? 0,
        state.progressMs +
          (state.playing ? Math.max(0, now - state.timestamp) : 0),
      )
    : 0;

  // Actualização optimista + pedido ao Spotify + nova leitura
  const send = useCallback(
    async (cmd: Cmd, arg?: unknown, patch?: Patch) => {
      lockUntil.current = Date.now() + 600;
      if (patch) setState((s) => (s ? patch(s) : s));
      const r = await window.api.cmd(cmd, arg);
      if (!r.ok) {
        if (r.loggedOut) onLoggedOut();
        else setError(r.error ?? "Erro desconhecido");
        lockUntil.current = 0;
      }
      setTimeout(poll, 700);
    },
    [poll, onLoggedOut],
  );

  return {
    state,
    error,
    progress,
    togglePlay: () =>
      state?.playing
        ? send("pause", undefined, (s) => ({
            ...s,
            playing: false,
            progressMs: progress,
            timestamp: Date.now(),
          }))
        : send("play", undefined, (s) => ({
            ...s,
            playing: true,
            progressMs: progress,
            timestamp: Date.now(),
          })),
    next: () => send("next"),
    prev: () => send("prev"),
    seek: (ms: number) =>
      send("seek", ms, (s) => ({
        ...s,
        progressMs: ms,
        timestamp: Date.now(),
      })),
    setVolume: (v: number) =>
      send("volume", v, (s) => ({
        ...s,
        volume: v,
        device: s.device ? { ...s.device, volume: v } : null,
      })),
    toggleShuffle: () =>
      send("shuffle", !state?.shuffle, (s) => ({ ...s, shuffle: !s.shuffle })),
    cycleRepeat: () => {
      const order: RepeatMode[] = ["off", "context", "track"];
      const next = order[(order.indexOf(state?.repeat ?? "off") + 1) % 3];
      return send("repeat", next, (s) => ({ ...s, repeat: next }));
    },
    toggleLike: () => {
      const id = state?.track?.id;
      if (!id) return;
      return send("like", { id, like: !state.liked }, (s) => ({
        ...s,
        liked: !s.liked,
      }));
    },
    transfer: (deviceId: string) => send("transfer", deviceId),
  };
}

export type Player = ReturnType<typeof usePlayer>;
