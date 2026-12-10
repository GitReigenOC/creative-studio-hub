import { Music, Sparkles, Mic, Cloud, Captions } from "lucide-react";
import { Switch } from "@/components/ui/switch";

const ITEMS = [
  { icon: Music, name: "AI background music", desc: "Generate BGM from a text prompt" },
  { icon: Mic, name: "Voiceover", desc: "Turn a script into narration" },
  { icon: Captions, name: "Auto captions", desc: "Subtitles from your audio" },
  { icon: Sparkles, name: "AI effects", desc: "Suggest VFX for each scene" },
  { icon: Cloud, name: "Cloud saving", desc: "Keep projects between visits" },
];

export function Integrations({ enabled, onToggle }: { enabled: Set<string>; onToggle: (n: string) => void }) {
  return (
    <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {ITEMS.map(({ icon: Icon, name, desc }) => (
        <div key={name} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-md border bg-card p-4">
          <Icon className="h-5 w-5 text-accent" />
          <div className="min-w-0">
            <p className="font-medium">{name}</p>
            <p className="text-xs text-muted-foreground">{desc}</p>
          </div>
          <Switch checked={enabled.has(name)} onCheckedChange={() => onToggle(name)} aria-label={name} />
        </div>
      ))}
      <p className="text-xs text-muted-foreground sm:col-span-2 lg:col-span-3">Switched-on add-ons are marked for setup — they need to be connected before they do anything.</p>
    </section>
  );
}
