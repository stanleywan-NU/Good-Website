// The "And?" page: the rest of you. The lines under each word are
// placeholders from what you've told me, and the dashed boxes are where the
// photos go.
const THINGS: { word: string; line: string }[] = [
  { word: "Lifting", line: "Kyle got me into the gym, and I've been at it for about two years." },
  { word: "Climbing", line: "Rock climbing with my college friends." },
  { word: "Tennis", line: "Kyle was my doubles partner." },
  { word: "The rest", line: "Skiing, basketball, and mixed martial arts." },
];

export default function AndPage() {
  return (
    <>
      <h1 className="m-0 text-[clamp(56px,9cqw,110px)] leading-[1] font-bold tracking-tight">And?</h1>
      <p className="m-0 mt-2 text-[clamp(19px,2.2cqw,25px)] leading-snug font-medium">The rest of me, away from the screen.</p>
      <ul className="m-0 mt-8 grid list-none grid-cols-2 gap-6 p-0 @min-[760px]:grid-cols-4">
        {THINGS.map((t) => (
          <li key={t.word}>
            <div className="flex aspect-[4/5] w-full items-center justify-center rounded-[14px_5px_16px_6px] border-[3px] border-dashed border-current/40 text-xs font-semibold tracking-[0.16em] uppercase opacity-70">
              Photo
            </div>
            <h2 className="m-0 mt-3 text-[clamp(24px,3cqw,34px)] leading-tight font-bold">{t.word}</h2>
            <p className="m-0 mt-1 text-[16px] leading-snug">{t.line}</p>
          </li>
        ))}
      </ul>
    </>
  );
}
