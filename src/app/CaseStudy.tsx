"use client";

// The one layout every case study uses: title and summary, the facts, a big
// picture, then sections. What goes in them is in caseStudies.tsx.
//
// Anything written as a blank() there is a space still to be filled in. Blanks
// are hidden from visitors; add ?draft to a project's address to see them.
import { useSyncExternalStore } from "react";
import Image from "next/image";

export type Photo = { src: string; w: number; h: number; alt: string; caption?: string; video?: boolean; poster?: string };

export type Block =
  | { kind: "text"; paras: React.ReactNode[] }
  | { kind: "cards"; cards: { title: string; text: string }[] }
  | { kind: "question"; text: string }
  | { kind: "photos"; items: Photo[] }
  | { kind: "custom"; node: React.ReactNode }
  | { kind: "blank"; what: "text" | "photo" | "cards" | "question"; prompt: string };

export type Section = { id: string; label: string; title: string; blocks: Block[] };

export type Study = {
  summary: string;
  facts: { role: string; team: string; timeline: string; tools: string };
  hero?: React.ReactNode;
  sections: Section[];
};

export const text = (...paras: React.ReactNode[]): Block => ({ kind: "text", paras });
export const cards = (...list: [string, string][]): Block => ({ kind: "cards", cards: list.map(([title, t]) => ({ title, text: t })) });
export const question = (t: string): Block => ({ kind: "question", text: t });
export const photos = (...items: Photo[]): Block => ({ kind: "photos", items });
export const custom = (node: React.ReactNode): Block => ({ kind: "custom", node });
export const blank = (what: "text" | "photo" | "cards" | "question", prompt: string): Block => ({ kind: "blank", what, prompt });

const noChanges = () => () => {};
const askedForDraft = () => new URLSearchParams(window.location.search).has("draft");

const BLANK_BOX = "rounded-md border-2 border-dashed border-[#c4587a] p-4 text-[#b84a6e]";

