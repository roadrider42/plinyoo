// src/entwurf/inhalt.ts — ENTWURF (Auftrag t_30d0c428, Vorschau, nicht freigegeben).
// Texte der neu gestalteten Startseite und der Zugang-Seite, nur Deutsch (Frage 9 der Bestandsaufnahme:
// erst Deutsch, Sprachfassungen folgen nach Freigabe). Herkunft der Sätze steht je Eintrag.
//   [vorhanden]  Wortlaut steht heute schon live (translation.json, Trainer-Seite) und wird nur verschoben.
//   [Entwurf]    neu formuliert aus Leitlinie / Bestandsaufnahme (Vault 24, Abschnitt 3). Nicht freigegeben.
//   Keine sichtbaren Platzhalter in der Vorschau (V7, Heiko 10.12.2026 16:25): was offen ist, steht im Vault-Protokoll, nicht auf der Seite.
import personJson from './person.json';

export const NAV = [
  // V4 (Heiko 10.12.2026 15:46): „Bücher“ ist kein eigener Menüpunkt mehr. Die Bücher bleiben über den Abschnitt „Probier es an einem Buch aus“ und die Fußzeile erreichbar.
  { label: 'Für Lernende', href: '/fuer-lernende/' },                // [Entwurf V3] Heiko 10.12.2026 12:29: auch der einzelne Lernende
  { label: 'Für Kurator:innen', href: '/fuer-trainer/' },            // [Entwurf V4] statt „Für Trainer“: auch Führungskräfte ohne Trainer- oder Coach-Rolle. Adresse bleibt /fuer-trainer/ (Adressänderung braucht Freigabe)
  { label: 'Für Teams', href: '/fuer-teams/' },
  { label: 'Beratung', href: '/lokale-ki-wissensdatenbank/' },      // [Entwurf V2] Beratungs-Seite aus Vault 17, Adresse Arbeitsannahme
] as const;

// Einstieg im Fuß (t_01065eaa): die Punkte des Kopf-Menüs plus „Über uns“ (Anker auf der Startseite) und Zugang. Nur Deutsch,
// darum hier und nicht in translation.json (sonst melden die Sprachseiten deutsche Reste). Zweite Quelle: scripts/seiten-entwurf.mjs.
export const FUSS_EINSTIEG = {
  aria: 'Einstieg',
  titel: 'Einstieg',
  ueberUns: { label: 'Über uns', href: '/#ueber-mich' },
  zugang: { label: 'Zugang anfragen', href: '/zugang/' },
} as const;

// V2 (Rückmeldung Heiko 10.12.2026): Wissensgraph früh auf der Startseite. Der Satz unter der Überschrift steht heute schon live (journey.subtitle).
export const UNIVERSUM = {
  h2: 'Der Wissensgraph: dein Weg durch die Karten',                // [Entwurf]
  lead: 'Jeder Stern ist eine Karte, jede Linie ein Verweis. Such dir einen Stern und geh von dort, wohin es dich zieht: So erschließt du dir deinen eigenen Teil des Wissensuniversums.', // [vorhanden, Buchseite Exponentielle Organisationen]
  thema: 'ismail-exponential-organizations',
} as const;

