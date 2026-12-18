export type Theme = "cyber" | "dark" | "glass";
export type RepeatMode = "off" | "context" | "track";

export interface Settings {
  theme: Theme;
  alwaysOnTop: boolean;
  compact: boolean;
  launchAtLogin: boolean;
  dynamicAccent: boolean;
  scale: number;
  opacity: number;
  clientId: string;
}

export const DEFAULT_SETTINGS: Settings = {
  theme: "cyber",
  alwaysOnTop: true,
  compact: false,
  launchAtLogin: false,
  dynamicAccent: true,
  scale: 1,
  opacity: 1,
  clientId: "",
};

export interface Track {
  id: string | null;
  uri: string;
  name: string;
  artists: string;
  album: string;
  cover: string | null;
  durationMs: number;
  isEpisode: boolean;
}

export interface Device {
  id: string;
  name: string;
  type: string;
  active: boolean;
  volume: number | null;
}

export interface PlayerState {
  playing: boolean;
  progressMs: number;
  track: Track | null;
  shuffle: boolean;
  repeat: RepeatMode;
  volume: number | null;
  device: Device | null;
  liked: boolean;
  /** momento (Date.now) em que progressMs foi lido */
  timestamp: number;
}

export type Cmd =
  | "play"
  | "pause"
  | "next"
  | "prev"
  | "seek"
  | "volume"
  | "shuffle"
  | "repeat"
  | "like"
  | "transfer";

export interface Result<T = void> {
  ok: boolean;
  data?: T;
  error?: string;
  loggedOut?: boolean;
}
