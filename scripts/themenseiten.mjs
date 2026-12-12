// scripts/themenseiten.mjs
// Zweck: Erzeugt aus content/themen/<slug>.json je Anwendungsthema eine eigene statische Seite
//        dist/thema/<slug>/index.html: H1 als Frage, Lernkarten mit Quelle und Frage, Kartennetz, Strukturierte Daten.
// Warum nicht unter /buch/: Ein Thema hat kein Buch, keinen Autor und kein Cover. Die Buchseiten-Erzeugung
//        (scripts/buchseiten.mjs) liest jede Datei in content/buecher/ und würde sonst eine Buchseite daraus machen.
// Muster: folgt den Buchseiten (Karten aufklappbar, Fragen einzeln beantwortbar, Stern leuchtet, Weg im Netz).
// Entwurf: Steht in der Datei "draft": true, wird nichts erzeugt, außer mit THEMEN_DRAFT=1 (dann mit noindex und Hinweisband).
//        So kann kein Entwurf versehentlich live gehen. Aufruf: läuft nach scripts/seiten.mjs (siehe package.json).

import { readdir, readFile, writeFile, mkdir, access } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const contentDir = path.join(root, 'content', 'themen');
const distDir = path.join(root, 'dist');
const SITE = 'https://www.plinyoo.com';
const LOGIN = 'https://app.plinyoo.com/login?redirect=%2Fdashboard';
const mitEntwuerfen = process.env.THEMEN_DRAFT === '1';
const FUSS_LINKS = '<a href="/fuer-lernende/">Für Lernende</a><a href="/fuer-trainer/">Für Kurator:innen</a><a href="/fuer-teams/">Für Teams</a><a href="/lokale-ki-wissensdatenbank/">Beratung</a><a href="/buch/">Bücher</a><a href="/kontakt/">Kontakt</a>';

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const exists = async (p) => access(p).then(() => true, () => false);

// ---------- Kartennetz: Anordnung wie auf den Buchseiten (Federmodell, deterministisch aus dem Slug) ----------
function seedRnd(text) {
  let seed = [...text].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  return () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function anordnung(slug, n, kanten, W, H) {
  const rnd = seedRnd(slug);
  const pos = Array.from({ length: n }, (_, i) => {
    const w = (i / n) * Math.PI * 2;
    const r = 90 + rnd() * 90;
    return { x: W / 2 + Math.cos(w) * r, y: H / 2 + Math.sin(w) * r * 0.7 };
  });
  const k = Math.sqrt((W * H) / n) * 0.62;
  for (let it = 0; it < 500; it++) {
    const t = 70 * (1 - it / 500) + 0.5;
    const f = pos.map(() => ({ x: 0, y: 0 }));
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      let dx = pos[i].x - pos[j].x, dy = pos[i].y - pos[j].y;
      const d = Math.max(Math.hypot(dx, dy), 1);
      const rep = (k * k) / d;
      dx /= d; dy /= d;
      f[i].x += dx * rep; f[i].y += dy * rep; f[j].x -= dx * rep; f[j].y -= dy * rep;
    }
    for (const [a, b] of kanten) {
      let dx = pos[a].x - pos[b].x, dy = pos[a].y - pos[b].y;
      const d = Math.max(Math.hypot(dx, dy), 1);
      const att = (d * d) / k;
      dx /= d; dy /= d;
      f[a].x -= dx * att; f[a].y -= dy * att; f[b].x += dx * att; f[b].y += dy * att;
    }
    for (let i = 0; i < n; i++) {
      f[i].x += (W / 2 - pos[i].x) * 0.35; f[i].y += (H / 2 - pos[i].y) * 0.5;
      const m = Math.max(Math.hypot(f[i].x, f[i].y), 1);
      pos[i].x += (f[i].x / m) * Math.min(m, t);
      pos[i].y += (f[i].y / m) * Math.min(m, t);
    }
  }
  const xs = pos.map((p) => p.x), ys = pos.map((p) => p.y);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const mx = 70, my = 60;
  return pos.map((p) => ({
    x: Math.round(mx + ((p.x - x0) / Math.max(x1 - x0, 1)) * (W - 2 * mx)),
    y: Math.round(my + ((p.y - y0) / Math.max(y1 - y0, 1)) * (H - 2 * my)),
  }));
}

