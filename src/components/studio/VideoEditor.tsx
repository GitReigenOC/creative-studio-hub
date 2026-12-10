import { useRef, useState } from "react";
import { Upload, Plus, Play, Pause } from "lucide-react";
import { Button } from "@/components/ui/button";

export type Clip = { id: string; label: string; start: number; length: number };
export type Track = { id: string; name: string; clips: Clip[] };

const FLOW = [
  ["Feature / Object", "Filters"],
  ["Extras", "Extensions"],
];

export function VideoEditor({ tracks, onAddTrack }: { tracks: Track[]; onAddTrack: () => void }) {
  const [src, setSrc] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [dur, setDur] = useState(30);
  const raw = useRef<HTMLVideoElement>(null);
  const prev = useRef<HTMLVideoElement>(null);
  const [fx, setFx] = useState({ brightness: 100, contrast: 100, saturate: 100 });

  const toggle = () => {
    const vids = [raw.current, prev.current];
    if (playing) vids.forEach((v) => v?.pause());
    else vids.forEach((v) => void v?.play());
    setPlaying(!playing);
  };
  const seek = (t: number) => {
    [raw.current, prev.current].forEach((v) => v && (v.currentTime = t));
    setTime(t);
  };

  return (
    <section className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        {(["Source", "Preview"] as const).map((label) => (
          <div key={label} className="relative aspect-video overflow-hidden rounded-md border bg-muted">
            <span className="absolute left-2 top-2 z-10 rounded bg-background/80 px-2 py-0.5 text-xs">{label}</span>
            {src ? (
              <video
                ref={label === "Source" ? raw : prev}
                src={src}
                muted={label === "Source"}
                className="h-full w-full object-contain"
                style={label === "Preview" ? { filter: `brightness(${fx.brightness}%) contrast(${fx.contrast}%) saturate(${fx.saturate}%)` } : undefined}
                onLoadedMetadata={(e) => setDur(e.currentTarget.duration || 30)}
                onTimeUpdate={label === "Preview" ? (e) => setTime(e.currentTarget.currentTime) : undefined}
              />
            ) : label === "Source" ? (
              <label className="flex h-full cursor-pointer flex-col items-center justify-center gap-2 text-muted-foreground hover:text-foreground">
                <Upload className="h-6 w-6" /> Upload a video
                <input type="file" accept="video/*" className="hidden" onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) setSrc(URL.createObjectURL(f));
                }} />
              </label>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-muted-foreground">Your edited result shows here</div>
            )}
          </div>
        ))}
      </div>

      <div className="flex items-center gap-3">
        <Button size="icon" onClick={toggle} disabled={!src} aria-label={playing ? "Pause" : "Play"}>
          {playing ? <Pause /> : <Play />}
        </Button>
        <input type="range" min={0} max={dur} step={0.1} value={time} onChange={(e) => seek(+e.target.value)} className="flex-1 accent-primary" aria-label="Timeline" />
        <span className="w-20 text-right font-mono text-xs text-muted-foreground">{time.toFixed(1)}s / {dur.toFixed(0)}s</span>
      </div>

      <div className="space-y-1.5">
        {tracks.map((t) => (
          <div key={t.id} className="grid grid-cols-[110px_minmax(0,1fr)] items-center gap-2">
            <span className="truncate text-xs font-medium uppercase tracking-wide text-muted-foreground">{t.name}</span>
            <div className="relative h-8 rounded border bg-card">
              {t.clips.map((c) => (
                <div key={c.id} title={c.label}
                  className="absolute top-1 bottom-1 truncate rounded bg-primary/70 px-1.5 text-[10px] leading-6 text-primary-foreground"
                  style={{ left: `${(c.start / dur) * 100}%`, width: `${Math.max(2, (c.length / dur) * 100)}%` }}>
                  {c.label}
                </div>
              ))}
              <div className="absolute top-0 bottom-0 w-px bg-accent" style={{ left: `${(time / dur) * 100}%` }} />
            </div>
          </div>
        ))}
        <Button variant="outline" size="sm" onClick={onAddTrack}><Plus /> Add layer</Button>
      </div>

      <div className="rounded-md border bg-card p-4">
        <h3 className="mb-3 text-xs font-semibold uppercase tracking-widest text-muted-foreground">Flow diagram</h3>
        <div className="flex flex-wrap items-center gap-4">
          <div className="space-y-3">
            {FLOW.map((row) => (
              <div key={row[0]} className="flex items-center gap-2">
                {row.map((n, i) => (
                  <div key={n} className="flex items-center gap-2">
                    {i > 0 && <span className="text-accent">→</span>}
                    <div className="rounded border bg-secondary px-3 py-1.5 text-sm">{n}</div>
                  </div>
                ))}
              </div>
            ))}
          </div>
          <span className="text-accent">→</span>
          <div className="rounded border-2 border-accent px-4 py-2 font-semibold">Result</div>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {(Object.keys(fx) as (keyof typeof fx)[]).map((k) => (
            <label key={k} className="text-xs capitalize text-muted-foreground">
              {k} filter: {fx[k]}%
              <input type="range" min={0} max={200} value={fx[k]} onChange={(e) => setFx({ ...fx, [k]: +e.target.value })} className="w-full accent-primary" />
            </label>
          ))}
        </div>
      </div>
    </section>
  );
}
