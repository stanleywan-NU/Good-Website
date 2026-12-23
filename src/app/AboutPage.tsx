"use client";

import aboutPhoto from "./about-photo.jpg";
import { BubbleName, Highlight } from "./Emphasis";
import { useSite } from "./site";
import TapedPhoto from "./TapedPhoto";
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

// The words that get the highlighter. Splitting on them leaves them at the odd
// places in the list.
const KEY_WORDS = /(content creation|drawing|app design|iteration|accessibility)/;

// A section: its name in the left column, underlined in the About tab's color,
// and what's in it on the right.
function Section({ title, color, children }: { title: string; color: string; children: React.ReactNode }) {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 10' preserveAspectRatio='none'><path d='M2 6C40 3 70 7 110 4.5S170 3 198 5M30 8C80 6.5 120 8.5 160 7' fill='none' stroke='${color}' stroke-width='3' stroke-linecap='round' vector-effect='non-scaling-stroke'/></svg>`;
  return (
    <section className="pen-rule grid gap-x-8 gap-y-2 pt-5 pb-2 @min-[640px]:grid-cols-[180px_minmax(0,1fr)]">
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

  return (
    <div className="flex min-h-full flex-col justify-center">
      <div className="w-full">
        {/* Words on the left and the photo on the right; on a narrow page
            the photo goes underneath. */}
        <div className="mb-9 grid gap-x-9 gap-y-9 @min-[820px]:grid-cols-[minmax(0,1fr)_clamp(280px,36cqw,390px)] @min-[820px]:items-center">
          <div>
            <h1 className="m-0 text-[clamp(38px,5.4cqw,62px)] leading-[1.1] font-bold">
              Hi, I’m <BubbleName name="Stanley" isDark={isDark} className="inline-flex" />
            </h1>
            <div className="font-hand mt-6 flex flex-col gap-4 text-[clamp(16px,1.75cqw,18.5px)] leading-normal font-medium">
              {ABOUT_TEXT.map((text, at) => (
                <p key={text} className="font-hand m-0">
                  {text.split(KEY_WORDS).map((part, i) =>
                    i % 2 ? (
                      // One swipe after another, down the page.
                      <Highlight key={i} isDark={isDark} delay={700 + at * 350 + i * 100}>
                        {part}
                      </Highlight>
                    ) : (
                      part
                    ),
                  )}
                </p>
              ))}
            </div>
          </div>
          <TapedPhoto
            src={aboutPhoto}
            alt="Stanley standing at the top of old stone steps, with a carved stone pyramid behind"
            color={color}
            isDark={isDark}
          />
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
    </div>
  );
}
