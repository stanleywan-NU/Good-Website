"use client";

import Image from "next/image";
import { useEffect } from "react";
import aboutPhoto from "./about-photo.jpg";
import { useSite } from "./Shell";
import { TAB_COLORS } from "./theme";

const HI_LINKS: { label: string; href: string; external: boolean }[] = [
  { label: "Email", href: "mailto:stanleywan2029@u.northwestern.edu", external: false },
  { label: "GitHub", href: "https://github.com/stanleywan-NU", external: true },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/stanleywan2007", external: true },
  { label: "Resume", href: "/resume.pdf", external: true },
];

const ABOUT_TEXT = [
  "I’m a firm believer in thinking outside the box. With a little creativity, we can solve any problem, no matter how complex. Think Tony Stark in the first Iron Man.",
  "We all need a creative outlet, and for me that’s been content creation, drawing, and recently, app design.",
  "Growing up in Palo Alto, I got to see new technology up close. Self-driving cars used to look like rough drafts covered in wires and spinning cameras, and now we’ve got sleek-looking Waymos that can take you across San Francisco. That’s why I love iteration, because I’ve seen how well it can carry out an idea.",
  "I design for accessibility because I think that everyone deserves the good that comes from a better version.",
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
      <div className="w-full max-w-[920px]">
        {/* Words on the left and the photo on the right; narrower than 1100px,
            the photo goes underneath. */}
        <div className="mb-9 grid gap-x-11 gap-y-9 min-[1100px]:grid-cols-[minmax(0,1fr)_clamp(270px,27vw,350px)] min-[1100px]:items-center">
          <div>
            <h1 className="m-0 text-[clamp(40px,4.25vw,64px)] leading-[1.1] font-bold">Hi, I’m Stanley</h1>
            <div className="font-hand mt-6 flex flex-col gap-4 text-[clamp(17px,1.4vw,19px)] leading-normal font-medium">
              {ABOUT_TEXT.map((text) => (
                <p key={text} className="font-hand m-0">
                  {text}
                </p>
              ))}
            </div>
          </div>
          {/* A print taped onto the page. */}
          <figure className="relative m-0 w-full max-w-[360px] rotate-[1.8deg] justify-self-center rounded-[3px_6px_4px_7px] border-2 border-current p-2" style={{ background: isDark ? "#d9d3c7" : "#fffdf8" }}>
            <Image
              src={aboutPhoto}
              alt="Stanley standing at the top of old stone steps, with a carved stone pyramid behind"
              sizes="(min-width: 1100px) 350px, 360px"
              loading="eager"
              className={`block h-auto w-full ${isDark ? "brightness-90" : ""}`}
            />
            <span
              aria-hidden
              className="absolute -top-3.5 left-1/2 h-7 w-28 -translate-x-1/2 -rotate-[5deg] opacity-75 [clip-path:polygon(3%_0,97%_6%,100%_30%,96%_52%,100%_78%,97%_100%,3%_94%,0_70%,4%_48%,0_22%)]"
              style={{ background: color }}
            />
          </figure>
        </div>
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
