import { useState } from "react";
import { GripVertical, X, Film, MonitorPlay, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { EFFECTS, makeEffect } from "./effects";
import { MIME, uid, type Effect, type EffectKind } from "./types";

const GROUPS = ["Objects", "Filters", "Effects"] as const;

export function FlowDiagram({ effects, onChange, target, onAddAtPlayhead }: {
  effects: Effect[]; onChange: (e: Effect[]) => void; target: string; onAddAtPlayhead: () => void;
}) {
  const [over, setOver] = useState<number | null>(null);
  const kinds = Object.keys(EFFECTS) as EffectKind[];

  const insert = (e: React.DragEvent, at: number) => {
    e.preventDefault(); e.stopPropagation(); setOver(null);
    const kind = e.dataTransfer.getData(MIME.effect) as EffectKind;
    const from = e.dataTransfer.getData(MIME.node);
    const next = [...effects];
    if (kind && kind in EFFECTS) next.splice(at, 0, makeEffect(kind, uid()));
    else if (from !== "") {
      const i = Number(from);
      const [moved] = next.splice(i, 1);
      if (moved) next.splice(i < at ? at - 1 : at, 0, moved);
    } else return;
    onChange(next);
  };
  const accepts = (e: React.DragEvent) => e.dataTransfer.types.includes(MIME.effect) || e.dataTransfer.types.includes(MIME.node);
  const update = (id: string, patch: Partial<Effect>) => onChange(effects.map((x) => (x.id === id ? { ...x, ...patch } : x)));

  const Slot = ({ at }: { at: number }) => (
    <div onDragOver={(e) => { if (accepts(e)) { e.preventDefault(); setOver(at); } }} onDragLeave={() => setOver(null)} onDrop={(e) => insert(e, at)}
      className={cn("h-2 rounded transition-all", over === at && "h-10 border-2 border-dashed border-accent bg-accent/10")} />
  );

  return (
    <div className="grid gap-4 lg:grid-cols-[220px_minmax(0,1fr)]">
      <aside className="space-y-4 rounded-lg border bg-card p-3">
        {GROUPS.map((g) => (
          <div key={g}>
            <h4 className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">{g}</h4>
            <div className="flex flex-wrap gap-1.5">
              {kinds.filter((k) => EFFECTS[k].group === g).map((k) => (
                <button key={k} draggable onDragStart={(e) => e.dataTransfer.setData(MIME.effect, k)}
                  onClick={() => onChange([...effects, makeEffect(k, uid())])}
                  className="cursor-grab rounded-md border bg-secondary px-2 py-1 text-xs hover:border-primary">{EFFECTS[k].label}</button>
              ))}
            </div>
          </div>
        ))}
        <p className="text-[11px] text-muted-foreground">Drag a node into the chain, or click to add it at the end.</p>
      </aside>

      <div className="rounded-lg border bg-card p-4">
        <div className="mb-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          <p className="truncate text-sm">Editing: <span className="font-semibold text-accent">{target}</span></p>
          <div className="flex gap-2">
            <div draggable onDragStart={(e) => e.dataTransfer.setData(MIME.vfx, JSON.stringify({ kind: "vfx", label: effects[0] ? EFFECTS[effects[0].kind].label : "VFX", effects }))}
              className="flex cursor-grab items-center gap-1.5 rounded-md bg-clip-vfx px-3 py-1.5 text-xs font-medium text-primary-foreground" title="Drag onto a VFX track">
              <GripVertical className="h-3.5 w-3.5" /> Drag to VFX track
            </div>
            <Button size="sm" variant="outline" onClick={onAddAtPlayhead}><Plus /> At playhead</Button>
          </div>
        </div>

        <div className="flex items-stretch gap-3">
          <div className="flex w-24 shrink-0 flex-col items-center justify-center gap-1 rounded-md border bg-clip-video/20 text-xs"><Film className="h-4 w-4" /> Source</div>
          <div className="min-w-0 flex-1 rounded-md border border-dashed p-2" onDragOver={(e) => { if (accepts(e)) e.preventDefault(); }} onDrop={(e) => insert(e, effects.length)}>
            <Slot at={0} />
            {effects.length === 0 && <p className="py-6 text-center text-xs text-muted-foreground">Drop objects, filters and effects here — they stack top to bottom</p>}
            {effects.map((fx, i) => {
              const d = EFFECTS[fx.kind];
              return (
                <div key={fx.id}>
                  <div draggable onDragStart={(e) => e.dataTransfer.setData(MIME.node, String(i))}
                    className="grid grid-cols-[auto_120px_minmax(0,1fr)_auto] items-center gap-3 rounded-md border bg-secondary px-2 py-2">
                    <GripVertical className="h-4 w-4 cursor-grab text-muted-foreground" />
                    <span className="truncate text-xs font-semibold"><span className="mr-1.5 font-mono text-muted-foreground">{i + 1}</span>{d.label}</span>
                    <div className="flex min-w-0 items-center gap-2">
                      {fx.kind === "text" && <input value={fx.text ?? ""} onChange={(e) => update(fx.id, { text: e.target.value })} aria-label="Text" className="w-32 rounded border bg-background px-2 py-0.5 text-xs" />}
                      {d.color && <input type="color" value={fx.color ?? d.color} onChange={(e) => update(fx.id, { color: e.target.value })} aria-label={`${d.label} color`} className="h-6 w-8 shrink-0 rounded bg-transparent" />}
                      <input type="range" min={d.min} max={d.max} step={d.max <= 10 ? 0.1 : 1} value={fx.amount} onChange={(e) => update(fx.id, { amount: +e.target.value })} aria-label={`${d.label} amount`} className="min-w-0 flex-1 accent-primary" />
                      <span className="w-12 text-right font-mono text-[11px] text-muted-foreground">{fx.amount}{d.unit}</span>
                    </div>
                    <button onClick={() => onChange(effects.filter((x) => x.id !== fx.id))} aria-label={`Remove ${d.label}`} className="rounded p-1 text-muted-foreground hover:text-destructive"><X className="h-3.5 w-3.5" /></button>
                  </div>
                  <Slot at={i + 1} />
                </div>
              );
            })}
          </div>
          <div className="flex w-24 shrink-0 flex-col items-center justify-center gap-1 rounded-md border-2 border-accent text-xs font-semibold"><MonitorPlay className="h-4 w-4" /> Result</div>
        </div>
      </div>
    </div>
  );
}
