// scripts/seiten-entwurf.mjs — ENTWURF (Auftrag t_30d0c428): neu gestaltete deutsche Fassung der Seiten "Für Trainer" und "Für Teams".
// Wird von scripts/seiten.mjs aufgerufen, wenn content/seiten/<seite>/seite.json das Feld "entwurf" trägt ("trainer" oder "teams").
// Die anderen Sprachen der Trainer-Seite bleiben bei der bisherigen Vorlage in seiten.mjs (Sprachfassungen folgen nach Freigabe).
// Zwei Gestaltungen: "a" (hell, ruhig) und "b" (dunkler Einstieg, Aufklapper, feste Schaltfläche am Telefon).
// Welche, steht in src/entwurf/variante.json (Schlüssel trainer, teams).
// Gegenüber der bisherigen Vorlage: kein utm_ auf internen Links (Befund F07), Hauptweg Bücher / Für Trainer / Für Teams,
// Mitmachen und Investieren im Fuß.
import { readFileSync } from 'node:fs';

const SITE = 'https://www.plinyoo.com';

export const esc = (s) =>
  String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const escInline = (s) => esc(s).replace(/&lt;(\/?(?:strong|em))&gt;/g, '<$1>');
const fuelle = (s, werte) => String(s).replace(/\{(\w+)\}/g, (_, k) => werte[k] ?? '');

const NAV = [['Für Lernende', '/fuer-lernende/'], ['Für Kurator:innen', '/fuer-trainer/'], ['Für Teams', '/fuer-teams/'], ['Beratung', '/lokale-ki-wissensdatenbank/']]; // V4: kein eigener Menüpunkt „Bücher“ (Heiko 10.12.2026 15:46); „Für Kurator:innen“ statt „Für Trainer“, Adresse bleibt

/* ------------------------------------------------------------------ Gestaltung */

