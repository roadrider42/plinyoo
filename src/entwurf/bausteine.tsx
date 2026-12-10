// src/entwurf/bausteine.tsx — ENTWURF (Auftrag t_30d0c428): gemeinsame Bausteine der neuen Start- und Zugang-Seite.
import { useEffect, useState } from 'react';
import { SprachLink } from '@/components/SprachLink';
import LanguageSwitcher from '@/components/ui/LanguageSwitcher';
import { ANMELDEN, BEISPIEL_KARTE, NAV, PERSON } from './inhalt';

/**
 * Kopf der neuen Seiten: Logo, Hauptweg (Bücher, Für Trainer, Für Teams), „Zugang anfragen“.
 * Mobil: Zugang-Schaltfläche und ein Menü. Das Menü ist eine Schaltfläche mit aria-expanded (wie im Kopf der übrigen Seiten,
 * Prüfung menue-schliessen-615): 44 x 44, X-Symbol im offenen Zustand, Escape schließt. Mitmachen und Investieren stehen im Fuß (Frage 8).
 */
export function EntwurfKopf({ dunkel = false }: { dunkel?: boolean }) {
  const [offen, setOffen] = useState(false);
  useEffect(() => {
    if (!offen) return undefined;
    const zu = (e: KeyboardEvent) => { if (e.key === 'Escape') setOffen(false); };
    document.addEventListener('keydown', zu);
    return () => document.removeEventListener('keydown', zu);
  }, [offen]);
  const text = dunkel ? 'text-white' : 'text-primary';
  const link = dunkel ? 'text-white/85 hover:text-white' : 'text-main-text hover:text-primary';
  return (
    <header className={dunkel ? 'bg-primary' : 'border-b border-border bg-white'}>
      <div className="relative mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-5 py-3 sm:px-8">
        <SprachLink to="/" className={`flex h-11 items-center font-sans text-xl font-bold ${text}`} aria-label="plinyoo, zur Startseite">
          plinyoo
        </SprachLink>
        <nav aria-label="Hauptnavigation" className="hidden items-center gap-6 lg:flex">
          {NAV.map((n) => (
            <a key={n.href} href={n.href} className={`text-[0.95rem] font-medium ${link}`}>{n.label}</a>
          ))}
          <a href={ANMELDEN.href} target="_blank" rel="noopener noreferrer" className={`text-sm ${dunkel ? 'text-white/70 hover:text-white' : 'text-text-muted hover:text-primary'}`}>
            {ANMELDEN.label}
          </a>
        </nav>
        <div className="flex items-center gap-2">
          <div className="hidden lg:block"><LanguageSwitcher /></div>
          <SprachLink
            to="/zugang/"
            className={`flex min-h-[44px] items-center whitespace-nowrap rounded-lg px-4 text-sm font-semibold ${dunkel ? 'bg-white text-primary hover:bg-mist-green' : 'bg-primary text-white hover:bg-primary/90'}`}
          >
            Zugang anfragen
          </SprachLink>
          <div className="lg:hidden">
            <button
              type="button"
              aria-label="Menü"
              aria-expanded={offen}
              aria-controls="entwurf-menue"
              onClick={() => setOffen((o) => !o)}
              className={`relative z-30 flex h-11 w-11 items-center justify-center rounded-lg border ${dunkel ? 'border-white/30 text-white' : 'border-border text-primary'}`}
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d={offen ? 'M6 18L18 6M6 6l12 12' : 'M4 6h16M4 12h16M4 18h16'} />
              </svg>
            </button>
            <div id="entwurf-menue" hidden={!offen} className="absolute right-5 top-[60px] z-20 w-60 rounded-xl border border-border bg-white p-3 shadow-ci-lg sm:right-8">
              {NAV.map((n) => (
                <a key={n.href} href={n.href} className="block rounded-lg px-3 py-3 text-base font-medium text-primary hover:bg-surface-2">{n.label}</a>
              ))}
              <div className="px-3 py-2"><LanguageSwitcher /></div>
              <a href={ANMELDEN.href} target="_blank" rel="noopener noreferrer" className="block rounded-lg px-3 py-3 text-sm text-text-muted hover:bg-surface-2">{ANMELDEN.label}</a>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

/** Wissensnetz als Bild: Knoten und Verweise, fest berechnet (keine Zufallswerte, damit Vorrendern und Browser gleich sind). */
export function Wissensnetz({ className = '', dunkel = false }: { className?: string; dunkel?: boolean }) {
  const P: [number, number][] = [[60, 90], [150, 40], [160, 140], [250, 85], [300, 175], [340, 50], [410, 120], [230, 200], [70, 190], [380, 205]];
  const K: [number, number][] = [[0, 1], [0, 2], [1, 3], [2, 3], [3, 5], [3, 4], [4, 6], [5, 6], [2, 7], [7, 4], [0, 8], [8, 2], [6, 9], [4, 9]];
  const linie = dunkel ? '#6FB3B8' : '#4A6FA5';
  return (
    <svg viewBox="0 0 450 240" role="img" aria-label="Zehn Lernkarten als Punkte, durch Linien miteinander verbunden" className={className} width="450" height="240">
      <g stroke={linie} strokeWidth="1.5" opacity={dunkel ? 0.6 : 0.45}>
        {K.map(([a, b]) => <line key={`${a}-${b}`} x1={P[a][0]} y1={P[a][1]} x2={P[b][0]} y2={P[b][1]} />)}
      </g>
      {P.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i === 3 ? 10 : i % 3 === 0 ? 7 : 5} fill={i === 3 ? '#E3A72F' : dunkel ? '#6FB3B8' : '#4A6FA5'} />
      ))}
    </svg>
  );
}