function netz(t) {
  const karten = t.kartenvoll;
  const kanten = t.kanten;
  const W = 800, H = 420;
  const pos = anordnung(t.slug, karten.length, kanten, W, H);
  const rnd = seedRnd(t.slug + '-wolke');
  const wolke = [];
  while (wolke.length < 110) {
    const x = Math.round(rnd() * W), y = Math.round(rnd() * H);
    if (pos.some((p) => Math.hypot(p.x - x, p.y - y) < 34)) continue;
    wolke.push(`<circle cx="${x}" cy="${y}" r="${(0.9 + rnd() * 1.5).toFixed(1)}" opacity="${(0.25 + rnd() * 0.45).toFixed(2)}"/>`);
  }
  const linien = kanten.map(([a, b]) => `<line class="e" data-a="${a}" data-b="${b}" x1="${pos[a].x}" y1="${pos[a].y}" x2="${pos[b].x}" y2="${pos[b].y}"/>`).join('');
  // Beschriftungen: je Stern die Seite wählen (rechts, links, unten, oben), auf der sich am wenigsten überlappt.
  const kreuzt = (a, c) => a.x0 < c.x1 && c.x0 < a.x1 && a.y0 < c.y1 && c.y0 < a.y1;
  const boxen = [];
  const beschriftung = karten.map((k, i) => {
    const b = Math.round(k.kurz.length * 6.9) + 8;
    let beste = null;
    ['rechts', 'links', 'unten', 'oben'].forEach((seite, rang) => {
      const { x, y } = pos[i];
      const tx = seite === 'rechts' ? x + 14 : seite === 'links' ? x - 14 : x;
      const ty = seite === 'unten' ? y + 28 : seite === 'oben' ? y - 18 : y + 4;
      const anchor = seite === 'rechts' ? 'start' : seite === 'links' ? 'end' : 'middle';
      const x0 = anchor === 'start' ? tx : anchor === 'end' ? tx - b : tx - b / 2;
      const box = { x0, x1: x0 + b, y0: ty - 13, y1: ty + 4 };
      let kosten = rang * 0.5;
      if (box.x0 < 4 || box.x1 > W - 4 || box.y0 < 4 || box.y1 > H - 4) kosten += 100;
      kosten += boxen.filter((o) => kreuzt(box, o)).length * 30;
      kosten += pos.filter((p, j) => j !== i && p.x > box.x0 - 8 && p.x < box.x1 + 8 && p.y > box.y0 - 8 && p.y < box.y1 + 8).length * 20;
      if (!beste || kosten < beste.kosten) beste = { kosten, tx, ty, anchor, box };
    });
    boxen.push(beste.box);
    return beste;
  });
  const sterne = karten.map((k, i) => {
    const l = beschriftung[i];
    return `<g class="n" data-i="${i}" tabindex="0" role="button" aria-label="Karte ${i + 1}: ${esc(k.kurz)}"><circle class="hit" cx="${pos[i].x}" cy="${pos[i].y}" r="22"/><circle class="k" cx="${pos[i].x}" cy="${pos[i].y}" r="7"/><text x="${l.tx}" y="${l.ty}" text-anchor="${l.anchor}">${esc(k.kurz)}</text></g>`;
  }).join('');
  const daten = { titel: karten.map((k) => k.kurz), kanten: kanten.map(([a, b]) => [a, b]) };
  return `<div class="uni" id="uni">
  <div class="uniscroll"><svg viewBox="0 0 ${W} ${H}" role="group" aria-label="${esc(t.netz.titelSvg)}"><g class="wolke" aria-hidden="true">${wolke.join('')}</g>${linien}${sterne}</svg></div>
  <p class="weg" id="weg" aria-live="polite">Tippe einen Stern an, um deinen Weg zu beginnen.</p>
  <p class="wegtools"><button type="button" class="teilen" id="wegreset" hidden>Weg zurücksetzen</button></p>
  <script type="application/json" id="uni-daten">${JSON.stringify(daten).replace(/</g, '\\u003c')}</script>
</div>`;
}

// ---------- Karten ----------
function belegQuelle(q) { return `Beleg aus ${q.kurz}`; }

function frageBlock(f, i, j, gesamt, quelle) {
  const richtig = f.optionen.find((o) => o.ok);
  const id = `f-${i}-${j}`;
  return `<div class="frage" data-f="${j}">
    <p class="fl">Frage ${j + 1} von ${gesamt}</p>
    <p class="ft" id="${id}">${esc(f.frage)}</p>
    <div class="opts" role="group" aria-labelledby="${id}">
      ${f.optionen.map((o) => `<button type="button" class="opt" data-ok="${o.ok ? 1 : 0}" data-fb="${esc(o.fb)}">${esc(o.text)}</button>`).join('\n      ')}
    </div>
    <p class="rueck" aria-live="polite"></p>
    <div class="nachher">
      <p><strong>Richtig:</strong> ${esc(richtig.text)}</p>
      <p class="beleg"><span class="bl">${esc(belegQuelle(quelle))}:</span> „${esc(f.beleg)}“</p>
    </div>
    <button type="button" class="nochmal" hidden>Nochmal versuchen</button>
  </div>`;
}

function verweise(t, i) {
  const k = t.kartenvoll;
  const nb = t.kanten.filter(([a, b]) => a === i || b === i).map(([a, b, grund]) => ({ ziel: a === i ? b : a, grund }));
  if (!nb.length) return '';
  return `<div class="verweise"><p class="kl">Weiter mit</p><ul>${nb.map((n) => `<li><a href="#k-${esc(k[n.ziel].slug)}" data-ziel="${n.ziel}">${esc(k[n.ziel].kurz)}</a> <span>${esc(n.grund)}</span></li>`).join('')}</ul></div>`;
}