const BASIS = `
:root{--bg:#F4F5F7;--ink:#141A1F;--muted:#5B6672;--line:#D7DEE6;--teal:#6FB3B8;--teal-d:#3E8A90;--mist:#E6F0EF;--amber:#E3A72F;--graphite:#1C2A33;--surface2:#F8FAFC;--blue:#4A6FA5}
*{box-sizing:border-box}
html{scroll-behavior:smooth}
body{margin:0;background:#fff;color:var(--ink);font:17px/1.55 "IBM Plex Sans",-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;-webkit-font-smoothing:antialiased}
a{color:var(--graphite)}
.wrap{max-width:1000px;margin:0 auto;padding:0 20px}
.sprachen{background:var(--surface2);border-bottom:1px solid var(--line);font-size:13px}
.sprachen .wrap{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:0 8px;padding-top:0;padding-bottom:0}
.sprachen a{color:var(--muted);text-decoration:none;padding:12px 4px}
.sprachen a[aria-current]{color:var(--graphite);font-weight:700}
header.top{position:relative;border-bottom:1px solid var(--line);background:#fff}
header.top .wrap{display:flex;align-items:center;justify-content:space-between;gap:10px;padding-top:8px;padding-bottom:8px}
header.top .logo{display:flex;align-items:center;min-height:44px;font-weight:700;font-size:21px;text-decoration:none;color:var(--graphite)}
header.top .haupt-nav{display:none;align-items:center;gap:24px}
header.top .haupt-nav a{font-size:15.5px;font-weight:500;color:var(--ink);text-decoration:none}
header.top .rechts{display:flex;align-items:center;gap:8px}
header.top details{position:static}
header.top summary{display:flex;align-items:center;justify-content:center;width:44px;height:44px;border:1px solid var(--line);border-radius:10px;cursor:pointer;list-style:none;font-size:20px;color:var(--graphite)}
header.top summary::-webkit-details-marker{display:none}
header.top .menue{position:absolute;right:20px;top:58px;z-index:20;width:240px;padding:10px;background:#fff;border:1px solid var(--line);border-radius:12px;box-shadow:0 10px 30px rgba(16,24,40,.18)}
header.top .menue a{display:block;padding:12px;border-radius:8px;text-decoration:none;font-weight:500;color:var(--graphite)}
header.top .menue a:hover{background:var(--surface2)}
.klein-link{font-size:13.5px;color:var(--muted);padding:10px 12px;display:block}
.btn{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:12px 20px;border-radius:10px;border:2px solid var(--graphite);color:var(--graphite);font-weight:600;text-decoration:none;background:#fff;margin:0 10px 10px 0;line-height:1.3}
.btn:hover{background:var(--mist)}
.btn.haupt{background:var(--graphite);color:#fff}
.btn.haupt:hover{background:#12202a}
header.top .btn{margin:0;padding:8px 14px;font-size:15px;min-height:44px}
.eyebrow{display:inline-block;margin:0 0 14px;padding:4px 12px;border-radius:999px;background:var(--mist);font-size:13px;font-weight:600;color:var(--teal-d)}
.hinweis{font-size:14px;color:var(--muted);margin:0 0 6px}
.sek{padding:52px 0}
.sek.alt{background:var(--surface2);border-top:1px solid var(--line);border-bottom:1px solid var(--line)}
.sek h2{margin:0 0 12px;font-size:clamp(23px,4.2vw,31px);line-height:1.2;color:var(--graphite)}
.sek p{max-width:68ch}
.sek .lead{color:var(--muted)}
ul.punkte{margin:12px 0 16px;padding-left:22px;max-width:68ch}
ul.punkte li{margin:6px 0}
.karten3{display:grid;grid-template-columns:1fr;gap:14px;margin-top:18px}
.k3{background:#fff;border:1px solid var(--line);border-radius:14px;padding:20px}
.k3 h3{margin:0 0 8px;font-size:18px;color:var(--graphite)}
.k3 p{margin:0;font-size:15.5px;color:var(--muted)}
.rolle-t{margin:0 0 4px;font-size:12px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:var(--teal-d)}
.schritte{counter-reset:s}
.schritt{counter-increment:s}
.schritt h3::before{content:counter(s);display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;margin-right:10px;border-radius:50%;background:var(--graphite);color:#fff;font-size:14px}
.betont{font-weight:600;color:var(--graphite)}
.kennz{font-size:14px;font-weight:600;color:var(--muted);margin:6px 0 0}
.quelle{font-size:14px;color:var(--muted);margin:6px 0 0}
.lk h3{margin:30px 0 8px;font-size:20px;color:var(--graphite)}
.vn{display:grid;grid-template-columns:1fr;gap:14px;margin:18px 0;align-items:start}
.vnk{background:#fff;border:1px solid var(--line);border-radius:14px;padding:16px}
.vnk.nach{background:var(--mist);border-color:var(--teal)}
.vnk .vn-t{margin:0 0 8px;font-size:14px;font-weight:700;color:var(--teal-d)}
.vnk p{margin:0 0 8px;font-size:15.5px}
.vnk .vn-h{font-size:17px;font-weight:700;color:var(--graphite)}
.vnk dl{margin:10px 0 0;font-size:15px}
.vnk dt{font-weight:600;color:var(--graphite);margin-top:6px}
.vnk dd{margin:0;color:var(--muted)}
.lk-ablauf{padding-left:22px;max-width:68ch}
.lk-ablauf li{margin:10px 0}
.lk-ablauf strong{display:block}
.faq h3{margin:26px 0 6px;font-size:18px;color:var(--graphite)}
.faq p{margin:0}
.faq details{border-bottom:1px solid var(--line)}
.faq summary{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:56px;padding:10px 0;cursor:pointer;list-style:none;font-weight:600;color:var(--graphite)}
.faq summary::-webkit-details-marker{display:none}
.faq summary::after{content:"+";font-size:22px;color:var(--blue);flex:none}
.faq details[open] summary::after{content:"–"}
.faq details p{padding:0 0 16px}
.person-kurz{display:flex;gap:16px;align-items:flex-start;margin:26px 0 0;max-width:68ch}
.person-kurz img{flex:none;width:96px;height:auto;border-radius:14px}
.person-kurz h3{margin:0 0 4px;font-size:18px;color:var(--graphite)}
.person-kurz p{margin:0 0 6px;font-size:15px}
.person-kurz a{display:inline-flex;align-items:center;min-height:44px;font-weight:600}
@media(min-width:640px){.person-kurz img{width:112px}}
.box-beratung{margin-top:26px;padding:18px 20px;border:1px solid var(--line);border-left:4px solid var(--amber);border-radius:12px;background:var(--surface2);max-width:68ch}
.box-beratung h3{margin:0 0 6px;font-size:18px;color:var(--graphite)}
.box-beratung p{margin:0 0 8px}
.abschluss{background:var(--graphite);color:#fff;padding:56px 0}
.abschluss h2{margin:0 0 12px;font-size:clamp(23px,4.2vw,31px);color:#fff}
.abschluss p{margin:0 0 18px;color:#D3DEE6;max-width:68ch}
.abschluss .btn.haupt{background:#fff;color:var(--graphite);border-color:#fff}
.abschluss .btn.haupt:hover{background:#E6F0EF}
.abschluss .klein{font-size:15px}
.abschluss a:not(.btn){color:#fff}
footer{padding:26px 0 90px;font-size:14px;color:var(--muted)}
footer .wrap{display:flex;flex-wrap:wrap;gap:6px 18px}
footer a{color:var(--muted);padding:12px 0}
.netz{width:100%;height:auto;max-width:440px}
@media(min-width:768px){
body{font-size:18px}
.karten3{grid-template-columns:repeat(3,1fr)}
.karten3.vier{grid-template-columns:repeat(2,1fr)}
.vn{grid-template-columns:1fr 1fr}
footer{padding-bottom:30px}
}
@media(min-width:960px){
header.top .haupt-nav{display:flex}
header.top details{display:none}
}
header.top .btn{white-space:nowrap}
header.top .haupt-nav a,header.top .haupt-nav span{white-space:nowrap}
`;

// A: hell und ruhig. Einstieg links Text, rechts das Wissensnetz als Bild.
const CSS_A = `
.hero{padding:44px 0 36px;background:var(--bg)}
.hero .wrap{display:grid;grid-template-columns:1fr;gap:28px;align-items:center}
.hero h1{margin:0 0 16px;font-size:clamp(31px,6vw,50px);line-height:1.1;color:var(--graphite);letter-spacing:-.02em}
.hero .lead{font-size:19px;color:var(--muted);margin:0 0 24px;max-width:56ch}
.hero .sprung{font-weight:600}
.hero-bild{display:none}
@media(min-width:900px){.hero{padding:72px 0 64px}.hero .wrap{grid-template-columns:1.15fr .85fr}.hero-bild{display:block}}
.sek.alt h2::before{content:"";display:block;width:36px;height:4px;border-radius:2px;background:var(--amber);margin-bottom:14px}
`;

