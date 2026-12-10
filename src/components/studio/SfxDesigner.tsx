import { useEffect, useRef, useState } from "react";
import { Play, GripVertical, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { cachedSfx, playBuffer, type SfxParams } from "./sfx";
import { MIME } from "./types";

const PRESETS: Record<string, Partial<SfxParams>> = {
  Laser: { pitch: 1200, decay: 0.3, sweep: -0.8, wave: "sawtooth", noise: false, echo: false },
  Coin: { pitch: 900, decay: 0.25, sweep: 0.6, wave: "square", noise: false, echo: false },
  Boom: { pitch: 200, decay: 1.2, noise: true, echo: true },
  Whoosh: { pitch: 600, decay: 0.8, noise: true, echo: false },
  Bass: { pitch: 60, decay: 0.9, sweep: -0.3, wave: "sine", noise: false },
  Riser: { pitch: 150, decay: 2, sweep: 2, wave: "sawtooth", noise: false, echo: true },
};
const WAVES: OscillatorType[] = ["sine", "square", "sawtooth", "triangle"];
const SLIDERS: [keyof SfxParams, string, number, number, number][] = [
  ["pitch", "Pitch (Hz)", 40, 2000, 1],
  ["decay", "Length (s)", 0.05, 2, 0.05],
  ["sweep", "Pitch slide", -0.95, 2, 0.05],
  ["volume", "Volume", 0, 1, 0.01],
];

export function SfxDesigner({ params, onChange, name, onName, target, onAddAtPlayhead }: {
  params: SfxParams; onChange: (p: SfxParams) => void; name: string; onName: (n: string) => void; target: string; onAddAtPlayhead: () => void;
}) {
  const [buf, setBuf] = useState<AudioBuffer | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => { let ok = true; void cachedSfx(params).then((b) => ok && setBuf(b)); return () => { ok = false; }; }, [params]);
  useEffect(() => {
    const c = canvas.current, g = c?.getContext("2d");
    if (!c || !g || !buf) return;
    const d = buf.getChannelData(0), step = Math.ceil(d.length / c.width);
    g.clearRect(0, 0, c.width, c.height);
    g.fillStyle = getComputedStyle(c).color;
    for (let x = 0; x < c.width; x += 3) {
      let m = 0;
      for (let i = 0; i < step * 3; i++) m = Math.max(m, Math.abs(d[x * step + i] ?? 0));
      const h = Math.max(1, m * c.height * 0.9);
      g.fillRect(x, (c.height - h) / 2, 2, h);
    }
  }, [buf]);

  return (
    <div className="grid gap-4 lg:grid-cols-[260px_minmax(0,1fr)_220px]">
      <div className="space-y-3 rounded-lg border bg-card p-4">
        {SLIDERS.map(([k, label, min, max, step]) => (
          <label key={k} className="block text-xs text-muted-foreground">
            <span className="flex justify-between">{label}<span className="font-mono text-foreground">{String(params[k])}</span></span>
            <input type="range" min={min} max={max} step={step} value={params[k] as number} onChange={(e) => onChange({ ...params, [k]: +e.target.value })} className="w-full accent-primary" />
          </label>
        ))}
      </div>
      <div className="flex flex-col rounded-lg border bg-card p-4">
        <div className="mb-2 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
          <p className="truncate text-sm">Editing: <span className="font-semibold text-accent">{target}</span></p>
          <input value={name} onChange={(e) => onName(e.target.value)} aria-label="Sound name" className="w-36 rounded border bg-background px-2 py-1 text-xs" />
        </div>
        <canvas ref={canvas} width={900} height={140} className="h-36 w-full rounded bg-panel text-clip-sfx" />
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button size="sm" onClick={() => buf && playBuffer(buf)}><Play /> Play</Button>
          <div draggable onDragStart={(e) => e.dataTransfer.setData(MIME.sfx, JSON.stringify({ kind: "sfx", label: name, sfx: params, length: buf?.duration ?? params.decay }))}
            className="flex cursor-grab items-center gap-1.5 rounded-md bg-clip-sfx px-3 py-1.5 text-xs font-medium text-primary-foreground" title="Drag onto an SFX track">
            <GripVertical className="h-3.5 w-3.5" /> {name} — drag to SFX track
          </div>
          <Button size="sm" variant="outline" onClick={onAddAtPlayhead}><Plus /> At playhead</Button>
        </div>
      </div>
      <div className="space-y-3 rounded-lg border bg-card p-4">
        <div className="flex flex-wrap gap-1.5">
          {Object.entries(PRESETS).map(([n, v]) => (
            <Button key={n} variant="secondary" size="sm" className="h-7 text-xs" onClick={() => { onChange({ ...params, ...v }); onName(n); }}>{n}</Button>
          ))}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {WAVES.map((w) => <Button key={w} size="sm" className="h-7 text-xs" variant={params.wave === w ? "default" : "outline"} onClick={() => onChange({ ...params, wave: w })}>{w}</Button>)}
        </div>
        <label className="flex items-center justify-between text-sm">Noise <Switch checked={params.noise} onCheckedChange={(v) => onChange({ ...params, noise: v })} /></label>
        <label className="flex items-center justify-between text-sm">Echo <Switch checked={params.echo} onCheckedChange={(v) => onChange({ ...params, echo: v })} /></label>
      </div>
    </div>
  );
}
