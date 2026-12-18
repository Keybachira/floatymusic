import { useRef, useState, type PointerEvent } from "react";

interface Props {
  value: number; // 0..1
  onCommit: (v: number) => void;
  onChange?: (v: number) => void;
  disabled?: boolean;
  label?: string;
}

export function Slider({ value, onCommit, onChange, disabled, label }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<number | null>(null);

  const calc = (e: PointerEvent): number => {
    const r = ref.current!.getBoundingClientRect();
    return Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
  };

  const v = drag ?? Math.min(1, Math.max(0, value));

  return (
    <div
      ref={ref}
      role="slider"
      aria-label={label}
      aria-valuenow={Math.round(v * 100)}
      aria-valuemin={0}
      aria-valuemax={100}
      className={`group no-drag relative flex h-4 w-full items-center ${disabled ? "pointer-events-none opacity-40" : "cursor-pointer"}`}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        const n = calc(e);
        setDrag(n);
        onChange?.(n);
      }}
      onPointerMove={(e) => {
        if (drag === null) return;
        const n = calc(e);
        setDrag(n);
        onChange?.(n);
      }}
      onPointerUp={(e) => {
        if (drag === null) return;
        onCommit(calc(e));
        setDrag(null);
      }}
    >
      <div
        className="h-1 w-full rounded-full"
        style={{ background: "var(--track)" }}
      >
        <div
          className="h-full rounded-full"
          style={{
            width: `${v * 100}%`,
            background: "var(--accent)",
            boxShadow: "0 0 8px var(--glow)",
          }}
        />
      </div>
      <div
        className="absolute h-3.5 w-3.5 -translate-x-1/2 rounded-full transition-transform group-hover:scale-110"
        style={{
          left: `${v * 100}%`,
          background: "#fff",
          boxShadow: "0 0 0 2px var(--accent), 0 0 10px var(--glow)",
        }}
      />
    </div>
  );
}