function Blank({ what, prompt }: { what: "text" | "photo" | "cards" | "question"; prompt: string }) {
  if (what === "cards") {
    return (
      <div className="grid gap-3 @[620px]:grid-cols-3">
        {[1, 2, 3].map((n) => (
          <div key={n} className={BLANK_BOX}>
            <span className="text-sm font-bold">Fill in · {n}</span>
            <p className="mt-1 text-base">{prompt}</p>
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className={`${BLANK_BOX} ${what === "photo" ? "flex aspect-[21/9] flex-col items-center justify-center text-center" : ""}`}>
      <span className="text-sm font-bold">{what === "photo" ? "Add a photo" : what === "question" ? "Fill in · How might we…" : "Fill in"}</span>
      <p className="mt-1 text-base">{prompt}</p>
    </div>
  );
}

// A row of photos shares one height, each at its own true shape. One photo on
// its own is capped in height so it doesn't fill the screen.
function Photos({ items }: { items: Photo[] }) {
  return (
    <div className="flex flex-wrap items-start justify-center gap-3">
      {items.map((item) => (
        <figure
          key={item.src}
          className="m-0 flex min-w-[40%] flex-col gap-2 @[560px]:min-w-0"
          style={{ flex: `${item.w / item.h} 1 0%`, maxWidth: items.length === 1 ? Math.round((640 * item.w) / item.h) : undefined }}
        >
          {item.video ? (
            <video src={item.src} poster={item.poster} aria-label={item.alt} autoPlay muted loop playsInline className="block h-auto w-full rounded-md" style={{ aspectRatio: `${item.w} / ${item.h}` }} />
          ) : (
            <Image src={item.src} alt={item.alt} width={item.w} height={item.h} unoptimized className="block h-auto w-full rounded-md" />
          )}
          {item.caption && <figcaption className="text-base opacity-70">{item.caption}</figcaption>}
        </figure>
      ))}
    </div>
  );
}

function BlockView({ block }: { block: Block }) {
  if (block.kind === "text") {
    return (
      <div className={block.paras.length > 1 ? "grid items-start gap-x-8 gap-y-3 @[720px]:grid-cols-2" : "max-w-[75ch]"}>
        {block.paras.map((para, i) => (
          <p key={i} className="text-lg leading-relaxed">
            {para}
          </p>
        ))}
      </div>
    );
  }
  if (block.kind === "cards") {
    return (
      <ol className="grid gap-3 @[620px]:grid-cols-3">
        {block.cards.map((card, i) => (
          <li key={card.title} className="border-t-2 border-current pt-3">
            <span className="text-sm font-bold opacity-60">0{i + 1}</span>
            <h3 className="text-xl leading-snug font-bold">{card.title}</h3>
            <p className="mt-1 text-base leading-relaxed">{card.text}</p>
          </li>
        ))}
      </ol>
    );
  }
  if (block.kind === "question") {
    return (
      <p className="font-hand border-y-2 border-current py-5 text-center text-2xl leading-snug font-bold @[620px]:text-3xl">{block.text}</p>
    );
  }
  if (block.kind === "photos") return <Photos items={block.items} />;
  if (block.kind === "custom") return block.node;
  return <Blank what={block.what} prompt={block.prompt} />;
}

export default function CaseStudy({ title, study }: { title: string; study: Study }) {
  const draft = useSyncExternalStore(noChanges, askedForDraft, () => false);

  // Visitors only get what's been written; a section with nothing in it yet
  // doesn't show at all.
  const sections = study.sections
    .map((s) => ({ ...s, blocks: draft ? s.blocks : s.blocks.filter((b) => b.kind !== "blank") }))
    .filter((s) => s.blocks.length > 0);
  const facts = (
    [
      ["Role", study.facts.role],
      ["Team", study.facts.team],
      ["Timeline", study.facts.timeline],
      ["Tools", study.facts.tools],
    ] as const
  ).filter(([, value]) => draft || value);

  return (
    <article className="sheet page-fade-in pt-28 pr-6 pb-10 pl-14 md:pr-14 md:pl-[350px]">
      <div className="@container mx-auto flex w-full max-w-[1100px] flex-col gap-6">
        <header className="flex flex-col gap-3">
          <h1 className="text-5xl leading-tight font-bold sm:text-6xl">{title}</h1>
          <p className="font-hand text-xl leading-snug sm:text-2xl">{study.summary}</p>
        </header>
        {facts.length > 0 && (
          <dl className="grid grid-cols-2 gap-4 border-y-2 border-current py-3 @[620px]:grid-cols-4">
            {facts.map(([name, value]) => (
              <div key={name}>
                <dt className="text-xs font-bold tracking-[0.12em] uppercase opacity-60">{name}</dt>
                <dd className="font-sans text-base leading-snug">{value || <span className="text-[#b84a6e]">Fill in</span>}</dd>
              </div>
            ))}
          </dl>
        )}
        {study.hero}
        {sections.length > 2 && (
          <nav aria-label="Sections" className="flex flex-wrap gap-2">
            {sections.map((s) => (
              <button
                key={s.id}
                type="button"
                data-cursor-melt
                onClick={() => document.getElementById(s.id)?.scrollIntoView({ behavior: "smooth" })}
                className="rounded-full border-2 border-current px-4 py-1 text-sm font-bold transition-transform duration-200 hover:scale-[1.06]"
              >
                {s.label}
              </button>
            ))}
          </nav>
        )}
        {sections.map((s) => (
          <section key={s.id} id={s.id} className="mt-8 flex scroll-mt-8 flex-col gap-5">
            <div>
              {(s.title || draft) && <p className="font-hand text-sm font-bold tracking-[0.14em] uppercase opacity-60">{s.label}</p>}
              {s.title ? (
                <h2 className="text-3xl leading-tight font-bold sm:text-4xl">{s.title}</h2>
              ) : draft ? (
                <h2 className="text-3xl leading-tight font-bold text-[#b84a6e]">Fill in: the takeaway in one sentence</h2>
              ) : (
                <h2 className="text-3xl leading-tight font-bold sm:text-4xl">{s.label}</h2>
              )}
            </div>
            {s.blocks.map((block, i) => (
              <BlockView key={i} block={block} />
            ))}
          </section>
        ))}
      </div>
    </article>
  );
}
