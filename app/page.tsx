import { SiteHeader } from "@/components/SiteHeader";
import { Guarantees, Hero, HowItWorks, SiteFooter } from "@/components/landing/Sections";
import { getCleanverseConfig } from "@/lib/cleanverse/config";
import { monadConfig } from "@/lib/web3/monad";

export default function LandingPage() {
  const { mode } = getCleanverseConfig();

  return (
    <div className="flex min-h-full flex-col bg-bg">
      <SiteHeader active="home" mode={mode} />
      <main id="main" className="flex-1">
        <Hero />
        <HowItWorks />
        <Guarantees />
      </main>
      <SiteFooter network={monadConfig().name} />
    </div>
  );
}