// B: dunkler Einstieg mit Karte, Aufklapper, feste Schaltfläche am Telefon.
const CSS_B = `
header.top{background:var(--graphite);border-bottom:0}
header.top .logo,header.top .haupt-nav a{color:#fff}
header.top .btn{background:#fff;color:var(--graphite);border-color:#fff}
header.top summary{color:#fff;border-color:rgba(255,255,255,.35)}
.hero{padding:36px 0 44px;background:var(--graphite);color:#fff}
.hero .wrap{display:grid;grid-template-columns:1fr;gap:28px;align-items:start}
.hero .eyebrow{background:rgba(111,179,184,.18);color:#BDE3E6}
.hero h1{margin:0 0 16px;font-size:clamp(30px,6vw,46px);line-height:1.1;color:#fff;letter-spacing:-.02em}
.hero .lead{font-size:19px;color:#D3DEE6;margin:0 0 24px;max-width:56ch}
.hero .hinweis{color:#B3C0CD}
.hero .sprung{color:#fff;font-weight:600}
.hero .btn.haupt{background:var(--amber);border-color:var(--amber);color:var(--graphite)}
.hero .vnk{box-shadow:0 10px 30px rgba(0,0,0,.35);color:var(--ink)}
.hero-bild{display:block}
@media(min-width:900px){.hero{padding:64px 0 60px}.hero .wrap{grid-template-columns:1.05fr .95fr}}
.sek.alt{background:var(--mist)}
.sticky{position:fixed;left:0;right:0;bottom:0;z-index:30;padding:10px 16px calc(10px + env(safe-area-inset-bottom));background:#fff;border-top:1px solid var(--line);box-shadow:0 -6px 20px rgba(16,24,40,.12);transform:translateY(110%);transition:transform .25s}
.sticky.sichtbar{transform:none}
.sticky .btn{display:flex;width:100%;margin:0}
@media(min-width:768px){.sticky{display:none}}
details.auf{border-top:1px solid var(--line)}
details.auf summary{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:56px;padding:10px 0;cursor:pointer;list-style:none;font-size:18px;font-weight:600;color:var(--graphite)}
details.auf summary::-webkit-details-marker{display:none}
details.auf summary::after{content:"+";font-size:22px;color:var(--blue)}
details.auf[open] summary::after{content:"–"}
details.auf p{margin:0 0 16px}
`;

/* ------------------------------------------------------------------ Bausteine */

function netz() {
  const P = [[60, 90], [150, 40], [160, 140], [250, 85], [300, 175], [340, 50], [410, 120], [230, 200], [70, 190], [380, 205]];
  const K = [[0, 1], [0, 2], [1, 3], [2, 3], [3, 5], [3, 4], [4, 6], [5, 6], [2, 7], [7, 4], [0, 8], [8, 2], [6, 9], [4, 9]];
  const l = K.map(([a, b]) => `<line x1="${P[a][0]}" y1="${P[a][1]}" x2="${P[b][0]}" y2="${P[b][1]}"/>`).join('');
  const p = P.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i === 3 ? 10 : i % 3 === 0 ? 7 : 5}" fill="${i === 3 ? '#E3A72F' : '#4A6FA5'}"/>`).join('');
  return `<svg class="netz" viewBox="0 0 450 240" width="450" height="240" role="img" aria-label="Zehn Lernkarten als Punkte, durch Linien miteinander verbunden"><g stroke="#4A6FA5" stroke-width="1.5" opacity=".45">${l}</g>${p}</svg>`;
}

function kopfHead(t, alle, css, entwurf) {
  const url = `${SITE}${t.pfad}`;
  const alternates = alle.map((a) => `<link rel="alternate" hreflang="${a.lang}" href="${SITE}${a.pfad}">`).join('\n');
  const xDefault = alle.find((a) => a.lang === 'de') ?? alle[0];
  const ld = { '@context': 'https://schema.org', '@type': 'WebPage', name: t.meta.title, description: t.meta.description, url, inLanguage: t.lang, publisher: { '@type': 'Organization', name: 'plinyoo', url: SITE } };
  return `<!doctype html>
<html lang="${t.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(t.meta.title)}</title>
<meta name="description" content="${esc(t.meta.description)}">
<link rel="canonical" href="${url}">
${alternates}
<link rel="alternate" hreflang="x-default" href="${SITE}${xDefault.pfad}">
${entwurf ? '<meta name="robots" content="noindex, nofollow">' : ''}
<meta property="og:site_name" content="plinyoo">
<meta property="og:type" content="website">
<meta property="og:locale" content="${esc(t.ogLocale)}">
<meta property="og:title" content="${esc(t.og.titel)}">
<meta property="og:description" content="${esc(t.meta.description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${url}og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(t.og.titel)}">
<meta name="twitter:card" content="summary_large_image">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' https://plausible.io 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self' https://plausible.io; base-uri 'self'; form-action 'self'">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>
<style>${BASIS}${css}</style>
<script async src="https://plausible.io/js/pa--uQFBayBpH0z77zfdWY78.js"></script>
<script>window.plausible=window.plausible||function(){(plausible.q=plausible.q||[]).push(arguments)},plausible.init=plausible.init||function(i){plausible.o=i||{}};plausible.init()</script>
</head>`;
}

function kopfBody(t, alle) {
  const sprachLinks = alle.length > 1
    ? `<nav class="sprachen" aria-label="${esc(t.nav.sprache)}"><div class="wrap">${alle.map((a) => `<a href="${a.pfad}" hreflang="${a.lang}" lang="${a.lang}"${a.lang === t.lang ? ' aria-current="page"' : ''}>${esc(a.sprachname)}</a>`).join('')}</div></nav>`
    : '';
  const links = NAV.map(([n, h]) => `<a href="${h}"${h === t.pfad ? ' aria-current="page"' : ''}>${n}</a>`).join('');
  return `${sprachLinks}
<header class="top"><div class="wrap">
  <a class="logo" href="/" aria-label="${esc(t.nav.startseite)}">plinyoo</a>
  <nav class="haupt-nav" aria-label="${esc(t.nav.haupt)}">${links}<a class="klein-link" style="padding:0" href="https://app.plinyoo.com/login?redirect=%2Fdashboard" target="_blank" rel="noopener noreferrer">Anmelden</a></nav>
  <div class="rechts">
    <a class="btn haupt" data-zugang data-inhalt="kopf" href="/zugang/">Zugang anfragen</a>
    <details><summary aria-label="Menü">☰</summary><div class="menue">${links}<a class="klein-link" href="https://app.plinyoo.com/login?redirect=%2Fdashboard" target="_blank" rel="noopener noreferrer">Anmelden</a></div></details>
  </div>
</div></header>`;
}

