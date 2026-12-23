// Ways of making words stand out, as if someone had gone over the notebook.

const HIGHLIGHTERS = {
  pink: { light: ["#f7a8b8", 0.75], dark: ["#c2527a", 0.85] },
  yellow: { light: ["#ffd45c", 0.7], dark: ["#8f6a14", 0.9] },
} as const;

// A word gone over with a highlighter, which swipes across as the page opens.
// Each color is deeper in dark mode, so the white word stays readable.
export function Highlight({
  children,
  isDark,
  delay,
  marker = "pink",
}: {
  children: string;
  isDark: boolean;
  delay: number;
  marker?: keyof typeof HIGHLIGHTERS;
}) {
  const [color, opacity] = HIGHLIGHTERS[marker][isDark ? "dark" : "light"];
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 30' preserveAspectRatio='none'><path d='M3 6L96 4L99 11L97 25L60 27L4 26L1 19Z' fill='${color}' fill-opacity='${opacity}'/></svg>`;
  return (
    <em
      className="highlight font-semibold not-italic"
      style={{ backgroundImage: `url("data:image/svg+xml,${encodeURIComponent(svg)}")`, animationDelay: `${delay}ms` }}
    >
      {children}
    </em>
  );
}

// A name doodled the way it goes on a notebook cover: fat letters outlined in
// pen and coloured in with pencil strokes. They pop in one at a time, then
// keep shifting a little, like a hand-drawn cartoon.
export function BubbleName({ name, isDark, className = "flex" }: { name: string; isDark: boolean; className?: string }) {
  const [light, deep] = isDark ? ["#5f9cc4", "#3d6f94"] : ["#bddff5", "#6fb1e4"];
  const fill = `repeating-linear-gradient(-55deg, ${light} 0 0.08em, ${deep} 0.08em 0.13em)`;
  let n = 0;
  return (
    <>
      <span className="sr-only">{name}</span>
      <span aria-hidden className={`${className} flex-wrap gap-x-[0.38em]`}>
        {name.split(" ").map((word) => (
          <span key={word} className="flex gap-x-[0.07em] whitespace-nowrap">
            {[...word].map((letter, i) => {
              const at = n++;
              return (
                // Each letter starts on a different pose from its neighbours.
                <span key={i} className="bubble-letter" style={{ animationDelay: `${250 + at * 70}ms, ${-(at % 3) * 0.6}s` }}>
                  <span className="bubble-line">{letter}</span>
                  <span className="bubble-fill" style={{ backgroundImage: fill }}>
                    {letter}
                  </span>
                </span>
              );
            })}
          </span>
        ))}
      </span>
    </>
  );
}
