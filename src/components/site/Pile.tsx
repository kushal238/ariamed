"use client";

import { memo, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * A day of handwritten prescriptions. Scrolling drops sixty slips over the
 * line until the screen is all paper, then they're pulled into the doctor's
 * phone. Under reduced motion it's the line, a still pile and the phone.
 */
const COUNT = 60;
const FULL_AT = 0.68; // scroll progress at which the last slip lands
const KEEP_AT = 0.76;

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
      left: Math.round(c.x * 100 + (rand() - 0.5) * 8),
      top: Math.round(c.y * 100 + (rand() - 0.5) * 12),
      turn: Math.round((rand() - 0.5) * 44),
      hand: i % HANDS.length,
    }));
})();

const Slip = memo(function Slip({ index, state }: { index: number; state: "waiting" | "down" | "kept" }) {
  const { left, top, turn, hand } = SLIPS[index];
  const transform = {
    waiting: `translate(-50%, -78%) rotate(${turn + 10}deg) scale(1.25)`,
    down: `translate(-50%, -50%) rotate(${turn}deg)`,
    kept: `translate(calc(-50% + ${50 - left}vw), calc(-50% + ${50 - top}vh)) rotate(0deg) scale(0.12)`,
  }[state];
  return (
    <div
      data-slip={state}
      className="absolute w-[210px] border border-border bg-card shadow-soft sm:w-[290px]"
      style={{
        left: `${left}%`,
        top: `${top}%`,
        transform,
        opacity: state === "down" ? 1 : 0,
        // Each landed slip gets its own layer and the rest aren't painted at all;
        // sharing one left pieces of hidden slips on screen.
        visibility: state === "waiting" ? "hidden" : "visible",
        willChange: state === "waiting" ? undefined : "transform, opacity",
        // The top of the pile goes first; each slip fades only as it reaches the phone.
        transition:
          state === "kept"
            ? `transform 600ms cubic-bezier(.6,0,.8,.5) ${(COUNT - index) * 14}ms, opacity 120ms ${(COUNT - index) * 14 + 480}ms`
            : `transform 260ms ease-out, opacity 120ms, visibility 0s ${state === "waiting" ? 120 : 0}ms`,
      }}
    >
      <svg viewBox="0 0 270 380" className="block w-full">
        <path d="M22 28h92M22 37h58M22 84h226" className="stroke-foreground/25" strokeWidth="2.5" />
        <text x="20" y="114" className="fill-foreground/60 font-serif text-[24px] italic">
          Rx
        </text>
        <path d={HANDS[hand]} fill="none" stroke="#2A3B6E" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
});

const VISITS = [
  ["12 Nov 2026", "Viral fever", "Paracetamol 650 mg, 1-0-1, 5 days"],
  ["3 Sep 2026", "Acute gastritis", "Pantoprazole 40 mg, 1-0-0, 5 days"],
  ["21 Jul 2026", "Allergic rhinitis", "Cetirizine 10 mg, 0-0-1, 5 days"],
  ["10 Jun 2026", "Tension headache", "Paracetamol 500 mg, as needed, 3 days"],
];

function Phone({ shown, className }: { shown: boolean; className?: string }) {
  return (
    <div
      aria-hidden="true"
      data-phone={shown}
      className={cn(
        "h-[min(580px,calc(100vh-130px))] w-[284px] overflow-hidden rounded-[44px] border-[9px] border-foreground bg-card px-5 pt-9 shadow-soft",
        !shown && "opacity-0",
        className,
      )}
    >
      <div className="font-serif text-[30px] leading-none">Asha Rao</div>
      <div className="mb-5 mt-2 text-xs text-muted-foreground">34 years, female</div>
      {VISITS.map(([date, diagnosis, medicine], i) => (
        <div key={date} className={cn("border-t py-3.5", i === 0 ? "border-foreground" : "border-border")}>
          <div className="text-[11px] text-muted-foreground">{date}</div>
          <div className="mt-0.5 text-[15px] font-medium">{diagnosis}</div>
          <div className="mt-0.5 text-xs text-[#4A463F]">{medicine}</div>
        </div>
      ))}
    </div>
  );
}

export function Pile() {
  const section = useRef<HTMLElement>(null);
  const [down, setDown] = useState(0);
  const [kept, setKept] = useState(false);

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
      setKept(progress >= KEEP_AT);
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
    <section ref={section} data-pile={kept ? "kept" : down} className="h-[420vh] motion-reduce:h-auto">
      <div className="sticky top-0 flex h-screen items-center justify-center overflow-hidden motion-reduce:static motion-reduce:h-auto motion-reduce:flex-col">
        <h2
          className={cn(
            "text-balance px-5 text-center font-serif text-[52px] leading-none tracking-[-0.02em] motion-reduce:py-20 sm:text-[84px] lg:text-[112px]",
            down === COUNT && "opacity-0 motion-reduce:opacity-100",
          )}
        >
          You&apos;ve been writing all day.
        </h2>
        {/* Waits under the full pile, so it's only seen once the slips go in. */}
        <Phone shown={down === COUNT} className="absolute top-[calc(50%+36px)] -translate-y-1/2 motion-reduce:hidden" />
        <div aria-hidden="true" className="absolute inset-0 motion-reduce:relative motion-reduce:h-[70vh] motion-reduce:w-full motion-reduce:overflow-hidden">
          {SLIPS.map((_, i) => (
            <Slip key={i} index={i} state={kept ? "kept" : i < down ? "down" : "waiting"} />
          ))}
        </div>
        <Phone shown className="mt-16 hidden motion-reduce:block" />
      </div>
    </section>
  );
}
