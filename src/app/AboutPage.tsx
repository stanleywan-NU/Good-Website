"use client";

import ScrollStage, { type StageScene } from "./ScrollStage";
import { ABOUT_SECTIONS } from "./content";
import { useSite } from "./Shell";
import { ACCENT_BLUE, ACCENT_BLUE_DARK } from "./theme";

const HI_LINKS: { label: string; href: string; external: boolean }[] = [
  { label: "Email", href: "mailto:stanleywan2029@u.northwestern.edu", external: false },
  { label: "GitHub", href: "https://github.com/stanleywan-NU", external: true },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/stanleywan2007", external: true },
  { label: "Resume", href: "/resume.pdf", external: true },
];

// The About page: your line first, then each section as its own scene.
export default function AboutPage() {
  const { isDark } = useSite();

  const scenes: StageScene[] = [
    {
      id: "intro",
      node: (
        <div className="sheet relative w-full max-w-[1000px]">
          <div
            aria-hidden
            className="circle-in absolute -top-[30%] -right-[8%] aspect-square w-[clamp(240px,40vw,520px)] rounded-full"
            style={{ backgroundColor: isDark ? ACCENT_BLUE_DARK : ACCENT_BLUE }}
          />
          <h1 className="relative m-0 max-w-[900px] text-balance text-[clamp(40px,6.6vw,92px)] leading-[1.1] font-bold">
            I&apos;m Stanley. I&nbsp;observe problems closely and design solutions that last.
          </h1>
          <div className="relative mt-14 flex items-center gap-3 text-xs font-semibold tracking-[0.16em] uppercase opacity-70">
            <span className="scroll-hint block h-10 w-px bg-current" />
            Scroll
          </div>
        </div>
      ),
    },
    ...ABOUT_SECTIONS.map<StageScene>((section) => ({
      id: section.title.toLowerCase().replace(/\s+/g, "-"),
      node: (
        <div className="sheet w-full max-w-[900px]">
          <h2 className="m-0 mb-10 text-[clamp(44px,7vw,96px)] leading-[1.05] font-bold tracking-tight">{section.title}</h2>
          <ul className="m-0 flex list-none flex-col gap-6 p-0">
            {section.items.map((item, i) => (
              <li key={i} className="border-t border-current/30 pt-5 font-sans text-[clamp(18px,2vw,26px)] leading-snug">
                {item}
              </li>
            ))}
          </ul>
        </div>
      ),
    })),
    {
      id: "say-hi",
      node: (
        <div className="sheet w-full max-w-[900px]">
          <h2 className="m-0 mb-10 text-[clamp(44px,7vw,96px)] leading-[1.05] font-bold tracking-tight">Say hi.</h2>
          <ul className="m-0 flex list-none flex-wrap gap-x-10 gap-y-4 p-0 text-[clamp(20px,2.4vw,30px)] font-semibold">
            {HI_LINKS.map((l) => (
              <li key={l.label}>
                <a
                  href={l.href}
                  data-cursor-melt
                  {...(l.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  className="underline decoration-2 underline-offset-8"
                >
                  {l.label} ↗
                </a>
              </li>
            ))}
          </ul>
        </div>
      ),
    },
  ];

  return <ScrollStage scenes={scenes} />;
}
