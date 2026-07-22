import { HeroWatch } from './HeroWatch';
import { LandingNav } from './LandingNav';
import { SignalSitrep } from './SignalSitrep';
import { PlatformPreview } from './PlatformPreview';
import { NetworkPlate } from './NetworkPlate';
import { ArchitectureMesh } from './ArchitectureMesh';
import { ClosingCta, ImpactSection, TeamSection } from './ImpactTeamClose';

/**
 * The SakshamAI landing page — one directed narrative:
 * stakes (Hero) → proof of intelligence (Sitrep) → the product itself
 * (Platform) → engineering credibility (Network plate) → depth
 * (Architecture) → outcome (Impact) → people (Team) → enter (Close).
 *
 * Register: brand surface, but held to the product's own visual system —
 * enterprise strategic-intelligence tone, no military/sci-fi/startup chrome.
 */
export function LandingPage() {
  return (
    <main id="top" className="bg-abyss text-ink">
      <LandingNav />
      <HeroWatch />
      <SignalSitrep />
      <PlatformPreview />
      <NetworkPlate />
      <ArchitectureMesh />
      <ImpactSection />
      <TeamSection />
      <ClosingCta />
    </main>
  );
}

