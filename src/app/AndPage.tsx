"use client";

import ScrollStage, { type StageScene } from "./ScrollStage";

// The "And?" page: the rest of you. The lines under each word are
// placeholders from what you've told me, and the dashed boxes are where the
// photos go.
const THINGS: { id: string; word: string; line: string }[] = [
  { id: "lifting", word: "Lifting", line: "Kyle got me into the gym, and I've been at it for about two years." },
  { id: "climbing", word: "Climbing", line: "Rock climbing with my college friends." },
  { id: "tennis", word: "Tennis", line: "Kyle was my doubles partner." },
  { id: "the-rest", word: "The rest", line: "Skiing, basketball, and mixed martial arts." },
];

export default function AndPage() {
  const scenes: StageScene[] = [
    {
      id: "intro",
      node: (
        <div className="w-full max-w-[1000px]">
          <h1 className="m-0 text-[clamp(72px,14vw,200px)] leading-[0.9] font-bold tracking-tighter">And?</h1>
          <p className="m-0 mt-6 max-w-[520px] text-[clamp(20px,2.4vw,30px)] leading-snug font-medium">
            The rest of me, away from the screen.
          </p>
          <div className="mt-14 flex items-center gap-3 text-xs font-semibold tracking-[0.16em] uppercase opacity-70">
            <span className="scroll-hint block h-10 w-px bg-current" />
            Scroll
          </div>
        </div>
      ),
    },
    ...THINGS.map<StageScene>((t) => ({
      id: t.id,
      node: (
        <div className="flex w-full max-w-[1000px] flex-col-reverse items-start gap-10 md:flex-row md:items-center md:justify-between">
          <div className="max-w-[520px]">
            <h2 className="m-0 text-[clamp(52px,9vw,128px)] leading-[0.95] font-bold tracking-tighter">{t.word}</h2>
            <p className="m-0 mt-5 text-[clamp(18px,2vw,26px)] leading-snug">{t.line}</p>
          </div>
          <div
            className="flex aspect-[4/5] w-[min(300px,60vw)] shrink-0 items-center justify-center rounded-[20px] border-[3px] border-dashed border-current/40 text-xs font-semibold tracking-[0.16em] uppercase opacity-70 md:w-[min(340px,28vw)]"
          >
            Photo
          </div>
        </div>
      ),
    })),
  ];

  return <ScrollStage scenes={scenes} dwell={1.15} />;
}