function fussBody() {
  // Einstieg im Fuß (t_01065eaa): dieselben Punkte wie im Kopf, dazu „Über uns“ (Anker auf der Startseite) und Zugang.
  const einstieg = NAV.map(([n, h]) => `<a href="${h}">${n}</a>`).join('') + '<a href="/#ueber-mich">Über uns</a><a href="/zugang/">Zugang anfragen</a>';
  return `<footer><div class="wrap">
  ${einstieg}<a href="/">plinyoo.com</a><a href="/mitmachen/">Mitmachen</a><a href="/investieren/">Investieren</a><a href="/kontakt/">Kontakt</a><a href="/impressum/">Impressum</a><a href="/datenschutz/">Datenschutz</a><a href="/urheberrecht/">Urheberrecht</a>
</div></footer>`;
}

// Zählt Klicks als Ereignis (Plausible), ohne Parameter an internen Links.
function skript(t) {
  return `<script>
(function(){
  document.querySelectorAll('[data-zugang]').forEach(function(a){
    a.addEventListener('click',function(){if(window.plausible)window.plausible('Zugang geklickt',{props:{seite:${JSON.stringify(t.kampagne)},sprache:${JSON.stringify(t.lang)},stelle:a.getAttribute('data-inhalt')||'standard'}})});
  });
  document.querySelectorAll('[data-beispiel]').forEach(function(b){b.addEventListener('click',function(){if(window.plausible)window.plausible('Beispielthema geklickt',{props:{seite:${JSON.stringify(t.kampagne)}}})})});
})();
</script>
<script>
(function(){
  // Feste Schaltfläche (Variante b, Telefon) erst zeigen, wenn der Einstieg aus dem Bild ist
  var s=document.querySelector('.sticky'),h=document.querySelector('.hero');
  if(s&&h&&'IntersectionObserver' in window){new IntersectionObserver(function(e){s.classList.toggle('sichtbar',!e[0].isIntersecting)}).observe(h)}
})();
</script>`;
}

// V5 (Heiko 10.12.2026 16:05): Kurzvorstellung mit Foto. Text und Bild kommen aus src/entwurf/person.json (gleiche Quelle wie die Startseite).
const PERSON = JSON.parse(readFileSync(new URL('../src/entwurf/person.json', import.meta.url), 'utf8'));
const personKurz = () => `<div class="person-kurz" data-person="kurz"><img src="${esc(PERSON.bild.src)}" alt="${esc(PERSON.bild.alt)}" width="${PERSON.bild.w}" height="${PERSON.bild.h}" loading="lazy" decoding="async"><div><h3>${esc(PERSON.h2)}</h3><p>${esc(PERSON.kurz)}</p><p><a href="${esc(PERSON.href)}">${esc(PERSON.mehr)} →</a></p></div></div>`;
const absaetze = (arr) => arr.map((x) => `<p>${escInline(x)}</p>`).join('\n  ');

function faqAbschnitt(q, v, beratungsZeile) {
  const items = q.items.map((x) => (v === 'b'
    ? `<details><summary>${esc(x.f)}</summary><p>${escInline(x.a)}</p></details>`
    : `<h3>${esc(x.f)}</h3>\n  <p>${escInline(x.a)}</p>`)).join('\n  ');
  return `<section class="sek faq" aria-labelledby="faq-h"><div class="wrap">
  <h2 id="faq-h">${esc(q.h2)}</h2>
  ${items}${beratungsZeile ?? ''}
</div></section>`;
}

function abschlussBand(a, zugang) {
  return `<section class="abschluss" aria-labelledby="abschluss-h"><div class="wrap">
  <h2 id="abschluss-h">${esc(a.h2)}</h2>
  ${absaetze(a.absaetze)}
  <p><a class="btn haupt" data-zugang data-inhalt="abschluss" href="${zugang}">${esc(a.cta)}</a></p>
  <p class="klein">${esc(a.pilot)}</p>
</div></section>`;
}

/* ------------------------------------------------------------------ Seite "Für Trainer" */

