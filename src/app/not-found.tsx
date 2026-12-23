import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
      <h1 className="m-0 text-[clamp(34px,6vw,58px)] leading-tight font-bold">This page got torn out.</h1>
      <Link href="/" data-cursor-melt className="text-xl font-semibold underline">
        Back to the front
      </Link>
    </div>
  );
}
