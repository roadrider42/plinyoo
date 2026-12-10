// src/entwurf/inhalt.ts — ENTWURF (Auftrag t_30d0c428, Vorschau, nicht freigegeben).
// Texte der neu gestalteten Startseite und der Zugang-Seite, nur Deutsch (Frage 9 der Bestandsaufnahme:
// erst Deutsch, Sprachfassungen folgen nach Freigabe). Herkunft der Sätze steht je Eintrag.
//   [vorhanden]  Wortlaut steht heute schon live (translation.json, Trainer-Seite) und wird nur verschoben.
//   [Entwurf]    neu formuliert aus Leitlinie / Bestandsaufnahme (Vault 24, Abschnitt 3). Nicht freigegeben.
//   PLATZHALTER  wartet auf Heiko. Erscheint in der Vorschau sichtbar so.

export const NAV = [
  { label: 'Bücher', href: '/buch/' },
  { label: 'Für Trainer', href: '/fuer-trainer/' },
  { label: 'Für Teams', href: '/fuer-teams/' },
] as const;

export const ANMELDEN = { label: 'Anmelden', hinweis: 'PLATZHALTER: Ziel klären (heute 404, Frage 8)' } as const;

export type RolleKey = 'learner' | 'curator' | 'wegbereiter';

export const ROLLEN: Record<RolleKey, {
  titel: string; rolle: string; kurz: string; mehr: string; mehrHref: string; kaufmotiv: string;
}> = {
  learner: {
    titel: 'Du willst lernen?',                                   // [vorhanden] roles.learner.title
    rolle: 'Lernende:r',
    kurz: 'Du liest eine Karte, beantwortest die Fragen und entscheidest selbst, wohin es als Nächstes geht.', // [vorhanden, Trainer-Seite „Jede Person geht ihren Weg“, gekürzt]
    mehr: 'Karten ausprobieren',
    mehrHref: '/buch/',
    kaufmotiv: 'Im eigenen Tempo lernen, auf eigenem Weg.',      // [Entwurf] Kaufmotiv laut Leitlinie
  },
  curator: {
    titel: 'Du gibst Wissen weiter?',                            // [Entwurf] statt „Du willst die Welt klüger machen?“ (Zielgruppe Trainer)
    rolle: 'Kurator:in',
    kurz: 'Du bringst dein Wissen in Karten, die nach dem Seminar nutzbar bleiben. Du bleibst der Experte.', // [Entwurf] Kernsatz 2 (Vault 24, Abschnitt 3)
    mehr: 'Mehr für Trainer',
    mehrHref: '/fuer-trainer/',
    kaufmotiv: 'Eigenes Wissen strukturieren, weitergeben und dauerhaft wiederverwendbar machen.', // Leitlinie
  },
  wegbereiter: {
    titel: 'Du führst ein Team?',                                // [vorhanden] roles.wegbereiter.title
    rolle: 'Wegbereiter:in',
    kurz: 'Du sorgst dafür, dass Wissen im Team verfügbar bleibt und jede:r es selbstständig aufbaut.', // [Entwurf] Kernsatz 3
    mehr: 'Mehr für Teams',
    mehrHref: '/fuer-teams/',
    kaufmotiv: 'Sicherstellen, dass Wissen verfügbar bleibt und Mitarbeitende es selbstständig aufbauen.', // Leitlinie
  },
};

// Eine echte Karte von der Buchseite /buch/dalrymple-anarchie/ (content/buecher/dalrymple-anarchie.json, kartenvoll[0]).
export const BEISPIEL_KARTE = {
  buch: 'William Dalrymple: „Anarchie“',
  buchHref: '/buch/dalrymple-anarchie/',
  titel: 'Pfeffer wurde teurer, und London gründete eine Company: von 3 auf 8 Schilling je Pfund',
  text: 'Die Niederländer hatten ein praktisches Monopol auf den Handel mit den Gewürzinseln und hoben den Preis für Pfeffer von 3 auf 8 Schilling je Pfund. Die englische East India Company entstand laut Britannica von 1911, um mit den niederländischen Kaufleuten zu konkurrieren.',
  quelle: 'East India Company, in: Encyclopaedia Britannica, 11. Auflage (1911)',
  frage: 'Von welchem auf welchen Preis hoben die Niederländer den Pfefferpreis je Pfund an?',
  antworten: ['Von 8 auf 3 Schilling', 'Von 3 auf 8 Schilling', 'Von 3 auf 30 Schilling'],
  verwandt: 'Das Handelsmonopol von 1600',
};

export const KARTE_MERKMALE = [
  { t: 'Ein Gedanke je Karte', x: 'Jede Karte ist ein überschaubarer Baustein.' },
  { t: 'Mit Quelle und Fragen', x: 'Du siehst, woher das Wissen kommt, und prüfst, ob du es verstanden hast.' },
  { t: 'Karten verweisen aufeinander', x: 'So entsteht ein Netz. Du entscheidest, wohin du als Nächstes gehst.' },
] as const;

