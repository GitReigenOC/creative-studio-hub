import type { Clip, Effect } from "./types";
import { cssFilter } from "./effects";
import { useMediaSync } from "./media";

const GRAIN = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence baseFrequency='0.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`;

export function Monitor({ label, clips, mainTrackId, time, playing, effects, muted }: {
  label: string; clips: Clip[]; mainTrackId: string | undefined; time: number; playing: boolean; effects: Effect[]; muted: boolean;
}) {
  const bind = useMediaSync(clips, time, playing);
  const anyActive = clips.some((c) => time >= c.start && time < c.start + c.length);
  return (
    <div className="relative aspect-video overflow-hidden rounded-lg border bg-panel">
      <div className="absolute inset-0" style={{ filter: cssFilter(effects) || undefined }}>
        {clips.map((c) => {
          const active = time >= c.start && time < c.start + c.length;
          const pip = c.trackId !== mainTrackId;
          return (
            <video key={c.id} ref={bind(c.id)} src={c.src} muted={muted} playsInline
              className={pip ? "absolute bottom-3 right-3 w-1/3 rounded border-2 border-foreground/70 shadow-lg" : "absolute inset-0 h-full w-full object-contain"}
              style={{ visibility: active ? "visible" : "hidden", zIndex: pip ? 2 : 1 }} />
          );
        })}
      </div>
      {effects.map((e) => {
        const a = e.amount / 100;
        switch (e.kind) {
          case "tint": return <div key={e.id} className="pointer-events-none absolute inset-0 mix-blend-color" style={{ backgroundColor: e.color, opacity: a }} />;
          case "vignette": return <div key={e.id} className="pointer-events-none absolute inset-0" style={{ background: `radial-gradient(ellipse at center, transparent 45%, rgba(0,0,0,${a}) 100%)` }} />;
          case "grain": return <div key={e.id} className="pointer-events-none absolute inset-0 mix-blend-overlay" style={{ backgroundImage: GRAIN, opacity: a }} />;
          case "letterbox": return (
            <div key={e.id} className="pointer-events-none absolute inset-0">
              <div className="absolute inset-x-0 top-0 bg-panel" style={{ height: `${e.amount}%` }} />
              <div className="absolute inset-x-0 bottom-0 bg-panel" style={{ height: `${e.amount}%` }} />
            </div>
          );
          case "text": return (
            <div key={e.id} className="pointer-events-none absolute inset-0 flex items-center justify-center px-4 text-center font-display drop-shadow-lg" style={{ fontSize: `${e.amount * 0.5}px`, color: e.color }}>{e.text}</div>
          );
          default: return null;
        }
      })}
      {!anyActive && <div className="absolute inset-0 flex items-center justify-center text-sm text-muted-foreground">{clips.length ? "No clip at playhead" : "Add a video to the Timeline track"}</div>}
      <span className="absolute left-2 top-2 rounded bg-background/80 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-widest">{label}</span>
    </div>
  );
}
