import { contextBridge, ipcRenderer } from "electron";
import type {
  Cmd,
  Device,
  PlayerState,
  Result,
  Settings,
} from "../shared/types";

const api = {
  getSettings: (): Promise<Settings> => ipcRenderer.invoke("settings:get"),
  setSettings: (patch: Partial<Settings>): Promise<Settings> =>
    ipcRenderer.invoke("settings:set", patch),
  onSettings: (cb: (s: Settings) => void): (() => void) => {
    const h = (_e: unknown, s: Settings): void => cb(s);
    ipcRenderer.on("settings:changed", h);
    return () => ipcRenderer.removeListener("settings:changed", h);
  },
  isLoggedIn: (): Promise<boolean> => ipcRenderer.invoke("auth:status"),
  login: (clientId: string): Promise<Result> =>
    ipcRenderer.invoke("auth:login", clientId),
  logout: (): Promise<void> => ipcRenderer.invoke("auth:logout"),
  getState: (): Promise<Result<PlayerState | null>> =>
    ipcRenderer.invoke("sp:state"),
  cmd: (cmd: Cmd, arg?: unknown): Promise<Result> =>
    ipcRenderer.invoke("sp:cmd", cmd, arg),
  getDevices: (): Promise<Result<Device[]>> => ipcRenderer.invoke("sp:devices"),
  minimize: (): Promise<void> => ipcRenderer.invoke("win:minimize"),
  close: (): Promise<void> => ipcRenderer.invoke("win:close"),
};

contextBridge.exposeInMainWorld("api", api);

export type Api = typeof api;
