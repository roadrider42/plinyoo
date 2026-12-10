// src/pages/Home/StartB.tsx — ENTWURF Variante B „Karte zuerst“ (Auftrag t_30d0c428).
// Idee: Das Prinzip zeigen statt beschreiben. Dunkler Einstieg mit Wissensnetz und einer echten Karte; die Rolle folgt danach
// als Auswahlzeilen (aufklappbar), mit einem einzigen Hauptweg nach oben („Ich will dabei sein“).
import React from 'react';
import { useTranslation } from 'react-i18next';
import { SprachLink } from '@/components/SprachLink';
import HeroFaden from '@/components/ui/HeroFaden';
import ZugangHinweis from '@/components/ui/ZugangHinweis';
import Views from '@/components/ui/Views';
import { BeispielKarte, EntwurfKopf, Platzhalter, Wissensnetz } from '@/entwurf/bausteine';
import { BUECHER, FAQ, GRUNDGEDANKE, KARTE_MERKMALE, PERSON, ROLLEN, SCHLUSS, type RolleKey } from '@/entwurf/inhalt';

const REIHE: RolleKey[] = ['learner', 'curator', 'wegbereiter'];

export default function StartB() {
  const { t } = useTranslation();
  return (
    <div className="bg-white text-main-text">
      <EntwurfKopf dunkel />

      {/* 1 Hero: Prinzip sichtbar */}
      <section className="relative overflow-hidden bg-primary text-white">
        <Wissensnetz dunkel className="pointer-events-none absolute -right-24 top-6 h-auto w-[34rem] max-w-none opacity-40 lg:right-0" />
        <div className="relative mx-auto grid w-full max-w-5xl gap-10 px-5 pb-14 pt-10 sm:px-8 sm:pt-16 lg:grid-cols-[1.05fr_1fr] lg:items-center">
          <div>
            <h1 className="font-sans text-[2.25rem] font-bold leading-[1.06] tracking-tight text-balance sm:text-5xl">Lernplattform mit Lernkarten</h1>
            <p className="mt-4 flex max-w-xl flex-wrap items-baseline gap-x-2.5 gap-y-1 text-[1.05rem] leading-snug">
              <s className="text-white/60 decoration-2">{t('hero.faden.contrastFrom')}</s>
              <span className="flex items-baseline gap-2.5"><span className="font-bold text-highlight" aria-hidden="true">→</span><span className="font-semibold">{t('hero.faden.contrastTo')}</span></span>
            </p>
            <p className="mt-3 max-w-xl text-[1.05rem] leading-relaxed text-white/85 sm:text-lg">
              Du weißt, wo du heute stehst und wohin du willst. Den Weg dazwischen findest du auf Karten, die aufeinander verweisen — nicht in einem Kursplan.
            </p>
            <div className="mt-7 flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
              <SprachLink to="/zugang/" className="flex min-h-[52px] items-center justify-center rounded-xl bg-highlight px-8 text-[0.95rem] font-semibold text-primary hover:brightness-105">
                Ich will dabei sein
              </SprachLink>
              <a href="#karte" className="flex min-h-[48px] items-center justify-center text-[0.95rem] font-semibold text-white underline-offset-4 hover:underline">
                Erst eine Karte ansehen &darr;
              </a>
            </div>
            <ZugangHinweis className="mt-2 !text-white/70" />
          </div>
          <div id="karte" className="scroll-mt-4 flex justify-center"><HeroFaden /></div>
        </div>
      </section>

      {/* 2 Drei Merkmale als Streifen */}
      <section className="border-b border-border bg-main-background">
        <ol className="mx-auto grid w-full max-w-5xl gap-0 px-5 sm:px-8 md:grid-cols-3">
          {KARTE_MERKMALE.map((m, i) => (
            <li key={m.t} className="flex gap-4 border-border py-5 md:border-l md:px-6 md:first:border-l-0 md:first:pl-0">
              <span className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-primary text-sm font-bold text-white" aria-hidden="true">{i + 1}</span>
              <span><strong className="block font-semibold text-primary">{m.t}</strong><span className="text-[0.95rem] text-text-muted">{m.x}</span></span>
            </li>
          ))}
        </ol>
      </section>

      {/* 3 Grundgedanke als große Aussage, daneben eine ganze Karte zum Lesen */}
      <section className="mx-auto grid w-full max-w-5xl gap-10 px-5 py-16 sm:px-8 sm:py-24 md:grid-cols-2 md:items-center">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-soft-teal">Warum Karten</p>
          <h2 className="mt-2 font-sans text-3xl font-bold leading-tight text-primary sm:text-4xl">{GRUNDGEDANKE.h2}</h2>
          <p className="mt-5 text-[1.05rem] leading-relaxed sm:text-lg">{GRUNDGEDANKE.text}</p>
        </div>
        <BeispielKarte />
      </section>

      <Views />

      {/* 4 Rollen als Auswahlzeilen */}
      <section className="bg-mist-green">
        <div className="mx-auto w-full max-w-3xl px-5 py-14 sm:px-8 sm:py-20">
          <h2 className="font-sans text-2xl font-bold text-primary sm:text-3xl">Für wen ist das?</h2>
          <p className="mt-2 text-text-muted">Tippe auf deine Rolle. Jede kommt mit einem eigenen Einstieg.</p>
          <div className="mt-6 space-y-3">
            {REIHE.map((key, i) => {
              const r = ROLLEN[key];
              return (
                <details key={key} open={i === 2} className="group rounded-2xl border border-border bg-white open:shadow-ci">
                  <summary className="flex min-h-[64px] cursor-pointer list-none items-center justify-between gap-3 px-5 py-3 [&::-webkit-details-marker]:hidden">
                    <span><span className="block text-xs font-semibold uppercase tracking-wide text-soft-teal">{r.rolle}</span><span className="font-sans text-lg font-semibold text-primary">{r.titel}</span></span>
                    <span aria-hidden="true" className="text-xl text-accent transition-transform group-open:rotate-45">+</span>
                  </summary>
                  <div className="px-5 pb-5">
                    <p className="leading-relaxed text-text-muted">{r.kaufmotiv}</p>
                    <p className="mt-2 leading-relaxed">{r.kurz}</p>
                    <SprachLink to={`/zugang/?rolle=${key}`} className="mt-4 flex min-h-[48px] items-center justify-center rounded-lg bg-primary px-4 text-[0.95rem] font-semibold text-white hover:bg-primary/90 sm:inline-flex sm:px-6">
                      Ich will dabei sein
                    </SprachLink>
                    <ZugangHinweis className="mt-2 md:hidden" />
                    <a href={r.mehrHref} className="mt-1 flex min-h-[44px] items-center text-sm font-semibold text-accent underline-offset-4 hover:underline">{r.mehr} &rarr;</a>
                  </div>
                </details>
              );
            })}
          </div>
          <ZugangHinweis className="mt-3 hidden md:block" />
        </div>
      </section>

      {/* 5 Bücher als Chips */}
      <section className="mx-auto w-full max-w-5xl px-5 py-14 sm:px-8 sm:py-20">
        <h2 className="font-sans text-2xl font-bold text-primary sm:text-3xl">Probier es an einem Buch aus</h2>
        <p className="mt-3 max-w-2xl text-text-muted">Aus Sachbüchern entstehen Themen mit Karten, Quelle und Fragen. Du spielst sie ohne Anmeldung durch.</p>
        <ul className="mt-6 flex flex-wrap gap-3">
          {BUECHER.map((b) => (
            <li key={b.href}>
              <a href={b.href} className="flex min-h-[48px] items-center rounded-full border border-border-strong bg-white px-5 py-2 text-sm font-semibold text-primary hover:bg-surface-2">
                {b.t} <span className="ml-2 font-normal text-text-muted">{b.a}</span>
              </a>
            </li>
          ))}
          <li><a href="/buch/" className="flex min-h-[48px] items-center rounded-full px-4 text-sm font-semibold text-accent underline-offset-4 hover:underline">Alle Bücher &rarr;</a></li>
        </ul>
      </section>

      {/* 6 Person + FAQ in Aufklappern */}
      <section className="bg-main-background">
        <div className="mx-auto grid w-full max-w-5xl gap-10 px-5 py-14 sm:px-8 sm:py-20 md:grid-cols-[1fr_1.4fr]">
          <div>
            <h2 className="font-sans text-2xl font-bold text-primary">{PERSON.h2}</h2>
            <div className="mt-4"><Platzhalter>{PERSON.text}</Platzhalter></div>
          </div>
          <div>
            <h2 className="font-sans text-2xl font-bold text-primary">Häufige Fragen</h2>
            <div className="mt-4 divide-y divide-border rounded-2xl border border-border bg-white">
              {FAQ.map((q) => (
                <details key={q.f} className="group px-5">
                  <summary className="flex min-h-[56px] cursor-pointer list-none items-center justify-between gap-3 py-3 font-semibold text-primary [&::-webkit-details-marker]:hidden">
                    {q.f}<span aria-hidden="true" className="text-accent transition-transform group-open:rotate-45">+</span>
                  </summary>
                  <p className="pb-4 leading-relaxed text-text-muted">{q.a}</p>
                </details>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 7 Schluss */}
      <section className="bg-primary text-white">
        <div className="mx-auto flex w-full max-w-5xl flex-col items-start gap-5 px-5 py-14 sm:px-8 md:flex-row md:items-center md:justify-between">
          <div className="max-w-xl">
            <h2 className="font-sans text-2xl font-bold sm:text-3xl">{SCHLUSS.h2}</h2>
            <p className="mt-2 text-white/80">{SCHLUSS.text}</p>
          </div>
          <div>
            <SprachLink to="/zugang/" className="flex min-h-[52px] items-center justify-center rounded-xl bg-highlight px-8 text-[0.95rem] font-semibold text-primary hover:brightness-105">{SCHLUSS.cta}</SprachLink>
            <p className="mt-2 text-sm text-white/70">{SCHLUSS.hinweis}</p>
          </div>
        </div>
      </section>
    </div>
  );
}
