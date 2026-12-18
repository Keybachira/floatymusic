import { shell } from "electron";
import http from "node:http";
import crypto from "node:crypto";
import { getSettings, getTokens, setTokens } from "./store";
import type {
  Cmd,
  Device,
  PlayerState,
  RepeatMode,
  Track,
} from "../../shared/types";

const PORT = 53682;
const REDIRECT_URI = `http://127.0.0.1:${PORT}/callback`;
const SCOPES = [
  "user-read-playback-state",
  "user-modify-playback-state",
  "user-read-currently-playing",
  "user-library-read",
  "user-library-modify",
].join(" ");

export class AuthError extends Error {}
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

/* ---------------------------- Autenticação (PKCE) ---------------------------- */

const SUCCESS_PAGE = `
  <!doctype html>
  <meta charset="utf-8">
  <title>FloatyMusic</title>
    <body style="margin:0;height:100vh;
    display:grid;
    place-items:center;
    background:#0d0820;
    color:#fff;
    font-family:Segoe UI,sans-serif">
      <div style="text-align:center">
        <h1 style="color:#c084fc">Ligado ao Spotify</h1>
        <p>Podes fechar esta janela e voltar ao FloatyMusic.</p>
      </div>
    </body>
    `;

export function isLoggedIn(): boolean {
  return getTokens() !== null;
}

export function logout(): void {
  setTokens(null);
}

async function tokenRequest(body: Record<string, string>): Promise<void> {
  const r = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(body),
  });
  if (!r.ok) {
    if (body.grant_type === "refresh_token") {
      setTokens(null);
      throw new AuthError("Sessão expirada");
    }
    throw new Error(`Falha na autenticação (${r.status})`);
  }
  const j = (await r.json()) as {
    access_token: string;
    refresh_token?: string;
    expires_in: number;
  };
  const prev = getTokens();
  setTokens({
    accessToken: j.access_token,
    refreshToken: j.refresh_token ?? prev?.refreshToken ?? "",
    expiresAt: Date.now() + j.expires_in * 1000 - 30_000,
  });
}

export function login(): Promise<void> {
  const clientId = getSettings().clientId;
  if (!clientId) return Promise.reject(new Error("Falta o Client ID"));

  const verifier = crypto.randomBytes(64).toString("base64url");
  const challenge = crypto
    .createHash("sha256")
    .update(verifier)
    .digest("base64url");
  const state = crypto.randomBytes(16).toString("base64url");

  return new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => {
      server.close();
      reject(new Error("Tempo esgotado. Tenta outra vez."));
    }, 120_000);

    const server = http.createServer((req, res) => {
      const url = new URL(req.url ?? "/", REDIRECT_URI);
      if (url.pathname !== "/callback") {
        res.writeHead(404).end();
        return;
      }
      const code = url.searchParams.get("code");
      const valid = !!code && url.searchParams.get("state") === state;
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(valid ? SUCCESS_PAGE : "Autorização recusada.");
      clearTimeout(timer);
      server.close();
      if (!valid || !code) {
        reject(
          new Error(url.searchParams.get("error") ?? "Autorização recusada"),
        );
        return;
      }
      tokenRequest({
        grant_type: "authorization_code",
        code,
        redirect_uri: REDIRECT_URI,
        client_id: clientId,
        code_verifier: verifier,
      }).then(resolve, reject);
    });

    server.on("error", (e) => {
      clearTimeout(timer);
      reject(new Error(`Porta ${PORT} ocupada: ${e.message}`));
    });

    server.listen(PORT, "127.0.0.1", () => {
      const params = new URLSearchParams({
        client_id: clientId,
        response_type: "code",
        redirect_uri: REDIRECT_URI,
        scope: SCOPES,
        code_challenge_method: "S256",
        code_challenge: challenge,
        state,
      });
      shell.openExternal(`https://accounts.spotify.com/authorize?${params}`);
    });
  });
}

async function accessToken(): Promise<string> {
  const t = getTokens();
  if (!t) throw new AuthError("Sem sessão");
  if (Date.now() < t.expiresAt) return t.accessToken;
  await tokenRequest({
    grant_type: "refresh_token",
    refresh_token: t.refreshToken,
    client_id: getSettings().clientId,
  });
  return getTokens()!.accessToken;
}

/* --------------------------------- Web API --------------------------------- */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Json = any;

