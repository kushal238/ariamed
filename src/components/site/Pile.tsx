"use client";

import { memo, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * A day of handwritten prescriptions. Scrolling drops sixty slips over the
 * line until the screen is all paper, then they're swept away and it's empty.
 * Under reduced motion it's a still pile with the line above it.
 */
const COUNT = 60;
const FULL_AT = 0.68; // scroll progress at which the last slip lands
const SWEEP_AT = 0.8;

// Seeded, so the server and the browser draw the same pile.
function random(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

/** One line of doctor's handwriting: loops that lean right, with tall strokes and gaps. */
function scrawl(rand: () => number, x: number, y: number, width: number) {
  let d = "";
  const end = x + width;
  while (x < end - 8) {
    const wordEnd = Math.min(end, x + 24 + rand() * 46);
    d += `M${x.toFixed(1)} ${y.toFixed(1)}`;
    while (x < wordEnd) {
      const w = 3 + rand() * 5;
      const h = rand() < 0.22 ? 13 + rand() * 7 : 3 + rand() * 5;
      const dip = rand() < 0.1 ? 8 : rand() * 2;
      d += `c${(w * 0.9).toFixed(1)} ${(-h * 0.6).toFixed(1)} ${(w * 1.5).toFixed(1)} ${(-h).toFixed(1)} ${(w * 0.7).toFixed(1)} ${(-h).toFixed(1)}`;
      d += `s${(-w * 0.5).toFixed(1)} ${(h + dip).toFixed(1)} ${(w * 0.5).toFixed(1)} ${h.toFixed(1)}`;
      x += w * 1.2;
    }
    x += 7 + rand() * 8;
  }
  return d;
}

const HANDS = Array.from({ length: 8 }, (_, i) => {
  const rand = random(101 + i * 977);
  const lines = [scrawl(rand, 62, 62, 110 + rand() * 60)];
  const medicines = 2 + Math.floor(rand() * 3);
  for (let m = 0; m < medicines; m++) {
    const y = 128 + m * 50;
    lines.push(scrawl(rand, 44, y, 130 + rand() * 70), scrawl(rand, 70, y + 22, 60 + rand() * 60));
  }
  lines.push(scrawl(rand, 165, 350, 75));
  return lines.join("");
});

// The first slips land on the words, then the pile spreads to the edges.
const SLIPS = (() => {
  const rand = random(4242);
  const cells = Array.from({ length: COUNT }, (_, i) => ({ x: (i % 10) / 9, y: Math.floor(i / 10) / 5 }));
  const fromCentre = (c: { x: number; y: number }) => Math.hypot(c.x - 0.5, c.y - 0.5);
  return cells
    .map((c) => ({ ...c, order: fromCentre(c) + rand() * 0.35 }))
    .sort((a, b) => a.order - b.order)
    .map((c, i) => ({
      left: `${(c.x * 100 + (rand() - 0.5) * 8).toFixed(1)}%`,
      top: `${(c.y * 100 + (rand() - 0.5) * 12).toFixed(1)}%`,
      turn: Math.round((rand() - 0.5) * 44),
      hand: i % HANDS.length,
    }));
})();

const Slip = memo(function Slip({ index, state }: { index: number; state: "waiting" | "down" | "swept" }) {
  const { left, top, turn, hand } = SLIPS[index];
  const transform = {
    waiting: `translate(-50%, -78%) rotate(${turn + 10}deg) scale(1.25)`,
    down: `translate(-50%, -50%) rotate(${turn}deg)`,
    swept: `translate(calc(-50% - 130vw - 300px), -70%) rotate(${turn - 50}deg)`,
  }[state];
  return (
    <svg
      data-slip={state}
      viewBox="0 0 270 380"
      className="absolute w-[210px] border border-border bg-card shadow-soft sm:w-[290px]"
      style={{
        left,
        top,
        transform,
        opacity: state === "waiting" ? 0 : 1,
        transition: state === "swept" ? "transform 700ms cubic-bezier(.5,0,.8,.4)" : "transform 260ms ease-out, opacity 120ms",
        transitionDelay: state === "swept" ? `${(COUNT - index) * 6}ms` : "0ms",
      }}
    >
      <path d="M22 28h92M22 37h58M22 84h226" className="stroke-foreground/25" strokeWidth="2.5" />
      <text x="20" y="114" className="fill-foreground/60 font-serif text-[24px] italic">
        Rx
      </text>
      <path d={HANDS[hand]} fill="none" stroke="#2A3B6E" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
});

export function Pile() {
  const section = useRef<HTMLElement>(null);
  const [down, setDown] = useState(0);
  const [swept, setSwept] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setDown(COUNT);
      return;
    }
    let frame = 0;
    const update = () => {
      frame = 0;
      const { top, height } = section.current!.getBoundingClientRect();
      const progress = Math.min(1, Math.max(0, -top / (height - window.innerHeight)));
      // Starts slowly, one slip at a time, then gets away from you.
      setDown(Math.round(COUNT * Math.min(1, progress / FULL_AT) ** 1.7));
      setSwept(progress >= SWEEP_AT);
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <section ref={section} data-pile={swept ? "swept" : down} className="h-[420vh] motion-reduce:h-auto">
      <div className="sticky top-0 flex h-screen items-center justify-center overflow-hidden motion-reduce:static motion-reduce:h-auto motion-reduce:flex-col">
        <h2
          className={cn(
            "px-5 text-center font-serif text-[52px] leading-none tracking-[-0.02em] motion-reduce:py-20 sm:text-[84px] lg:text-[112px]",
            swept && "opacity-0 motion-reduce:opacity-100",
          )}
        >
          Sixty patients today.
        </h2>
        <div aria-hidden="true" className="absolute inset-0 motion-reduce:relative motion-reduce:h-[70vh] motion-reduce:w-full motion-reduce:overflow-hidden">
          {SLIPS.map((_, i) => (
            <Slip key={i} index={i} state={swept ? "swept" : i < down ? "down" : "waiting"} />
          ))}
        </div>
      </div>
    </section>
  );
}
