import { ChevronUp, Pin, Settings as Cog, X } from "lucide-react";
import type { Settings } from "@shared/types";
import { IconBtn, SpotifyLogo } from "./icons";

interface Props {
  settings: Settings;
  patch: (p: Partial<Settings>) => void;
  openSettings?: () => void;
  title?: string;
}

export function Header({
  settings,
  patch,
  openSettings,
  title = "Spotify",
}: Props) {
  return (
    <div className="drag flex items-center justify-between">
      <div className="flex items-center gap-2.5">
        <SpotifyLogo size={26} />
        <span className="text-[18px] font-semibold tracking-tight">
          {title}
        </span>
      </div>
      <div className="flex items-center gap-0.5">
        <IconBtn
          title="Manter no topo"
          active={settings.alwaysOnTop}
          onClick={() => patch({ alwaysOnTop: !settings.alwaysOnTop })}
        >
          <Pin
            size={17}
            fill={settings.alwaysOnTop ? "currentColor" : "none"}
          />
        </IconBtn>
        {openSettings && (
          <>
            <IconBtn
              title="Modo compacto"
              onClick={() => patch({ compact: true })}
            >
              <ChevronUp size={19} />
            </IconBtn>
            <IconBtn title="Definições" onClick={openSettings}>
              <Cog size={17} />
            </IconBtn>
          </>
        )}
        <IconBtn title="Fechar" onClick={() => window.api.close()}>
          <X size={19} />
        </IconBtn>
      </div>
    </div>
  );
}
