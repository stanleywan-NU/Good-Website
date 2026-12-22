// "Scroll", written by hand, with a drawn arrow that keeps nudging downward.
export default function ScrollCue() {
  return (
    <div className="relative mt-12 flex items-end gap-3">
      <span className="font-hand text-[30px] leading-none font-bold">Scroll</span>
      <svg
        aria-hidden
        width="34"
        height="60"
        viewBox="0 0 34 60"
        fill="none"
        stroke="currentColor"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="scroll-nudge"
      >
        <path d="M17 4C10 15 23 23 17 34C14 40 18 46 16 54" />
        <path d="M5 41C9 45 12 50 16 55C19 49 24 45 30 42" />
      </svg>
    </div>
  );
}
