"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { PreviewSource } from "./projects";

// The moving picture on a project's card, made from that project's own footage.
// It fills whatever box it's put in, and holds still for reduced motion.

const HOLD_MS = 2600; // how long each picture stays in a fading preview
const SIZES = "(max-width: 767px) 45vw, 440px";

const stillPlease = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function Video({ src, poster }: { src: string; poster: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video = ref.current;
    if (!video || stillPlease()) return;
    video.muted = true;
    video.play().catch(() => {});
  }, []);
  return <video ref={ref} src={src} poster={poster} muted loop playsInline preload="metadata" className="h-full w-full object-cover" />;
}

// Pictures taking turns, one fading into the next.
function Fade({ images }: { images: string[] }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (stillPlease()) return;
    const timer = window.setInterval(() => setShown((i) => (i + 1) % images.length), HOLD_MS);
    return () => window.clearInterval(timer);
  }, [images.length]);
  return images.map((src, i) => (
    <Image key={src} loading="eager" src={src} alt="" fill sizes={SIZES} className="object-cover transition-opacity duration-700" style={{ opacity: i === shown ? 1 : 0 }} />
  ));
}

// Upright slides going past, the way a carousel is swiped through. The set is
// there twice so it can loop without a seam.
function Strip({ images }: { images: string[] }) {
  return (
    <span className="preview-strip flex h-full w-max">
      {[...images, ...images].map((src, i) => (
        <span key={i} className="block h-full pr-2">
          <span className="relative block aspect-[4/5] h-full">
            <Image src={src} alt="" fill loading="eager" sizes="220px" className="object-cover" />
          </span>
        </span>
      ))}
    </span>
  );
}

export default function Preview({ preview }: { preview: PreviewSource }) {
  if (preview.type === "video") return <Video src={preview.src} poster={preview.poster} />;
  if (preview.type === "fade") return <Fade images={preview.images} />;
  if (preview.type === "strip") return <Strip images={preview.images} />;
  // A slow push in on a single picture.
  return <Image loading="eager" src={preview.image} alt="" fill sizes={SIZES} className="preview-push object-cover" />;
}