function kartenBlock(t, k, i) {
  const q = k.quelle;
  return `<details class="kartek" id="k-${esc(k.slug)}" data-i="${i}" data-slug="${esc(k.slug)}"${i === 0 ? ' open' : ''}>
  <summary><span class="ks" aria-hidden="true">✦</span><span class="kt">${esc(k.kurz)}</span><span class="kstatus">${k.fragen.length} ${k.fragen.length === 1 ? 'Frage' : 'Fragen'}</span></summary>
  <article class="karte">
    <p class="kl">Lernkarte</p>
    <h3>${esc(k.titel)}</h3>
    <p>${esc(k.karte)}</p>
    ${k.hinweis ? `<p class="hinweis">${esc(k.hinweis)}</p>` : ''}
  </article>
  ${k.fragen.map((f, j) => frageBlock(f, i, j, k.fragen.length, q)).join('\n  ')}
  ${verweise(t, i)}
  <p class="quelle">Quelle: ${esc(q.titel)}, ${esc(q.herausgeber)}, abgerufen am ${esc(q.abgerufen)}. <a href="${esc(q.url)}" rel="noopener">Zur Quelle</a></p>
</details>`;
}

// ---------- Strukturierte Daten ----------
function ld(t, url, ogBild) {
  const quellen = t.quellenListe.map((q) => ({ '@type': 'CreativeWork', name: q.text, url: q.url }));
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: t.hero.h1,
    description: t.meta.description,
    url,
    mainEntityOfPage: url,
    inLanguage: 'de',
    image: ogBild,
    datePublished: t.stand,
    dateModified: t.stand,
    author: { '@type': 'Organization', name: 'plinyoo', url: SITE },
    publisher: { '@type': 'Organization', name: 'plinyoo', url: SITE },
    isBasedOn: quellen,
  }).replace(/</g, '\\u003c');
}

// ---------- Vorschaubild 1200×630 (dunkel, Sternbild, wie bei den Unterseiten) ----------
function zeilen(text, max) {
  const out = [];
  for (const wort of String(text).split(/\s+/)) {
    const z = out.length ? out[out.length - 1] : null;
    if (z !== null && (z + ' ' + wort).length <= max) out[out.length - 1] = z + ' ' + wort;
    else out.push(wort);
  }
  return out;
}

