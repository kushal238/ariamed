import type { Metadata } from "next";
import Link from "next/link";
import { SiteNav } from "@/components/site/SiteNav";
import { SiteFooter } from "@/components/site/SiteFooter";
import { Section } from "@/components/site/Section";

// The App Store listing's support URL points here.
export const metadata: Metadata = {
  title: "Support",
  description: "Get help with Aria, the prescription app for clinics in India.",
};

const SUPPORT_EMAIL = "support@ariamed.ai";

export default function SupportPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteNav />
      <main className="flex-1">
        <Section className="py-16 lg:py-24">
          <div className="flex max-w-[620px] flex-col gap-8 text-lg text-[#4A463F]">
            <h1 className="font-serif text-[40px] leading-[1.05] tracking-[-0.015em] text-foreground lg:text-[52px]">
              Support
            </h1>
            <section className="flex flex-col gap-3">
              <h2 className="text-xl font-medium text-foreground">Contact us</h2>
              <p>
                Email{" "}
                <a href={`mailto:${SUPPORT_EMAIL}`} className="font-medium text-foreground underline underline-offset-4">
                  {SUPPORT_EMAIL}
                </a>{" "}
                with your question and the email address you use to sign in.
              </p>
              <p>Never send patient details by email.</p>
            </section>
            <section className="flex flex-col gap-3">
              <h2 className="text-xl font-medium text-foreground">What Aria is</h2>
              <p>
                Aria is a prescription app for doctors in India. It records the consultation with the patient&apos;s
                consent, drafts the prescription for the doctor to review and sign, and sends it to the patient as a PDF.
              </p>
            </section>
            <section className="flex flex-col gap-3">
              <h2 className="text-xl font-medium text-foreground">Your data</h2>
              <p>
                Read how we handle personal and clinical information in our{" "}
                <Link href="/privacy" className="font-medium text-foreground underline underline-offset-4">
                  privacy policy
                </Link>
                . To delete your account, email us from the address you sign in with.
              </p>
            </section>
          </div>
        </Section>
      </main>
      <SiteFooter />
    </div>
  );
}
