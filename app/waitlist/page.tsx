import type { Metadata } from "next";
import { SiteNav } from "@/components/site/SiteNav";
import { SiteFooter } from "@/components/site/SiteFooter";
import { Section } from "@/components/site/Section";
import { AccessForm } from "@/components/site/AccessForm";

export const metadata: Metadata = {
  title: "Request access",
  description: "Leave your email and we'll write back about setting up Aria at your clinic.",
};

export default function WaitlistPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteNav />
      <main className="flex-1">
        <Section className="py-16 lg:py-24">
          <div className="max-w-[620px]">
            <h1 className="text-balance font-serif text-[40px] leading-[1.05] tracking-[-0.015em] lg:text-[52px]">
              Leave your email and we&apos;ll write back.
            </h1>
            <p className="mb-8 mt-4 text-lg text-[#4A463F]">
              Access is by request right now. We&apos;ll help you set Aria up at your clinic.
            </p>
            <AccessForm />
          </div>
        </Section>
      </main>
      <SiteFooter />
    </div>
  );
}
