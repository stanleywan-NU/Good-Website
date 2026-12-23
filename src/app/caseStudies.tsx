"use client";

// What each case study says. All five follow the same outline:
//
//   Long story short → Problem → Research → Goals → Iterations →
//   Final design → Impact → Reflection
//
// To fill in a space, swap its blank(...) for one of these:
//   text("A paragraph.", "Another paragraph.")
//   cards(["Heading", "A line or two."], ["Heading", "A line or two."])
//   question("How might we…?")
//   photos({ src: "/solstice/model.jpg", w: 1600, h: 1200, alt: "What it shows" })
// Put new pictures in the public folder. A section's one-sentence takeaway is
// the third thing in section(...), and an empty fact is "".
import Preview from "./Preview";
import Image from "next/image";
import { Articles, Carousels, GlodeskTour, SolsticeSun } from "./content";
import { Block, Study, blank, cards, custom, photos, question, text } from "./CaseStudy";

const section = (id: string, label: string, title: string, ...blocks: Block[]) => ({ id, label, title, blocks });

const link = (href: string, name: string) => (
  <a href={href} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
    {name}
  </a>
);

// The questions each space is asking, for projects that don't have words yet.
const ASK = {
  short: "Your three biggest contributions, one line each.",
  problem: "Who was struggling with what, and why did it matter?",
  hmw: "The one question the whole project tries to answer.",
  research: "Who you talked to or what you studied, and how many.",
  findings: "A thing you learned, ideally with a quote.",
  goals: "Something the design had to do, based on the research.",
  iterations: "What you tried first, what feedback you got, and what changed.",
  iterationsPhoto: "Sketches, wireframes or prototypes, in order.",
  final: "What you ended up with and how it works.",
  finalPhoto: "The finished thing: renders, screens or photos in use.",
  impact: "A number, a quote, an award, or what happened next.",
  learned: "Something you learned, or would do differently.",
};