// V2: Anwendungsbeispiele wieder aufgenommen (standen auf der bisherigen Startseite und fehlten im Entwurf V1).
export const ANWENDUNGEN = {
  h2: 'Anwendungsbeispiele',                                        // [vorhanden] examples.title
  intro: 'Vier Situationen, in denen Wissen auf Karten liegt, die aufeinander verweisen.', // [Entwurf]
  schwerpunkt: {
    eyebrow: 'Schwerpunkt Gastronomie',                             // [Entwurf] Heiko: Thema Gastronomie intensivieren
    titel: 'SpoonUp für die Gastronomie',                           // [vorhanden] examples.spoonup.title
    untertitel: 'Für Gastronomie-Teams',                            // [vorhanden] examples.spoonup.subtitle
    text: 'Rezepte, Weine und Abläufe im Service liegen als Karten vor, die aufeinander verweisen. Dein Team baut sein Wissen selbst auf: vor der Schicht, während der Arbeit und danach.', // [Entwurf] nach spoonup.me (live) „vor der Schicht, während der Arbeit und nach der Arbeit“; vorhandener Satz „Praxisnahes Training für Service-Teams.“ entfällt, weil „Training“ plinyoo in die Kursecke stellt
    link: 'Zu SpoonUp',                                             // [Entwurf] vorher „Mehr erfahren“
    href: 'https://spoonup.me',                                     // [vorhanden] Examples.tsx
  },
  weitere: [
    {
      titel: 'Trainer:innen und Fachleute',                      // [Entwurf V4] auch Führungskräfte, die Wissen weitergeben
      untertitel: 'Aus Unterlagen werden Karten',
      text: 'Notizen, Folien und Skripte werden zu Karten mit Quelle und Fragen. Sie bleiben nach dem Seminar nutzbar.', // [Entwurf] nach /fuer-trainer/ (PR #62)
      link: 'Wie aus Notizen Karten werden',
      href: '/fuer-trainer/#lernkarten-aus-eigenem-wissen',
    },
    {
      titel: 'Betriebe mit viel Material',
      untertitel: 'Wissen aus Ordnern und PDFs',
      text: 'Wir holen Aussagen aus PDFs, Scans und Gesprächsmitschnitten in belegte Bausteine. Auf Wunsch bleibt alles auf deinem Rechner.', // [Entwurf] nach Vault 17
      link: 'Zur Beratung',
      href: '/lokale-ki-wissensdatenbank/',
    },
    {
      titel: 'Neu im Team?',                                       // [Entwurf] Wortlaut aus Vault 02-marketing/32, 6.2; Linktext wie auf /fuer-teams/ (6.1)
      untertitel: '',                                              // Datei 32 sieht keinen Untertitel vor
      text: 'Am ersten Tag ist vieles offen: Wo finde ich was, wen frage ich, was gilt hier? Zehn Karten, jede mit Quelle.',
      link: 'Die Karten durchspielen',
      href: '/thema/erster-arbeitstag/',                          // eigene Adresse, kein Anker. ACHTUNG: Thema steht auf draft (404). Kachel erst zusammen mit dem Thema live (Karte t_3d90a173).
      statisch: true,                                              // statische Seite außerhalb der App: einfacher Link, kein Router-Link
    },
  ],
  eigener: {
    titel: 'Dein Use Case',                                         // [vorhanden] examples.your-use-case.title
    untertitel: 'Deine spezifischen Anforderungen',                 // [vorhanden]
    text: 'Du hast einen Einsatz im Kopf, der hier nicht steht? Schreib uns, worum es geht.', // [Entwurf] statt „Wir entwickeln individuelle Lösungen für deine Herausforderungen.“ (klingt nach Auftragsentwicklung, nicht belegt)
    link: 'Kontakt aufnehmen',                                      // [vorhanden]
    href: '/kontakt/',
  },
} as const;

