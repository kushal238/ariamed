"use client";

import { memo, useEffect, useRef, useState, type CSSProperties } from "react";
import { cn } from "@/lib/utils";

/**
 * A day of handwritten prescriptions. Scrolling drops sixty slips over the
 * line until the screen is all paper, then they're pulled into the doctor's
 * phone. It records one instruction and writes the prescription, once. The
 * instruction then keeps changing language and the prescription doesn't move.
 * Under reduced motion it's all laid out still.
 */
const COUNT = 60;
// Scroll progress through the section, which is 300vh tall: two screens of scrolling.
const FULL_AT = 0.64; // the last slip lands
const KEEP_AT = 0.68; // they go into the phone
const STOP_AT = 0.74; // where scrolling stops on the phone; past KEEP_AT for any toolbar height
const HOLD_MS = 4500; // scrolling stops until the prescription is written, and a beat more
const INPUTS = ["wheel", "touchstart", "pointerdown", "keydown"];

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

// "In the morning, on an empty stomach, five days", after the medicine's name.
const SAID = [
  ["hi", "सुबह खाली पेट, पाँच दिन"],
  ["te", "ఉదయం పరగడుపున, ఐదు రోజులు"],
  ["ta", "காலையில் வெறும் வயிற்றில், ஐந்து நாள்"],
  ["kn", "ಬೆಳಿಗ್ಗೆ ಖಾಲಿ ಹೊಟ್ಟೆಯಲ್ಲಿ, ಐದು ದಿನ"],
];

// Steps: the slips land, the first language is said, the prescription is
// written, then every later step is the next language.
const DRAFTED = 2;
const STEP_MS = [1100, 1300, 2600];
const LANGUAGE_MS = 1900;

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

function StatusBar() {
  return (
    <div className="relative flex h-11 shrink-0 items-center justify-between px-6 pt-1 text-[12px] font-semibold">
      <span>9:41</span>
      <span className="absolute left-1/2 top-2.5 h-[23px] w-[80px] -translate-x-1/2 rounded-full bg-black" />
      <svg width="50" height="11" viewBox="0 0 50 11" fill="currentColor">
        <path d="M0 7.5h2.4V11H0zM3.7 5.5h2.4V11H3.7zM7.4 3h2.4v8H7.4zM11.1 0h2.4v11h-2.4z" />
        <path d="M18 3.6a8.6 8.6 0 0 1 11.6 0M20 6a5.6 5.6 0 0 1 7.6 0M22.2 8.3a2.6 2.6 0 0 1 3.2 0" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <rect x="33.5" y=".5" width="14" height="10" rx="3" fill="none" stroke="currentColor" opacity=".4" />
        <path d="M35 2h11v7H35zM48.6 3.8v3.4c1-.3 1-3.1 0-3.4z" />
      </svg>
    </div>
  );
}

const Back = () => (
  <svg width="9" height="15" viewBox="0 0 9 15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M7.5 1.5l-6 6 6 6" />
  </svg>
);

/** A filled-in form field from the app, its label sitting on the border. */
function Field({ label, value, style }: { label: string; value: string; style: CSSProperties }) {
  return (
    <div className="relative min-w-0 flex-1 rounded-[7px] border border-input px-2.5 py-[9px] text-[13px] leading-tight">
      <span className="absolute -top-[7px] left-1.5 bg-card px-1 text-[9.5px] text-muted-foreground">{label}</span>
      <div className="whitespace-nowrap" style={style}>
        {value}
      </div>
    </div>
  );
}

const SectionLabel = ({ children }: { children: string }) => (
  <div className="text-[9.5px] font-medium uppercase tracking-[0.06em] text-muted-foreground">{children}</div>
);

