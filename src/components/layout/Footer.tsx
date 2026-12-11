/**
 * ui.Footer.tsx
 * 
 * Zweck: Footer-Komponente für Landing Pages mit Marken-Information und Navigation
 * Verantwortlichkeiten:
 * - Darstellung von plinyoo-Branding und Kontaktinformationen
 * - Navigation zu wichtigen Seiten (Datenschutz, Impressum, etc.)
 * - Responsive Grid-Layout für verschiedene Bildschirmgrößen
 * - Konsistente Farbgebung mit plinyoo-Design-System
 * 
 * Anti-Beispiele:
 * - Geschäftslogik oder State-Management
 * - Direkte API-Aufrufe
 * - Komplexe Interaktionen (reine Präsentationskomponente)
 */

import { SprachLink } from '@/components/SprachLink';
import { useTranslation } from 'react-i18next';
import SocialLinks from '@/components/ui/SocialLinks';
import { BAUJAHR } from '@/lib/baujahr';
import { FUSS_EINSTIEG, NAV } from '@/entwurf/inhalt';
import { GRUNDSPRACHE } from '@/routes/seiten';

// Zielgröße für Tipps mit dem Finger (44 x 44 px, wie im Kopf-Menü).
const LINK = 'inline-flex min-h-[44px] items-center text-white/70 hover:text-white transition-colors';

export default function Footer() {
  const { t, i18n } = useTranslation();
  // Die Einstiegsseiten (Lernende, Kurator:innen, Teams, Beratung) gibt es nur auf Deutsch. Auf den übrigen
  // Sprachseiten bleibt der Fuß, wie er war, statt deutsche Beschriftungen in eine fremde Sprache zu setzen.
  const sprache = (i18n.resolvedLanguage || i18n.language || GRUNDSPRACHE).slice(0, 2);
  const mitEinstieg = sprache === GRUNDSPRACHE;

  return (
    <footer className="bg-primary text-white">
      <div className="max-w-7xl mx-auto px-6 py-12">
        <div className="flex flex-col md:flex-row justify-between items-start gap-8">
          {/* Branding */}
          <div className="w-full md:w-1/3">
            <h3 className="font-bold font-sans text-xl text-white">plinyoo</h3>
            <p className="text-sm text-white/70 mt-2">{t('footer.brand.subtitle')}</p>
            <SocialLinks className="mt-2" linkClassName="min-h-[44px] min-w-[44px] justify-center text-white/70 hover:text-white" />
          </div>
          <div className="flex w-full flex-col gap-6 md:w-auto">
            {/* Einstieg: dieselben Punkte wie im Kopf, dazu Über uns und Zugang (nur Deutsch). Die vier Einstiegsseiten sind
                statische Seiten außerhalb der App, darum einfache Links (wie im Kopf), kein Router-Link. */}
            {mitEinstieg && (
              <nav aria-label={FUSS_EINSTIEG.aria}>
                <p className="text-xs font-semibold uppercase tracking-wide text-white/60">{FUSS_EINSTIEG.titel}</p>
                <ul className="mt-1 grid grid-cols-2 gap-x-8 text-sm sm:grid-cols-3">
                  {NAV.map((n) => (
                    <li key={n.href}><a href={n.href} className={LINK}>{n.label}</a></li>
                  ))}
                  <li><a href={FUSS_EINSTIEG.ueberUns.href} className={LINK}>{FUSS_EINSTIEG.ueberUns.label}</a></li>
                  <li><SprachLink to={FUSS_EINSTIEG.zugang.href} className={LINK}>{FUSS_EINSTIEG.zugang.label}</SprachLink></li>
                </ul>
              </nav>
            )}
            {/* Links */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-8 text-sm w-full md:w-auto">
              <SprachLink to="/impressum/" className={LINK}>{t('footer.links.imprint')}</SprachLink>
              <SprachLink to="/datenschutz/" className={LINK}>{t('footer.links.privacy')}</SprachLink>
              <SprachLink to="/urheberrecht/" className={LINK}>{t('footer.links.copyright')}</SprachLink>
              <SprachLink to="/mitmachen/" className={LINK}>{t('footer.links.join')}</SprachLink>
              <SprachLink to="/investieren/" className={LINK}>{t('footer.links.invest')}</SprachLink>
              <SprachLink to="/kontakt/" className={LINK}>{t('footer.links.contact')}</SprachLink>
            </div>
          </div>
        </div>
        {/* Copyright */}
        <div className="mt-12 pt-8 border-t border-white/10 text-center text-xs text-white/50">
          &copy; {BAUJAHR} plinyoo. {t('footer.copyright')}
        </div>
      </div>
    </footer>
  );
}