export function trainerNeu(t, alle, entwurf, beispielWerte, v) {
  const zugang = '/zugang/?rolle=curator';
  const h = t.hero, p = t.problem, s = t.schritte, w = t.weg, f = t.fuerwen, e = t.experte, vt = t.vertrauen, b = t.beispiel, q = t.faq, a = t.abschluss, lk = t.lernkarten;
  const nachher = lk.beispiel.nachher;
  const karte = `<div class="vnk nach"><p class="vn-t">${esc(nachher.label)}</p><p class="vn-h">${esc(nachher.titel)}</p><p>${esc(nachher.text)}</p>
      <dl>${nachher.zeilen.map((z) => `<dt>${esc(z.k)}</dt><dd>${esc(z.v)}</dd>`).join('')}</dl><p class="kennz">${esc(lk.beispiel.kennzeichnung)}</p></div>`;
  const heroText = `<div>
    <p class="eyebrow">${esc(h.eyebrow)}</p>
    <h1>${esc(h.h1)}</h1>
    <p class="lead">${escInline(h.lead)}</p>
    <p><a class="btn haupt" data-zugang data-inhalt="hero" href="${zugang}">${esc(h.cta)}</a></p>
    <p class="hinweis">${esc(h.hinweis)}</p>
    <p><a class="sprung" href="#${esc(lk.id)}">Wie aus deinen Notizen Karten werden ↓</a></p>
  </div>`;
  const hero = `<section class="hero"><div class="wrap">${heroText}<div class="hero-bild">${v === 'b' ? karte : netz()}</div></div></section>`;

  const problem = `<section class="sek alt" aria-labelledby="problem-h"><div class="wrap">
  <h2 id="problem-h">${esc(p.h2)}</h2>
  <p class="lead">${esc(p.intro)}</p>
  ${v === 'a'
    ? `<div class="karten3">${p.punkte.map((x) => `<div class="k3"><p>${esc(x)}</p></div>`).join('')}</div>`
    : `<ul class="punkte">${p.punkte.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`}
  <p>${escInline(p.schluss)}</p>
</div></section>`;

  const bloecke = lk.bloecke.map((x) => {
    const q1 = x.quelle ? `\n  <p class="quelle">${esc(x.quelle.vor)}<a href="${esc(x.quelle.href)}" rel="noopener">${esc(x.quelle.link)}</a>${esc(x.quelle.nach)}</p>` : '';
    return v === 'b'
      ? `<details class="auf"><summary>${esc(x.h3)}</summary><p>${escInline(x.text)}</p>${q1}</details>`
      : `<h3>${esc(x.h3)}</h3>\n  <p>${escInline(x.text)}</p>${q1}`;
  }).join('\n  ');
  const lernkarten = `<section class="sek lk" id="${esc(lk.id)}" aria-labelledby="lk-h"><div class="wrap">
  <h2 id="lk-h">${esc(lk.h2)}</h2>
  <p class="lead">${escInline(lk.intro)}</p>
  ${bloecke}
  <h3>${esc(lk.beispiel.h3)}</h3>
  <p class="kennz">${esc(lk.beispiel.kennzeichnung)}</p>
  <p>${esc(lk.beispiel.text)}</p>
  <div class="vn">
    <div class="vnk"><p class="vn-t">${esc(lk.beispiel.vorher.label)}</p><p>${esc(lk.beispiel.vorher.text)}</p></div>
    <div class="vnk nach"><p class="vn-t">${esc(nachher.label)}</p><p class="vn-h">${esc(nachher.titel)}</p><p>${esc(nachher.text)}</p>
      <dl>${nachher.zeilen.map((z) => `<dt>${esc(z.k)}</dt><dd>${esc(z.v)}</dd>`).join('')}</dl></div>
  </div>
  <h3>${esc(lk.ablauf.h3)}</h3>
  <ol class="lk-ablauf">${lk.ablauf.items.map((x) => `<li><strong>${esc(x.titel)}</strong>${esc(x.text)}</li>`).join('')}</ol>
  <p>${esc(lk.ansehen.vor)}<a data-beispiel href="${esc(lk.ansehen.href)}">${esc(lk.ansehen.link)}</a>${esc(lk.ansehen.nach)}</p>
  ${t.beratung?.href ? `<div class="box-beratung"><h3>${esc(t.beratung.box.h3)}</h3><p>${esc(t.beratung.box.text)}</p><p><a data-beratung href="${esc(t.beratung.href)}">${esc(t.beratung.box.link)}</a></p></div>` : ''}
</div></section>`;

  const schritte = `<section class="sek alt" id="so" aria-labelledby="so-h"><div class="wrap">
  <h2 id="so-h">${esc(s.h2)}</h2>
  <div class="karten3 schritte">
    ${s.items.map((x) => `<div class="k3 schritt"><h3>${esc(x.titel)}</h3><p>${escInline(x.text)}${x.verweis ? ` ${esc(x.verweis.vor)}<a href="#${esc(lk.id)}">${esc(x.verweis.link)}</a>${esc(x.verweis.nach)}` : ''}</p></div>`).join('\n    ')}
  </div>
</div></section>`;

  const weg = `<section class="sek" aria-labelledby="weg-h"><div class="wrap">
  <h2 id="weg-h">${esc(w.h2)}</h2>
  <p class="lead">${esc(w.lead)}</p>
  ${absaetze(w.absaetze)}
  <p class="betont">${esc(w.schluss)}</p>
</div></section>`;

  const fuerwen = `<section class="sek alt" aria-labelledby="fuerwen-h"><div class="wrap">
  <h2 id="fuerwen-h">${esc(f.h2)}</h2>
  <p>${escInline(f.intro)}</p>
  <div class="karten3">${f.items.map((x) => `<div class="k3"><h3>${esc(x.titel)}</h3><p>${escInline(x.text)}</p></div>`).join('')}</div>
</div></section>`;

  const experte = `<section class="sek" aria-labelledby="experte-h"><div class="wrap">
  <h2 id="experte-h">${esc(e.h2)}</h2>
  ${absaetze(e.absaetze)}
</div></section>`;

  const vertrauen = `<section class="sek alt" aria-labelledby="vertrauen-h"><div class="wrap">
  <h2 id="vertrauen-h">${esc(vt.h2)}</h2>
  ${absaetze(vt.absaetze)}
  <p><a class="btn" data-zugang data-inhalt="vertrauen" href="${zugang}">${esc(vt.cta)}</a></p>
  ${personKurz()}
</div></section>`;

  const beispiel = `<section class="sek" aria-labelledby="beispiel-h"><div class="wrap">
  <h2 id="beispiel-h">${esc(b.h2)}</h2>
  <p>${esc(fuelle(b.text, beispielWerte))}</p>
  <p><a class="btn" data-beispiel href="${esc(b.href)}">${esc(b.link)}</a></p>
</div></section>`;

  const sticky = v === 'b' ? `<div class="sticky"><a class="btn haupt" data-zugang data-inhalt="fest" href="${zugang}">${esc(h.cta)}</a></div>` : '';
  return `${kopfHead(t, alle, v === 'b' ? CSS_B : CSS_A, entwurf)}
<body>
${entwurf ? `<div style="background:#E3A72F;text-align:center;padding:8px;font-weight:600">${esc(t.entwurfHinweis)}</div>` : ''}
${kopfBody(t, alle)}
<main>
${hero}
${problem}
${lernkarten}
${schritte}
${weg}
${fuerwen}
${experte}
${vertrauen}
${beispiel}
${faqAbschnitt(q, v)}
${abschlussBand(a, zugang)}
</main>
${fussBody()}
${sticky}
${skript(t)}
</body>
</html>
`;
}

/* ------------------------------------------------------------------ Seite "Für Teams" (neu) */

export function teamsNeu(t, alle, entwurf, beispielWerte, v) {
  const zugang = '/zugang/?rolle=wegbereiter';
  const h = t.hero, p = t.problem, pr = t.prinzip, fa = t.faelle, ro = t.rollen, ab = t.abgrenzung, vt = t.vertrauen, q = t.faq, a = t.abschluss, b = t.beispiel;
  const nachher = t.karte;
  const karte = `<div class="vnk nach"><p class="vn-t">${esc(nachher.label)}</p><p class="vn-h">${esc(nachher.titel)}</p><p>${esc(nachher.text)}</p>
      <dl>${nachher.zeilen.map((z) => `<dt>${esc(z.k)}</dt><dd>${esc(z.v)}</dd>`).join('')}</dl><p class="kennz">${esc(nachher.kennzeichnung)}</p></div>`;
  const hero = `<section class="hero"><div class="wrap"><div>
    <p class="eyebrow">${esc(h.eyebrow)}</p>
    <h1>${esc(h.h1)}</h1>
    <p class="lead">${escInline(h.lead)}</p>
    <p><a class="btn haupt" data-zugang data-inhalt="hero" href="${zugang}">${esc(h.cta)}</a></p>
    <p class="hinweis">${esc(h.hinweis)}</p>
    <p><a class="sprung" href="#faelle">Wofür Teams plinyoo nutzen ↓</a></p>
  </div><div class="hero-bild">${v === 'b' ? karte : netz()}</div></div></section>`;

  const problem = `<section class="sek alt" aria-labelledby="problem-h"><div class="wrap">
  <h2 id="problem-h">${esc(p.h2)}</h2>
  <p class="lead">${esc(p.intro)}</p>
  <div class="karten3">${p.punkte.map((x) => `<div class="k3"><p>${esc(x)}</p></div>`).join('')}</div>
  <p class="kennz">${esc(p.kennzeichnung)}</p>
  <p>${escInline(p.schluss)}</p>
</div></section>`;

  const prinzip = `<section class="sek" aria-labelledby="prinzip-h"><div class="wrap">
  <h2 id="prinzip-h">${esc(pr.h2)}</h2>
  <p class="lead">${esc(pr.lead)}</p>
  ${absaetze(pr.absaetze)}
  ${v === 'a' ? `<div class="vn"><div style="text-align:center">${netz()}</div>${karte}</div>` : ''}
  <p><a class="btn" data-beispiel href="${esc(b.href)}">${esc(fuelle(b.link, beispielWerte))}</a></p>
</div></section>`;

  const faelle = `<section class="sek alt" id="faelle" aria-labelledby="faelle-h"><div class="wrap">
  <h2 id="faelle-h">${esc(fa.h2)}</h2>
  <div class="karten3">${fa.items.map((x) => `<div class="k3"><h3>${esc(x.titel)}</h3><p>${escInline(x.text)}</p></div>`).join('')}</div>
</div></section>`;

  // Einstieg ins Thema „Der erste Arbeitstag“ (Karte t_3d90a173). Erscheint nur, wenn die Daten den Abschnitt tragen.
  const et = t.ersterTag;
  const ersterTag = !et ? '' : `<section class="sek" id="erster-tag" aria-labelledby="erster-tag-h"><div class="wrap">
  <h2 id="erster-tag-h">${esc(et.h2)}</h2>
  <p class="lead">${esc(et.intro)}</p>
  <div class="karten3">${et.punkte.map((x) => `<div class="k3"><p>${esc(x)}</p></div>`).join('')}</div>
  <p class="kennz">${esc(et.kennzeichnung)}</p>
  <p><a class="btn" href="${esc(et.href)}">${esc(et.cta)}</a></p>
</div></section>`;

  const rollen = `<section class="sek${et ? ' alt' : ''}" aria-labelledby="rollen-h"><div class="wrap">
  <h2 id="rollen-h">${esc(ro.h2)}</h2>
  <p>${escInline(ro.intro)}</p>
  <div class="karten3">${ro.items.map((x) => `<div class="k3"><p class="rolle-t">${esc(x.rolle)}</p><h3>${esc(x.titel)}</h3><p>${escInline(x.text)}</p></div>`).join('')}</div>
</div></section>`;

  const abgrenzung = `<section class="sek${et ? '' : ' alt'}" aria-labelledby="ab-h"><div class="wrap">
  <h2 id="ab-h">${esc(ab.h2)}</h2>
  ${absaetze(ab.absaetze)}
</div></section>`;

  const vertrauen = `<section class="sek${et ? ' alt' : ''}" aria-labelledby="vertrauen-h"><div class="wrap">
  <h2 id="vertrauen-h">${esc(vt.h2)}</h2>
  ${absaetze(vt.absaetze)}
  <p><a class="btn" data-zugang data-inhalt="vertrauen" href="${zugang}">${esc(vt.cta)}</a></p>
  ${personKurz()}
  ${t.beratung?.href ? `<div class="box-beratung"><h3>${esc(t.beratung.h3)}</h3><p>${esc(t.beratung.text)}</p><p><a data-beratung href="${esc(t.beratung.href)}">${esc(t.beratung.link)}</a></p></div>` : ''}
</div></section>`;

  const sticky = v === 'b' ? `<div class="sticky"><a class="btn haupt" data-zugang data-inhalt="fest" href="${zugang}">${esc(h.cta)}</a></div>` : '';
  return `${kopfHead(t, alle, v === 'b' ? CSS_B : CSS_A, entwurf)}
<body>
${entwurf ? `<div style="background:#E3A72F;text-align:center;padding:8px;font-weight:600">${esc(t.entwurfHinweis)}</div>` : ''}
${kopfBody(t, alle)}
<main>
${hero}
${problem}
${prinzip}
${faelle}
${ersterTag}
${rollen}
${abgrenzung}
${vertrauen}
${faqAbschnitt(q, v)}
${abschlussBand(a, zugang)}
</main>
${fussBody()}
${sticky}
${skript(t)}
</body>
</html>
`;
}

/* ------------------------------------------------------------------ Seite "Für Lernende" (neu, V3) */

// ENTWURF (Auftrag t_872f2280, V3, Rückmeldung Heiko 10.12.2026 12:29): Botschaft für den einzelnen Lernenden, nicht nur Teams.
export function lernendeNeu(t, alle, entwurf, beispielWerte, v) {
  const zugang = '/zugang/?rolle=learner';
  const h = t.hero, p = t.problem, pr = t.prinzip, fa = t.faelle, ro = t.rollen, ab = t.abgrenzung, q = t.faq, a = t.abschluss, b = t.beispiel;
  const nachher = t.karte;
  const karte = `<div class="vnk nach"><p class="vn-t">${esc(nachher.label)}</p><p class="vn-h">${esc(nachher.titel)}</p><p>${esc(nachher.text)}</p>
      <dl>${nachher.zeilen.map((z) => `<dt>${esc(z.k)}</dt><dd>${esc(z.v)}</dd>`).join('')}</dl><p class="kennz">${esc(nachher.kennzeichnung)}</p></div>`;
  const hero = `<section class="hero"><div class="wrap"><div>
    <p class="eyebrow">${esc(h.eyebrow)}</p>
    <h1>${esc(h.h1)}</h1>
    <p class="lead">${escInline(h.lead)}</p>
    <p><a class="btn haupt" data-zugang data-inhalt="hero" href="${zugang}">${esc(h.cta)}</a></p>
    <p class="hinweis">${esc(h.hinweis)}</p>
    <p><a class="sprung" href="#unterwegs">Was dich unterwegs unterstützt ↓</a></p>
  </div><div class="hero-bild">${v === 'b' ? karte : netz()}</div></div></section>`;

  const problem = `<section class="sek alt" aria-labelledby="problem-h"><div class="wrap">
  <h2 id="problem-h">${esc(p.h2)}</h2>
  <p class="lead">${esc(p.intro)}</p>
  <div class="karten3">${p.punkte.map((x) => `<div class="k3"><p>${esc(x)}</p></div>`).join('')}</div>
  <p class="kennz">${esc(p.kennzeichnung)}</p>
  <p>${escInline(p.schluss)}</p>
</div></section>`;

  const prinzip = `<section class="sek" aria-labelledby="prinzip-h"><div class="wrap">
  <h2 id="prinzip-h">${esc(pr.h2)}</h2>
  <p class="lead">${esc(pr.lead)}</p>
  ${absaetze(pr.absaetze)}
  ${v === 'a' ? `<div class="vn"><div style="text-align:center">${netz()}</div>${karte}</div>` : ''}
  <p><a class="btn" data-beispiel href="${esc(b.href)}">${esc(b.link)}</a></p>
</div></section>`;

  const faelle = `<section class="sek alt" id="unterwegs" aria-labelledby="faelle-h"><div class="wrap">
  <h2 id="faelle-h">${esc(fa.h2)}</h2>
  <div class="karten3">${fa.items.map((x) => `<div class="k3"><h3>${esc(x.titel)}</h3><p>${escInline(x.text)}</p></div>`).join('')}</div>
</div></section>`;

  const rollen = `<section class="sek" aria-labelledby="rollen-h"><div class="wrap">
  <h2 id="rollen-h">${esc(ro.h2)}</h2>
  <p>${escInline(ro.intro)}</p>
  <div class="karten3">${ro.items.map((x) => `<div class="k3"><p class="rolle-t">${esc(x.rolle)}</p><h3>${esc(x.titel)}</h3><p>${escInline(x.text)}${x.link ? ` <a href="${esc(x.link.href)}">${esc(x.link.text)}</a>` : ''}</p></div>`).join('')}</div>
</div></section>`;

  const abgrenzung = `<section class="sek alt" aria-labelledby="ab-h"><div class="wrap">
  <h2 id="ab-h">${esc(ab.h2)}</h2>
  ${absaetze(ab.absaetze)}
  ${personKurz()}
</div></section>`;

  const sticky = v === 'b' ? `<div class="sticky"><a class="btn haupt" data-zugang data-inhalt="fest" href="${zugang}">${esc(h.cta)}</a></div>` : '';
  return `${kopfHead(t, alle, v === 'b' ? CSS_B : CSS_A, entwurf)}
<body>
${entwurf ? `<div style="background:#E3A72F;text-align:center;padding:8px;font-weight:600">${esc(t.entwurfHinweis)}</div>` : ''}
${kopfBody(t, alle)}
<main>
${hero}
${problem}
${prinzip}
${faelle}
${rollen}
${abgrenzung}
${faqAbschnitt(q, v)}
${abschlussBand(a, zugang)}
</main>
${fussBody()}
${sticky}
${skript(t)}
</body>
</html>
`;
}

/* ------------------------------------------------------------------ Seite "Beratung" (neu, V2) */

// ENTWURF (Auftrag t_30d0c428, V2, Wunsch Heiko 10.12.2026): Beratungs-Seite aus Vault 17 in der neuen Gestaltung.
// Alle CTA führen auf /kontakt/ (kein Zugang, Vault 17: "Kein Link auf /zugang/").
export function beratungNeu(t, alle, entwurf, beispielWerte, v) {
  const kontakt = '/kontakt/';
  const h = t.hero, p = t.problem, n = t.nutzen, m = t.module, ab = t.ablauf, lo = t.lokal, zg = t.zielgruppen, ng = t.abgrenzung, q = t.faq, a = t.abschluss;
  const schema = `<div class="vnk nach"><p class="vn-t">Schema: so sieht eine Antwort aus</p>
      <dl><dt>Deine Frage</dt><dd>in deinen eigenen Worten</dd><dt>Die Antwort</dt><dd>passende Stellen aus deinem Bestand</dd><dt>Die Quelle</dt><dd>Datei und Seite, zum Prüfen am Original</dd></dl>
      <p class="kennz">Schema, kein echtes Beispiel.</p></div>`;
  const hero = `<section class="hero"><div class="wrap"><div>
    <p class="eyebrow">${esc(h.eyebrow)}</p>
    <h1>${esc(h.h1)}</h1>
    <p class="lead">${escInline(h.lead)}</p>
    <p><a class="btn haupt" data-zugang data-inhalt="hero" href="${kontakt}">${esc(h.cta)}</a></p>
    <p class="hinweis">${esc(h.hinweis)}</p>
  </div><div class="hero-bild">${v === 'b' ? schema : netz()}</div></div></section>`;

  const problem = `<section class="sek alt" aria-labelledby="problem-h"><div class="wrap">
  <h2 id="problem-h">${esc(p.h2)}</h2>
  <p>${esc(p.text)}</p>
</div></section>`;

  const nutzen = `<section class="sek" aria-labelledby="nutzen-h"><div class="wrap">
  <h2 id="nutzen-h">${esc(n.h2)}</h2>
  <div class="karten3 vier">${n.items.map((x) => `<div class="k3"><h3>${esc(x.titel)}</h3><p>${escInline(x.text)}</p></div>`).join('')}</div>
</div></section>`;

  const verweis = (x) => (x.verweis && x.verweis.href && x.verweis.vor !== undefined
    ? `<p class="quelle">${esc(x.verweis.vor)}<a data-beispiel href="${esc(x.verweis.href)}">${esc(x.verweis.link)}</a>${esc(x.verweis.nach)}</p>` : '');
  const module = `<section class="sek alt" aria-labelledby="module-h"><div class="wrap">
  <h2 id="module-h">${esc(m.h2)}</h2>
  <p class="lead">${esc(m.intro)}</p>
  ${m.items.map((x) => (v === 'b'
    ? `<details class="auf"><summary>${esc(x.titel)}</summary><p>${escInline(x.text)}</p>${verweis(x)}</details>`
    : `<div class="k3" style="margin:12px 0"><h3>${esc(x.titel)}</h3><p>${escInline(x.text)}</p>${verweis(x)}</div>`)).join('\n  ')}
</div></section>`;

  const ablauf = `<section class="sek" aria-labelledby="ablauf-h"><div class="wrap">
  <h2 id="ablauf-h">${esc(ab.h2)}</h2>
  <div class="karten3 schritte">${ab.items.map((x) => `<div class="k3 schritt"><h3>${esc(x.titel)}</h3><p>${escInline(x.text)}</p></div>`).join('')}</div>
</div></section>`;

  const lokal = `<section class="sek alt" aria-labelledby="lokal-h"><div class="wrap">
  <h2 id="lokal-h">${esc(lo.h2)}</h2>
  <p>${esc(lo.text)}</p>
</div></section>`;

  const zielgruppen = `<section class="sek" aria-labelledby="zg-h"><div class="wrap">
  <h2 id="zg-h">${esc(zg.h2)}</h2>
  <div class="karten3">${zg.items.map((x) => `<div class="k3"><h3>${esc(x.titel)}</h3><p>${escInline(x.text)}</p>${x.verweis ? `<p><a href="${esc(x.verweis.href)}">${esc(x.verweis.link)} →</a></p>` : ''}</div>`).join('')}</div>
</div></section>`;

  const abgrenzung = `<section class="sek alt" aria-labelledby="ng-h"><div class="wrap">
  <h2 id="ng-h">${esc(ng.h2)}</h2>
  <p>${esc(ng.vor)}<a href="${esc(ng.href)}">${esc(ng.link)}</a>${esc(ng.nach)}</p>
</div></section>`;

  const abschluss = `<section class="abschluss" aria-labelledby="abschluss-h"><div class="wrap">
  <h2 id="abschluss-h">${esc(a.h2)}</h2>
  <p>${esc(a.text)}</p>
  <p><a class="btn haupt" data-zugang data-inhalt="abschluss" href="${kontakt}">${esc(a.cta)}</a></p>
  <p class="klein">${esc(a.klein)}</p>
</div></section>`;

  const sticky = v === 'b' ? `<div class="sticky"><a class="btn haupt" data-zugang data-inhalt="fest" href="${kontakt}">${esc(h.cta)}</a></div>` : '';
  return `${kopfHead(t, alle, v === 'b' ? CSS_B : CSS_A, entwurf)}
<body>
${entwurf ? `<div style="background:#E3A72F;text-align:center;padding:8px;font-weight:600">${esc(t.entwurfHinweis)}</div>` : ''}
${kopfBody(t, alle)}
<main>
${hero}
${problem}
${nutzen}
${module}
${ablauf}
${lokal}
${zielgruppen}
${abgrenzung}
${faqAbschnitt(q, v)}
${abschluss}
</main>
${fussBody()}
${sticky}
${skript(t)}
</body>
</html>
`;
}
