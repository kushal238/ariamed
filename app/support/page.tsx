import type { Metadata } from "next";
import Link from "next/link";
import { SiteNav } from "@/components/site/SiteNav";
import { SiteFooter } from "@/components/site/SiteFooter";
import { Section } from "@/components/site/Section";

// The App Store listing's support URL points here.
export const metadata: Metadata = {
  title: "Support",
  description: "How to get help with Aria, and what happens to your data.",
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
                from the address you sign in with and tell us what went wrong.
              </p>
              <p>Please don&apos;t put patient details in the email. No names, no photos of prescriptions.</p>
            </section>
            <section className="flex flex-col gap-3">
              <h2 className="text-xl font-medium text-foreground">What Aria is</h2>
              <p>
                Aria is a prescription app for doctors in India. If the patient agrees, it records the consultation and
                drafts the prescription. The doctor fixes anything that&apos;s wrong and sends it, which saves it to the
                patient&apos;s record with that doctor.
              </p>
              <p>
                Aria doesn&apos;t send anything to the patient. The doctor shares the PDF, downloads it or prints it.
              </p>
            </section>
            <section className="flex flex-col gap-3">
              <h2 className="text-xl font-medium text-foreground">Your data</h2>
              <p>
                Records are stored in the United States. You can read how we handle personal and medical information in
                our{" "}
                <Link href="/privacy" className="font-medium text-foreground underline underline-offset-4">
                  privacy policy
                </Link>
                . If you want your account deleted, email us from the address you sign in with.
              </p>
            </section>
          </div>
        </Section>
      </main>
      <SiteFooter />
    </div>
  );
}
