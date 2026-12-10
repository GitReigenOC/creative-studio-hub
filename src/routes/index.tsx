import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Clapperboard, AudioWaveform, Puzzle } from "lucide-react";
import { VideoEditor, type Track } from "@/components/studio/VideoEditor";
import { SfxDesigner } from "@/components/studio/SfxDesigner";
import { Integrations } from "@/components/studio/Integrations";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Studio — Video & SFX Editor" },
      { name: "description", content: "Edit video, design sound effects and add integrations in one page." },
      { property: "og:title", content: "Studio — Video & SFX Editor" },
      { property: "og:description", content: "Edit video, design sound effects and add integrations in one page." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const INITIAL: Track[] = ["Timeline", "Secondary", "Layers", "VFX", "SFX", "BGM"].map((n) => ({ id: n, name: n, clips: [] }));

function Index() {
  const [tracks, setTracks] = useState(INITIAL);
  const [enabled, setEnabled] = useState<Set<string>>(new Set());

  const addSfx = (label: string, length: number) =>
    setTracks((ts) => ts.map((t) => t.id !== "SFX" ? t : {
      ...t,
      clips: [...t.clips, { id: crypto.randomUUID(), label, start: t.clips.reduce((e, c) => Math.max(e, c.start + c.length), 0), length: Math.max(1, length) }],
    }));

  const sections = [
    { id: "edit", icon: Clapperboard, title: "Editing section", body: <VideoEditor tracks={tracks} onAddTrack={() => setTracks((t) => [...t, { id: crypto.randomUUID(), name: `Layer ${t.length + 1}`, clips: [] }])} /> },
    { id: "sfx", icon: AudioWaveform, title: "SFX design", body: <SfxDesigner onSend={addSfx} /> },
    { id: "integrations", icon: Puzzle, title: "Integrations", body: <Integrations enabled={enabled} onToggle={(n) => setEnabled((s) => { const x = new Set(s); if (x.has(n)) x.delete(n); else x.add(n); return x; })} /> },
  ];

  return (
    <div className="min-h-screen font-sans">
      <header className="sticky top-0 z-20 border-b bg-background/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <h1 className="font-display text-xl tracking-wider text-primary">STUDIO</h1>
          <nav className="flex gap-4 text-sm text-muted-foreground">
            {sections.map((s) => <a key={s.id} href={`#${s.id}`} className="hover:text-foreground">{s.title}</a>)}
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl space-y-12 px-4 py-8">
        {sections.map(({ id, icon: Icon, title, body }) => (
          <div key={id} id={id} className="scroll-mt-20">
            <h2 className="mb-4 flex items-center gap-2 font-display text-2xl uppercase tracking-wide">
              <Icon className="h-6 w-6 text-accent" /> {title}
            </h2>
            {body}
          </div>
        ))}
      </main>
    </div>
  );
}
