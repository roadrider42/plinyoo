/**
 * pages/LandingPage.tsx
 * Marketing Landing Page nach Entwicklungsrichtlinien
 * Zweck: Conversion-optimierte Startseite für neue Nutzer
 *
 * A/B Testing: Verschiedene Hero-Varianten
 * - original: Bisheriger Hero
 * - variant-a: Wissen aufbauen
 * - variant-b: Erfahrung kann man nicht lernen
 * - variant-c: Wissen wird zu Können
 */

import React from "react";
import { useTranslation } from "react-i18next";
import variante from "@/entwurf/variante.json";
import StartA from "./StartA";
import StartB from "./StartB";

import Hero from "@/components/ui/Hero";
import HeroSection1 from "@/components/ui/HeroSection1";
import HeroSection2 from "@/components/ui/HeroSection2";
import HeroSection3 from "@/components/ui/HeroSection3";
import VisionMission from "@/components/ui/VisionMission";
import Roles from "@/components/ui/Roles";
import HowItWorks from "@/components/ui/HowItWorks";
import Examples, { Books } from "@/components/ui/Examples";
import Features from "@/components/ui/Features";
import Wissensuniversum from "@/components/ui/Wissensuniversum";
import Story from "@/components/ui/Story";
import Faq from "@/components/ui/Faq";
import Outcomes from "@/components/ui/Outcomes";
import Pillars from "@/components/ui/Pillars";
import Views from "@/components/ui/Views";
import CTA from "@/components/ui/CTA";

export default function LandingPage() {
  // ENTWURF (Auftrag t_30d0c428): Neu gestaltete Startseite, nur Deutsch (Sprachfassungen folgen nach Freigabe).
  // Welche Variante, steht in src/entwurf/variante.json. Andere Sprachen zeigen die bisherige Startseite.
  const { i18n } = useTranslation();
  const sprache = (i18n.resolvedLanguage || i18n.language || '').split('-')[0];
  if (sprache === 'de') return variante.start === 'b' ? <StartB /> : <StartA />;
  return <BisherigeStartseite />;
}

function BisherigeStartseite() {
  const heroVariant = import.meta.env.VITE_HERO_VARIANT || 'original';

  const renderHero = () => {
    switch (heroVariant) {
      case 'variant-a':
        return <HeroSection1 />;
      case 'variant-b':
        return <HeroSection2 />;
      case 'variant-c':
        return <HeroSection3 />;
      default:
        return <Hero />;
    }
  };

  return (
    <div className="lesbar">
      {renderHero()}
      {/* Entwurf 01.11.2026 (Heiko): Der Blick in die App steht direkt unter dem Hero, dann die Drei Türen
          (Entscheidung 16.10.2026: Rollen früh), dann die Bücher zum Durchspielen. */}
      <Views />
      <Roles />
      <Books />
      <Story />
      <VisionMission />
      <Features />
      <Wissensuniversum />
      <Pillars />
      <Outcomes />
      <Examples />
      <HowItWorks />
      <Faq />
      <CTA />
    </div>
  );
}
