import { Section } from "./Section";
import { AccessForm } from "./AccessForm";

export function AccessCard() {
  return (
    <Section id="access" className="flex min-h-[calc(100vh-72px)] scroll-mt-[72px] flex-col items-center justify-center py-20 text-center">
      <h2 className="font-serif text-[60px] leading-none tracking-[-0.02em] sm:text-[96px] lg:text-[136px]">Put the pen down.</h2>
      <p className="mb-8 mt-8 text-balance text-lg text-[#4A463F] lg:text-[19px]">Leave your email and we&apos;ll set Aria up with you.</p>
      <AccessForm className="w-full max-w-[460px]" />
      <p className="mt-6 max-w-[460px] text-balance text-sm text-muted-foreground">
        It&apos;s early. We&apos;ve only tested it on computer-generated voices so far, so try it with a colleague before a patient.
      </p>
    </Section>
  );
}