async function vorschaubild(t, ziel) {
  const W = 1200, H = 630;
  const pos = anordnung(t.slug, t.kartenvoll.length, t.kanten, 460, 480).map((p) => ({ x: p.x + 700, y: p.y + 70 }));
  const linien = t.kanten.map(([a, b]) => `<line x1="${pos[a].x}" y1="${pos[a].y}" x2="${pos[b].x}" y2="${pos[b].y}"/>`).join('');
  const punkte = pos.map((p, i) => `<circle cx="${p.x}" cy="${p.y}" r="${i % 3 === 0 ? 8 : 6}" fill="${i % 3 === 0 ? '#E3A72F' : '#6FB3B8'}"/>`).join('');
  const font = 'font-family="Helvetica Neue, Helvetica, Arial, Liberation Sans, DejaVu Sans, sans-serif"';
  let y = 210;
  const titelSvg = zeilen(t.og.titel, 20).slice(0, 4).map((z) => { const s = `<text x="80" y="${y}" font-size="62" font-weight="700" fill="#F4F5F7">${esc(z)}</text>`; y += 72; return s; }).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <rect width="100%" height="100%" fill="#0F1419"/>
  <g opacity="0.55"><g stroke="#6FB3B8" stroke-width="1.4" opacity="0.7">${linien}</g>${punkte}</g>
  <g ${font}>
  <text x="80" y="130" font-size="28" font-weight="600" fill="#BDE3E6">${esc(t.og.zeile)}</text>
  ${titelSvg}
  <text x="80" y="${H - 70}" font-size="24" font-weight="600" fill="#FFFFFF">made by plinyoo</text></g>
</svg>`;
  await sharp(Buffer.from(svg)).png().toFile(ziel);
}

const CSS = `<style>
:root{--bg:#F4F5F7;--ink:#141A1F;--muted:#5B6672;--line:#D7DEE6;--teal:#6FB3B8;--teal-d:#3E8A90;--mist:#E6F0EF;--amber:#E3A72F;--graphite:#1C2A33;--surface2:#F8FAFC}
*{box-sizing:border-box}
html{scroll-behavior:smooth}
body{margin:0;background:#fff;color:var(--ink);font:17px/1.55 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;-webkit-font-smoothing:antialiased}
a{color:var(--graphite)}
.wrap{max-width:900px;margin:0 auto;padding:0 20px}
.entwurf{background:var(--amber);color:#1C2A33;text-align:center;padding:8px 12px;font-weight:600;font-size:14px}
header.top{border-bottom:1px solid var(--line);background:#fff}
header.top .wrap{display:flex;align-items:center;justify-content:space-between;gap:12px;padding-top:12px;padding-bottom:12px}
header.top .logo{font-weight:700;font-size:20px;text-decoration:none;color:var(--graphite)}
header.top nav{display:flex;align-items:center;gap:10px}
.login{font-size:15px;color:var(--muted);text-decoration:none;padding:8px 6px}
.btn{display:inline-block;min-height:44px;padding:12px 18px;border-radius:10px;border:2px solid var(--graphite);color:var(--graphite);font-weight:600;text-decoration:none;background:#fff;margin:0 10px 10px 0;line-height:1.3}
.btn:hover{background:var(--mist)}
.btn.haupt{background:var(--graphite);color:#fff}
.btn.haupt:hover{background:#12202a}
header.top .btn{margin:0;padding:8px 14px;font-size:15px;min-height:0}
.hero{padding:44px 0 36px}
.eyebrow{display:inline-block;margin:0 0 14px;padding:4px 12px;border-radius:999px;background:var(--mist);font-size:13px;font-weight:600;color:var(--teal-d)}
.hero h1{margin:0 0 14px;font-size:clamp(28px,5.2vw,42px);line-height:1.15;color:var(--graphite)}
.hero .lead{font-size:18px;color:var(--muted);margin:0 0 20px;max-width:62ch}
.kennz{margin:18px 0 0;padding:12px 16px;border-left:4px solid var(--amber);background:var(--surface2);border-radius:0 10px 10px 0;font-size:15px;color:var(--muted);max-width:68ch}
.sek{padding:48px 0}
.sek.alt{background:var(--surface2);border-top:1px solid var(--line);border-bottom:1px solid var(--line)}
.sek h2{margin:0 0 8px;font-size:clamp(22px,4vw,28px);color:var(--graphite)}
.sek .lead{color:var(--muted);margin:0 0 18px;max-width:68ch}
.sek p{max-width:68ch}
.karten3{display:grid;grid-template-columns:1fr;gap:14px;margin-top:18px}
@media(min-width:720px){.karten3.fuenf{grid-template-columns:repeat(1,1fr)}}
.k3{background:#fff;border:1px solid var(--line);border-radius:12px;padding:18px}
.k3 h3{margin:0 0 8px;font-size:18px;color:var(--graphite)}
.k3 p{margin:0;font-size:16px;color:var(--muted)}
.schritte{counter-reset:s}
.schritt{counter-increment:s}
.schritt h3::before{content:counter(s);display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;margin-right:10px;border-radius:50%;background:var(--graphite);color:#fff;font-size:14px}
.betont{font-weight:600;color:var(--graphite)}
.uni{background:var(--graphite);border-radius:14px;padding:10px 10px 4px}
.uniscroll{overflow-x:auto;-webkit-overflow-scrolling:touch}
.uni svg{display:block;width:100%;height:auto}
@media(max-width:719px){.uni svg{min-width:620px}.uni .n .hit{transform:scale(1.35);transform-box:fill-box;transform-origin:center}}
.uni .wolke circle{fill:#9FB6C2}
.uni .e{stroke:#4C7A82;stroke-width:1.3;opacity:.75}
.uni .e.weg{stroke:var(--amber);stroke-width:3.2;opacity:1}
.uni .n{cursor:pointer;outline:none}
.uni .n .hit{fill:transparent}
.uni .n .k{fill:#BDE3E6;transition:fill .2s,r .2s;filter:drop-shadow(0 0 5px rgba(160,215,220,.55))}
.uni .n:hover .k,.uni .n:focus-visible .k{fill:#fff;r:10}
.uni .n:focus-visible .hit{stroke:#fff;stroke-width:1.5}
.uni .n.besucht .k{fill:var(--amber);filter:drop-shadow(0 0 7px rgba(227,167,47,.8))}
.uni .n.nachbar .k{stroke:var(--amber);stroke-width:2.5;animation:puls 1.6s ease-in-out infinite}
.uni .n text{display:none;fill:#E6F0EF;font-size:13px;pointer-events:none}
.uni .n.gekonnt .k{fill:#fff;stroke:var(--amber);stroke-width:3;filter:drop-shadow(0 0 8px rgba(255,255,255,.85))}
.uni .n.gekonnt.besucht .k{fill:var(--amber)}
.uni p.weg{margin:8px 6px 4px;color:#E6F0EF;font-size:16px;min-height:3.2em;max-width:none}
.uni .wegtools{margin:0 6px 8px}
.teilen{background:none;border:0;padding:0;font:inherit;font-size:15px;color:#BDE3E6;text-decoration:underline;cursor:pointer}
.teilen[hidden],.nochmal[hidden]{display:none}
@keyframes puls{50%{stroke-opacity:.25}}
@media(prefers-reduced-motion:reduce){.uni .n.nachbar .k{animation:none}}
.uni .n.besucht text{display:block}
@media(min-width:720px){.uni .n text{display:block}}
.karte{background:#fff;border:1px solid var(--line);border-left:4px solid var(--teal);border-radius:10px;padding:14px 18px;margin:14px 0}
.karte h3{margin:2px 0 8px;font-size:18px;color:var(--graphite)}
.karte p{margin:6px 0}
.kl,.fl{font-size:12px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:var(--teal-d);margin:0}
.ft{font-weight:700;margin:6px 0 10px}
.opts{display:grid;gap:8px}
.opt{display:block;width:100%;text-align:left;padding:12px 14px;border:1px solid var(--line);border-radius:8px;background:#fff;font:inherit;color:var(--ink);cursor:pointer}
.opt:hover:not(:disabled){background:var(--mist)}
.opt:disabled{cursor:default}
.opt.richtig{border-color:#2F7D4F;background:#E8F4EC}
.opt.falsch{border-color:#B3402F;background:#FBEAE7}
.rueck{margin:12px 0 0;font-size:15px}
.nachher{margin-top:12px}
.js .nachher{display:none}
.js .nachher.offen{display:block}
.nachher .beleg{font-size:14px;color:var(--muted);border-left:2px solid var(--teal);padding-left:12px}
.nachher .bl{font-weight:600;color:var(--ink)}
.quelle{font-size:13px;color:var(--muted);margin-top:14px}
.hinweis{font-size:13px;color:var(--muted);margin:4px 0 0}
.stand{font-weight:600;color:var(--graphite);margin:0 0 14px}
#kartenliste{display:grid;gap:10px}
details.kartek{background:#fff;border:1px solid var(--line);border-radius:12px;padding:0 18px;scroll-margin-top:12px}
details.kartek[open]{padding-bottom:10px}
details.kartek.gewaehlt{border-left:4px solid var(--amber)}
details.kartek.gekonnt{border-color:#2F7D4F}
.kartek summary{display:flex;align-items:center;gap:10px;padding:14px 0;cursor:pointer;font-weight:600;color:var(--graphite);list-style:none}
.kartek summary::-webkit-details-marker{display:none}
.kartek .ks{color:var(--teal);font-size:18px}
.kartek.gekonnt .ks{color:var(--amber)}
.kartek .kt{flex:1}
.kartek .kstatus{font-weight:400;font-size:14px;color:var(--muted);white-space:nowrap}
.kartek.gekonnt .kstatus{color:#2F7D4F;font-weight:600}
.kartek .karte{margin-top:0}
.kartek .frage{margin:20px 0 4px;padding-top:20px;border-top:1px solid var(--line)}
.nochmal{margin-top:10px;background:none;border:0;padding:0;font:inherit;font-size:15px;color:var(--graphite);text-decoration:underline;cursor:pointer}
.verweise{margin:18px 0 0;padding-top:14px;border-top:1px solid var(--line)}
.verweise ul{margin:6px 0 0;padding-left:20px}
.verweise li{margin:6px 0}
.verweise li span{color:var(--muted);font-size:15px}
.skizze{margin:18px 0;padding:16px 18px;border:2px dashed var(--teal);border-radius:12px;background:#fff;max-width:68ch}
.skizze .kl{margin-bottom:4px}
.skizze h3{margin:2px 0 8px;font-size:18px;color:var(--graphite)}
.skizze p{margin:6px 0;color:var(--muted)}
details.faq{border-bottom:1px solid var(--line);padding:14px 0}
details.faq:first-of-type{border-top:1px solid var(--line)}
summary{cursor:pointer;font-weight:600;color:var(--graphite)}
details.faq p{margin:10px 0 0;color:var(--muted)}
.quellen{font-size:15px;color:var(--muted);padding-left:20px}
.quellen li{margin:6px 0}
.abschluss{background:var(--graphite);color:#fff;padding:52px 0}
.abschluss h2{margin:0 0 10px;font-size:clamp(22px,4vw,28px);color:#fff}
.abschluss p{margin:0 0 18px;color:#D3DEE6;max-width:68ch}
.abschluss .btn.haupt{background:#fff;color:var(--graphite);border-color:#fff}
.abschluss .btn.haupt:hover{background:#E6F0EF}
footer{padding:22px 0 30px;font-size:14px;color:var(--muted)}
footer .wrap{display:flex;flex-wrap:wrap;gap:6px 14px}
footer a{color:var(--muted);display:inline-flex;align-items:center;min-height:44px}
@media(min-width:768px){
body{font-size:18px}
.k3 p,.rueck{font-size:16.5px}
.nachher .beleg{font-size:15.5px}
.quelle,.hinweis{font-size:14.5px}
.kl,.fl{font-size:13px}
.login{font-size:16px}
footer{font-size:15px}
summary{font-size:18px}
}
</style>`;

function seite(t, entwurf) {
  const url = `${SITE}${t.pfad}`;
  const ogBild = `${url}og.png`;
  const zugang = `/zugang/?rolle=wegbereiter&thema=${encodeURIComponent(t.slug)}`;
  const karten = t.kartenvoll;
  return `<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(t.meta.title)}</title>
<meta name="description" content="${esc(t.meta.description)}">
<link rel="canonical" href="${url}">
${entwurf ? '<meta name="robots" content="noindex, nofollow">' : ''}
<meta property="og:site_name" content="plinyoo">
<meta property="og:type" content="article">
<meta property="og:locale" content="de_DE">
<meta property="og:title" content="${esc(t.og.titel)}">
<meta property="og:description" content="${esc(t.meta.description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${ogBild}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Zehn verbundene Sterne, daneben die Frage: ${esc(t.og.titel)}">
<meta name="twitter:card" content="summary_large_image">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' https://plausible.io 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self' https://plausible.io; base-uri 'self'; form-action 'self'">
<script type="application/ld+json">${ld(t, url, ogBild)}</script>
${CSS}
<script>document.documentElement.className+=' js';</script>
<script async src="https://plausible.io/js/pa--uQFBayBpH0z77zfdWY78.js"></script>
<script>window.plausible=window.plausible||function(){(plausible.q=plausible.q||[]).push(arguments)},plausible.init=plausible.init||function(i){plausible.o=i||{}};plausible.init();window.meldeEreignis=function(n,p){window.plausible(n,{props:p})}</script>
</head>
<body>
${entwurf ? '<div class="entwurf">ENTWURF — nicht veröffentlicht, Beispiel für ein Anwendungsthema</div>' : ''}
<header class="top"><div class="wrap">
  <a class="logo" href="/" aria-label="plinyoo, zur Startseite">plinyoo</a>
  <nav aria-label="Hauptnavigation">
    <a class="login" href="${LOGIN}">Anmelden</a>
    <a class="btn haupt" data-zugang href="${zugang}">Zugang anfragen</a>
  </nav>
</div></header>

<main>
<section class="hero"><div class="wrap">
  <p class="eyebrow">${esc(t.hero.eyebrow)}</p>
  <h1>${esc(t.hero.h1)}</h1>
  <p class="lead">${esc(t.hero.lead)}</p>
  <p><a class="btn haupt" data-start href="#probe">Karten durchspielen</a><a class="btn" data-zugang data-inhalt="hero" href="${zugang}">${esc(t.abschluss.cta)}</a></p>
  <p class="kennz">${esc(t.hero.kennzeichnung)}</p>
</div></section>

<section class="sek alt" aria-labelledby="szenario-h"><div class="wrap">
  <h2 id="szenario-h">${esc(t.szenario.h2)}</h2>
  <p class="lead">${esc(t.szenario.kennzeichnung)}</p>
  <div class="karten3 schritte">
    ${t.szenario.schritte.map((s) => `<div class="k3 schritt"><h3>${esc(s.titel)}</h3><p>${esc(s.text)}</p></div>`).join('\n    ')}
  </div>
  <p class="betont">${esc(t.szenario.schluss)}</p>
</div></section>

<section class="sek" aria-labelledby="netz-h"><div class="wrap">
  <h2 id="netz-h">${esc(t.netz.h2)}</h2>
  <p class="lead">${esc(t.netz.lead)}</p>
  ${netz(t)}
</div></section>

<section class="sek alt" id="probe" aria-labelledby="probe-h"><div class="wrap">
  <h2 id="probe-h">${esc(t.karten.h2)}</h2>
  <p class="lead">${esc(t.karten.lead)}</p>
  <p class="stand" id="stand" aria-live="polite">Du kannst 0 von ${karten.length} Karten.</p>
  <div id="kartenliste" data-gesamt="${karten.length}">
  ${karten.map((k, i) => kartenBlock(t, k, i)).join('\n  ')}
  </div>
</div></section>

<section class="sek" aria-labelledby="eigene-h"><div class="wrap">
  <h2 id="eigene-h">${esc(t.eigene.h2)}</h2>
  <p>${esc(t.eigene.text)}</p>
  <div class="skizze" aria-label="${esc(t.eigene.skizze.label)}">
    <p class="kl">${esc(t.eigene.skizze.label)}</p>
    <h3>${esc(t.eigene.skizze.titel)}</h3>
    <p>${esc(t.eigene.skizze.text)}</p>
    <p class="quelle">Quelle: ${esc(t.eigene.skizze.quelle)}</p>
  </div>
  <p>${esc(t.eigene.schluss)}</p>
</div></section>

<section class="sek alt" aria-labelledby="warum-h"><div class="wrap">
  <h2 id="warum-h">${esc(t.warum.h2)}</h2>
  ${t.warum.absaetze.map((a) => `<p>${esc(a)}</p>`).join('\n  ')}
</div></section>

<section class="sek" aria-labelledby="faq-h"><div class="wrap">
  <h2 id="faq-h">Häufige Fragen</h2>
  ${t.faq.map((x) => `<details class="faq"><summary>${esc(x.f)}</summary><p>${esc(x.a)}</p></details>`).join('\n  ')}
</div></section>

<section class="sek alt" aria-labelledby="quellen-h"><div class="wrap">
  <h2 id="quellen-h">Quellen</h2>
  <ul class="quellen">
    ${t.quellenListe.map((q) => `<li><a href="${esc(q.url)}" rel="noopener">${esc(q.text)}</a>, abgerufen am 12.12.2026</li>`).join('\n    ')}
  </ul>
</div></section>

<section class="abschluss" aria-labelledby="abschluss-h"><div class="wrap">
  <h2 id="abschluss-h">${esc(t.abschluss.h2)}</h2>
  <p>${esc(t.abschluss.text)}</p>
  <p><a class="btn haupt" data-zugang data-inhalt="abschluss" href="${zugang}">${esc(t.abschluss.cta)}</a></p>
</div></section>
</main>

<footer><div class="wrap">
  <a href="/">plinyoo.com</a>${FUSS_LINKS}<a href="/impressum/">Impressum</a><a href="/datenschutz/">Datenschutz</a><a href="/urheberrecht/">Urheberrecht</a>
</div></footer>

<script>
(function(){
  // Messung: meldeEreignis steht im Kopf (ohne Personenbezug). Ohne Messung (Vorschau, Blocker) passiert nichts.
  function ereignis(name,props){if(window.meldeEreignis)window.meldeEreignis(name,props)}
  var THEMA=${JSON.stringify(t.slug)}, gestartet=false;
  function start(){if(gestartet)return;gestartet=true;ereignis('Arbeitsfall gestartet',{thema:THEMA});}
  // Herkunft des Besuchers (utm_*) an das Formular weiterreichen; eigene Links tragen keine utm-Angaben.
  var q=new URLSearchParams(location.search);
  document.querySelectorAll('[data-zugang]').forEach(function(a){
    var u=new URL(a.getAttribute('href'),location.origin), p=u.searchParams;
    ['utm_source','utm_medium','utm_campaign'].forEach(function(k){var v=q.get(k);if(v)p.set(k,v)});
    a.href=u.pathname+'?'+p.toString();
    a.addEventListener('click',function(){ereignis('Zugang geklickt',{seite:'thema-'+THEMA,stelle:a.getAttribute('data-inhalt')||'kopf'})});
  });
  var liste=document.getElementById('kartenliste');
  var karten=[].slice.call(liste.querySelectorAll('.kartek'));
  var gesamt=karten.length, gekonnt={};
  var sterneEls=document.querySelectorAll('#uni .n');
  function sternZu(i){return [].filter.call(sterneEls,function(g){return +g.getAttribute('data-i')===i})[0]}
  function stand(){
    var n=Object.keys(gekonnt).length, el=document.getElementById('stand');
    el.textContent=(n===gesamt&&gesamt>0)?'Du kannst alle '+gesamt+' Karten. Dein Netz leuchtet.':'Du kannst '+n+' von '+gesamt+' Karten.';
  }
  function pruefeKarte(k){
    var bl=k.querySelectorAll('.frage'), i=+k.getAttribute('data-i'), richtig=0, beantwortet=0;
    [].forEach.call(bl,function(b){var st=b.getAttribute('data-status'); if(st)beantwortet++; if(st==='richtig')richtig++;});
    var ok=richtig===bl.length;
    k.classList.toggle('gekonnt',ok);
    var st=sternZu(i); if(st)st.classList.toggle('gekonnt',ok);
    k.querySelector('.kstatus').textContent=ok?'gekonnt ✓':(beantwortet?richtig+' von '+bl.length+' richtig':bl.length+(bl.length===1?' Frage':' Fragen'));
    if(ok&&!gekonnt[i]){gekonnt[i]=true;ereignis('Karte gekonnt',{karte:k.getAttribute('data-slug')});}
    if(!ok&&gekonnt[i]){delete gekonnt[i];}
    stand();
  }
  document.querySelectorAll('.frage').forEach(function(block){
    var k=block.closest('.kartek');
    var opts=block.querySelectorAll('.opt');
    var rueck=block.querySelector('.rueck'), nachher=block.querySelector('.nachher'), nochmal=block.querySelector('.nochmal');
    opts.forEach(function(o){
      o.addEventListener('click',function(){
        var ok=o.getAttribute('data-ok')==='1';
        opts.forEach(function(x){x.disabled=true; if(x.getAttribute('data-ok')==='1')x.classList.add('richtig');});
        if(!ok)o.classList.add('falsch');
        rueck.textContent=(ok?'':'Nicht ganz. ')+o.getAttribute('data-fb');
        nachher.classList.add('offen');
        block.setAttribute('data-status',ok?'richtig':'falsch');
        nochmal.hidden=ok;
        pruefeKarte(k);
        start();
        ereignis('Frage beantwortet',{karte:k.getAttribute('data-slug'),frage:String(+block.getAttribute('data-f')+1),richtig:ok?'ja':'nein'});
      });
    });
    nochmal.addEventListener('click',function(){
      opts.forEach(function(x){x.disabled=false;x.classList.remove('richtig','falsch');});
      rueck.textContent='';nachher.classList.remove('offen');nochmal.hidden=true;block.removeAttribute('data-status');
      pruefeKarte(k);
    });
  });
  document.querySelectorAll('[data-start]').forEach(function(a){a.addEventListener('click',start)});
  function oeffne(i){var k=karten.filter(function(b){return +b.getAttribute('data-i')===i})[0]; if(k){k.open=true;k.scrollIntoView({behavior:'smooth',block:'start'});} }
  // Verweise zwischen den Karten: Zielkarte öffnen
  document.querySelectorAll('a[data-ziel]').forEach(function(a){
    a.addEventListener('click',function(e){e.preventDefault();oeffne(+a.getAttribute('data-ziel'));start();});
  });
  // Netz: Weg von Stern zu Stern entlang der Verweise
  (function(){
    var uni=document.getElementById('uni'); if(!uni)return;
    var D=JSON.parse(document.getElementById('uni-daten').textContent);
    var sterne=uni.querySelectorAll('.n'), linien=uni.querySelectorAll('.e');
    var status=document.getElementById('weg'), reset=document.getElementById('wegreset');
    var nb=D.titel.map(function(){return []});
    D.kanten.forEach(function(k){nb[k[0]].push(k[1]);nb[k[1]].push(k[0]);});
    var weg=[], gemeldet=false;
    var scroller=uni.querySelector('.uniscroll');
    if(scroller)scroller.scrollLeft=(scroller.scrollWidth-scroller.clientWidth)/2;
    function titel(i){return D.titel[i];}
    function ordneKarten(){
      var gew=weg.map(function(i){return karten.filter(function(b){return +b.getAttribute('data-i')===i})[0]}).filter(Boolean);
      var rest=karten.filter(function(b){return weg.indexOf(+b.getAttribute('data-i'))<0});
      karten.forEach(function(b){b.classList.toggle('gewaehlt',weg.indexOf(+b.getAttribute('data-i'))>-1)});
      gew.concat(rest).forEach(function(b){liste.appendChild(b)});
      var letzte=gew[gew.length-1]; if(letzte)letzte.open=true;
    }
    function zeichne(){
      var cur=weg.length?weg[weg.length-1]:-1;
      sterne.forEach(function(g){
        var i=+g.getAttribute('data-i');
        g.classList.toggle('besucht',weg.indexOf(i)>-1);
        g.classList.toggle('nachbar',cur>-1&&nb[cur].indexOf(i)>-1&&weg.indexOf(i)<0);
      });
      linien.forEach(function(l){
        var a=+l.getAttribute('data-a'),b=+l.getAttribute('data-b'),ia=weg.indexOf(a),ib=weg.indexOf(b);
        l.classList.toggle('weg',ia>-1&&ib>-1&&Math.abs(ia-ib)===1);
      });
      reset.hidden=weg.length===0;
      ordneKarten();
      if(cur<0){status.textContent='Tippe einen Stern an, um deinen Weg zu beginnen.';return;}
      var weiter=nb[cur].filter(function(i){return weg.indexOf(i)<0}).map(titel);
      status.textContent=weg.map(titel).join(' → ')+(weiter.length?' · weiter: '+weiter.join(', '):' · Ende dieses Wegs');
    }
    function waehle(i){
      var cur=weg.length?weg[weg.length-1]:-1;
      var pos=weg.indexOf(i);
      if(cur<0){weg=[i];}
      else if(pos>-1){weg=weg.slice(0,pos+1);}
      else if(nb[cur].indexOf(i)>-1){weg.push(i);}
      else{status.textContent='Kein direkter Verweis von „'+titel(cur)+'“ zu „'+titel(i)+'“.';return;}
      zeichne();
      start();
      if(!gemeldet){gemeldet=true;ereignis('Wissensuniversum erkundet',{thema:THEMA});}
    }
    sterne.forEach(function(g){
      var i=+g.getAttribute('data-i');
      g.addEventListener('click',function(){waehle(i)});
      g.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();waehle(i)}});
    });
    reset.addEventListener('click',function(){weg=[];zeichne();});
  })();
})();
</script>
</body>
</html>
`;
}

async function main() {
  if (!(await exists(contentDir))) return;
  for (const file of (await readdir(contentDir)).filter((f) => f.endsWith('.json'))) {
    const t = JSON.parse(await readFile(path.join(contentDir, file), 'utf8'));
    if (file !== `${t.slug}.json`) throw new Error(`${file}: Feld "slug" (${t.slug}) passt nicht zum Dateinamen`);
    if (t.pfad !== `/thema/${t.slug}/`) throw new Error(`${file}: Pfad "${t.pfad}" muss /thema/${t.slug}/ sein`);
    if (t.draft && !mitEntwuerfen) { console.log(`Thema ${t.slug}: Entwurf, übersprungen`); continue; }
    // Jede Karte braucht eine Quelle mit Adresse, jede Frage genau eine richtige Antwort und einen Beleg.
    t.kartenvoll.forEach((k, i) => {
      if (!k.quelle?.url || !/^https:\/\//.test(k.quelle.url)) throw new Error(`${file}: Karte ${i} ohne Quelle mit Adresse`);
      for (const f of k.fragen) {
        if (f.optionen.filter((o) => o.ok).length !== 1) throw new Error(`${file}: Karte ${i}: Frage braucht genau eine richtige Antwort`);
        if (!f.beleg) throw new Error(`${file}: Karte ${i}: Frage ohne Beleg`);
      }
    });
    for (const [a, b] of t.kanten) if (!t.kartenvoll[a] || !t.kartenvoll[b]) throw new Error(`${file}: Verweis ${a}-${b} zeigt auf keine Karte`);
    const out = path.join(distDir, 'thema', t.slug);
    await mkdir(out, { recursive: true });
    await writeFile(path.join(out, 'index.html'), seite(t, !!t.draft), 'utf8');
    await vorschaubild(t, path.join(out, 'og.png'));
    console.log(`Thema: ${t.pfad}${t.draft ? ' [ENTWURF]' : ''} (${t.kartenvoll.length} Karten, ${t.kanten.length} Verweise)`);
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
