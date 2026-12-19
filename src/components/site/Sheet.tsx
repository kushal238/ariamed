import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** The prescription sheet's letterhead and patient line, shared by every sheet on the page. */
export function SheetHead({ date, diagnosis }: { date: string; diagnosis: ReactNode }) {
  return (
    <>
      <div className="flex items-start justify-between border-b border-foreground pb-3">
        <div>
          <div className="font-serif text-lg">Dr Priya Sharma</div>
          <div className="text-[11px] text-muted-foreground">MBBS, General medicine</div>
        </div>
        <div className="text-right text-[11px] text-muted-foreground">{date}</div>
      </div>
      <div className="flex justify-between gap-3 border-b border-border py-2.5 text-xs">
        <span>
          <span className="text-muted-foreground">Patient</span> Asha Rao, 34 F
        </span>
        {diagnosis}
      </div>
    </>
  );
}

export function SheetRow({ label, rx, children }: { label: string; rx?: boolean; children: ReactNode }) {
  return (
    <div className="contents">
      <dt className={cn("text-muted-foreground", rx && "font-serif text-xl italic leading-none")}>{label}</dt>
      <dd className="m-0">{children}</dd>
    </div>
  );
}