// V2: Feature-Tabelle (Vorschlag von Heiko: auch zeigen, was heute noch nicht geht, zum Beispiel Mehrsprachigkeit).
// Jede Zeile nennt ihre Quelle. Der Stand je Zeile ist ein Entwurf und muss von Heiko bestätigt werden.
export const FEATURES = {
  h2: 'Was plinyoo heute kann',                                    // [Entwurf V4] ohne „noch nicht“ (Heiko 10.12.2026 15:46: keine Ankündigung von Funktionen)
  intro: 'Diese Funktionen nutzt du heute, je nach Aufgabe.',        // [Entwurf V4]
  // V4: Aufruf statt Ankündigung („Welche Funktion fehlt dir?“, Vorschlag Heiko)
  aufruf: {
    frage: 'Welche Funktion fehlt dir?',
    text: 'Sag uns, was du für deinen Weg brauchst.',
    link: 'Schreib uns',
    href: '/kontakt/',
  },
  // V3 (Heiko 10.12.2026 12:29): auch der einzelne Lernende, mehr vorhandene Funktionen, Mehrsprachigkeit ist umgesetzt.
  // Quelle je Zeile steht im Kommentar. FK = Vault 02-produkt/feature-katalog.md (Stand 18.11.2026), NE = Neuigkeiten der App.
  gruppen: [
    {
      rolle: 'Für Lernende',
      zeilen: [
        { f: 'Karten mit Quelle und Fragen', s: 'heute' },                                            // Buchseiten und Lernkarten auf dieser Seite
        { f: 'Unter jeder Karte siehst du, wohin es weitergeht', s: 'heute' },                       // FK „Rund um eine Karte“ ✅ (Fakten 24.10.2026)
        { f: 'Spaced Repetition: Die Fragen wiederholen sich nach deinem Lerntempo', s: 'heute' },   // FAQ der bisherigen Startseite; FK ✅; V4 allgemeiner (Heiko 10.12.2026 15:46)
        { f: 'Weiterlernen dort, wo du zuletzt warst', s: 'heute' },                                 // FK ✅
        { f: 'Dein Ziel: „Was willst du können?“ ordnet die Liste', s: 'heute' },                    // FK „Dein Ziel“ ✅
        { f: 'Themen folgen und Einladungen annehmen', s: 'heute' },                                 // FK ✅, NE 0.9.322, 0.9.328, 0.9.331 (Fakten offen)
        { f: 'Wolke: alle Karten eines Themas als Bild, mit deinen Stärken und weißen Flecken', s: 'heute' }, // FK ✅, NE 0.9.335; Zusatz V4 Wortlaut Heiko 10.12.2026 15:46
        { f: 'Mehrsprachig lernen: Lernsprache wählen, Karten dort, wo es sie gibt', s: 'heute' },   // FAQ der bisherigen Startseite (zehn Sprachen zur Wahl); Heiko 10.12.2026 12:29 „schon implementiert“
        { f: 'Oberfläche auf Deutsch und Englisch', s: 'heute' },                                    // FAQ der bisherigen Startseite; Code origin/main 09df8ae01 (de, en)
      ],
    },
    {
      rolle: 'Für Kurator:innen',
      zeilen: [
        { f: 'Eigene Karten schreiben und verlinken', s: 'heute' },                                  // FAQ, Bereich „Erstellen“
        // V6 (Heiko 10.12.2026, Hinweis zur Karte): Die Zeile „Webseiten übernehmen“ ist entfernt, den Webseiten-Import gibt es noch nicht. Eine Zeile für Obsidian und Dateien folgt nur, wenn Heiko sie will.
        { f: 'Karten verbinden und Lücken sehen', s: 'heute' },                                      // FK ✅, NE 0.9.333, 0.9.335 (Fakten offen)
        { f: 'Sichtbarkeit wählen: privat, nur für Follower, öffentlich', s: 'heute' },              // FK ✅, NE 0.9.324, 0.9.332
      ],
    },
    {
      rolle: 'Für Wegbereiter:innen',
      zeilen: [
        { f: 'Menschen per Link oder QR-Code in ein Thema holen', s: 'heute' },                      // FK ✅ (QR im Code belegt, live nicht gemessen)
        // V4: Die Zeilen „Auswertung für die Leitung“ und „Pflichtkarten mit Frist, Erinnerung und Zertifikat“ (beide „noch nicht“) sind entfernt (Heiko 10.12.2026 15:46).
      ],
    },
  ],
} as const;

// V3: Botschaft für den einzelnen Lernenden, Abschnitt direkt nach dem Wissensgraph. Funktionen nur aus der Liste oben (belegt).
export const FUER_DICH = {
  eyebrow: 'Für Lernende',
  h2: 'Du lernst für dich? Dann bestimmen deine Ziele den Weg.',   // [Entwurf V4] positiv statt „Dann brauchst du kein Team.“ (Heiko 10.12.2026 15:46)
  lead: 'Du suchst dir ein Thema, liest Karten mit Quelle und beantwortest die Fragen dazu. Wohin du danach gehst, entscheidest du.', // [Entwurf V3]
  punkte: [
    { t: 'Du bestimmst das Ziel', x: 'Sag, was du können willst. Die Liste ordnet sich danach.' },                       // FK „Dein Ziel“
    { t: 'Du folgst Themen', x: 'Öffentliche Themen findest du selbst. Eine Einladung nimmst du an oder lässt sie liegen.' }, // FK Themen folgen
    { t: 'Karten kommen wieder', x: 'Was wackelt, kommt früher wieder. Was sitzt, später.' },                            // FAQ Wiederholen
    { t: 'Du lernst in deiner Sprache', x: 'Wähle eine Lernsprache. Karten erscheinen dort, wo es sie gibt.' },            // FAQ, Heiko 10.12.
  ],
  link: 'Mehr für Lernende',
  href: '/fuer-lernende/',
} as const;

// V7 (Heiko 10.12.2026 16:25, alle Platzhalter entfernen): Ziel wie auf der Live-Seite (Kopf der Startseite), nicht neu erfunden.
export const ANMELDEN = { label: 'Anmelden', href: 'https://app.plinyoo.com/login?redirect=%2Fdashboard' } as const;

export type RolleKey = 'learner' | 'curator' | 'wegbereiter';

