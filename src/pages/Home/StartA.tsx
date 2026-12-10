// src/pages/Home/StartA.tsx — ENTWURF Variante A „Rollen zuerst“ (Auftrag t_30d0c428).
// Idee: Wer ankommt, sieht in der ersten Bildschirmhöhe, für wen plinyoo ist, und wählt seine Rolle. Hell, ruhig, viel Weiß.
import React from 'react';
import { useTranslation } from 'react-i18next';
import { SprachLink } from '@/components/SprachLink';
import HeroFaden from '@/components/ui/HeroFaden';
import ZugangHinweis from '@/components/ui/ZugangHinweis';
import Views from '@/components/ui/Views';
import { EntwurfKopf, Platzhalter } from '@/entwurf/bausteine';
import { BUECHER, FAQ, GRUNDGEDANKE, KARTE_MERKMALE, PERSON, ROLLEN, SCHLUSS, type RolleKey } from '@/entwurf/inhalt';

const REIHE: RolleKey[] = ['learner', 'curator', 'wegbereiter'];

export default function StartA() {
  const { t } = useTranslation();
  return (
    <div className="bg-white text-main-text">
      <EntwurfKopf />

      {/* 1 Hero mit Rollenwahl */}
      <section className="bg-main-background">
        <div className="mx-auto w-full max-w-5xl px-5 pb-12 pt-10 sm:px-8 sm:pt-16">
          <p className="text-sm font-semibold uppercase tracking-wide text-soft-teal">Wissen, wenn es darauf ankommt</p>
          <h1 className="mt-3 max-w-3xl font-sans text-[2.25rem] font-bold leading-[1.08] tracking-tight text-primary text-balance sm:text-5xl">
            Lernplattform mit Lernkarten
          </h1>
          <p className="mt-4 flex max-w-2xl flex-wrap items-baseline gap-x-2.5 gap-y-1 text-[1.05rem] leading-snug">
            <s className="text-text-muted decoration-2">{t('hero.faden.contrastFrom')}</s>
            <span className="flex items-baseline gap-2.5"><span className="font-bold text-accent" aria-hidden="true">→</span><span className="font-semibold text-primary">{t('hero.faden.contrastTo')}</span></span>
          </p>
          <p className="mt-3 max-w-2xl text-[1.05rem] leading-relaxed sm:text-lg">
            Du weißt, wo du heute stehst und wohin du willst. Den Weg dazwischen findest du auf Karten, die aufeinander verweisen — nicht in einem Kursplan.
          </p>

          <h2 className="mt-9 text-sm font-semibold text-text-muted">Wo stehst du? Such dir deinen Einstieg aus.</h2>
          <div className="mt-3 grid gap-3 md:grid-cols-3">
            {REIHE.map((key) => {
              const r = ROLLEN[key];
              return (
                <div key={key} className="flex flex-col rounded-2xl border border-border bg-white p-5 shadow-ci-hairline">
                  <p className="text-xs font-semibold uppercase tracking-wide text-soft-teal">{r.rolle}</p>
                  <h3 className="mt-1 font-sans text-lg font-semibold text-primary">{r.titel}</h3>
                  <p className="mt-2 flex-1 text-[0.95rem] leading-relaxed text-text-muted">{r.kurz}</p>
                  <SprachLink
                    to={`/zugang/?rolle=${key}`}
                    className="mt-4 flex min-h-[48px] items-center justify-center rounded-lg bg-primary px-4 text-[0.95rem] font-semibold text-white hover:bg-primary/90"
                  >
                    Ich will dabei sein
                  </SprachLink>
                  <ZugangHinweis className="mt-2 text-center md:hidden" />
                  <a href={r.mehrHref} className="mt-1 flex min-h-[44px] items-center justify-center text-sm font-semibold text-accent underline-offset-4 hover:underline">
                    {r.mehr} &rarr;
                  </a>
                </div>
              );
            })}
          </div>
          <ZugangHinweis className="mt-3 hidden md:block" />
        </div>
      </section>

      {/* 2 Grundgedanke */}
      <section className="mx-auto w-full max-w-3xl px-5 py-14 sm:px-8 sm:py-20">
        <h2 className="font-sans text-2xl font-bold text-primary sm:text-3xl">{GRUNDGEDANKE.h2}</h2>
        <p className="mt-4 text-[1.05rem] leading-relaxed sm:text-lg">{GRUNDGEDANKE.text}</p>
      </section>

      {/* 3 So sieht eine Karte aus */}
      <section className="bg-mist-green">
        <div className="mx-auto grid w-full max-w-5xl gap-10 px-5 py-14 sm:px-8 sm:py-20 md:grid-cols-2 md:items-center">
          <div>
            <h2 className="font-sans text-2xl font-bold text-primary sm:text-3xl">So sieht eine Karte aus</h2>
            <ul className="mt-5 space-y-4">
              {KARTE_MERKMALE.map((m) => (
                <li key={m.t} className="flex gap-3">
                  <span className="mt-1 h-2.5 w-2.5 flex-none rounded-full bg-highlight" aria-hidden="true" />
                  <span><strong className="block font-semibold text-primary">{m.t}</strong><span className="text-text-muted">{m.x}</span></span>
                </li>
              ))}
            </ul>
          </div>
          <HeroFaden />
        </div>
      </section>

      {/* 4 Zum Durchspielen */}
      <Views />
      <section className="mx-auto w-full max-w-5xl px-5 py-14 sm:px-8 sm:py-20">
        <h2 className="font-sans text-2xl font-bold text-primary sm:text-3xl">Probier es an einem Buch aus</h2>
        <p className="mt-3 max-w-2xl text-text-muted">Aus Sachbüchern entstehen Themen mit Karten, Quelle und Fragen. Du spielst sie ohne Anmeldung durch.</p>
        <ul className="mt-6 divide-y divide-border rounded-2xl border border-border">
          {BUECHER.map((b) => (
            <li key={b.href}>
              <a href={b.href} className="flex min-h-[56px] items-center justify-between gap-4 px-5 py-3 hover:bg-surface-2">
                <span><strong className="font-semibold text-primary">{b.t}</strong><span className="block text-sm text-text-muted">{b.a}</span></span>
                <span aria-hidden="true" className="text-accent">&rarr;</span>
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-4"><a href="/buch/" className="inline-flex min-h-[44px] items-center text-sm font-semibold text-accent underline-offset-4 hover:underline">Alle Bücher ansehen &rarr;</a></p>
      </section>

      {/* 5 Person */}
      <section className="mx-auto w-full max-w-3xl px-5 pb-14 sm:px-8">
        <h2 className="font-sans text-2xl font-bold text-primary">{PERSON.h2}</h2>
        <div className="mt-4"><Platzhalter>{PERSON.text}</Platzhalter></div>
      </section>

      {/* 6 FAQ */}
      <section className="bg-main-background">
        <div className="mx-auto w-full max-w-3xl px-5 py-14 sm:px-8 sm:py-20">
          <h2 className="font-sans text-2xl font-bold text-primary sm:text-3xl">Häufige Fragen</h2>
          <dl className="mt-6 space-y-6">
            {FAQ.map((q) => (
              <div key={q.f}>
                <dt className="font-semibold text-primary">{q.f}</dt>
                <dd className="mt-1 leading-relaxed text-text-muted">{q.a}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* 7 Schluss */}
      <section className="bg-primary text-white">
        <div className="mx-auto w-full max-w-3xl px-5 py-14 text-center sm:px-8 sm:py-20">
          <h2 className="font-sans text-2xl font-bold sm:text-3xl">{SCHLUSS.h2}</h2>
          <p className="mx-auto mt-3 max-w-xl text-white/80">{SCHLUSS.text}</p>
          <SprachLink to="/zugang/" className="mt-7 inline-flex min-h-[52px] items-center justify-center rounded-xl bg-white px-8 text-[0.95rem] font-semibold text-primary hover:bg-mist-green">
            {SCHLUSS.cta}
          </SprachLink>
          <p className="mt-3 text-sm text-white/70">{SCHLUSS.hinweis}</p>
        </div>
      </section>
    </div>
  );
}
