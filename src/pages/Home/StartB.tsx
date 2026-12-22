// src/pages/Home/StartB.tsx — ENTWURF Variante B „Karte zuerst“ (Auftrag t_30d0c428).
// Idee: Das Prinzip zeigen statt beschreiben. Dunkler Einstieg mit Wissensnetz und einer echten Karte; die Rolle folgt danach
// als Auswahlzeilen (aufklappbar), mit einem einzigen Hauptweg nach oben („Ich will dabei sein“).
import React from 'react';
import { useTranslation } from 'react-i18next';
import { SprachLink } from '@/components/SprachLink';
import HeroFaden from '@/components/ui/HeroFaden';
import ZugangHinweis from '@/components/ui/ZugangHinweis';
import Views from '@/components/ui/Views';
import Wissensuniversum from '@/components/ui/Wissensuniversum';
import { BeispielKarte, EntwurfKopf, PersonBlock, Wissensnetz } from '@/entwurf/bausteine';
import {ANWENDUNGEN, BUECHER, FAQ, FEATURES, FUER_DICH, GRUNDGEDANKE, KARTE_MERKMALE, ROLLEN, SCHLUSS, UNIVERSUM, type RolleKey, ASPEKTE_HEUTE} from '@/entwurf/inhalt';

const REIHE: RolleKey[] = ['learner', 'curator', 'wegbereiter'];