export const GRUNDGEDANKE = {
  h2: 'Erfahrung braucht Wissen als Grundlage',                  // [Entwurf] Rohmaterial Leitlinie
  text: 'Erfahrung lässt sich nicht durch Lernen ersetzen. Aber ohne Wissen wird aus Erfahrung nur schwer Kompetenz. plinyoo legt die Grundlage darunter: eine Wissensbasis aus Lernkarten, die du selbst durchwanderst. Keinen Kurs, den alle in derselben Reihenfolge abarbeiten.', // [Entwurf] Positionierung, Leitlinie Abschnitt 1
};

export const BUECHER = [
  { t: 'Anarchie', a: 'William Dalrymple', href: '/buch/dalrymple-anarchie/' },
  { t: 'Die Kunst, über Geld nachzudenken', a: 'André Kostolany', href: '/buch/kostolany-kunst-ueber-geld-nachzudenken/' },
  { t: 'Zero-Sum Mindset', a: 'Rainer Zitelmann', href: '/buch/zitelmann-zero-sum-mindset/' },
  { t: 'Elon Musk', a: 'Walter Isaacson', href: '/buch/isaacson-elon-musk/' },
  { t: 'Gewaltfreie Kommunikation', a: 'Marshall B. Rosenberg', href: '/buch/gewaltfreie-kommunikation/' },
] as const;

export const FAQ = [
  { f: 'Ersetzen Lernkarten mein Seminar oder meine Erfahrung?', a: 'Nein. Erfahrung, Urteil und Begleitung bleiben bei dir. Die Karten legen die Grundlage darunter: Teilnehmende können sich vorbereiten und finden danach alles wieder.' }, // [vorhanden] Trainer-FAQ
  { f: 'Wie funktioniert das Wiederholen?', a: 'Jede Frage, die jemand beantwortet, bekommt einen Termin, an dem sie wiederkommt. Falsch beantwortet: schon am nächsten Tag. Richtig beantwortet: nach einem Tag, dann nach sechs Tagen, danach in immer größeren Abständen.' }, // [vorhanden] gekürzt
  { f: 'Kann ich meine vorhandenen Texte übernehmen?', a: 'Ja, aus Dateien, Wikipedia-Seiten und Obsidian. Vor dem Import siehst du, was neu ist und was sich ändert. Neue Karten kommen als Entwurf an; Lernende sehen sie erst, wenn du sie freigibst.' }, // [vorhanden] gekürzt
  { f: 'Was kostet plinyoo?', a: 'Für Kuratoren ist ein fester Monatspreis geplant. Wen du einlädst, zahlt nichts für plinyoo. Wir richten dich persönlich ein und sprechen die Bedingungen mit dir ab.' }, // [vorhanden] gekürzt, ohne Zahl
] as const;

export const PERSON = {
  h2: 'Wer hinter plinyoo steht',
  text: 'PLATZHALTER: Foto und kurzer Text zu Heiko. Echte Person, echter Hintergrund, nichts Erfundenes. Wartet auf Freigabe (Frage 7).',
};

export const SCHLUSS = {
  h2: 'Fang mit einer Karte an.',                                // [vorhanden] cta.title
  text: 'Du brauchst keinen Kursplan. Du brauchst eine erste Karte und den Verweis, der dich zur nächsten bringt.', // [vorhanden] cta.subtitle
  cta: 'Ich will dabei sein',
  hinweis: 'Wir melden uns persönlich bei dir.',                 // [vorhanden] cta.hinweis
};

export const ZUGANG = {
  h1: 'Zugang anfragen',
  lead: 'Sag uns kurz, wer du bist und was du lernen oder weitergeben möchtest.', // [vorhanden] forms.access.subtitle
  rolleFrage: 'Ich komme als',
  rollen: [
    { key: 'learner', t: 'Lernende:r', x: 'Ich will Wissen aufbauen.' },
    { key: 'curator', t: 'Kurator:in', x: 'Ich will Wissen weitergeben.' },
    { key: 'wegbereiter', t: 'Wegbereiter:in', x: 'Ich führe ein Team.' },
    { key: 'other', t: 'Etwas anderes', x: '' },
  ],
  danach: {
    h2: 'Was nach dem Absenden passiert',
    schritte: [
      'Deine Anfrage geht an uns.',
      'Wir melden uns persönlich bei dir.',
      'Antwortzeit: PLATZHALTER (Heiko nennt, was er zusagen kann)',
    ],
  },
  person: 'PLATZHALTER: Foto und zwei Sätze zu Heiko, damit klar ist, wer antwortet (Frage 7).',
};
