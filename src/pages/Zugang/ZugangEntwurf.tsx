// src/pages/Zugang/ZugangEntwurf.tsx — ENTWURF (Auftrag t_30d0c428): zwei Gestaltungen der Zugang-Seite, nur Deutsch.
// Die Logik (Felder, Versand, Messpunkt) bleibt in ZugangPage.tsx unverändert. Hier steht nur die Darstellung.
// Beibehalten, weil Prüfungen darauf zugreifen: input[name=name], input[name=email], ein Formular mit genau einer
// Absendeschaltfläche, KontaktFehlerHinweis direkt darüber, die Erfolgsansicht mit forms.success.title.
import React, { useEffect, useState } from 'react';
import { SprachLink } from '@/components/SprachLink';
import KontaktFehlerHinweis from '@/components/ui/KontaktFehlerHinweis';
import { EntwurfKopf, PersonBlock } from '@/entwurf/bausteine';
import { ROLLEN, ZUGANG, type RolleKey } from '@/entwurf/inhalt';

export type ZugangProps = {
  form: { name: string; email: string; role: string; message: string };
  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => void;
  onSubmit: (e: React.FormEvent) => void;
  laedt: boolean;
  erfolg: boolean;
  fehler: unknown;
  t: (k: string) => string;
};

const feld = 'mt-1 min-h-[48px] w-full rounded-lg border border-border-strong bg-white px-3 py-2 text-base focus:border-accent focus:outline-none focus:ring-2 focus:ring-ring-soft';

function Erfolg({ t }: { t: ZugangProps['t'] }) {
  return (
    <div className="py-12 text-center">
      <h2 className="font-sans text-2xl font-bold text-primary">{t('forms.success.title')}</h2>
      <p className="mt-2 text-lg">{t('forms.success.message')}</p>
      <SprachLink to="/" className="mt-8 inline-flex min-h-[44px] items-center rounded-lg border-2 border-primary px-6 text-sm font-semibold text-primary hover:bg-primary/10">
        {t('forms.back_to_home')}
      </SprachLink>
    </div>
  );
}

