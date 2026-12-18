import { app, safeStorage } from "electron";
import fs from "node:fs";
import path from "node:path";
import { DEFAULT_SETTINGS, type Settings } from "../../shared/types";

export interface Tokens {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
}

interface Data {
  settings?: Partial<Settings>;
  tokens?: string;
  pos?: { x: number; y: number };
}

const file = (): string =>
  path.join(app.getPath("userData"), "floatymusic.json");
let cache: Data | null = null;

function load(): Data {
  if (cache) return cache;
  try {
    cache = JSON.parse(fs.readFileSync(file(), "utf8")) as Data;
  } catch {
    cache = {};
  }
  return cache;
}

function save(): void {
  try {
    fs.writeFileSync(file(), JSON.stringify(cache ?? {}));
  } catch {
    /* ignora erros de escrita */
  }
}

export function getSettings(): Settings {
  return { ...DEFAULT_SETTINGS, ...load().settings };
}

export function patchSettings(patch: Partial<Settings>): Settings {
  const d = load();
  d.settings = { ...d.settings, ...patch };
  save();
  return getSettings();
}

export function getPos(): { x: number; y: number } | null {
  return load().pos ?? null;
}

export function setPos(pos: { x: number; y: number }): void {
  load().pos = pos;
  save();
}

// Tokens guardados cifrados (DPAPI no Windows) quando disponível
export function getTokens(): Tokens | null {
  const t = load().tokens;
  if (!t) return null;
  try {
    const buf = Buffer.from(t, "base64");
    const raw = safeStorage.isEncryptionAvailable()
      ? safeStorage.decryptString(buf)
      : buf.toString("utf8");
    return JSON.parse(raw) as Tokens;
  } catch {
    return null;
  }
}

export function setTokens(t: Tokens | null): void {
  const d = load();
  if (!t) {
    delete d.tokens;
  } else {
    const raw = JSON.stringify(t);
    const buf = safeStorage.isEncryptionAvailable()
      ? safeStorage.encryptString(raw)
      : Buffer.from(raw, "utf8");
    d.tokens = buf.toString("base64");
  }
  save();
}
