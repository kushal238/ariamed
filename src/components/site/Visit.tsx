import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Section } from "./Section";
import { SheetHead, SheetRow } from "./Sheet";

/**
 * One patient, in order: she's recorded, the draft comes up, it's fixed and
 * sent, and two months later she's back. The sheets are still pictures of the
 * platform's own screens; the September medicine is misspelt in the draft and
 * right everywhere after it.
 */
const sheet = "rounded-md border border-border bg-card";

function Part({ when, title, text, children }: { when?: string; title: string; text: ReactNode; children: ReactNode }) {
  return (
    <div className="grid items-center gap-7 lg:grid-cols-[1fr_560px] lg:gap-16">
      <div className="max-w-[460px]">
        {when && <p className="mb-2 text-sm text-muted-foreground">{when}</p>}
        <h2 className="text-balance font-serif text-[30px] leading-[1.12] tracking-[-0.01em] lg:text-[36px]">{title}</h2>
        <div className="mt-4 flex flex-col gap-3 text-[17px] leading-relaxed text-[#4A463F]">{text}</div>
      </div>
      {children}
    </div>
  );
}

function Consent() {
  return (
    <div className={cn(sheet, "w-full px-7 py-6 lg:w-[400px]")} aria-label="Asking for consent before recording">
      <div className="font-serif text-[22px]">Asha Rao</div>
      <div className="text-[13px] text-muted-foreground">34 years, female</div>
      <div className="mt-5 flex items-center gap-2.5 border-t border-border pt-5 text-sm">
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" className="shrink-0">
          <rect width="16" height="16" rx="3" className="fill-primary" />
          <path d="M4 8.2 L7 11 L12 5.4" fill="none" stroke="#fff" strokeWidth="1.6" />
        </svg>
        The patient has given verbal consent.
      </div>
      <div className="mt-5 inline-flex h-10 items-center gap-2.5 rounded-full border border-input px-4 text-sm font-medium">
        <span className="h-2 w-2 rounded-full bg-destructive" />
        Start recording
      </div>
    </div>
  );
}

function Draft() {
  return (
    <article className={cn(sheet, "w-full px-7 py-[26px] shadow-soft")} aria-label="The draft, with a medicine to check">
      <SheetHead
        date="3 September 2026"
        diagnosis={
          <span>
            <span className="text-muted-foreground">Diagnosis</span> Acute gastritis
          </span>
        }
      />
      <dl className="grid grid-cols-[84px_1fr] gap-x-3.5 gap-y-3 pt-4 text-[13px] sm:grid-cols-[110px_1fr]">
        <SheetRow label="Complaint">Burning in the upper stomach for 4 days</SheetRow>
        <SheetRow label="Examination">Mild epigastric tenderness</SheetRow>
        <SheetRow label="Rx" rx>
          <div className="w-fit border-b border-foreground font-medium">Pentoprazole 40 mg</div>
          <div className="mt-1 text-muted-foreground">1-0-0, 5 days, before breakfast</div>
          <div className="mt-2 border-l-2 border-foreground pl-2.5">
            Verify the medication name and formulation. No catalog match is selected.
          </div>
        </SheetRow>
        <SheetRow label="Advice">Less chai, no painkillers on an empty stomach</SheetRow>
        <SheetRow label="Follow-up">In 5 days if it still burns</SheetRow>
      </dl>
    </article>
  );
}

function Sent() {
  return (
    <article className={cn(sheet, "w-full px-7 py-5 lg:w-[460px]")} aria-label="The sent prescription">
      <div className="mb-4 flex justify-between gap-3 border-b border-border pb-3 text-xs">
        <span>Asha Rao, 34 F</span>
        <span>Acute gastritis</span>
      </div>
      <dl className="grid grid-cols-[48px_1fr] gap-x-3.5 text-[13px]">
        <SheetRow label="Rx" rx>
          <div className="font-medium">Pantoprazole 40 mg</div>
          <div className="mt-1 text-muted-foreground">1-0-0, 5 days, before breakfast</div>
        </SheetRow>
      </dl>
      <div className="mt-5 flex flex-wrap justify-between gap-x-4 gap-y-1 border-t border-border pt-3 text-[13px] text-muted-foreground">
        <span>Saved 3 September</span>
        <span className="flex gap-4">
          <span className="font-medium text-primary">Share PDF</span>
          <span>Download</span>
        </span>
      </div>
    </article>
  );
}

function History() {
  return (
    <div className={cn(sheet, "w-full px-7 py-6")} aria-label="Asha's past visits">
      <div className="font-serif text-[28px] tracking-[-0.01em]">Asha Rao</div>
      <div className="mb-4 text-[13px] text-muted-foreground">34 years, female. Patient since June 2026</div>
      <ul className="text-sm">
        <li className="border-t border-foreground py-3.5">
          <div className="flex justify-between gap-4">
            <span className="font-medium">3 Sep 2026</span>
            <span>Acute gastritis</span>
          </div>
          <dl className="mt-3 grid grid-cols-[56px_1fr] gap-x-3.5 gap-y-2 text-[13px]">
            <SheetRow label="Rx" rx>
              Pantoprazole 40 mg, 1-0-0, 5 days, before breakfast
            </SheetRow>
            <SheetRow label="Advice">Less chai, no painkillers on an empty stomach</SheetRow>
          </dl>
        </li>
        {[
          ["21 Jul 2026", "Allergic rhinitis"],
          ["10 Jun 2026", "Acute pharyngitis"],
        ].map(([date, diagnosis]) => (
          <li key={date} className="flex justify-between gap-4 border-t border-border py-3 last:pb-0">
            <span className="font-medium">{date}</span>
            <span className="text-[#4A463F]">{diagnosis}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Visit() {
  return (
    <Section id="visit" className="scroll-mt-[72px]">
      <div className="flex flex-col gap-14 border-t border-foreground py-16 lg:gap-16 lg:py-24">
        <Part
          when="3 September"
          title="Say Asha comes in with a burning stomach."
          text={
            <p>
              First you ask if it&apos;s okay to record. She says yes, you tick the box and press Start. Then just talk
              to her the way you would anyway, half Hindi and half English if that&apos;s how you talk.
            </p>
          }
        >
          <Consent />
        </Part>
        <Part
          title="Press Stop and the draft comes up."
          text={
            <>
              <p>
                Please read it. It does get things wrong, and medicine names are the hard ones. Aria looks each one up
                in a drug catalogue (SNOMED CT), and if it can&apos;t find a match it tells you right there on the sheet.
              </p>
              <p>Here you said pantoprazole and it heard something close. So you fix it. You can change anything else too.</p>
            </>
          }
        >
          <Draft />
        </Part>
        <Part
          title="Then you press Send, and it's saved in her record with you."
          text={
            <p>
              Aria doesn&apos;t message her. You share the PDF from your own phone, or print it and hand it to her before
              she goes.
            </p>
          }
        >
          <Sent />
        </Part>
      </div>
      <div className="border-t border-border py-16 lg:py-24">
        <Part
          when="12 November"
          title="Two months later she's back with a fever."
          text={
            <p>
              That&apos;s the visit at the top of this page. She remembers you gave her something for her stomach but not
              what it was. You open her record and September is there, with the pantoprazole and what you said about the
              chai. It only has visits you&apos;ve done in Aria, so on day one it&apos;ll be empty.
            </p>
          }
        >
          <History />
        </Part>
      </div>
    </Section>
  );
}