function Danach({ dunkel = false }: { dunkel?: boolean }) {
  return (
    <div>
      <h2 className={`font-sans text-lg font-semibold ${dunkel ? 'text-white' : 'text-primary'}`}>{ZUGANG.danach.h2}</h2>
      <ol className="mt-3 space-y-3">
        {ZUGANG.danach.schritte.map((s, i) => (
          <li key={s} className="flex gap-3">
            <span className={`flex h-7 w-7 flex-none items-center justify-center rounded-full text-sm font-bold ${dunkel ? 'bg-highlight text-primary' : 'bg-primary text-white'}`} aria-hidden="true">{i + 1}</span>
            <span className={`pt-0.5 text-[0.95rem] leading-snug ${dunkel ? 'text-white/90' : ''}`}>
              {s}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** A: eine Spalte, Rolle als große Kacheln, „Was danach passiert“ direkt unter dem Absenden. Mobil: alles in einem Zug. */
export function ZugangA({ form, onChange, onSubmit, laedt, erfolg, fehler, t }: ZugangProps) {
  return (
    <div className="bg-main-background text-main-text">
      <EntwurfKopf />
      <main className="mx-auto w-full max-w-2xl px-5 pb-16 pt-8 sm:px-8 sm:pt-12">
        <h1 className="font-sans text-3xl font-bold text-primary sm:text-4xl">{ZUGANG.h1}</h1>
        <p className="mt-2 text-lg">{ZUGANG.lead}</p>
        {erfolg ? <Erfolg t={t} /> : (
          <form onSubmit={onSubmit} className="mt-6 space-y-5 rounded-2xl border border-border bg-white p-5 shadow-ci-hairline sm:p-7">
            <fieldset>
              <legend className="text-sm font-semibold text-primary">{ZUGANG.rolleFrage}</legend>
              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {ZUGANG.rollen.map((r) => (
                  <label key={r.key} className="relative block cursor-pointer">
                    <input type="radio" name="role" value={r.key} checked={form.role === r.key} onChange={onChange} className="peer sr-only" />
                    <span className="flex min-h-[56px] flex-col justify-center rounded-xl border-2 border-border bg-white px-4 py-2 peer-checked:border-primary peer-checked:bg-mist-green peer-focus-visible:ring-2 peer-focus-visible:ring-ring">
                      <span className="font-semibold text-primary">{r.t}</span>
                      {r.x && <span className="text-sm text-text-muted">{r.x}</span>}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            <div>
              <label htmlFor="zugang-name" className="block text-sm font-semibold text-primary">{t('forms.common.name_label')}</label>
              <input id="zugang-name" name="name" autoComplete="name" value={form.name} onChange={onChange} className={feld} required />
            </div>
            <div>
              <label htmlFor="zugang-email" className="block text-sm font-semibold text-primary">{t('forms.common.email_label')}</label>
              <input id="zugang-email" type="email" name="email" autoComplete="email" value={form.email} onChange={onChange} className={feld} required />
            </div>
            <div>
              <label htmlFor="zugang-message" className="block text-sm font-semibold text-primary">{t('forms.access.message_label')} <span className="font-normal text-text-muted">(freiwillig)</span></label>
              <textarea id="zugang-message" name="message" rows={4} value={form.message} onChange={onChange} placeholder={t('forms.access.message_placeholder')} className={feld} />
            </div>
            <KontaktFehlerHinweis fehler={fehler} />
            <button type="submit" disabled={laedt} className="min-h-[52px] w-full rounded-xl bg-primary px-4 py-3 text-base font-semibold text-white hover:bg-primary/90 disabled:opacity-50">
              {laedt ? t('forms.button_sending') : t('forms.access.button')}
            </button>
            <p className="text-center text-sm text-text-muted">{ZUGANG.danach.schritte[1]}</p>
            <p className="text-center text-xs text-text-muted">{t('forms.privacy_notice')} {t('forms.access.origin_note')} <SprachLink to="/datenschutz/" className="underline">{t('forms.privacy_link')}</SprachLink></p>
          </form>
        )}
        {!erfolg && (
          <div className="mt-8 grid gap-6 rounded-2xl bg-mist-green p-5 sm:grid-cols-2 sm:p-7">
            <Danach />
            <PersonBlock variante="kurz" mitH2={false} />
          </div>
        )}
      </main>
    </div>
  );
}

/** B: zwei Spalten ab 1024 px. Links ein dunkles Feld, das je nach Rolle sagt, wofür der Zugang gedacht ist. Rechts das Formular mit Auswahlfeld. */
export function ZugangB({ form, onChange, onSubmit, laedt, erfolg, fehler, t }: ZugangProps) {
  // Das vorgerenderte HTML kennt keine Rolle aus der Adresse (?rolle=…). Damit der Text beim Übernehmen gleich bleibt
  // (React #425, Prüfung hydration-609 Y1-Y3), stehen alle drei Rollentexte immer im Dokument. Nur das Attribut hidden
  // wechselt, und erst nach dem Übernehmen (bereit).
  const [bereit, setBereit] = useState(false);
  useEffect(() => setBereit(true), []);
  const gewaehlt: RolleKey | null = bereit && (['learner', 'curator', 'wegbereiter'] as string[]).includes(form.role) ? (form.role as RolleKey) : null;
  return (
    <div className="bg-white text-main-text">
      <EntwurfKopf dunkel />
      <main className="grid min-h-[70vh] lg:grid-cols-[5fr_6fr]">
        <section className="bg-primary px-5 py-10 text-white sm:px-8 lg:px-12 lg:py-16">
          <div className="mx-auto max-w-md lg:mx-0 lg:ml-auto lg:max-w-lg">
            <h1 className="font-sans text-3xl font-bold leading-tight sm:text-4xl">{ZUGANG.h1}</h1>
            <p className="mt-3 leading-relaxed text-white/85">{ZUGANG.lead}</p>
            <div aria-live="polite" className="mt-6 rounded-xl border border-white/15 bg-white/5 p-4 leading-relaxed">
              {(Object.keys(ROLLEN) as RolleKey[]).map((k) => (
                <div key={k} hidden={gewaehlt !== k}>
                  <p className="text-xs font-semibold uppercase tracking-wide text-soft-teal">{ROLLEN[k].rolle}</p>
                  <p className="mt-1 font-semibold">{ROLLEN[k].kaufmotiv}</p>
                  <a href={ROLLEN[k].mehrHref} className="mt-2 inline-flex min-h-[44px] items-center text-sm font-semibold text-highlight underline-offset-4 hover:underline">{ROLLEN[k].mehr} &rarr;</a>
                </div>
              ))}
              <p className="text-white/80" hidden={gewaehlt !== null}>Wähle rechts deine Rolle. Hier steht dann, wofür der Zugang gedacht ist.</p>
            </div>
            <div className="mt-8 hidden lg:block"><Danach dunkel /></div>
          </div>
        </section>

        <section className="px-5 py-10 sm:px-8 lg:px-12 lg:py-16">
          <div className="mx-auto max-w-md lg:mx-0">
            {erfolg ? <Erfolg t={t} /> : (
              <form onSubmit={onSubmit} className="space-y-5">
                <div>
                  <label htmlFor="zugang-role" className="block text-sm font-semibold text-primary">{ZUGANG.rolleFrage}</label>
                  <select id="zugang-role" name="role" value={form.role} onChange={onChange} className={feld}>
                    <option value="">{t('forms.access.role_placeholder')}</option>
                    {ZUGANG.rollen.map((r) => <option key={r.key} value={r.key}>{r.t}{r.x ? ` — ${r.x}` : ''}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="zugang-name" className="block text-sm font-semibold text-primary">{t('forms.common.name_label')}</label>
                  <input id="zugang-name" name="name" autoComplete="name" value={form.name} onChange={onChange} className={feld} required />
                </div>
                <div>
                  <label htmlFor="zugang-email" className="block text-sm font-semibold text-primary">{t('forms.common.email_label')}</label>
                  <input id="zugang-email" type="email" name="email" autoComplete="email" value={form.email} onChange={onChange} className={feld} required />
                </div>
                <div>
                  <label htmlFor="zugang-message" className="block text-sm font-semibold text-primary">{t('forms.access.message_label')}</label>
                  <textarea id="zugang-message" name="message" rows={5} value={form.message} onChange={onChange} placeholder={t('forms.access.message_placeholder')} className={feld} />
                </div>
                <KontaktFehlerHinweis fehler={fehler} />
                <button type="submit" disabled={laedt} className="min-h-[52px] w-full rounded-xl bg-highlight px-4 py-3 text-base font-semibold text-primary hover:brightness-105 disabled:opacity-50">
                  {laedt ? t('forms.button_sending') : t('forms.access.button')}
                </button>
                <p className="text-xs text-text-muted">{t('forms.privacy_notice')} {t('forms.access.origin_note')} <SprachLink to="/datenschutz/" className="underline">{t('forms.privacy_link')}</SprachLink></p>
              </form>
            )}
            {!erfolg && (
              <div className="mt-8 space-y-6 lg:hidden"><Danach /></div>
            )}
            {!erfolg && <div className="mt-8"><PersonBlock variante="kurz" mitH2={false} /></div>}
          </div>
        </section>
      </main>
    </div>
  );
}
