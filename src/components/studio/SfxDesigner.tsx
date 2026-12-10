import { useEffect, useRef, useState } from "react";
import { Play, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { renderSfx, playBuffer, type SfxParams } from "./sfx";

const PRESETS: Record<string, Partial<SfxParams>> = {
  Laser: { pitch: 1200, decay: 0.3, sweep: -0.8, wave: "sawtooth", noise: false },
  Coin: { pitch: 900, decay: 0.25, sweep: 0.6, wave: "square", noise: false },
  Boom: { pitch: 200, decay: 1.2, noise: true, echo: true },
  Whoosh: { pitch: 600, decay: 0.8, noise: true, echo: false },
  Bass: { pitch: 60, decay: 0.9, sweep: -0.3, wave: "sine", noise: false },
};
const WAVES: OscillatorType[] = ["sine", "square", "sawtooth", "triangle"];

export function SfxDesigner({ onSend }: { onSend: (name: string, length: number) => void }) {
  const [p, setP] = useState<SfxParams>({ pitch: 440, decay: 0.5, sweep: 0, volume: 0.7, wave: "square", noise: false, echo: false });
  const [name, setName] = useState("My sound");
  const [buf, setBuf] = useState<AudioBuffer | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let live = true;
    void renderSfx(p).then((b) => live && setBuf(b));
    return () => { live = false; };
  }, [p]);

  useEffect(() => {
    const c = canvas.current;
    if (!c || !buf) return;
    const g = c.getContext("2d");
    if (!g) return;
    const d = buf.getChannelData(0);
    g.clearRect(0, 0, c.width, c.height);
    g.strokeStyle = getComputedStyle(c).color;
    g.beginPath();
    const step = Math.ceil(d.length / c.width);
    for (let x = 0; x < c.width; x++) {
      let m = 0;
      for (let i = 0; i < step; i++) m = Math.max(m, Math.abs(d[x * step + i] ?? 0));
      g.moveTo(x, c.height / 2 - m * c.height / 2);
      g.lineTo(x, c.height / 2 + m * c.height / 2);
    }
    g.stroke();
  }, [buf]);

  const sliders: [keyof SfxParams, string, number, number, number][] = [
    ["pitch", "Pitch (Hz)", 40, 2000, 1],
    ["decay", "Length (s)", 0.05, 2, 0.05],
    ["sweep", "Pitch slide", -0.95, 2, 0.05],
    ["volume", "Volume", 0, 1, 0.01],
  ];

  return (
    <section className="space-y-4">
      <div className="grid gap-4 md:grid-cols-3">
        <div className="space-y-3 rounded-md border bg-card p-4">
          {sliders.map(([k, label, min, max, step]) => (
            <label key={k} className="block text-xs text-muted-foreground">
              {label}: <span className="font-mono text-foreground">{String(p[k])}</span>
              <input type="range" min={min} max={max} step={step} value={p[k] as number}
                onChange={(e) => setP({ ...p, [k]: +e.target.value })} className="w-full accent-primary" />
            </label>
          ))}
        </div>
        <div className="rounded-md border bg-card p-4">
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-widest text-muted-foreground">Presets</h3>
          <div className="flex flex-wrap gap-2">
            {Object.entries(PRESETS).map(([n, v]) => (
              <Button key={n} variant="secondary" size="sm" onClick={() => { setP({ ...p, ...v }); setName(n); }}>{n}</Button>
            ))}
          </div>
          <h3 className="mb-2 mt-4 text-xs font-semibold uppercase tracking-widest text-muted-foreground">Wave</h3>
          <div className="flex flex-wrap gap-2">
            {WAVES.map((w) => (
              <Button key={w} size="sm" variant={p.wave === w ? "default" : "outline"} onClick={() => setP({ ...p, wave: w })}>{w}</Button>
            ))}
          </div>
        </div>
        <div className="space-y-4 rounded-md border bg-card p-4">
          <label className="flex items-center justify-between text-sm">Noise <Switch checked={p.noise} onCheckedChange={(v) => setP({ ...p, noise: v })} /></label>
          <label className="flex items-center justify-between text-sm">Echo <Switch checked={p.echo} onCheckedChange={(v) => setP({ ...p, echo: v })} /></label>
          <input value={name} onChange={(e) => setName(e.target.value)} aria-label="Sound name" className="w-full rounded border bg-background px-2 py-1.5 text-sm" />
        </div>
      </div>
      <div className="rounded-md border bg-card p-4">
        <canvas ref={canvas} width={1000} height={160} className="h-40 w-full text-accent" />
        <div className="mt-3 flex gap-2">
          <Button onClick={() => buf && playBuffer(buf)}><Play /> Play sound</Button>
          <Button variant="outline" onClick={() => buf && onSend(name, buf.duration)}><Send /> Add to SFX track</Button>
        </div>
      </div>
    </section>
  );
}
