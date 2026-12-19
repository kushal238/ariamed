import { SiteNav } from "@/components/site/SiteNav";
import { Hero } from "@/components/site/Hero";
import { Visit } from "@/components/site/Visit";
import { AccessCard } from "@/components/site/AccessCard";
import { SiteFooter } from "@/components/site/SiteFooter";

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteNav />
      <main className="flex-1">
        <Hero />
        <Visit />
        <AccessCard />
      </main>
      <SiteFooter />
    </div>
  );
}
