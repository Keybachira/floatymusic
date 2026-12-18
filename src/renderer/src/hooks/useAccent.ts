import { useEffect } from "react";

// Extrai a cor mais "viva" da capa e usa-a como cor de destaque do widget
export function useAccent(
  url: string | null | undefined,
  enabled: boolean,
): void {
  useEffect(() => {
    const root = document.documentElement;
    const reset = (): void => {
      root.style.removeProperty("--accent");
      root.style.removeProperty("--glow");
    };
    if (!enabled || !url) {
      reset();
      return;
    }
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (cancelled) return;
      try {
        const size = 24;
        const c = document.createElement("canvas");
        c.width = c.height = size;
        const ctx = c.getContext("2d", { willReadFrequently: true });
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, size, size);
        const d = ctx.getImageData(0, 0, size, size).data;
        let best = [192, 132, 252];
        let top = -1;
        for (let i = 0; i < d.length; i += 4) {
          const [r, g, b] = [d[i], d[i + 1], d[i + 2]];
          const max = Math.max(r, g, b);
          const min = Math.min(r, g, b);
          const sat = max === 0 ? 0 : (max - min) / max;
          const score = sat * (1 - Math.abs(max / 255 - 0.7));
          if (score > top) {
            top = score;
            best = [r, g, b];
          }
        }
        const lift = Math.max(...best) < 180 ? 180 / Math.max(...best, 1) : 1;
        const [r, g, b] = best.map((v) => Math.min(255, Math.round(v * lift)));
        root.style.setProperty("--accent", `rgb(${r}, ${g}, ${b})`);
        root.style.setProperty("--glow", `rgba(${r}, ${g}, ${b}, 0.38)`);
      } catch {
        reset(); // canvas "tainted" ou imagem indisponível: mantém o tema
      }
    };
    img.onerror = reset;
    img.src = url;
    return () => {
      cancelled = true;
    };
  }, [url, enabled]);
}