/** The doctor app's own recording and new prescription screens. Keep them matching the app. */
function Phone({ drafted, seconds }: { drafted: boolean; seconds: number }) {
  const fill = (order: number) => ({
    opacity: drafted ? 1 : 0,
    transition: drafted ? `opacity 200ms ${450 + order * 170}ms` : "none",
  });
  const button = "absolute w-[3px] rounded-sm bg-[#3A3835]";
  return (
    <div className="relative h-[540px] w-[276px] rounded-[48px] bg-black p-[9px] shadow-[0_0_0_2px_#57534C,0_30px_60px_-25px_rgba(28,27,25,0.55)] lg:h-[min(612px,calc(100vh-120px))] lg:w-[300px]">
      <span className={cn(button, "-left-[4px] top-[96px] h-6")} />
      <span className={cn(button, "-left-[4px] top-[138px] h-11")} />
      <span className={cn(button, "-left-[4px] top-[192px] h-11")} />
      <span className={cn(button, "-right-[4px] top-[156px] h-16")} />
      <div className="relative h-full overflow-hidden rounded-[39px] bg-background">
        <StatusBar />
        <div className="flex h-9 items-center px-4">
          <Back />
        </div>
        <div className="flex flex-col items-center px-4 pt-8">
          <div className="flex items-center gap-2 text-[13px] text-destructive">
            <span className="h-2 w-2 animate-pulse rounded-full bg-destructive ring-4 ring-destructive/20" />
            Recording
          </div>
          <div className="mt-6">
            <Voice />
          </div>
          <div className="mt-5 text-[46px] font-medium leading-none tabular-nums">{`00:${seconds}`}</div>
          <p className="mt-5 text-center text-[11.5px] leading-snug text-muted-foreground">
            Speak naturally with your patient. Keep Aria open until you stop.
          </p>
          <div className="mt-7 flex h-11 w-full items-center justify-center rounded-[7px] bg-primary text-[13.5px] font-semibold text-primary-foreground">
            Stop and draft prescription
          </div>
        </div>

        {/* The draft slides in from the right, the way the app opens it. */}
        <div
          data-sheet={drafted}
          className="absolute inset-0 bg-background transition-transform duration-500 ease-out"
          style={{ transform: drafted ? "none" : "translateX(101%)" }}
        >
          <StatusBar />
          <div className="flex h-9 items-center gap-6 border-b border-border px-4 text-[14px] font-semibold">
            <Back />
            New prescription
          </div>
          <div className="px-4 pt-3.5">
            <div className="font-serif text-[26px] leading-none">Asha Rao</div>
            <div className="mt-1.5 text-[11.5px] text-muted-foreground">34 years</div>
            <p className="mb-4 mt-2 whitespace-nowrap text-[10px] text-muted-foreground lg:text-[11px]">Drafted from the consultation. Check each field.</p>
            <SectionLabel>Rx</SectionLabel>
            <div className="mt-2 rounded-[7px] border border-border bg-card p-3">
              <div className="mb-4 flex justify-between text-[11px] text-muted-foreground">
                <span>Medication 1</span>
                <span className="font-medium">Remove</span>
              </div>
              <div className="flex flex-col gap-3">
                <Field label="Medication name" value="Pantoprazole 40 mg tablet" style={fill(0)} />
                <div className="flex gap-2">
                  <Field label="Dosage" value="1 tablet" style={fill(1)} />
                  <Field label="Frequency" value="1-0-0" style={fill(2)} />
                </div>
                <Field label="Duration" value="5 days" style={fill(3)} />
                <Field label="Instructions" value="On an empty stomach" style={fill(4)} />
              </div>
            </div>
            <div className="my-4 pl-2 text-[12.5px] font-medium text-primary">Add medication</div>
            <SectionLabel>Investigations</SectionLabel>
            <div className="mb-4 mt-2 h-14 rounded-[7px] border border-input bg-card px-3 py-2.5 text-[13px] text-muted-foreground/70">Investigations</div>
            <SectionLabel>Advice</SectionLabel>
            <div className="mt-2 h-14 rounded-[7px] border border-input bg-card px-3 py-2.5 text-[13px] text-muted-foreground/70">Advice</div>
          </div>
        </div>
        <span className="absolute bottom-2 left-1/2 h-1 w-[100px] -translate-x-1/2 rounded-full bg-foreground" />
      </div>
    </div>
  );
}

