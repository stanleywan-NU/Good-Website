"use client";

import { useEffect } from "react";
import { useSite } from "./Shell";
import { TAB_COLORS } from "./theme";

const HI_LINKS: { label: string; href: string; external: boolean }[] = [
  { label: "Email", href: "mailto:stanleywan2029@u.northwestern.edu", external: false },
  { label: "GitHub", href: "https://github.com/stanleywan-NU", external: true },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/stanleywan2007", external: true },
  { label: "Resume", href: "/resume.pdf", external: true },
];

// A section: its name in the left column, underlined in the About tab's color,
// and what's in it on the right.
function Section({ title, color, children }: { title: string; color: string; children: React.ReactNode }) {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 10' preserveAspectRatio='none'><path d='M2 6C40 3 70 7 110 4.5S170 3 198 5M30 8C80 6.5 120 8.5 160 7' fill='none' stroke='${color}' stroke-width='3' stroke-linecap='round' vector-effect='non-scaling-stroke'/></svg>`;
  return (
    <section className="pen-rule grid gap-x-8 gap-y-2 pt-5 pb-2 md:grid-cols-[200px_minmax(0,1fr)]">
      <h2 className="m-0 text-[23px] leading-tight font-bold">
        <span
          className="inline-block pb-2"
          style={{ background: `url("data:image/svg+xml,${encodeURIComponent(svg)}") no-repeat left bottom / 100% 9px` }}
        >
          {title}
        </span>
      </h2>
      {children}
    </section>
  );
}

// The About page: who you are and what you believe, on one sheet that scrolls
// as usual.
export default function AboutPage() {
  const { isDark } = useSite();
  const color = TAB_COLORS.About[isDark ? "dark" : "light"];

  // Clicking "About" while already here goes back to the top.
  useEffect(() => {
    const toTop = () => {
      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({ top: 0, behavior: still ? "auto" : "smooth" });
    };
    window.addEventListener("stage-jump", toTop);
    return () => window.removeEventListener("stage-jump", toTop);
  }, []);

  return (
    <main className="sheet page-fade-in mx-auto flex min-h-screen max-w-[1280px] items-center pt-24 pr-5 pb-24 pl-[78px] md:py-5 md:pr-12 md:pl-[350px]">
      <div className="w-full max-w-[880px]">
        <h1 className="m-0 text-[clamp(44px,6vw,80px)] leading-[1.1] font-bold">Hi, I’m Stanley</h1>
        <p className="font-hand m-0 mt-7 mb-14 max-w-[660px] text-[clamp(21px,2.3vw,29px)] leading-normal font-medium">
          I’m a firm believer in thinking outside the box. With a little creativity, you can solve any problem, no matter how complex.
          Think Tony Stark in the first Iron Man.
        </p>
        <Section title="Say hi." color={color}>
          <ul className="m-0 flex list-none flex-wrap items-center gap-x-8 gap-y-3 p-0 text-[19px] font-semibold">
            {HI_LINKS.map((l) => (
              <li key={l.label}>
                <a
                  href={l.href}
                  data-cursor-melt
                  {...(l.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  className="underline underline-offset-8"
                >
                  {l.label} ↗
                </a>
              </li>
            ))}
          </ul>
        </Section>
      </div>
    </main>
  );
}
