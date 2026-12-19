import { Section } from "./Section";
import { AccessForm } from "./AccessForm";

/** What isn't done yet, and right beside it the way to ask for access. */
export function AccessCard() {
  return (
    <Section id="access" className="scroll-mt-[72px]">
      <div className="grid items-start gap-10 border-t border-foreground py-16 lg:grid-cols-[1fr_560px] lg:gap-16 lg:py-24">
        <div className="max-w-[460px]">
          <h2 className="font-serif text-[30px] leading-[1.12] tracking-[-0.01em] lg:text-[36px]">
            It&apos;s still early.
          </h2>
          <div className="mt-4 flex flex-col gap-3 text-[17px] leading-relaxed text-[#4A463F]">
            <p>
              So far we&apos;ve only tested the recording on computer-generated voices. A real OPD is louder than that,
              and we don&apos;t know yet how well it&apos;ll do in yours.
            </p>
            <p>
              It won&apos;t check for drug interactions either, so that&apos;s still on you. And there&apos;s no app for
              patients.
            </p>
          </div>
        </div>
        <div className="rounded-md border border-border bg-card p-6 sm:p-10">
          <h3 className="text-balance font-serif text-[26px] leading-tight tracking-[-0.01em]">If you still want to try it, leave your email.</h3>
          <p className="mb-6 mt-3 text-[#4A463F]">
            We&apos;ll write back and set your clinic up with you. Do a practice run with a colleague before you use it
            with a patient.
          </p>
          <AccessForm />
        </div>
      </div>
    </Section>
  );
}