export const ROLLEN: Record<RolleKey, {
  titel: string; rolle: string; kurz: string; mehr: string; mehrHref: string; kaufmotiv: string;
}> = {
  learner: {
    titel: 'Du willst für dich lernen?',                          // [Entwurf V3] statt „Du willst lernen?“ (vorhanden): auch ohne Team
    rolle: 'Lernende:r',
    kurz: 'Du lernst allein oder ergänzend zu Team und Kurs. Du liest eine Karte, beantwortest die Fragen und entscheidest selbst, wohin es als Nächstes geht.', // [Entwurf V4] positiv statt „Du brauchst kein Team und keinen Kurs.“ (Heiko 10.12.2026 15:46)
    mehr: 'Mehr für Lernende',
    mehrHref: '/fuer-lernende/',
    kaufmotiv: 'Im eigenen Tempo lernen, auf eigenem Weg.',      // [Entwurf] Kaufmotiv laut Leitlinie
  },
  curator: {
    titel: 'Du gibst Wissen weiter?',                            // [Entwurf] statt „Du willst die Welt klüger machen?“ (Zielgruppe Trainer)
    rolle: 'Kurator:in',
    kurz: 'Du bringst dein Wissen in Karten, die nach dem Seminar nutzbar bleiben. Du bleibst der Experte.', // [Entwurf] Kernsatz 2 (Vault 24, Abschnitt 3)
    mehr: 'Mehr für Kurator:innen',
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

export const ASPEKTE_HEUTE = [
  { t: 'Modularität statt Silos', x: 'Fakten, Zitate und Fragen liegen als Bausteine vor — jeder mit seiner Quelle, jeder verweist auf den nächsten. Nicht eingeklemmt in ein Layout, sondern strukturiert, damit du sie behältst und weitergibst.' },
  { t: 'Kontext & Nutzungsmoment', x: 'Du wählst den Moment und die Sicht: stapeln, listen oder als Netz. Morgens kurz überfliegen, abends vertiefen — auf deinem Gerät, in deinem Tempo.' },
  { t: 'KI als Orchestrator', x: 'Die Bausteine sind so vorbereitet, dass Assistenten und Agenten sie für dich neu zusammenstellen — wenn du sie brauchst, in der Form, in der du sie brauchst.' },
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
  { f: 'Wie passen Lernkarten zu meinem Seminar und meiner Erfahrung?', a: 'Sie ergänzen beides. Erfahrung, Urteil und Begleitung bleiben bei dir. Die Karten legen die Grundlage darunter: Teilnehmende können sich vorbereiten und finden danach alles wieder.' }, // [vorhanden] Trainer-FAQ; V4 positiv formuliert
  { f: 'Wie funktioniert das Wiederholen?', a: 'plinyoo nutzt Spaced Repetition: Die Fragen wiederholen sich in Abständen, die sich nach deinem Lerntempo richten. Was sitzt, kommt später wieder. Was noch wackelt, früher.' }, // V4 allgemeiner (Heiko 10.12.2026 15:46)
  { f: 'Kann ich meine vorhandenen Texte übernehmen?', a: 'Ja, aus Dateien und Obsidian. Vor dem Import siehst du, was neu ist und was sich ändert. Neue Karten kommen als Entwurf an; Lernende sehen sie erst, wenn du sie freigibst.' }, // [vorhanden] gekürzt; V4 „Webseiten“ statt „Wikipedia-Seiten“ (Heiko 10.12.2026 15:46; Webseiten-Import noch nicht gebaut, vor Livegang klären)
  { f: 'Was kostet plinyoo?', a: 'Für Kuratoren ist ein fester Monatspreis geplant. Wen du einlädst, zahlt nichts für plinyoo. Wir richten dich persönlich ein und sprechen die Bedingungen mit dir ab.' }, // [vorhanden] gekürzt, ohne Zahl
] as const;

// V5 (Heiko 10.12.2026 16:05, Notiz „Über mich“): Text und Foto stammen von Heiko selbst. Die Quelle ist person.json
// (auch für die statischen Seiten). Das Foto liegt gekürzt und als WebP unter public/bilder/ (Original 1623 x 3917 px, 7,6 MB).
export const PERSON = personJson;

export const SCHLUSS = {
  h2: 'Fang mit einer Karte an.',                                // [vorhanden] cta.title
  text: 'Du brauchst einen Anfang und ein Ziel. Oder du lässt dich inspirieren, ganz ohne Ziel: Auch das geht. Eine erste Karte und der Verweis zur nächsten genügen.', // [Entwurf V4] positiv, Ziel und Inspiration (Heiko 10.12.2026 15:46); vorher „Du brauchst keinen Kursplan …“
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
    ],
  },
};