/**
 * „Wer hinter plinyoo steht“ (V5, Text und Foto von Heiko). `voll`: ganze Fassung mit Überschrift (Startseite).
 * `kurz`: Foto, zwei Sätze und Link auf die ganze Fassung (Unterseiten, Zugang). Das Bild hat feste Maße (600 x 800).
 */
export function PersonBlock({ variante = 'voll', mitH2 = true, id }: { variante?: 'voll' | 'kurz'; mitH2?: boolean; id?: string }) {
  const bild = (
    <img
      src={PERSON.bild.src}
      alt={PERSON.bild.alt}
      width={PERSON.bild.w}
      height={PERSON.bild.h}
      loading="lazy"
      decoding="async"
      className={`h-auto rounded-2xl object-cover ${variante === 'voll' ? 'w-64 max-w-full sm:w-72' : 'w-24 sm:w-28'}`}
    />
  );
  if (variante === 'kurz') {
    return (
      <div data-person="kurz" className="flex items-start gap-4">
        <div className="shrink-0">{bild}</div>
        <div>
          {mitH2 && <h2 className="font-sans text-lg font-bold text-primary">{PERSON.h2}</h2>}
          <p className="mt-1 text-sm leading-relaxed text-main-text">{PERSON.kurz}</p>
          <a href={PERSON.href} className="mt-1 inline-flex min-h-[44px] items-center text-sm font-semibold text-accent underline-offset-4 hover:underline">{PERSON.mehr} &rarr;</a>
        </div>
      </div>
    );
  }
  return (
    <div data-person="voll" id={id} className="max-w-2xl">
      {/* V6: Foto oben, Text darunter in lesbarer Zeilenlänge (Heiko 10.12.2026 16:16) */}
      {bild}
      <p className="mt-2 text-sm font-semibold text-primary">{PERSON.name}</p>
      {mitH2 && <h2 className="mt-6 font-sans text-2xl font-bold text-primary sm:text-3xl">{PERSON.h2}</h2>}
      <div className="mt-4 space-y-4 text-[1.05rem] leading-relaxed text-main-text">
        {PERSON.absaetze.map((a) => <p key={a}>{a}</p>)}
      </div>
    </div>
  );
}

/** Die echte Beispielkarte (Buchseite Dalrymple). */
export function BeispielKarte({ dunkel = false, className = '' }: { dunkel?: boolean; className?: string }) {
  const k = BEISPIEL_KARTE;
  return (
    <article
      aria-label="Beispiel einer Lernkarte"
      className={`rounded-2xl border p-5 text-left shadow-ci-lg ${dunkel ? 'border-white/10 bg-white text-main-text' : 'border-border bg-white text-main-text'} ${className}`}
    >
      <p className="text-xs font-semibold uppercase tracking-wide text-accent">Karte aus {k.buch}</p>
      <h3 className="mt-2 font-sans text-[1.05rem] font-semibold leading-snug text-primary">{k.titel}</h3>
      <p className="mt-2 text-[0.92rem] leading-relaxed">{k.text}</p>
      <p className="mt-3 text-xs text-text-muted"><strong className="font-semibold">Quelle:</strong> {k.quelle}</p>
      <div className="mt-4 rounded-xl bg-mist-green p-3">
        <p className="text-sm font-semibold text-primary">Frage: {k.frage}</p>
        <ul className="mt-2 space-y-1.5 text-sm">
          {k.antworten.map((a) => (
            <li key={a} className="rounded-lg border border-border bg-white px-3 py-2">{a}</li>
          ))}
        </ul>
      </div>
      <p className="mt-3 text-sm"><strong className="font-semibold">Verwandt:</strong> {k.verwandt}</p>
      <a href={k.buchHref} className="mt-3 inline-flex min-h-[44px] items-center text-sm font-semibold text-accent underline-offset-4 hover:underline">
        Das ganze Thema durchspielen &rarr;
      </a>
    </article>
  );
}
