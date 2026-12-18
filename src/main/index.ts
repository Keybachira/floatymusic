import { app, BrowserWindow, ipcMain, screen, shell } from "electron";
import { join } from "node:path";
import { getPos, getSettings, patchSettings, setPos } from "./services/store";
import * as sp from "./services/spotify";
import type { Cmd, Result, Settings } from "../shared/types";

// Tamanho base (inclui 8px de margem para o brilho). A escala multiplica tudo.
const BASE = { compact: { w: 380, h: 84 }, expanded: { w: 440, h: 336 } };
let win: BrowserWindow | null = null;

const msg = (e: unknown): string =>
  e instanceof Error ? e.message : String(e);

function targetSize(s: Settings): { width: number; height: number } {
  const b = s.compact ? BASE.compact : BASE.expanded;
  return {
    width: Math.round(b.w * s.scale),
    height: Math.round(b.h * s.scale),
  };
}

// Redimensiona mantendo o widget ancorado ao lado mais próximo do ecrã e dentro da área útil
function applyLayout(): void {
  if (!win) return;
  const s = getSettings();
  const { width, height } = targetSize(s);
  win.webContents.setZoomFactor(s.scale);
  const cur = win.getBounds();
  const wa = screen.getDisplayMatching(cur).workArea;
  let y = cur.y;
  if (cur.y + cur.height / 2 > wa.y + wa.height / 2)
    y = cur.y + cur.height - height;
  const x = Math.min(Math.max(cur.x, wa.x), wa.x + wa.width - width);
  y = Math.min(Math.max(y, wa.y), wa.y + wa.height - height);
  win.setBounds({ x, y, width, height });
}

function createWindow(): void {
  const s = getSettings();
  const { width, height } = targetSize(s);
  const wa = screen.getPrimaryDisplay().workArea;
  const pos = getPos() ?? {
    x: wa.x + wa.width - width - 24,
    y: wa.y + wa.height - height - 24,
  };

  win = new BrowserWindow({
    width,
    height,
    x: pos.x,
    y: pos.y,
    frame: false,
    transparent: true,
    resizable: false, // janelas transparentes no Windows não redimensionam; usamos a escala
    maximizable: false,
    fullscreenable: false,
    hasShadow: false,
    show: false,
    title: "FloatyMusic",
    backgroundColor: "#00000000",
    alwaysOnTop: s.alwaysOnTop,
    webPreferences: {
      preload: join(__dirname, "../preload/index.js"),
      sandbox: false,
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (s.alwaysOnTop) win.setAlwaysOnTop(true, "screen-saver");

  win.webContents.on("did-finish-load", () =>
    win?.webContents.setZoomFactor(getSettings().scale),
  );
  win.once("ready-to-show", () => win?.show());
  win.on("moved", () => {
    if (!win) return;
    const [x, y] = win.getPosition();
    setPos({ x, y });
  });
  win.on("closed", () => (win = null));

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith("https://")) shell.openExternal(url);
    return { action: "deny" };
  });

  if (!app.isPackaged && process.env["ELECTRON_RENDERER_URL"]) {
    win.loadURL(process.env["ELECTRON_RENDERER_URL"]);
  } else {
    win.loadFile(join(__dirname, "../renderer/index.html"));
  }
}

/* ---------------------------------- IPC ---------------------------------- */

ipcMain.handle("settings:get", () => getSettings());

ipcMain.handle("settings:set", (_e, patch: Partial<Settings>) => {
  const next = patchSettings(patch);
  if (patch.alwaysOnTop !== undefined)
    win?.setAlwaysOnTop(next.alwaysOnTop, "screen-saver");
  if (patch.launchAtLogin !== undefined)
    app.setLoginItemSettings({ openAtLogin: next.launchAtLogin });
  if (patch.compact !== undefined || patch.scale !== undefined) applyLayout();
  win?.webContents.send("settings:changed", next);
  return next;
});

ipcMain.handle("auth:status", () => sp.isLoggedIn());

ipcMain.handle("auth:login", async (_e, clientId: string): Promise<Result> => {
  try {
    patchSettings({ clientId: String(clientId ?? "").trim() });
    await sp.login();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: msg(e) };
  }
});

ipcMain.handle("auth:logout", () => sp.logout());

ipcMain.handle(
  "sp:state",
  async (): Promise<Result<Awaited<ReturnType<typeof sp.getState>>>> => {
    try {
      return { ok: true, data: await sp.getState() };
    } catch (e) {
      return { ok: false, error: msg(e), loggedOut: e instanceof sp.AuthError };
    }
  },
);

ipcMain.handle(
  "sp:cmd",
  async (_e, cmd: Cmd, arg?: unknown): Promise<Result> => {
    try {
      await sp.run(cmd, arg);
      return { ok: true };
    } catch (e) {
      return { ok: false, error: msg(e), loggedOut: e instanceof sp.AuthError };
    }
  },
);

ipcMain.handle(
  "sp:devices",
  async (): Promise<Result<Awaited<ReturnType<typeof sp.getDevices>>>> => {
    try {
      return { ok: true, data: await sp.getDevices() };
    } catch (e) {
      return { ok: false, error: msg(e) };
    }
  },
);

ipcMain.handle("win:close", () => app.quit());
ipcMain.handle("win:minimize", () => win?.minimize());

/* ------------------------------- Ciclo de vida ------------------------------- */

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (!win) return;
    if (win.isMinimized()) win.restore();
    win.show();
    win.focus();
  });
  app.whenReady().then(() => {
    app.setAppUserModelId("com.floatymusic.app");
    createWindow();
    app.on("activate", () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });
  app.on("window-all-closed", () => app.quit());
}
