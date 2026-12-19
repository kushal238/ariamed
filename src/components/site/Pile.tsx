"use client";

import { memo, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * A day of handwritten prescriptions. Scrolling drops sixty slips over the
 * line until the screen is all paper, then they're pulled into the doctor's
 * phone. The phone stays put while the same instruction is said in four
 * languages. Under reduced motion all of it is laid out still, top to bottom.
 */
const COUNT = 60;
const FULL_AT = 0.4; // scroll progress at which the last slip lands
const KEEP_AT = 0.45;
const TALK_AT = 0.54; // the first language holds until here, then the rest share what's left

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
    kept: `translate(calc(-50% + var(--phone-x) - ${left}vw), calc(-50% + var(--phone-y) - ${top}vh)) rotate(0deg) scale(0.12)`,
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

// "After food", said four ways.
const SAID = [
  ["hi", "खाने के बाद"],
  ["te", "భోజనం తర్వాత"],
  ["ta", "சாப்பிட்ட பிறகு"],
  ["kn", "ಊಟದ ನಂತರ"],
];

const EARLIER = [
  ["3 Sep 2026", "Acute gastritis"],
  ["21 Jul 2026", "Allergic rhinitis"],
  ["10 Jun 2026", "Tension headache"],
];

function Voice() {
  return (
    <div aria-hidden="true" className="flex h-10 items-center gap-[5px]">
      {[10, 22, 34, 18, 40, 26, 14, 30, 38, 20, 12, 28, 36, 16, 24, 10].map((height, i) => (
        <span
          key={i}
          className="w-[3px] animate-voice rounded-full bg-destructive motion-reduce:animate-none"
          style={{ height, animationDelay: `${-i * 170}ms` }}
        />
      ))}
    </div>
  );
}

function Phone() {
  return (
    <div className="h-[min(560px,calc(100vh-340px))] w-[272px] overflow-hidden rounded-[44px] border-[9px] border-foreground bg-card px-5 pt-8 shadow-soft motion-reduce:h-[560px] lg:h-[min(600px,calc(100vh-130px))] lg:w-[300px]">
      <div className="text-[11px] text-muted-foreground">12 Nov 2026</div>
      <div className="mt-1 font-serif text-[30px] leading-none">Asha Rao</div>
      <div className="mt-2 text-xs text-muted-foreground">Viral fever</div>
      <div className="mt-4 border-t border-foreground pt-4">
        <div className="text-[15px] font-medium">Paracetamol 650 mg</div>
        <div className="mt-0.5 text-[13px] text-[#4A463F]">1-0-1, 5 days</div>
        <div className="mt-2 font-serif text-[34px] leading-none text-primary">After food</div>
      </div>
      <div className="mt-6">
        {EARLIER.map(([date, diagnosis]) => (
          <div key={date} className="flex justify-between border-t border-border py-3 text-xs">
            <span className="text-muted-foreground">{date}</span>
            <span>{diagnosis}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function Pile() {
  const section = useRef<HTMLElement>(null);
  const [down, setDown] = useState(0);
  const [kept, setKept] = useState(false);
  const [language, setLanguage] = useState(0);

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
      const share = (1 - TALK_AT) / (SAID.length - 1);
      setLanguage(Math.max(0, Math.min(SAID.length - 1, Math.floor((progress - TALK_AT) / share) + 1)));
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

  // Both wait under the full pile, so they're only seen once the slips go in.
  const revealed = down === COUNT ? "opacity-100" : "opacity-0";

  return (
    <section
      ref={section}
      data-pile={kept ? "kept" : down}
      className="h-[650vh] [--phone-x:50vw] [--phone-y:calc(100vh-24px-min(280px,50vh-170px))] motion-reduce:h-auto lg:[--phone-x:calc(50vw+290px)] lg:[--phone-y:calc(50vh+36px)]"
    >
      <div className="sticky top-0 flex h-screen items-center justify-center overflow-hidden motion-reduce:static motion-reduce:h-auto motion-reduce:flex-col motion-reduce:gap-16 motion-reduce:pb-20">
        <h2
          className={cn(
            "text-balance px-5 text-center font-serif text-[52px] leading-none tracking-[-0.02em] motion-reduce:pt-20 sm:text-[84px] lg:text-[112px]",
            down === COUNT && "opacity-0 motion-reduce:opacity-100",
          )}
        >
          You&apos;ve been writing all day.
        </h2>
        <div
          data-talk={language}
          className={cn(
            "absolute inset-x-5 top-[96px] flex flex-col items-center text-center motion-reduce:static motion-reduce:order-2 lg:inset-x-auto lg:left-[calc(50vw-544px)] lg:top-[calc(50%+36px)] lg:-translate-y-1/2 lg:items-start lg:text-left lg:motion-reduce:translate-y-0 lg:motion-reduce:items-center",
            revealed,
          )}
        >
          <h2 className="font-serif text-[60px] leading-none tracking-[-0.02em] lg:text-[128px]">Just talk.</h2>
          <div className="mt-3 lg:mt-10">
            <Voice />
          </div>
          <div className="mt-2 grid text-[30px] leading-[1.5] lg:mt-5 lg:text-[48px]">
            {SAID.map(([lang, words], i) => (
              <p
                key={lang}
                lang={lang}
                className={cn(
                  "col-start-1 row-start-1 transition-opacity duration-300 motion-reduce:row-auto motion-reduce:opacity-100",
                  i === language ? "opacity-100" : "opacity-0",
                )}
              >
                {words}
              </p>
            ))}
          </div>
        </div>
        <div
          data-phone
          aria-hidden="true"
          className={cn("absolute left-[--phone-x] top-[--phone-y] -translate-x-1/2 -translate-y-1/2 motion-reduce:static motion-reduce:order-3 motion-reduce:translate-x-0 motion-reduce:translate-y-0", revealed)}
        >
          <Phone />
        </div>
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 motion-reduce:relative motion-reduce:order-1 motion-reduce:h-[70vh] motion-reduce:w-full motion-reduce:overflow-hidden">
          {SLIPS.map((_, i) => (
            <Slip key={i} index={i} state={kept ? "kept" : i < down ? "down" : "waiting"} />
          ))}
        </div>
      </div>
    </section>
  );
}