async function api(
  method: string,
  path: string,
  body?: unknown,
  retried = false,
): Promise<Json> {
  const r = await fetch(`https://api.spotify.com/v1${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${await accessToken()}`,
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  if (r.status === 401 && !retried) {
    const t = getTokens();
    if (t) setTokens({ ...t, expiresAt: 0 });
    return api(method, path, body, true);
  }
  if (r.status === 204 || r.status === 202) return null;
  const text = await r.text();
  if (!r.ok) {
    let reason = "";
    let msg = `Erro ${r.status}`;
    try {
      const j = JSON.parse(text);
      reason = j?.error?.reason ?? "";
      msg = j?.error?.message ?? msg;
    } catch {
      /* corpo não é JSON */
    }
    if (reason === "PREMIUM_REQUIRED")
      msg = "Controlar a reprodução requer Spotify Premium";
    else if (reason === "NO_ACTIVE_DEVICE")
      msg = "Abre o Spotify num dispositivo";
    else if (r.status === 429) msg = "Muitos pedidos. Aguarda um momento";
    throw new ApiError(r.status, msg);
  }
  return text ? JSON.parse(text) : null;
}

let likedCache = { id: "", value: false };

async function isLiked(id: string | null): Promise<boolean> {
  if (!id) return false;
  if (likedCache.id === id) return likedCache.value;
  try {
    const r = await api("GET", `/me/tracks/contains?ids=${id}`);
    likedCache = { id, value: !!r?.[0] };
  } catch {
    likedCache = { id, value: false };
  }
  return likedCache.value;
}

function mapDevice(d: Json): Device {
  return {
    id: d.id,
    name: d.name,
    type: d.type,
    active: !!d.is_active,
    volume: typeof d.volume_percent === "number" ? d.volume_percent : null,
  };
}

export async function getState(): Promise<PlayerState | null> {
  const d = await api("GET", "/me/player?additional_types=track,episode");
  if (!d) return null;

  const it = d.item;
  let track: Track | null = null;
  if (it) {
    const isEp = it.type === "episode";
    const images: { url: string }[] =
      (isEp ? it.images : it.album?.images) ?? [];
    track = {
      id: it.id ?? null,
      uri: it.uri,
      name: it.name,
      artists: isEp
        ? (it.show?.name ?? "")
        : (it.artists ?? []).map((a: Json) => a.name).join(", "),
      album: isEp ? (it.show?.name ?? "") : (it.album?.name ?? ""),
      cover: images[1]?.url ?? images[0]?.url ?? null,
      durationMs: it.duration_ms ?? 0,
      isEpisode: isEp,
    };
  }

  return {
    playing: !!d.is_playing,
    progressMs: d.progress_ms ?? 0,
    track,
    shuffle: !!d.shuffle_state,
    repeat: (d.repeat_state ?? "off") as RepeatMode,
    volume: d.device?.volume_percent ?? null,
    device: d.device ? mapDevice(d.device) : null,
    liked: track && !track.isEpisode ? await isLiked(track.id) : false,
    timestamp: Date.now(),
  };
}

export async function getDevices(): Promise<Device[]> {
  const d = await api("GET", "/me/player/devices");
  return ((d?.devices ?? []) as Json[]).map(mapDevice);
}

async function wakeDevice(): Promise<void> {
  const list = await getDevices();
  const target = list.find((x) => x.active) ?? list[0];
  if (!target) throw new Error("Abre o Spotify num dispositivo");
  await api("PUT", "/me/player", { device_ids: [target.id], play: true });
}

export async function run(cmd: Cmd, arg?: unknown): Promise<void> {
  switch (cmd) {
    case "play":
      try {
        await api("PUT", "/me/player/play");
      } catch (e) {
        if (e instanceof ApiError && e.status === 404) await wakeDevice();
        else throw e;
      }
      break;
    case "pause":
      await api("PUT", "/me/player/pause");
      break;
    case "next":
      await api("POST", "/me/player/next");
      break;
    case "prev":
      await api("POST", "/me/player/previous");
      break;
    case "seek":
      await api(
        "PUT",
        `/me/player/seek?position_ms=${Math.round(Number(arg))}`,
      );
      break;
    case "volume":
      await api(
        "PUT",
        `/me/player/volume?volume_percent=${Math.round(Number(arg))}`,
      );
      break;
    case "shuffle":
      await api("PUT", `/me/player/shuffle?state=${!!arg}`);
      break;
    case "repeat":
      await api("PUT", `/me/player/repeat?state=${String(arg)}`);
      break;
    case "like": {
      const { id, like } = arg as { id: string; like: boolean };
      await api(like ? "PUT" : "DELETE", `/me/tracks?ids=${id}`);
      likedCache = { id, value: like };
      break;
    }
    case "transfer":
      await api("PUT", "/me/player", { device_ids: [String(arg)], play: true });
      break;
  }
}