export function Pile() {
  const section = useRef<HTMLElement>(null);
  const stop = useRef<HTMLDivElement>(null);
  const [down, setDown] = useState(0);
  const [kept, setKept] = useState(false);
  const [talking, setTalking] = useState(false);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setDown(COUNT);
      setStep(DRAFTED);
      return;
    }
    let frame = 0;
    let last = 0;
    let lastY = 0;
    let held = false; // once each time down from the top
    let jumping = false;
    let release = 0;
    const page = document.documentElement.style;
    const hold = () => {
      const y = stop.current!.getBoundingClientRect().top + window.scrollY;
      held = true;
      page.paddingRight = `${window.innerWidth - document.documentElement.clientWidth}px`; // no jump where scrollbars take up room
      page.overflow = "hidden";
      window.scrollTo({ top: y, behavior: "instant" });
      release = window.setTimeout(letGo, HOLD_MS);
    };
    const letGo = () => {
      page.overflow = page.paddingRight = "";
    };
    // "Request access" goes straight to the form, until they scroll themselves.
    const onClick = (event: MouseEvent) => {
      if ((event.target as Element).closest?.('a[href*="#"]')) jumping = true;
    };
    const onInput = () => {
      jumping = false;
    };
    const update = () => {
      frame = 0;
      const { top, height, bottom } = section.current!.getBoundingClientRect();
      const progress = Math.min(1, Math.max(0, -top / (height - window.innerHeight)));
      // Starts with a few slips at a time, then gets away from you.
      setDown(Math.round(COUNT * Math.min(1, progress / FULL_AT) ** 1.3));
      setKept(progress >= KEEP_AT);
      setTalking(progress >= KEEP_AT && bottom > 0);
      if (progress < KEEP_AT) setStep(0);
      if (progress === 0) held = false;
      // Only for someone scrolling through; a jump from far above is left alone.
      if (!held && !jumping && progress >= KEEP_AT && last < KEEP_AT && window.scrollY - lastY < 2 * window.innerHeight) hold();
      last = progress;
      lastY = window.scrollY;
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    document.addEventListener("click", onClick);
    for (const input of INPUTS) window.addEventListener(input, onInput, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      document.removeEventListener("click", onClick);
      for (const input of INPUTS) window.removeEventListener(input, onInput);
      clearTimeout(release);
      letGo();
    };
  }, []);

  useEffect(() => {
    if (!talking) return;
    const timer = setTimeout(() => setStep(step + 1), STEP_MS[step] ?? LANGUAGE_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [talking, step]);

  const language = Math.max(0, step - DRAFTED) % SAID.length;

  // Both wait under the full pile, so they're only seen once the slips go in.
  const revealed = down === COUNT ? "opacity-100" : "opacity-0";

  return (
    <section
      ref={section}
      data-pile={kept ? "kept" : down}
      className="relative h-[300vh] [--phone-x:50vw] [--phone-y:max(546px,calc(100vh-294px))] motion-reduce:h-auto lg:[--phone-x:calc(50vw+290px)] lg:[--phone-y:calc(50vh+36px)]"
    >
      {/* The browser's own stop: a flick on a phone can't carry past the phone. */}
      <div
        ref={stop}
        aria-hidden="true"
        className="absolute h-px w-px [scroll-snap-align:start] [scroll-snap-stop:always] motion-reduce:hidden"
        style={{ top: `calc(${STOP_AT} * (300vh - 100svh))` }}
      />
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
          className={cn(
            "absolute inset-x-5 top-[96px] flex flex-col items-center text-center motion-reduce:static motion-reduce:order-2 lg:inset-x-auto lg:left-[max(32px,calc(50vw-544px))] lg:top-[calc(50%+36px)] lg:-translate-y-1/2 lg:items-start lg:text-left lg:motion-reduce:translate-y-0 lg:motion-reduce:items-center",
            revealed,
          )}
        >
          <h2 className="font-serif text-[60px] leading-none tracking-[-0.02em] lg:text-[128px]">Just talk.</h2>
          <div className="mt-3 lg:mt-10">
            <Voice />
          </div>
          <div className="mt-2 text-[19px] leading-[1.4] lg:mt-6 lg:text-[34px]">
            <p className={cn("transition-opacity duration-300", step === 0 && "opacity-0")}>Pantoprazole forty,</p>
            <div className="grid motion-reduce:block">
              {SAID.map(([lang, words], i) => (
                <p
                  key={lang}
                  lang={lang}
                  data-said={step > 0 && i === language}
                  className={cn(
                    "col-start-1 row-start-1 whitespace-nowrap transition-opacity motion-reduce:opacity-100",
                    step > 0 && i === language ? "opacity-100 duration-300" : "opacity-0 duration-100",
                  )}
                >
                  {words}
                </p>
              ))}
            </div>
          </div>
        </div>
        <div
          data-phone
          aria-hidden="true"
          className={cn("absolute left-[--phone-x] top-[--phone-y] -translate-x-1/2 -translate-y-1/2 motion-reduce:static motion-reduce:order-3 motion-reduce:translate-x-0 motion-reduce:translate-y-0", revealed)}
        >
          <Phone drafted={step >= DRAFTED} seconds={Math.min(12, 10 + step)} />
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