export const STUDIES: Record<string, Study> = {
  "rising-team": {
    summary: "AI Fluency for Humans: a 60-minute team kit that helps employees hand routine tasks to AI while keeping the work only they can do.",
    facts: { role: "Product Design Intern", team: "", timeline: "2026", tools: "Figma, Figma MCP, Claude Code" },
    hero: <Image src="/rising-team/02-ai-transformation.png" alt="Slide on expanding into AI transformation budgets" width={1393} height={702} sizes="(max-width: 767px) 100vw, 1100px" priority className="block h-auto w-full rounded-md" />,
    sections: [
      section(
        "short",
        "Long story short",
        "I designed a kit that teaches teams what to hand to AI.",
        cards(
          ["Designed the kit", "Layouts, features and the color palette, all in Figma."],
          ["Built a framework", "Delegation vs. judgment: what to hand off and what to keep human."],
          ["Iterated with Arti", "A feature that lets teams summarize their responses with Rising Team’s AI agent."],
        ),
      ),
      section("problem", "The problem", "", blank("text", ASK.problem), blank("question", ASK.hmw)),
      section("research", "Research", "", blank("text", ASK.research), blank("cards", ASK.findings), blank("photo", "Research notes, an affinity map, or the old version.")),
      section("goals", "Design goals", "", blank("cards", ASK.goals)),
      section(
        "iterations",
        "Iterations",
        "",
        photos({ src: "/rising-team/04-figma-kits.webp", w: 2000, h: 1127, alt: "Kit pages laid out in Figma" }),
        blank("text", ASK.iterations),
      ),
      section("final", "Final design", "", blank("text", ASK.final), blank("photo", ASK.finalPhoto)),
      section(
        "impact",
        "Impact",
        "",
        photos({ src: "/rising-team/01-slack-shoutout.png", w: 1605, h: 293, alt: "Slack shoutout from a teammate and my reply" }),
        blank("text", ASK.impact),
      ),
      section(
        "reflection",
        "Reflection",
        "",
        blank("cards", ASK.learned),
        photos({ src: "/rising-team/03-team-call.webp", w: 2000, h: 1150, alt: "The Rising Team on a video call" }),
        text(<>Big thanks to {link("https://uxvince.com/", "Vince Stinson")} for showing me the ropes.</>),
      ),
    ],
  },

  "borderx-lab": {
    summary: "New content strategies for social media and GEO at BorderX Lab.",
    facts: { role: "Content Strategy & GEO Intern", team: "", timeline: "2026", tools: "" },
    hero: (
      <div className="h-[260px] overflow-hidden rounded-md sm:h-[340px]" aria-hidden>
        <Preview preview={{ type: "strip", images: ["/inde-navarrette-carousel-cover.jpg", "/mbappe-carousel-cover.jpg", "/sadie-sink-carousel-cover.jpg", "/lebron-james-carousel-cover.jpg", "/caitlin-clark-carousel-cover.jpg"] }} />
      </div>
    ),
    sections: [
      section(
        "short",
        "Long story short",
        "TikTok views went up 10x and daily users 3x.",
        cards(
          ["Social", "Celebrity fashion carousels, posted as swipeable slides."],
          ["GEO", "Articles for The Closet, BeyondStyle’s blog."],
          ["Results", "TikTok views up 10x, BeyondStyle daily users up 3x."],
        ),
      ),
      section("problem", "The problem", "", blank("text", ASK.problem), blank("question", ASK.hmw)),
      section("research", "Research", "", blank("text", ASK.research), blank("cards", ASK.findings), blank("photo", "Accounts you studied, or analytics before you started.")),
      section("goals", "Strategy", "", blank("cards", "A rule you set for the content, and why.")),
      section("iterations", "Iterations", "", blank("text", ASK.iterations), blank("photo", "An early post next to a later one.")),
      section("content", "Social content", "Carousels built to be swiped through.", custom(<Carousels />)),
      section("geo", "GEO", "Articles written for The Closet.", custom(<Articles />)),
      section("impact", "Impact", "", blank("text", "Over how long did views and users grow, and how was it measured?"), blank("photo", "Analytics screenshots.")),
      section("reflection", "Reflection", "", blank("cards", ASK.learned)),
    ],
  },

  limitus: {
    summary: "A wrist brace for TFCC tears, stable enough to protect the wrist and loose enough to move in.",
    facts: { role: "Co-designer", team: "Kyle Chen and me · Mentor: Bob McCune", timeline: "Feb – May 2025", tools: "Sketches, neoprene, velcro, D-rings" },
    hero: <Image src="/limitus/final-brace-clean.jpg" alt="The final Limitus brace, laid flat" width={2200} height={1320} sizes="(max-width: 767px) 100vw, 1100px" priority className="block h-auto w-full rounded-md" />,
    sections: [
      section(
        "short",
        "Long story short",
        "We designed a brace and got it made.",
        cards(
          ["The gap", "Braces for TFCC tears were either too loose or too rigid."],
          ["The work", "Four prototypes, shaped by a physical therapist and our mentor."],
          ["The result", "A finished brace, made at a factory in Tracy, California."],
        ),
      ),
      section(
        "problem",
        "The problem",
        "Braces were either too loose or too rigid.",
        text(
          <>
            Limitus is a wrist brace for Triangular Fibrocartilage Complex (TFCC) tears, an injury on the pinky side of the wrist. Braces on the market are either too loose to stabilize it or too rigid to move in, so {link("https://www.linkedin.com/in/kylezchen/", "Kyle Chen")} and I designed one that could cover the best of both worlds.
          </>,
        ),
        question("How might we protect a torn wrist without locking it up?"),
      ),
      section(
        "research",
        "Research",
        "Stop the last 20 degrees. Leave the middle free.",
        text(
          "We started by researching the biomechanics of a wrist brace and the movements that cause TFCC tears. Our first two sketches provide a rough idea of where the brace should sit and how it’ll influence wrist rotation.",
          "Our first interview was with Robert White, a physical therapist who specializes in the wrist and hand. He told us that TFCC tears happen at the end of pronation and supination.",
          "Our second interview was with Eric Lin, an architectural designer who taught at UCLA. He walked us through the double-diamond design process and how to apply it to designing the brace.",
          "We also met weekly with our mentor Bob McCune, the general manager of Top Shelf Orthopedics. He gave us feedback and sent us materials to build our prototypes.",
        ),
        photos(
          { src: "/limitus/feb-sketch-1.jpg", w: 1612, h: 2030, alt: "First rough brace sketch" },
          { src: "/limitus/feb-sketch-2.jpg", w: 1280, h: 1012, alt: "Second rough brace sketch, three views" },
        ),
        photos(
          { src: "/limitus/mar-interview-bob-white.webp", w: 2000, h: 1119, alt: "Interview with Bob White" },
          { src: "/limitus/mar-interview-eric-lin.jpg", w: 1280, h: 738, alt: "Interview with Eric Lin" },
        ),
        photos(
          { src: "/limitus/mar-mentor-meeting.jpg", w: 992, h: 1063, alt: "Meeting with our mentor" },
          { src: "/limitus/mar-sketch-1.jpg", w: 1280, h: 977, alt: "Refined brace sketch" },
          { src: "/limitus/mar-sketch-2.jpg", w: 1280, h: 960, alt: "Refined brace sketch, second page" },
        ),
      ),
      section(
        "goals",
        "Design goals",
        "What a good brace had to do.",
        cards(
          ["Be adjustable", "So it can be fitted to the wrist wearing it."],
          ["Limit the ends", "Hold back the last 10 to 20 degrees of rotation, where tears happen."],
          ["Free the middle", "Leave the middle 80% of motion alone."],
        ),
      ),
      section(
        "iterations",
        "Iterations",
        "Four prototypes, each fixing the last.",
        text("Kyle and I took the best ideas from our two sketches in March to build the first iteration using the materials Mr. McCune sent us. Prototype 1 was made using neoprene, velcro, and D-rings."),
        photos(
          { src: "/limitus/apr-workspace.jpg", w: 1280, h: 1305, alt: "Our workspace and materials" },
          { src: "/limitus/apr-cut-pieces.jpg", w: 1280, h: 1813, alt: "First iteration cut from the materials Mr. McCune sent" },
          { src: "/limitus/apr-revised-sketch.jpg", w: 1280, h: 1030, alt: "Revised sketch without the thumb loop" },
        ),
        text(
          "Mr. McCune’s feedback sent us back to the sketch for a second iteration. The thumb loop had to go, since it could limit movement or press on nerves. In its place we added a longer strap and an ulnar deviation pad. It supports ulnar deviation, compresses the ulna and radius, and adds slight resistance to supination.",
          "Two more prototypes followed. The third is one piece instead of a base with wings, with thicker straps and a wider fit up the forearm. The fourth is wider still, drops the wing nearest the elbow, widens the back strap, and overlaps the D-rings with fabric to make them more comfortable.",
        ),
        photos(
          { src: "/limitus/apr-prototype-1a.jpg", w: 1280, h: 1707, alt: "Second iteration, worn", caption: "Second" },
          { src: "/limitus/apr-prototype-1b.jpg", w: 1280, h: 1707, alt: "Second iteration, side view", caption: "Second, side" },
          { src: "/limitus/may-prototype-3.jpg", w: 1280, h: 1929, alt: "Third prototype", caption: "Third" },
          { src: "/limitus/may-prototype-4.jpg", w: 1280, h: 1707, alt: "Fourth prototype", caption: "Fourth" },
        ),
      ),
      section(
        "final",
        "Final design",
        "It limits supination, the hardest part.",
        text(
          <>
            We finished with a measured drawing of the final design and sent it to Mr. McCune, who helped us get it made at the {link("https://www.topshelfortho.com/", "Top Shelf Orthopedics")} factory in Tracy, California.
          </>,
          "The final brace compresses the ulna and radius and limits supination. We set out to design a brace and ended up with a finished one.",
        ),
        photos(
          { src: "/limitus/may-drawing-1.jpg", w: 1280, h: 1038, alt: "Final design drawing with measurements" },
          { src: "/limitus/may-drawing-2.jpg", w: 1280, h: 1038, alt: "Final design drawing, second view" },
        ),
        photos(
          { src: "/limitus/may-factory-floor.jpg", w: 1024, h: 768, alt: "The Top Shelf Orthopedics factory floor" },
          { src: "/limitus/may-factory-cutter.jpg", w: 768, h: 1024, alt: "The cutting machine used for our brace" },
        ),
        photos(
          { src: "/limitus/final-brace-web.mp4", poster: "/limitus/final-brace-poster.jpg", w: 1080, h: 1920, alt: "The final brace on a hand", video: true },
          { src: "/limitus/final-0.jpg", w: 1280, h: 1467, alt: "The final brace, top view" },
          { src: "/limitus/final-1.jpg", w: 1280, h: 1467, alt: "The final brace, angled" },
          { src: "/limitus/final-2.jpg", w: 1280, h: 1467, alt: "The final brace, front" },
        ),
        photos(
          { src: "/limitus/final-3.jpg", w: 1280, h: 1707, alt: "The final brace, back" },
          { src: "/limitus/final-4.jpg", w: 1280, h: 1707, alt: "The final brace, straps" },
          { src: "/limitus/final-5.jpg", w: 1280, h: 1707, alt: "The final brace, side" },
        ),
      ),
      section("impact", "Impact", "", blank("text", "Who has worn it, what did they say, and what happens next?")),
      section("reflection", "Reflection", "", blank("cards", ASK.learned)),
    ],
  },

  solstice: {
    summary: "A pavilion for the Perloff Hall courtyard, UCLA AUD summer program.",
    facts: { role: "", team: "", timeline: "", tools: "" },
    hero: <SolsticeSun />,
    sections: [
      section("short", "Long story short", "", blank("cards", ASK.short)),
      section("problem", "The problem", "", blank("text", "What was the courtyard like, and what did the brief ask for?"), blank("question", ASK.hmw)),
      section("research", "Research", "", blank("text", "Site visits, sun studies, or precedents you looked at."), blank("photo", "Site photos or sun diagrams.")),
      section("goals", "Design goals", "", blank("cards", ASK.goals)),
      section("iterations", "Iterations", "", blank("text", ASK.iterations), blank("photo", ASK.iterationsPhoto)),
      section(
        "final",
        "Final design",
        "Half in the sun, half in the shade.",
        text("Only six of the original fourteen bent strips remain so sunlight can get through, and a mesh over half the structure makes the shaded, quieter half."),
        blank("photo", ASK.finalPhoto),
      ),
      section("impact", "Impact", "", blank("text", ASK.impact)),
      section("reflection", "Reflection", "", blank("cards", ASK.learned)),
    ],
  },

  glodesk: {
    summary: "Reimagining workspaces across Northwestern.",
    facts: { role: "", team: "", timeline: "", tools: "" },
    hero: <GlodeskTour />,
    sections: [
      section("short", "Long story short", "", blank("cards", ASK.short)),
      section("problem", "The problem", "", blank("text", ASK.problem), blank("question", ASK.hmw)),
      section("research", "Research", "", blank("text", ASK.research), blank("cards", ASK.findings), blank("photo", "Desks as they are now, or interview notes.")),
      section("goals", "Design goals", "", blank("cards", ASK.goals)),
      section("iterations", "Iterations", "", blank("text", ASK.iterations), blank("photo", ASK.iterationsPhoto)),
      section("final", "Final design", "", blank("text", ASK.final), blank("photo", ASK.finalPhoto)),
      section("impact", "Impact", "", blank("text", ASK.impact)),
      section("reflection", "Reflection", "", blank("cards", ASK.learned)),
    ],
  },
};