export default function StartB() {
  const { t } = useTranslation();
  return (
    <div className="bg-white text-main-text">
      <EntwurfKopf dunkel />

      {/* 1 Hero: Prinzip sichtbar */}
      <section className="relative overflow-hidden bg-primary text-white">
        <Wissensnetz dunkel className="pointer-events-none absolute -right-12 top-4 h-auto w-[16rem] max-w-none opacity-25 sm:right-0 sm:top-6 lg:right-0 lg:w-[34rem] lg:opacity-40" />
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
            <p className="mt-3 max-w-xl text-[1.05rem] font-semibold leading-snug text-white">
              Du lernst allein, auf Einladung oder im Team. Beginne mit deinem Ziel oder mit deiner Neugier.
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

      {/* V2 (Heiko 10.12.2026): Der Wissensgraph gehört auf die erste Seite. Direkt unter dem Einstieg, spielbar, Kartenliste erst auf Wunsch. */}
      <div id="wissensgraph" className="scroll-mt-4 border-b border-border bg-white">
        <Wissensuniversum
          titel={UNIVERSUM.h2}
          lead={UNIVERSUM.lead}
          startThema={UNIVERSUM.thema}
          kompakt
          className="mx-auto w-full max-w-5xl px-5 py-12 sm:px-8 sm:py-16"
        />
      </div>

      {/* V3 (Heiko 10.12.2026 12:29): Botschaft für den einzelnen Lernenden */}
      <section id="fuer-dich" className="border-b border-border bg-mist-green" aria-labelledby="fuer-dich-h">
        <div className="mx-auto w-full max-w-5xl px-5 py-12 sm:px-8 sm:py-16">
          <p className="text-sm font-semibold uppercase tracking-wide text-soft-teal">{FUER_DICH.eyebrow}</p>
          <h2 id="fuer-dich-h" className="mt-2 font-sans text-2xl font-bold text-primary sm:text-3xl">{FUER_DICH.h2}</h2>
          <p className="mt-3 max-w-2xl text-[1.05rem] leading-relaxed">{FUER_DICH.lead}</p>
          <ul className="mt-7 grid gap-4 sm:grid-cols-2">
            {FUER_DICH.punkte.map((p) => (
              <li key={p.t} className="rounded-2xl border border-border bg-white p-5">
                <strong className="block font-sans text-lg font-semibold text-primary">{p.t}</strong>
                <span className="mt-1 block leading-relaxed text-text-muted">{p.x}</span>
              </li>
            ))}
          </ul>
          <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-5">
            <a href={FUER_DICH.href} className="flex min-h-[48px] items-center justify-center rounded-lg bg-primary px-6 text-[0.95rem] font-semibold text-white hover:bg-primary/90">
              {FUER_DICH.link}
            </a>
            <a href="/buch/" className="flex min-h-[44px] items-center text-[0.95rem] font-semibold text-accent underline-offset-4 hover:underline">Erst eine Karte ausprobieren &rarr;</a>
          </div>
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
      {/* 2b Drei Aspekte — was heute schon da ist (Heiko 21.12.2026), nicht als Änderung gerahmt */}
      <section className="border-b border-border bg-white">
        <div className="mx-auto w-full max-w-5xl px-5 py-12 sm:px-8">
          <h2 className="font-sans text-2xl font-bold tracking-tight text-main-text sm:text-3xl">Was du heute schon hast</h2>
          <div className="mt-8 grid gap-8 md:grid-cols-3">
            {ASPEKTE_HEUTE.map((a) => (
              <div key={a.t}>
                <h3 className="font-semibold text-primary">{a.t}</h3>
                <p className="mt-2 text-[0.95rem] leading-relaxed text-text-muted">{a.x}</p>
              </div>
            ))}
          </div>
        </div>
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

      {/* V2: Anwendungsbeispiele, Schwerpunkt Gastronomie (SpoonUp) */}
      <section className="bg-main-background" aria-labelledby="anwendungen-h">
        <div className="mx-auto w-full max-w-5xl px-5 py-14 sm:px-8 sm:py-20">
          <h2 id="anwendungen-h" className="font-sans text-2xl font-bold text-primary sm:text-3xl">{ANWENDUNGEN.h2}</h2>
          <p className="mt-2 max-w-2xl text-text-muted">{ANWENDUNGEN.intro}</p>
          <div className="mt-8 grid gap-5 md:grid-cols-2">
            <a
              href={ANWENDUNGEN.schwerpunkt.href}
              target="_blank"
              rel="noopener noreferrer"
              className="flex flex-col rounded-2xl border-2 border-highlight bg-white p-6 shadow-ci-hairline hover:shadow-ci md:col-span-2 md:flex-row md:items-center md:gap-8 md:p-8"
            >
              <span aria-hidden="true" className="mb-4 flex h-14 w-14 flex-none items-center justify-center rounded-full bg-amber-100 text-3xl md:mb-0">🥄</span>
              <span className="flex-1">
                <span className="block text-xs font-semibold uppercase tracking-wide text-soft-teal">{ANWENDUNGEN.schwerpunkt.eyebrow}</span>
                <span className="mt-1 block font-sans text-xl font-semibold text-primary sm:text-2xl">{ANWENDUNGEN.schwerpunkt.titel}</span>
                <span className="block text-sm text-text-muted">{ANWENDUNGEN.schwerpunkt.untertitel}</span>
                <span className="mt-3 block leading-relaxed">{ANWENDUNGEN.schwerpunkt.text}</span>
              </span>
              <span className="mt-5 flex min-h-[48px] items-center justify-center rounded-xl bg-highlight px-6 text-[0.95rem] font-semibold text-primary md:mt-0 md:flex-none">
                {ANWENDUNGEN.schwerpunkt.link} &rarr;
              </span>
            </a>
            {ANWENDUNGEN.weitere.map((w, i) => {
              // Bei ungerader Zahl füllt die letzte Kachel die Zeile, damit im Raster keine Lücke bleibt.
              const breit = i === ANWENDUNGEN.weitere.length - 1 && ANWENDUNGEN.weitere.length % 2 === 1;
              const knopf = `mt-4 flex min-h-[48px] items-center justify-center rounded-lg bg-primary px-4 text-[0.95rem] font-semibold text-white hover:bg-primary/90${breit ? ' md:mt-0 md:flex-none md:px-6' : ''}`;
              return (
                <div key={w.titel} className={`flex flex-col rounded-2xl border border-border bg-white p-6${breit ? ' md:col-span-2 md:flex-row md:items-center md:justify-between md:gap-6' : ''}`}>
                  <div className="flex flex-grow flex-col">
                    <h3 className="font-sans text-lg font-semibold text-primary">{w.titel}</h3>
                    {w.untertitel ? <p className="text-sm text-text-muted">{w.untertitel}</p> : null}
                    <p className="mt-3 flex-grow leading-relaxed">{w.text}</p>
                  </div>
                  {'statisch' in w && w.statisch ? (
                    <a href={w.href} className={knopf}>{w.link}</a>
                  ) : (
                    <SprachLink to={w.href} className={knopf}>{w.link}</SprachLink>
                  )}
                </div>
              );
            })}
            <div className="flex flex-col rounded-2xl border border-dashed border-border-strong bg-white p-6 md:col-span-2 md:flex-row md:items-center md:justify-between md:gap-6">
              <div>
                <h3 className="font-sans text-lg font-semibold text-primary">{ANWENDUNGEN.eigener.titel}</h3>
                <p className="text-sm text-text-muted">{ANWENDUNGEN.eigener.untertitel}</p>
                <p className="mt-2 leading-relaxed">{ANWENDUNGEN.eigener.text}</p>
              </div>
              <SprachLink to={ANWENDUNGEN.eigener.href} className="mt-4 flex min-h-[48px] items-center justify-center rounded-lg border-2 border-primary px-6 text-[0.95rem] font-semibold text-primary hover:bg-surface-2 md:mt-0 md:flex-none">
                {ANWENDUNGEN.eigener.link}
              </SprachLink>
            </div>
          </div>
        </div>
      </section>

      {/* 4 Rollen als Auswahlzeilen */}
      <section className="bg-mist-green">
        <div className="mx-auto w-full max-w-3xl px-5 py-14 sm:px-8 sm:py-20">
          <h2 className="font-sans text-2xl font-bold text-primary sm:text-3xl">Für wen ist das?</h2>
          <p className="mt-2 text-text-muted">Tippe auf deine Rolle. Jede kommt mit einem eigenen Einstieg.</p>
          <div className="mt-6 space-y-3">
            {REIHE.map((key, i) => {
              const r = ROLLEN[key];
              return (
                <details key={key} open={i === 0} className="group rounded-2xl border border-border bg-white open:shadow-ci">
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

      {/* V2: Feature-Tabelle. V4: nur, was heute geht; keine Ankündigungen, dafür der Aufruf „Welche Funktion fehlt dir?“ */}
      <section className="mx-auto w-full max-w-5xl px-5 py-14 sm:px-8 sm:py-20" aria-labelledby="features-h">
        <h2 id="features-h" className="font-sans text-2xl font-bold text-primary sm:text-3xl">{FEATURES.h2}</h2>
        <p className="mt-2 max-w-2xl text-text-muted">{FEATURES.intro}</p>
        <div className="mt-6 overflow-hidden rounded-2xl border border-border bg-white">
          <table className="w-full border-collapse text-left">
            <caption className="sr-only">{FEATURES.h2}</caption>
            <tbody className="divide-y divide-border">
              {FEATURES.gruppen.map((g) => (
                <React.Fragment key={g.rolle}>
                  <tr className="bg-main-background"><th scope="colgroup" colSpan={2} className="px-4 py-2 text-left text-xs font-semibold uppercase tracking-wide text-soft-teal sm:px-5">{g.rolle}</th></tr>
                  {g.zeilen.map((z) => (
                    <tr key={z.f}>
                      <td className="w-10 px-4 py-3 text-center text-primary sm:px-5" aria-hidden="true">✓</td>
                      <td className="py-3 pr-4 sm:pr-5">{z.f}</td>
                    </tr>
                  ))}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-dashed border-border-strong bg-white p-6 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
          <div>
            <h3 className="font-sans text-lg font-semibold text-primary">{FEATURES.aufruf.frage}</h3>
            <p className="mt-1 text-text-muted">{FEATURES.aufruf.text}</p>
          </div>
          <SprachLink to={FEATURES.aufruf.href} className="flex min-h-[48px] items-center justify-center rounded-lg bg-primary px-6 text-[0.95rem] font-semibold text-white hover:bg-primary/90 sm:flex-none">
            {FEATURES.aufruf.link}
          </SprachLink>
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

      {/* 6 Person: Foto oben, Text darunter (V6) */}
      <section id="ueber-mich" className="mx-auto w-full max-w-5xl scroll-mt-6 px-5 py-14 sm:px-8 sm:py-20">
        <PersonBlock variante="voll" />
      </section>

      {/* 7 FAQ in Aufklappern */}
      <section className="bg-main-background">
        <div className="mx-auto w-full max-w-5xl px-5 py-14 sm:px-8 sm:py-20">
          <div className="max-w-3xl">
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

      {/* 8 Schluss */}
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
