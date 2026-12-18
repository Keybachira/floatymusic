import { useCallback, useEffect, useState } from "react";
import type { Settings } from "@shared/types";
import { usePlayer } from "./hooks/usePlayer";
import { useAccent } from "./hooks/useAccent";
import { Compact } from "./components/Compact";
import { Expanded } from "./components/Expanded";
import { Login } from "./components/Login";
import { SettingsView } from "./components/SettingsView";

export default function App() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [auth, setAuth] = useState<boolean | null>(null);
  const [view, setView] = useState<"player" | "settings">("player");

  const patch = useCallback(
    async (p: Partial<Settings>) =>
      setSettings(await window.api.setSettings(p)),
    [],
  );
  const onLoggedOut = useCallback(() => setAuth(false), []);

  useEffect(() => {
    window.api.getSettings().then(setSettings);
    window.api.isLoggedIn().then(setAuth);
    return window.api.onSettings(setSettings);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = settings?.theme ?? "cyber";
  }, [settings?.theme]);

  const player = usePlayer(auth === true, onLoggedOut);
  useAccent(
    player.state?.track?.cover,
    !!settings?.dynamicAccent && auth === true,
  );

  // Login e definições precisam do tamanho expandido
  useEffect(() => {
    if (auth === false && settings?.compact) patch({ compact: false });
  }, [auth, settings?.compact, patch]);

  if (!settings || auth === null) return <div className="h-full p-2" />;

  const logout = async () => {
    await window.api.logout();
    setAuth(false);
    setView("player");
  };

  return (
    <div className="h-full p-2">
      {!auth ? (
        <Login settings={settings} patch={patch} onDone={() => setAuth(true)} />
      ) : view === "settings" ? (
        <SettingsView
          settings={settings}
          patch={patch}
          back={() => setView("player")}
          logout={logout}
        />
      ) : settings.compact ? (
        <Compact p={player} settings={settings} patch={patch} />
      ) : (
        <Expanded
          p={player}
          settings={settings}
          patch={patch}
          openSettings={() => setView("settings")}
        />
      )}
    </div>
  );
}
