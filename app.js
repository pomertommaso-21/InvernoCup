"use strict";
var VERSIONE = "2026-12-17.2";
/* Da dove arrivano i dati: il sito ULMi li pubblica in forma leggibile dalle app.
   Se il torneo cambia anno, basta cambiare TORNEO e le squadre qui sotto. */
var ULMI = "https://ulmilano.it/wp-json/sportspress/v2/", TORNEO = 187, MEDIA = "https://ulmilano.it/wp-content/media/";
var GIORNATE = 9, IN_ICE = 5;
/* n nome, w e w1 larghezza della parola piu' lunga e del nome intero (per le scritte grandi), c colore, d colore che risalta sul primo, l stemma, e tipo di file, f=1 stemma che riempie il cerchio,
   h e m: finale del file grande e di quello medio, quando non sono -1024x1024 e -300x300 */
var SQ = {
  7208: { n: "Alan Sorrenti", w: 2.57, w1: 4.06, c: "#1B3FA0", d: "#FFD21F", l: "2026/10/ALAN-SORRENTI", f: 1 },
  6124: { n: "Real Boscone", w: 2.64, w1: 4.1, c: "#2A2D31", d: "#E9DFC7", l: "2026/06/real-boscone", e: "jpeg", h: "", f: 1 },
  7209: { n: "Real Gaina", w: 1.74, w1: 3.21, c: "#0C7469", d: "#BFF5E6", l: "2026/10/Real-Gaina" },
  7206: { n: "Nemesis", w: 2.65, w1: 2.65, c: "#182B62", d: "#E3BE62", l: "2026/10/WhatsApp-Image-2026-10-27-at-12.24.03", e: "jpeg", h: "-896x1024", m: "-262x300" },
  7204: { n: "Project 7", w: 2.77, w1: 2.77, c: "#34424F", d: "#FFFFFF", l: "2026/10/PROJECT-7-1" },
  4322: { n: "Picanha", w: 2.43, w1: 2.43, c: "#0B5FD0", d: "#FFD9D2", l: "2025/11/PICANHA-MAGLIA", h: "", f: 1 },
  6120: { n: "Outlaw7", w: 2.6, w1: 2.6, c: "#33363B", d: "#FF8A80", l: "2026/06/outlaw_seven_logo_trasparente-1" },
  7207: { n: "Sert Vigo", w: 1.36, w1: 2.84, c: "#A81C30", d: "#BFE3FA", l: "2026/10/SERT-VIGO" },
  7205: { n: "Dreamers F.C.", w: 3.01, w1: 4.29, c: "#2B241A", d: "#E2AE5B", l: "2026/10/dreamers_fc_logo-pdf", e: "jpg", f: 1 },
  6157: { n: "Euphoria", w: 2.72, w1: 2.72, c: "#B8430A", d: "#FFE45C", l: "2026/06/EUPHORIA", f: 1 }
};
var CAMPI = { 136: "Campo 1", 137: "Campo 2", 138: "Campo 3", 139: "Campo 4" };
var GG = ["domenica", "lunedì", "martedì", "mercoledì", "giovedì", "venerdì", "sabato"];
var MM = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"];

/* ---------- memoria del telefono ---------- */
function leggi(k, v) { try { var x = localStorage.getItem("ic-" + k); return x == null ? v : JSON.parse(x); } catch (e) { return v; } }
function scrivi(k, v) { try { localStorage.setItem("ic-" + k, JSON.stringify(v)); } catch (e) { } }
var S = { sq: leggi("sq", 7208), tab: "home", vista: "gg", g: 0, larga: leggi("larga", false), gioc: "gol", filtro: 0, filtroP: 0 };
if (!SQ[S.sq]) S.sq = 7208;
/* chi apre l'app per la prima volta sceglie la squadra; chi la usava gia' tiene quella che ha */
S.chiedi = leggi("chiedi", leggi("sq", 0) || leggi("dati", null) ? 0 : 1);
if (S.chiedi) scrivi("chiedi", 1); else if (!leggi("sq", 0)) scrivi("sq", S.sq);
/* quanto ingrandire ogni stemma nel suo cerchio */
var ZOOM = { 7206: 1.62, 7204: 1.28, 7205: 1.1, 6124: 1.12, 7207: 1.14, 7209: 1.08, 6120: 1.08, 4322: 1.17, 7208: 1.05 };
var D = null, stato = "carico";

/* ---------- utilita' ---------- */
function $(i) { return document.getElementById(i); }
function esc(t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); }
function adesso() { return new Date(); }
function dt(e) { return new Date(e.date + ":00"); }
function due(n) { return (n < 10 ? "0" : "") + n; }
function ora(e) { var d = dt(e); return due(d.getHours()) + ":" + due(d.getMinutes()); }
function gm(d) { return d.getDate() + " " + MM[d.getMonth()].slice(0, 3); }
function lungo(d) { return GG[d.getDay()] + " " + d.getDate() + " " + MM[d.getMonth()]; }
function mai(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
function chiave(d) { return d.getFullYear() * 1e4 + d.getMonth() * 100 + d.getDate(); }
function tra(d) {
  var a = new Date(adesso()); a.setHours(0, 0, 0, 0); var b = new Date(d); b.setHours(0, 0, 0, 0);
  var n = Math.round((b - a) / 864e5);
  return n === 0 ? (d.getHours() >= 18 ? "stasera" : "oggi") : n === 1 ? "domani" : n > 1 ? "tra " + n + " giorni" : "";
}
function giocata(e) { return e.hs != null && e.as != null; }
function nome(t) { return (SQ[t] || D.sq && D.sq[t] || { n: "Squadra" }).n; }
/* "TALO' STEFANO" -> "Talò Stefano" */
function pulisci(n) {
  var acc = { a: "à", e: "è", i: "ì", o: "ò", u: "ù" };
  return n.toLowerCase().replace(/([aeiou])[’'`](?=\s|$)/g, function (_, v) { return acc[v]; })
    .replace(/(^|[\s’'\-])(\S)/g, function (_, a, b) { return a + b.toUpperCase(); });
}
function gioc(id) { return pulisci(D.pl[id] || "Giocatore"); }
/* hd: negli stemmi grandi si vede subito quello medio e sopra arriva quello in alta definizione */
function stemma(t, hd) {
  var q = SQ[t] || { n: nome(t), c: "#566B7B" };
  var ini = q.n.split(/[\s]+/).map(function (w) { return w[0]; }).join("").slice(0, 2).toUpperCase();
  function img(fine, riserva) { return '<img src="' + MEDIA + q.l + fine + "." + (q.e || "png") + '" alt="" decoding="async" onload="this.className=\'ok\'" onerror="' + (riserva ? "this.onerror=this.remove;this.src=\'stemma-" + t + ".jpg\'" : "this.remove()") + '">'; }
  return '<span class="st' + (q.f ? "" : " pad") + '" style="--c:' + q.c + (ZOOM[t] ? ";--z:" + ZOOM[t] : "") + '" aria-hidden="true"><i>' + esc(ini) + "</i>" +
    (q.l ? img(q.m || "-300x300", 1) + (hd ? img(q.h == null ? "-1024x1024" : q.h) : "") : "") + "</span>";
}
function esito(e, t) { if (!giocata(e)) return ""; var m = e.h === t ? e.hs - e.as : e.as - e.hs; return m > 0 ? "V" : m < 0 ? "P" : "N"; }
function di(t) { return D.ev.filter(function (e) { return e.h === t || e.a === t; }); }
var IC = {
  home: '<path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',
  partite: '<rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 10h16M8.5 3v4M15.500 3v4"/>',
  classifica: '<path d="M4 20V13h5v7M9 20V5h6v15M15 20v-9h5v9M3 20h18"/>',
  squadre: '<path d="M12 3.500 19 6v5.500c0 4.300-2.900 7.300-7 9-4.100-1.700-7-4.700-7-9V6z"/><path d="M12 3.500v17"/>',
  giocatori: '<circle cx="12" cy="8" r="4"/><path d="M4.500 20c.8-4 3.700-6 7.500-6s6.700 2 7.500 6"/>'
};

/* ---------- dati ---------- */
function daUlmi(a) {
  return a.map(function (e) {
    var r = e.main_results || [], v = function (x) { return x === "" || x == null || isNaN(+x) ? null : +x; }, pf = {};
    (e.teams || []).forEach(function (t) {
      var o = (e.performance || {})[t] || {};
      var L = Object.keys(o).filter(function (k) { return +k > 0; }).map(function (k) { var p = o[k]; return [+k, String(p.number || ""), +p.goals || 0, +p.yellowcards || 0, +p.redcards || 0, +p.owngoals || 0]; });
      if (L.length) pf[t] = L;
    });
    return { id: e.id, date: e.date.slice(0, 16), day: +e.day || 0, venue: (e.venues || [])[0], h: e.teams[0], a: e.teams[1], hs: v(r[0]), as: v(r[1]), pf: pf };
  }).filter(function (e) { return e.h && e.a; });
}
function json(u) {
  var c = window.AbortController ? new AbortController() : null, t = c && setTimeout(function () { c.abort(); }, 15000);
  return fetch(u, { credentials: "omit", signal: c ? c.signal : undefined }).then(function (r) {
    if (!r.ok) throw new Error(r.status);
    return r.json().then(function (j) { return { j: j, pagine: +r.headers.get("x-wp-totalpages") || 1 }; });
  }).finally(function () { clearTimeout(t); });
}
var inCorso = false;
function aggiorna() {
  if (inCorso) return; inCorso = true; document.querySelectorAll(".giro").forEach(function (b) { b.classList.add("gira"); });
  var u = ULMI + "events?per_page=100&leagues=" + TORNEO + "&order=asc&orderby=date&_fields=id,date,teams,main_results,day,venues,performance";
  return json(u).then(function (r) {
    var altre = []; for (var i = 2; i <= r.pagine; i++) altre.push(json(u + "&page=" + i).then(function (x) { return x.j; }));
    return Promise.all(altre).then(function (x) { return [].concat.apply(r.j, x); });
  }).then(function (grezzi) {
    if (!Array.isArray(grezzi) || !grezzi.length) throw new Error("vuoto");
    var ev = daUlmi(grezzi), n = { ev: ev, pl: D ? D.pl : {}, sq: D && D.sq || {}, when: new Date().toISOString() }, serv = [], ids = {}, sqs = {};
    ev.forEach(function (e) { [e.h, e.a].forEach(function (t) { if (!SQ[t] && !n.sq[t]) sqs[t] = 1; (e.pf[t] || []).forEach(function (p) { if (!n.pl[p[0]]) ids[p[0]] = 1; }); }); });
    ids = Object.keys(ids);
    for (var i = 0; i < ids.length; i += 100) serv.push(json(ULMI + "players?per_page=100&_fields=id,title&include=" + ids.slice(i, i + 100).join(",")).then(function (r) { r.j.forEach(function (p) { n.pl[p.id] = testo(p.title.rendered); }); }));
    sqs = Object.keys(sqs);
    if (sqs.length) serv.push(json(ULMI + "teams?per_page=100&_fields=id,title&include=" + sqs.join(",")).then(function (r) { r.j.forEach(function (p) { n.sq[p.id] = { n: pulisci(testo(p.title.rendered)) }; }); }));
    return Promise.all(serv).then(function () { return n; });
  }).then(function (n) { D = n; stato = "ok"; scrivi("dati", D); }).catch(function () { stato = "fermo"; })
    .then(function () { inCorso = false; disegna(); });
}
function testo(h) { return new DOMParser().parseFromString(h, "text/html").body.textContent; }

/* ---------- conti ---------- */
/* regolamento Inverno Cup: punti, poi vittorie, differenza reti, gol fatti, gol subiti, scontro diretto */
function classifica(fino) {
  var T = {};
  D.ev.forEach(function (e) {
    if (e.day > GIORNATE) return;
    [e.h, e.a].forEach(function (t) { T[t] = T[t] || { t: t, g: 0, v: 0, n: 0, p: 0, gf: 0, gs: 0, pt: 0, tot: 0, fm: [] }; T[t].tot++; });
    if (!giocata(e) || fino && e.date >= fino) return;
    [[e.h, e.hs, e.as], [e.a, e.as, e.hs]].forEach(function (x) {
      var r = T[x[0]], s = x[1] > x[2] ? "V" : x[1] < x[2] ? "P" : "N";
      r.g++; r.gf += x[1]; r.gs += x[2]; r[s.toLowerCase()]++; r.pt += s === "V" ? 3 : s === "N" ? 1 : 0; r.fm.push([e.date, s]);
    });
  });
  return Object.keys(T).map(function (k) { var r = T[k]; r.dr = r.gf - r.gs; r.max = r.pt + 3 * (r.tot - r.g); r.fm = r.fm.sort(function (a, b) { return a[0] < b[0] ? -1 : 1; }).map(function (x) { return x[1]; }); return r; })
    .sort(function (a, b) { return b.pt - a.pt || b.v - a.v || b.dr - a.dr || b.gf - a.gf || a.gs - b.gs || diretto(a.t, b.t) || nome(a.t).localeCompare(nome(b.t)); })
    .map(function (r, i) { r.pos = i + 1; return r; });
}
function diretto(a, b) { var e = D.ev.find(function (e) { return giocata(e) && (e.h === a && e.a === b || e.h === b && e.a === a); }); return e ? ({ V: -1, P: 1, N: 0 })[esito(e, a)] : 0; }
function giocatori() {
  var G = {};
  D.ev.forEach(function (e) { [e.h, e.a].forEach(function (t) { (e.pf[t] || []).forEach(function (p) {
    var k = p[0] + "-" + t, g = G[k] = G[k] || { id: p[0], t: t, pr: 0, gol: 0, gi: 0, ro: 0, nu: p[1] }; g.pr++; g.gol += p[2]; g.gi += p[3]; g.ro += p[4]; g.nu = p[1] || g.nu;
  }); }); });
  return Object.keys(G).map(function (k) { return G[k]; });
}
function perGol(a, b) { return b.gol - a.gol || a.pr - b.pr || gioc(a.id).localeCompare(gioc(b.id)); }
function forma(f) { return '<span class="fm">' + f.slice(-5).map(function (x) { return '<i class="' + x + '">' + x + "</i>"; }).join("") + "</span>"; }
function senzaTab(e) { return giocata(e) && !Object.keys(e.pf).length; }

/* ---------- pezzi ---------- */
/* da questa larghezza in su c'e' la disposizione da computer: barra a lato, elenco e dettaglio affiancati */
function pc() { return innerWidth >= 1000; }
function col(t) { return (SQ[t] || { c: "#34424F" }).c; }
function risalto(t) { return (SQ[t] || { d: "#FFFFFF" }).d; }
function colori(t) { return "--c:" + col(t) + ";--d:" + risalto(t); }
function pres(n) { return n === 1 ? "1 presenza" : n + " presenze"; }
function gare(n) { return n === 1 ? "1 gara" : n + " gare"; }
function punti(n) { return n === 1 ? "1 punto" : n + " punti"; }
function zona(r) { return "zona " + (r.pos <= IN_ICE ? "Ice" : "Frost"); }
function maglia(n, v) { return /^0*$/.test(n) ? v || "" : esc(n); }
function meno(v) { return String(v).replace("-", "−"); }
function cartel(gi, ro) { return '<span class="cart" aria-label="' + gi + " gialli, " + ro + ' rossi">' + '<i class="ca"></i>'.repeat(gi) + '<i class="ca r"></i>'.repeat(ro) + "</span>"; }
function trattini(f) { return '<span class="pun">' + f.map(function (x) { return '<i class="' + x + '"></i>'; }).join("") + "</span>"; }
function palle(n) { return '<span class="palle" aria-label="' + n + ' gol">' + "<i></i>".repeat(n) + "</span>"; }
function breve(id) { return gioc(id).split(" ").slice(0, /^(De|Di|D’|El|La) /.test(gioc(id)) ? 2 : 1).join(" "); }
function blocco(t, dentro, link, cls) { return '<section class="blocco' + (cls ? " " + cls : "") + '"><header><h2>' + t + "</h2>" + (link || "") + "</header>" + dentro + "</section>"; }
var ICO = {
  chiudi: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg>',
  giu: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
  giro: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11a8 8 0 0 0-14.500-3.500L4 9M4 4v5h5M4 13a8 8 0 0 0 14.500 3.500L20 15M20 20v-5h-5"/></svg>',
  invia: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3M7.500 7.500 12 3l4.500 4.500M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg>'
};
var X = '<button class="chiudi sul" data-fai="chiudi" aria-label="Chiudi">' + ICO.chiudi + "</button>";

/* nome grande: --l e' quanto e' lunga la parola piu' larga (in multipli dell'altezza del carattere), --l1 tutto il nome.
   Servono ai fogli di stile per scegliere la misura giusta, cosi' nessun nome esce dal suo spazio. */
function nomeG(t) {
  var q = SQ[t] || {}, n = nome(t), p = n.split(/ (?=\S{3})/), l = q.w || Math.max.apply(null, p.map(function (x) { return x.length; })) * .48, l1 = q.w1 || n.length * .42;
  return '<span class="nm" style="--l:' + l + ";--l1:" + l1 + '">' + p.map(function (x) { return esc(x).replace(" ", "&nbsp;"); }).join(" <br>") + "</span>";
}
function crepa(c) { return '<svg class="cr" viewBox="0 0 400 34" preserveAspectRatio="none" aria-hidden="true"><path fill="' + c + '" d="M0 0H400V11L366 24 331 9 286 29 247 13 219 20 163 4 121 30 78 14 35 25 0 9z"/><path class="lin" d="M0 9 35 25 78 14 121 30 163 4 219 20 247 13 286 29 331 9 366 24 400 11"/></svg>'; }
/* crepa in piedi: colora tutti e due i lati, altrimenti dove rientra si vede il colore dell'altra squadra */
function crepaV(a, b) { return '<svg class="crv" viewBox="0 0 34 400" preserveAspectRatio="none" aria-hidden="true"><path fill="' + b + '" d="M0 0H34V400H0z"/><path fill="' + a + '" d="M0 0V400H11L24 366 9 331 29 286 13 247 20 219 4 163 30 121 14 78 25 35 9 0z"/><path class="lin" d="M9 0 25 35 14 78 30 121 4 163 20 219 13 247 29 286 9 331 24 366 11 400"/></svg>'; }
function banda(t, dentro) { return '<div class="banda' + (t === S.sq ? " mia" : "") + '" style="--c:' + col(t) + '"><div class="dentro riga">' + stemma(t, 1) + nomeG(t) + (dentro || "") + "</div></div>"; }
/* le due fasce con la crepa in mezzo; con il risultato se c'e', altrimenti (solo da computer) la posizione in classifica */
function bande(e, C) {
  function lato(t, g, av) {
    if (giocata(e)) return '<b class="t' + (g < av ? " perde" : "") + '">' + g + "</b>";
    var r = C.find(function (x) { return x.t === t; }); return r ? '<span class="fac"><b>' + r.pos + "ª</b>" + punti(r.pt) + "</span>" : "";
  }
  return banda(e.h, lato(e.h, e.hs, e.as)) + crepa(col(e.h)) + crepaV(col(e.h), col(e.a)) + banda(e.a, lato(e.a, e.as, e.hs));
}
function duecol(e) { return "--ca:" + col(e.h) + ";--cb:" + col(e.a); }

function rigaP(e, o) {
  o = o || {}; var g = giocata(e), d = dt(e), es = o.di ? esito(e, o.di) : "";
  function sq(t, k) { var per = g && (k === "h" ? e.hs < e.as : e.as < e.hs); return '<div class="sq' + (per ? " perde" : "") + (t === S.sq ? " mia" : "") + '">' + stemma(t) + "<span>" + esc(nome(t)) + "</span></div>"; }
  var tardi = !g && adesso() - d > 36e5, vecchia = !g && adesso() - d > 3 * 864e5;
  var dove = g ? (o.data === false ? "" : "<span>" + gm(d) + "</span>") + "<span>" + (CAMPI[e.venue] || "") + "</span>"
    : vecchia ? "<span>Da giocare</span><span>era " + gm(d) + "</span>"
      : tardi ? "<span>Risultato in arrivo</span>"
        : "<b>" + ora(e) + "</b>" + (o.data === false ? "" : "<span>" + gm(d) + "</span>") + "<span>" + (CAMPI[e.venue] || "") + "</span>";
  return '<a class="p ' + es + '" href="#partita-' + e.id + '"><div class="due">' + sq(e.h, "h") + sq(e.a, "a") + '</div><div class="gol">' +
    (g ? "<span" + (e.hs < e.as ? ' class="perde"' : "") + ">" + e.hs + "</span><span" + (e.as < e.hs ? ' class="perde"' : "") + ">" + e.as + "</span>" : "") + '</div><div class="dove">' + dove + "</div></a>";
}
function schedaP(e, o) {
  o = o || {}; var g = giocata(e), d = dt(e), vecchia = !g && adesso() - d > 3 * 864e5, es = g ? Math.sign(e.hs - e.as) : 0;
  function lato(t, av, per) {
    var L = (e.pf[t] || []).filter(function (p) { return p[2]; }).sort(function (a, b) { return b[2] - a[2]; }).map(function (p) { return esc(breve(p[0])) + (p[2] > 1 ? " <b>" + p[2] + "</b>" : ""); })
      .concat((e.pf[av] || []).filter(function (p) { return p[5]; }).map(function (p) { return esc(breve(p[0])) + " (aut.)"; }));
    return '<div class="l' + (per ? " perde" : "") + (t === S.sq ? " mia" : "") + '">' + stemma(t) + '<span class="nq">' + esc(nome(t)) + "</span>" + (L.length ? "<small>" + L.join(", ") + "</small>" : "") + "</div>";
  }
  var m = g ? '<span class="ris"><b' + (es < 0 ? ' class="perde"' : "") + ">" + e.hs + "</b><i></i><b" + (es > 0 ? ' class="perde"' : "") + ">" + e.as + "</b></span>" : vecchia ? '<span class="att">Da giocare</span>' : '<span class="ris ora">' + ora(e) + "</span>";
  var sotto = vecchia ? "era " + gm(d) : (o.data === false ? "" : gm(d) + "<br>") + (CAMPI[e.venue] || "");
  var v = es > 0 ? "--dir:90deg;--v:" + col(e.h) : es < 0 ? "--dir:270deg;--v:" + col(e.a) : "";
  return '<a class="q2' + (v ? ' vin" style="' + v : "") + '" href="#partita-' + e.id + '">' + lato(e.h, e.a, es < 0) + '<div class="m">' + m + "<span>" + sotto + "</span></div>" + lato(e.a, e.h, es > 0) + "</a>";
}
function cammino(t) {
  return '<div class="camm">' + di(t).filter(function (e) { return e.day <= GIORNATE; }).sort(function (a, b) { return a.day - b.day; }).map(function (e) {
    var av = e.h === t ? e.a : e.h;
    return '<a class="' + (esito(e, t) || "da") + '" href="#partita-' + e.id + '" aria-label="' + e.day + "ª giornata, " + esc(nome(av)) + '">' + stemma(av) + "<span>" + daLato(e, t) + "</span></a>"; }).join("") + "</div>";
}
/* risultato visto da una squadra, oppure la data se e' da giocare */
function daLato(e, t) { return giocata(e) ? (e.h === t ? e.hs + "-" + e.as : e.as + "-" + e.hs) : adesso() - dt(e) > 3 * 864e5 ? "–" : dt(e).getDate() + "/" + (dt(e).getMonth() + 1); }
function figurina(g, cls, sotto) {
  return '<a class="fig' + (cls ? " " + cls : "") + '" style="' + colori(g.t) + '" href="#squadra-' + g.t + '"><span class="num" aria-hidden="true">' + maglia(g.nu) + "</span>" + stemma(g.t) + '<b class="go">' + g.gol + '<small>gol</small></b><span class="chi">' + esc(gioc(g.id)) + "</span>" + (sotto ? '<span class="dq">' + sotto + "</span>" : "") + "</a>";
}
function rigaG(g, pos, valore, sotto) {
  return '<a class="g' + (g.t === S.sq ? " io" : "") + '" href="#squadra-' + g.t + '"><span class="r">' + pos + "</span>" + stemma(g.t) + '<span class="n">' + esc(gioc(g.id)) + "<small>" + sotto + "</small></span>" + valore + "</a>";
}

/* ---------- classifica ---------- */
/* posizione di ogni squadra prima dell'ultima settimana giocata */
function mosse() {
  var u = D.ev.filter(giocata).map(function (e) { return e.date; }).sort().slice(-1)[0], x = {}; if (!u) return x;
  var l = new Date(u); l.setDate(l.getDate() - (l.getDay() + 6) % 7);
  classifica(l.getFullYear() + "-" + due(l.getMonth() + 1) + "-" + due(l.getDate())).forEach(function (r) { x[r.t] = r.pos; }); return x;
}
/* tipo: "corta" sul telefono, "stretta" nella Home del computer, "piena" nella pagina Classifica del computer. solo: posizioni da mostrare */
function tabella(C, tipo, solo) {
  var M = mosse(), vede = function (n) { return !solo || solo.indexOf(n) >= 0; }, piena = tipo === "piena", tot = 3 * GIORNATE;
  var K = [["G", "g", "Giocate"], ["V", "v", "Vinte"], ["N", "n", "Pareggiate"], ["P", "p", "Perse"], ["GF", "gf", "Gol fatti"], ["GS", "gs", "Gol subiti"], ["DR", "dr", "Differenza reti"]];
  var testa = function (z) { return piena ? '<div class="rg tes"><span class="zt">' + z + "</span>" + (z === "Ice League" ? "<span>Forma</span>" + K.map(function (k) { return '<abbr title="' + k[2] + '">' + k[0] + "</abbr>"; }).join("") + '<span class="pp">Pt</span><span class="arr">Punti fatti e possibili</span>' : "") + "</div>" : '<p class="zt">' + z + "</p>"; };
  var h = '<div class="t2 ' + tipo + '">' + (vede(IN_ICE) ? '<div class="zona ice">' + testa("Ice League") : '<div class="zona frost sola">' + testa("Frost League"));
  C.forEach(function (r) {
    if (!vede(r.pos)) return;
    if (r.pos === IN_ICE + 1 && vede(IN_ICE)) { var g = C[IN_ICE - 1].pt - r.pt; h += '</div><div class="taglio">' + crepa("var(--ice-f)") + "<span>" + (g ? "La 6ª è a " + punti(g) : "5ª e 6ª a pari punti") + '</span></div><div class="zona frost">' + testa("Frost League"); }
    var m = (M[r.t] || r.pos) - r.pos, dr = (r.dr > 0 ? "+" : "") + meno(r.dr);
    h += '<a class="rg' + (r.t === S.sq ? " io" : "") + '" href="#squadra-' + r.t + '" style="--c:' + col(r.t) + '"><span class="ps">' + r.pos + '<i class="' + (m > 0 ? "su" : m < 0 ? "giu" : "") + '" aria-label="' + (m ? (m > 0 ? "salita di " : "scesa di ") + Math.abs(m) : "stabile") + '">' + (m ? Math.abs(m) : "") + "</i></span>" + stemma(r.t) +
      (piena ? '<span class="nn">' + esc(nome(r.t)) + "</span>" + trattini(r.fm) + K.map(function (k) { return "<span class=\"k\">" + (k[0] === "DR" ? dr : r[k[1]]) + "</span>"; }).join("") + '<b class="pp">' + r.pt + '</b><span class="barra" style="--pt:' + r.pt / tot * 100 + "%;--max:" + r.max / tot * 100 + '%"><i></i><b></b></span><span class="mx" title="Il massimo che può ancora raggiungere">' + r.max + "</span>"
        : '<span class="nn">' + esc(nome(r.t)) + trattini(r.fm) + '</span><span class="dd">' + dr + "<small>" + gare(r.g) + '</small></span><b class="pp">' + r.pt + "</b>") + "</a>";
  });
  return h + "</div></div>";
}
var CREPA = '<tr class="crepa" aria-hidden="true"><td colspan="11"><svg viewBox="0 0 400 20" preserveAspectRatio="none"><path class="su" d="M0 0H400V8L372 13 338 5 291 15 254 7 226 11 171 4 128 16 84 8 37 14 0 6z"/><path class="giu" d="M400 20H0V6L37 14 84 8 128 16 171 4 226 11 254 7 291 15 338 5 372 13 400 8z"/><path class="li" d="M0 6 37 14 84 8 128 16 171 4 226 11 254 7 291 15 338 5 372 13 400 8"/></svg></td></tr>';
/* tutte le colonne sul telefono */
function tabellaCompleta(C) {
  var K = [["G", "g", "Giocate"], ["V", "v", "Vinte"], ["N", "n", "Pareggiate"], ["P", "p", "Perse"], ["GF", "gf", "Gol fatti"], ["GS", "gs", "Gol subiti"], ["DR", "dr", "Differenza reti"]];
  return '<div class="foglio"><table class="cl larga"><thead><tr><th class="po"><span aria-label="Posizione"></span></th><th class="nm">Squadra</th>' + K.map(function (k) { return '<th><abbr title="' + k[2] + '">' + k[0] + "</abbr></th>"; }).join("") + '<th class="pt">Pt</th></tr></thead><tbody>' + C.map(function (r) {
    var ice = r.pos <= IN_ICE;
    return (r.pos === IN_ICE + 1 ? CREPA : "") + (r.pos === 1 || r.pos === IN_ICE + 1 ? '<tr class="lega ' + (ice ? "i" : "f") + '"><td colspan="11">' + (ice ? "Ice League, prime " + IN_ICE : "Frost League, ultime " + (C.length - IN_ICE)) + "</td></tr>" : "") +
      '<tr class="' + (ice ? "ice" : "frost") + (r.t === S.sq ? " io" : "") + '"><td class="po">' + r.pos + '</td><td class="nm"><a href="#squadra-' + r.t + '">' + stemma(r.t) + "<span>" + esc(nome(r.t)) + "</span></a></td>" +
      K.map(function (k) { var v = r[k[1]]; return "<td>" + (k[0] === "DR" && v > 0 ? "+" : "") + meno(v) + "</td>"; }).join("") + '<td class="pt">' + r.pt + "</td></tr>"; }).join("") + "</tbody></table></div>";
}
function incroci(C) {
  return '<div class="foglio scorri"><table class="inc"><thead><tr><th></th>' + C.map(function (r) { return '<th scope="col" aria-label="' + esc(nome(r.t)) + '">' + stemma(r.t) + "</th>"; }).join("") + "</tr></thead><tbody>" + C.map(function (r) {
    return '<tr><th scope="row" aria-label="' + esc(nome(r.t)) + '">' + stemma(r.t) + "</th>" + C.map(function (c) {
      if (c.t === r.t) return '<td class="se"></td>';
      var e = D.ev.find(function (e) { return e.day <= GIORNATE && (e.h === r.t && e.a === c.t || e.a === r.t && e.h === c.t); }); if (!e) return "<td></td>";
      return '<td class="' + (esito(e, r.t) || "da") + '"><a href="#partita-' + e.id + '" title="' + esc(nome(e.h) + " - " + nome(e.a)) + '">' + daLato(e, r.t) + "</a></td>";
    }).join("") + "</tr>"; }).join("") + "</tbody></table></div>" + '<p class="nota">Si legge per riga: verde se la squadra a sinistra ha vinto.</p>';
}

/* ---------- schermate ---------- */
var V = {};
V.home = function () {
  var t = S.sq, C = classifica(), r = C.find(function (x) { return x.t === t; }), M = di(t), ad = adesso(), largo = pc();
  var pross = M.filter(function (e) { return !giocata(e) && ad - dt(e) < 2 * 36e5; })[0], ult = M.filter(giocata).slice(-1)[0], prot = pross || ult;
  var h = "", A = "", P = "", Z = "", cima = '<div class="dentro sopraB"><button class="cambia" data-vai="#scegli" aria-label="Cambia squadra, ora ' + esc(nome(t)) + '">' + stemma(t) + esc(nome(t)) + ICO.giu + "</button></div>";
  S.tinta = prot ? col(prot.h) : col(t);
  if (prot) {
    var d = dt(prot), el; if (!S.t0) S.t0 = Date.now(); el = Date.now() - S.t0;
    h += '<section class="scontro' + (el < 1100 ? ' entra" style="--e:-' + el + "ms;" : '" style="') + duecol(prot) + '"><a class="bande' + (pross ? "" : " fin") + '" href="#partita-' + prot.id + '">' + bande(prot, C) + "</a>" + cima + "</section>";
    A += '<a class="quandoB" href="#partita-' + prot.id + '"><b>' + ora(prot) + "</b><span><strong>" + mai(GG[d.getDay()].slice(0, 3)) + " " + gm(d) + "</strong><br>" + (CAMPI[prot.venue] || "") + "</span><em>" + (pross ? tra(d) || "ora" : "finita") + "</em></a>";
  } else h += '<section class="scontro vuoto">' + cima + "</section>";
  if (r) A += '<div class="statoB"><div><b>' + r.pos + "ª</b>" + zona(r) + "</div><div><b>" + r.pt + "</b>punti in " + gare(r.g) + "</div><div>" + forma(r.fm) + "ultime partite</div></div>";
  var oggi = D.ev.filter(function (e) { return chiave(dt(e)) === chiave(ad); });
  if (oggi.length) A += blocco(dt(oggi[0]).getHours() >= 18 ? "Stasera" : "Oggi", '<div class="foglio">' + oggi.map(function (e) { return rigaP(e, { data: false }); }).join("") + "</div>");
  if (ult && pross) {
    var gg = (ult.pf[t] || []).filter(function (p) { return p[2]; }).map(function (p) { return esc(gioc(p[0])) + (p[2] > 1 ? " " + p[2] : ""); });
    A += blocco("Ultimo risultato", '<div class="foglio">' + rigaP(ult, { di: t }) + "</div>" + (gg.length ? '<p class="nota">Gol ' + esc(nome(t)) + ": " + gg.join(", ") + "</p>" : senzaTab(ult) ? '<p class="nota">I marcatori non sono ancora sul sito ULMi.</p>' : ""));
  }
  if (largo && pross) {
    var poi = M.filter(function (e) { return !giocata(e) && e !== pross && dt(e) > ad; }).slice(0, oggi.length ? 1 : 2);
    if (poi.length) A += blocco("E poi", '<div class="foglio">' + poi.map(function (e) { return rigaP(e); }).join("") + "</div>");
  }
  P += blocco("Il cammino", cammino(t));
  var gs = giocatori().filter(function (g) { return g.t === t && g.gol; }).sort(perGol).slice(0, largo ? 4 : 5);
  if (gs.length) P += blocco("Chi segna", '<div class="foglio">' + gs.map(function (g) { return rigaG(g, gs.filter(function (x) { return x.gol > g.gol; }).length + 1, '<span class="q">' + g.gol + "</span>", pres(g.pr)); }).join("") + "</div>", largo ? "" : '<a href="#giocatori">Tutti</a>');
  if (largo) { var tu = giocatori().filter(function (g) { return g.gol; }).sort(perGol); P += blocco("Marcatori del torneo", '<div class="foglio">' + tu.slice(0, 4).map(function (g) { return rigaG(g, tu.filter(function (x) { return x.gol > g.gol; }).length + 1, '<span class="q">' + g.gol + "</span>", esc(nome(g.t))); }).join("") + "</div>", '<a href="#giocatori">Tutti</a>'); }
  var da = r ? Math.max(1, Math.min(r.pos - 2, C.length - 4)) : 1;
  Z += blocco("Classifica", tabella(C, largo ? "stretta" : "corta", largo ? null : [0, 1, 2, 3, 4].map(function (i) { return da + i; })), '<a href="#classifica">Vedi tutta</a>');
  return h + '<div class="dentro casa"><div class="ca1">' + A + '</div><div class="ca2">' + P + '</div><div class="ca3">' + Z + "</div></div>";
};
function giornataDiOggi() {
  var ad = adesso(), f = D.ev.filter(function (e) { return !giocata(e) && dt(e) > ad - 2 * 36e5; })[0], u = D.ev.filter(giocata).slice(-1)[0];
  /* si apre sull'ultima giornata giocata finche' mancano piu' di 7 giorni alla prossima */
  if (f && dt(f) - ad < 7 * 864e5) return f.day; return u ? u.day : f ? f.day : 1;
}
/* partita mostrata accanto all'elenco, sul computer, finche' non se ne tocca un'altra */
function partitaScelta() {
  if (S.pid) return S.pid; var E, ad = adesso();
  if (S.vista === "gg") { E = D.ev.filter(function (e) { return e.day === S.g; }); return (E.find(function (e) { return e.h === S.sq || e.a === S.sq; }) || E[0] || {}).id; }
  E = D.ev.filter(function (e) { return !S.filtroP || e.h === S.filtroP || e.a === S.filtroP; });
  return (E.find(function (e) { return !giocata(e) && ad - dt(e) < 2 * 36e5; }) || E[E.length - 1] || {}).id;
}
V.partite = function () {
  var n = Math.max.apply(null, [GIORNATE].concat(D.ev.map(function (e) { return e.day; })));
  S.g = S.g || giornataDiOggi();
  var h = '<h1 class="titolo">Partite</h1><div class="segm" role="group" aria-label="Come vedere le partite">' + [["gg", "Giornate"], ["cal", "Calendario"]].map(function (x) { return '<button data-vista="' + x[0] + '" aria-pressed="' + (S.vista === x[0]) + '">' + x[1] + "</button>"; }).join("") + "</div>";
  if (S.vista === "gg") {
    h += '<div class="gg" style="--n:' + n + '" role="group" aria-label="Giornata">';
    for (var i = 1; i <= n; i++) { var pg = D.ev.filter(function (e) { return e.day === i; }), q = pg.filter(giocata).length; h += '<button data-g="' + i + '" aria-pressed="' + (i === S.g) + '" aria-label="' + i + 'ª giornata"' + (q && q < pg.length ? ' class="manca"' : "") + ">" + i + "</button>"; }
    h += '</div><div id="giornata">' + giornata() + "</div>";
  } else h += '<div class="filtro"><select id="fp" aria-label="Squadra">' + opzioni(S.filtroP) + "</select></div>" + calendario();
  if (!pc()) return '<div class="dentro">' + h + "</div>";
  return '<div class="dentro md partite' + (S.vista === "cal" ? " cal" : "") + '"><div class="lista">' + h + '</div><div class="pan" id="pan">' + F.partita(partitaScelta()) + "</div></div>";
};
function opzioni(v) { return '<option value="0">Tutte le squadre</option>' + Object.keys(SQ).map(Number).sort(function (a, b) { return a === S.sq ? -1 : b === S.sq ? 1 : nome(a).localeCompare(nome(b)); }).map(function (t) { return '<option value="' + t + '"' + (t === v ? " selected" : "") + ">" + esc(nome(t)) + "</option>"; }).join(""); }
function giornata() {
  var E = D.ev.filter(function (e) { return e.day === S.g; }), q = E.filter(giocata), gol = q.reduce(function (s, e) { return s + e.hs + e.as; }, 0);
  var conta = {}; E.forEach(function (e) { var k = e.date.slice(0, 10); conta[k] = (conta[k] || 0) + 1; });
  var base = Object.keys(conta).sort(function (a, b) { return conta[b] - conta[a]; })[0];
  if (!base) return '<p class="vuoto">Nessuna partita in questa giornata.</p>';
  return '<p class="giorno">' + mai(lungo(new Date(base + "T12:00:00"))) + "<span>" + (q.length ? gol + " gol in " + (q.length === 1 ? "1 partita" : q.length + " partite") : "da giocare") + '</span></p><div class="pile">' + E.map(function (e) { return schedaP(e, { data: e.date.slice(0, 10) !== base }); }).join("") + "</div>" +
    (q.length && q.length < E.length ? '<p class="nota">Il puntino segna le giornate con partite ancora da giocare.</p>' : "");
}
function calendario() {
  var E = D.ev.filter(function (e) { return !S.filtroP || e.h === S.filtroP || e.a === S.filtroP; }), ad = adesso(), h = "";
  function gruppi(L, inv) {
    var G = {}; L.forEach(function (e) { (G[e.date.slice(0, 10)] = G[e.date.slice(0, 10)] || []).push(e); });
    var K = Object.keys(G).sort(); if (inv) K.reverse();
    return K.map(function (k) { var g = G[k], dd = g.map(function (e) { return e.day; }).filter(function (x, i, a) { return a.indexOf(x) === i; }); return '<p class="giorno">' + mai(lungo(new Date(k + "T12:00:00"))) + "<span>" + dd.join(" e ") + 'ª giornata</span></p><div class="pile">' + g.map(function (e) { return schedaP(e, { data: false }); }).join("") + "</div>"; }).join("");
  }
  var fut = E.filter(function (e) { return !giocata(e) && ad - dt(e) < 3 * 864e5; }), sosp = E.filter(function (e) { return !giocata(e) && ad - dt(e) >= 3 * 864e5; }), fatte = E.filter(giocata);
  if (fut.length) h += '<section class="blocco"><h2>Da giocare</h2>' + gruppi(fut) + "</section>";
  if (sosp.length) h += '<section class="blocco"><h2>Senza una nuova data</h2><p class="nota" style="margin:4px 0 9px">La data prevista è passata e sul sito ULMi non c’è ancora il risultato.</p><div class="foglio">' + sosp.map(function (e) { return rigaP(e); }).join("") + "</div></section>";
  if (fatte.length) h += '<section class="blocco"><h2>Giocate</h2>' + gruppi(fatte, true) + "</section>";
  return h;
}
V.classifica = function () {
  var C = classifica(), tot = 3 * GIORNATE, regole = '<p class="nota">Dopo le ' + GIORNATE + " giornate le prime " + IN_ICE + " vanno in Ice League, le altre in Frost League. A pari punti contano nell’ordine: vittorie, differenza reti, gol fatti, gol subiti, scontro diretto.</p>";
  if (pc()) return '<div class="dentro classi"><div><h1 class="titolo">Classifica</h1>' + tabella(C, "piena") + regole + '</div><div class="incro"><h2>Tutti contro tutti</h2>' + incroci(C) + "</div></div>";
  return '<div class="dentro"><h1 class="titolo">Classifica</h1><div class="segm" role="group" aria-label="Dettaglio della classifica"><button data-larga="0" aria-pressed="' + !S.larga + '">Compatta</button><button data-larga="1" aria-pressed="' + S.larga + '">Completa</button></div><div style="margin-top:14px">' + (S.larga ? tabellaCompleta(C) : tabella(C, "corta")) + "</div>" + regole +
    blocco("Fin dove possono arrivare", '<div class="foglio corsa">' + C.map(function (r) { return '<a class="' + (r.t === S.sq ? "io" : "") + '" href="#squadra-' + r.t + '" aria-label="' + esc(nome(r.t)) + ": " + r.pt + " punti, al massimo " + r.max + '">' + stemma(r.t) + '<span class="barra" style="--pt:' + r.pt / tot * 100 + "%;--max:" + r.max / tot * 100 + '%"><i></i><b></b></span><span class="v"><b>' + r.pt + "</b> / " + r.max + "</span></a>"; }).join("") + "</div>" +
      '<p class="nota">Le squadre non hanno giocato lo stesso numero di partite. La parte piena sono i punti fatti, quella chiara i punti che possono ancora prendere.</p>') +
    blocco("Tutti contro tutti", incroci(C)) + "</div>";
};
V.squadre = function () {
  var C = classifica();
  if (pc()) return '<div class="dentro md squadre"><div class="lista"><h1 class="titolo">Squadre</h1><div class="foglio">' + C.map(function (r) { return '<a class="sr" href="#squadra-' + r.t + '">' + stemma(r.t) + "<span>" + esc(nome(r.t)) + "<small>" + (r.t === S.sq ? "La tua squadra" : r.pos + "ª in classifica") + '</small></span><b>' + r.pt + "</b></a>"; }).join("") + '</div></div><div class="pan" id="pan">' + F.squadra(S.tid || S.sq) + "</div></div>";
  return '<div class="dentro"><h1 class="titolo">Squadre</h1><div class="podio">' + C.map(function (r) { return '<a class="fig sqd" style="' + colori(r.t) + '" href="#squadra-' + r.t + '">' + stemma(r.t, 1) + '<b class="po">' + r.pos + 'ª</b><span class="chi">' + esc(nome(r.t)) + '</span><span class="dq">' + punti(r.pt) + " in " + gare(r.g) + "</span>" + trattini(r.fm) + "</a>"; }).join("") + "</div></div>";
};
V.giocatori = function () {
  var tutti = giocatori().filter(function (g) { return !S.filtro || g.t === S.filtro; }), mancano = D.ev.filter(function (e) { return senzaTab(e) && (!S.filtro || e.h === S.filtro || e.a === S.filtro); }).length;
  var filtro = '<div class="filtro"><select id="fg" aria-label="Squadra">' + opzioni(S.filtro) + "</select></div>";
  var nota = mancano ? '<p class="nota">' + (mancano === 1 ? "Manca il tabellino di 1 partita già giocata" : "Mancano i tabellini di " + mancano + " partite già giocate") + ": sul sito ULMi c’è solo il risultato.</p>" : "";
  function marcatori() {
    var G = tutti.filter(function (g) { return g.gol; }).sort(perGol), su = G.length > 3 ? G.slice(0, 3) : [], giu = G.slice(su.length);
    return (su.length ? '<div class="podio tre">' + su.map(function (g, i) { return figurina(g, "f" + (i + 1), esc(nome(g.t)) + ", " + pres(g.pr)); }).join("") + "</div>" : "") +
      '<div class="foglio elenco" style="--righe:' + Math.ceil(giu.length / 3) + ";--righe2:" + Math.ceil(giu.length / 2) + '">' + (giu.map(function (g) { return rigaG(g, G.filter(function (x) { return x.gol > g.gol; }).length + 1, '<span class="q">' + g.gol + "</span>", esc(nome(g.t)) + ", " + pres(g.pr)); }).join("") || '<p class="vuoto">Nessun gol registrato.</p>') + "</div>";
  }
  function cartellini() {
    var G = tutti.filter(function (g) { return g.gi || g.ro; }).sort(function (a, b) { return b.ro - a.ro || b.gi - a.gi || gioc(a.id).localeCompare(gioc(b.id)); });
    return '<div class="foglio senza">' + (G.map(function (g) { return rigaG(g, "", cartel(g.gi, g.ro), esc(nome(g.t)) + ", " + pres(g.pr)); }).join("") || '<p class="vuoto">Nessun cartellino.</p>') + "</div>" + '<p class="nota">Al quinto giallo si salta la partita successiva. Il conto riparte da zero nella seconda fase.</p>';
  }
  if (pc()) return '<div class="dentro gioca"><div><div class="capo"><h1 class="titolo">Marcatori</h1>' + filtro + "</div>" + marcatori() + nota + '</div><div><h2 class="titolo">Cartellini</h2>' + cartellini() + "</div></div>";
  return '<div class="dentro"><h1 class="titolo">Giocatori</h1><div class="segm" role="group" aria-label="Classifica giocatori">' + [["gol", "Marcatori"], ["car", "Cartellini"]].map(function (x) { return '<button data-gioc="' + x[0] + '" aria-pressed="' + (S.gioc === x[0]) + '">' + x[1] + "</button>"; }).join("") + "</div>" + filtro + '<div style="margin-top:14px">' + (S.gioc === "gol" ? marcatori() : cartellini()) + nota + "</div></div>";
};

/* ---------- schede: sul telefono salgono dal basso, sul computer stanno accanto all'elenco ---------- */
var F = {};
F.partita = function (id) {
  var e = D.ev.find(function (x) { return x.id === id; }); if (!e) return "";
  var g = giocata(e), d = dt(e), C = classifica(), chiudi = pc() ? "" : X;
  var h = '<div class="scontro sch" style="' + duecol(e) + '"><div class="bande">' + bande(e, C) + "</div></div>" + chiudi + '<div class="corpo"><div class="sottoT"><p class="dataS"><b>' + mai(lungo(d)) + (g ? "" : ", " + ora(e)) + "</b><br>" + (e.day ? e.day + "ª giornata, " : "") + (CAMPI[e.venue] || "") + "</p>" +
    (g ? '<button class="bot cond" data-fai="condividi" data-id="' + e.id + '">' + ICO.invia + (pc() ? "Scarica l’immagine" : "Condividi il risultato") + "</button>" : "") + "</div>";
  function lato(t, f) { return '<div><h3><a href="#squadra-' + t + '">' + stemma(t) + esc(nome(t)) + "</a></h3>" + f(t) + "</div>"; }
  if (g && senzaTab(e)) h += '<div class="foglio"><p class="vuoto">Marcatori e formazioni non sono ancora sul sito ULMi. Compariranno qui da soli quando li pubblicano.</p></div>';
  else if (g) {
    h += '<div class="gr">' + blocco("Marcatori", '<div class="foglio lati">' + [[e.h, e.a, e.hs], [e.a, e.h, e.as]].map(function (x) { return lato(x[0], function (t) {
      var L = (e.pf[t] || []).filter(function (p) { return p[2]; }).sort(function (a, b) { return b[2] - a[2]; }), A = (e.pf[x[1]] || []).filter(function (p) { return p[5]; }), s = 0;
      var li = L.map(function (p) { s += p[2]; return "<li><span>" + esc(gioc(p[0])) + palle(p[2]) + "</span></li>"; }).join("") + A.map(function (p) { s += p[5]; return "<li><span>" + esc(gioc(p[0])) + "<small>autogol</small></span></li>"; }).join("");
      return li || x[2] ? "<ul>" + li + "</ul>" + (s < x[2] ? "<small>" + (x[2] - s) + " gol senza marcatore</small>" : "") : "<small>Nessun gol</small>"; }); }).join("") + "</div>");
    if ([e.h, e.a].some(function (t) { return (e.pf[t] || []).some(function (p) { return p[3] || p[4]; }); }))
      h += blocco("Cartellini", '<div class="foglio lati">' + [e.h, e.a].map(function (t) { return lato(t, function () { var L = (e.pf[t] || []).filter(function (p) { return p[3] || p[4]; }); return L.length ? "<ul>" + L.map(function (p) { return "<li><span>" + esc(gioc(p[0])) + "</span>" + cartel(p[3], p[4]) + "</li>"; }).join("") + "</ul>" : "<small>Nessuno</small>"; }); }).join("") + "</div>");
    h += blocco("Formazioni", '<div class="foglio lati">' + [e.h, e.a].map(function (t) { return lato(t, function () { return '<ul class="undici">' + (e.pf[t] || []).slice().sort(function (a, b) { return (+a[1] || 999) - (+b[1] || 999); }).map(function (p) { return '<li><span class="nu">' + maglia(p[1]) + "</span><span>" + esc(gioc(p[0])) + "</span></li>"; }).join("") + "</ul>"; }); }).join("") + "</div>", "", "tutto") + "</div>";
  } else {
    if (adesso() - d > 3 * 864e5) h += '<p class="nota">La data prevista è passata e sul sito ULMi non c’è ancora il risultato.</p>';
    var A = C.find(function (r) { return r.t === e.h; }), B = C.find(function (r) { return r.t === e.a; }), G = giocatori();
    if (A && B) {
      var num = function (r, k) { return r.g ? r[k] / r.g : 0; }, bomber = function (t) { return G.filter(function (x) { return x.t === t && x.gol; }).sort(perGol)[0]; };
      h += '<div class="gr">' + blocco("A confronto", '<div class="foglio cfr">' + [["Punti", A.pt, B.pt, 0], ["Gol fatti a partita", num(A, "gf"), num(B, "gf"), 1], ["Gol subiti a partita", num(A, "gs"), num(B, "gs"), 1]].map(function (x) {
        var mx = Math.max(x[1], x[2]) || 1, f = function (v) { return x[3] ? v.toFixed(1).replace(".", ",") : v; };
        return '<div class="cf"><p><b>' + f(x[1]) + "</b>" + x[0] + "<b>" + f(x[2]) + '</b></p><div class="bb"><span><i style="width:' + x[1] / mx * 100 + "%;--b:" + col(e.h) + '"></i></span><span><i style="width:' + x[2] / mx * 100 + "%;--b:" + col(e.a) + '"></i></span></div></div>'; }).join("") +
        '<div class="cf due"><div>' + A.pos + "ª in classifica<br>" + forma(A.fm) + "</div><div>" + B.pos + "ª in classifica<br>" + forma(B.fm) + "</div></div></div>") +
        blocco("Da tenere d’occhio", '<div class="podio">' + [e.h, e.a].map(function (t) { var m = bomber(t); return m ? figurina(m, "", pres(m.pr)) : ""; }).join("") + "</div>") + "</div>";
      if (pc()) h += '<div class="gr">' + [e.h, e.a].map(function (t) { return blocco("Il cammino: " + esc(nome(t)), cammino(t)); }).join("") + "</div>";
    }
  }
  return h + "</div>";
};
F.squadra = function (t) {
  var r = classifica().find(function (x) { return x.t === t; }); if (!r) return "";
  var G = giocatori().filter(function (g) { return g.t === t; }).sort(perGol), b = G[0] && G[0].gol ? G[0] : null;
  var h = '<div class="tsq" style="--sq:' + col(t) + ";--sq2:" + risalto(t) + '"><div class="testa"><div class="riga">' + stemma(t, 1) + nomeG(t) + '</div><svg class="cr" viewBox="0 0 400 34" preserveAspectRatio="none" aria-hidden="true"><path class="pag" d="M400 34H0V9L35 25 78 14 121 30 163 4 219 20 247 13 286 29 331 9 366 24 400 11z"/></svg></div>' + (pc() ? "" : X) + '<div class="corpo">';
  h += '<div class="num4"><div><b>' + r.pos + "ª</b>" + zona(r) + "</div><div><b>" + r.pt + "</b>punti in " + r.g + "</div><div><b>" + r.v + "-" + r.n + "-" + r.p + "</b>vinte, pari, perse</div><div><b>" + r.gf + "-" + r.gs + "</b>gol fatti, subiti</div></div>";
  if (t !== S.sq && SQ[t]) h += '<button class="bot" data-sq="' + t + '">Segui questa squadra</button>';
  h += blocco("Il cammino", cammino(t)) + '<div class="grs">';
  if (b) h += blocco("Miglior marcatore", '<div class="podio">' + figurina(b, "f1", pres(b.pr) + ", " + (b.gol / b.pr).toFixed(1).replace(".", ",") + " gol a partita") + "</div>");
  h += blocco("Rosa", G.length ? '<div class="rosa">' + G.slice().sort(function (a, b) { return (+a.nu || 999) - (+b.nu || 999); }).map(function (g) { var c = breve(g.id);
    return '<div class="mf"><div class="su"><b>' + maglia(g.nu, "–") + "</b>" + cartel(g.gi, g.ro) + '</div><div class="gi"><strong>' + esc(c) + "</strong><span>" + esc(gioc(g.id).slice(c.length + 1)) + "</span><small>" + pres(g.pr) + "</small>" + (g.gol ? '<span class="palle" aria-label="' + g.gol + ' gol"><i></i><em>' + g.gol + "</em></span>" : "") + "</div></div>"; }).join("") + '</div><p class="nota">Contano solo le partite con il tabellino pubblicato.</p>' : '<div class="foglio"><p class="vuoto">Nessuna formazione pubblicata.</p></div>');
  return h + "</div></div></div>";
};
F.scegli = function () {
  return '<div class="sopra"><span></span><button class="chiudi" data-fai="chiudi" aria-label="Chiudi">' + ICO.chiudi + '</button></div><div class="corpo sceltaQ"><h1>Quale squadra segui?</h1><p>La prima pagina e i colori dell’app saranno i suoi. Puoi cambiarla quando vuoi.</p><div class="tes10">' +
    Object.keys(SQ).map(Number).sort(function (a, b) { return nome(a).localeCompare(nome(b)); }).map(function (t) { return '<button data-sq="' + t + '" aria-pressed="' + (t === S.sq && !S.chiedi) + '" style="' + colori(t) + '">' + stemma(t, 1) + "<span>" + esc(nome(t)).replace(/ (?=\S$)/, "&nbsp;") + "</span></button>"; }).join("") + "</div></div>";
};

/* ---------- invito: come metterla sulla schermata Home (si apre con #installa) ---------- */
var UA = navigator.userAgent;
S.tel = /Android/i.test(UA) ? "android" : "iphone";
function daHome() { return !!(navigator.standalone || window.matchMedia && matchMedia("(display-mode: standalone)").matches); }
function rifaiInvito() { if (location.hash === "#installa" && $("sheet").open) $("sheetBody").innerHTML = F.installa(); }
/* su Android il telefono puo' proporre l'installazione con un tasto solo */
addEventListener("beforeinstallprompt", function (e) { if (location.hash === "#installa") e.preventDefault(); S.inst = e; rifaiInvito(); });
addEventListener("appinstalled", function () { S.inst = null; S.messa = true; rifaiInvito(); });
F.installa = function () {
  var ic = {
    bussola: '<circle cx="12" cy="12" r="9"/><path d="m15.500 8.500-2 5-5 2 2-5z"/>', sito: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 2.700 4 5.700 4 9s-1 6.300-4 9c-3-2.700-4-5.700-4-9s1-6.300 4-9z"/>',
    invia: '<path d="M12 14.500V3M8 6.500 12 3l4 3.500M8 10H6.500A1.500 1.500 0 0 0 5 11.500v7A1.500 1.500 0 0 0 6.500 20h11a1.500 1.500 0 0 0 1.500-1.500v-7a1.500 1.500 0 0 0-1.500-1.500H16"/>',
    piu: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.500v7M8.500 12h7"/>', ok: '<path d="m5 12.500 4.500 4.500L19 7.500"/>', punti: '<path d="M12 5.500v.01M12 12v.01M12 18.500v.01" stroke-width="3.400"/>', giu: '<path d="M12 4v11M7.500 11 12 15.500 16.500 11M5 20h14"/>'
  };
  var P = S.tel === "iphone" ? [
    ["bussola", "Apri questa pagina in Safari", "Se sei arrivato da WhatsApp e vedi l’icona della bussola, toccala."],
    ["invia", "Tocca Condividi", "È il quadrato con la freccia in su. Se non lo vedi, tocca prima il pulsante del menu accanto all’indirizzo."],
    ["piu", "Tocca Aggiungi alla schermata Home", "È più in basso nell’elenco: scorri fino a trovarlo."],
    ["ok", "Tocca Aggiungi", "Lascia attivo “Apri come app web”."]
  ] : [
    ["sito", "Apri questa pagina in Chrome", "Se sei arrivato da WhatsApp, tocca i tre puntini e scegli di aprirla in Chrome."],
    ["punti", "Tocca i tre puntini", "Sono a destra dell’indirizzo."],
    ["piu", "Tocca Installa e crea scorciatoia", "Su alcuni telefoni si chiama “Aggiungi a schermata Home”."],
    ["giu", "Tocca Installa", "L’icona compare tra le tue app."]
  ];
  var h = '<div class="sopra"><span></span><button class="chiudi" data-fai="chiudi" aria-label="Chiudi">' + ICO.chiudi + '</button></div><div class="corpo invito"><div class="inv"><img src="icon-192.png" alt="" width="72" height="72"><div><h1>Mettila sulla schermata Home</h1><p>Si apre come un’app e si aggiorna da sola.</p></div></div>';
  if (S.messa) return h + '<div class="foglio"><p class="vuoto"><b>Fatto.</b> Trovi Inverno Cup tra le tue app.</p></div></div>';
  h += '<div class="segm" role="group" aria-label="Il tuo telefono">' + [["iphone", "iPhone"], ["android", "Android"]].map(function (x) { return '<button data-tel="' + x[0] + '" aria-pressed="' + (S.tel === x[0]) + '">' + x[1] + "</button>"; }).join("") + "</div>";
  if (S.tel === "android" && S.inst) h += '<button class="bot" data-fai="installa">Installa adesso</button><p class="nota">Oppure a mano:</p>';
  return h + '<ol class="foglio passi">' + P.map(function (x, i) { return "<li><b>" + (i + 1) + "</b><span><strong>" + x[1] + "</strong><small>" + x[2] + '</small></span><svg viewBox="0 0 24 24" aria-hidden="true">' + ic[x[0]] + "</svg></li>"; }).join("") + '</ol><button class="bot lieve" data-fai="chiudi">Guarda prima l’app</button></div>';
};

/* ---------- immagine da condividere (formato storia, 1080 x 1920) ---------- */
function immagine(e) {
  var c = document.createElement("canvas"); c.width = 1080; c.height = 1920; var x = c.getContext("2d"), meta = 830;
  var carica = function (t) { return new Promise(function (ok) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { ok(null); }; i.src = "stemma-" + t + ".jpg"; }); };
  return Promise.all([carica(e.h), carica(e.a), document.fonts.load("800 100px SofiaStretto"), document.fonts.load("600 40px Sofia")]).then(function (R) {
    var K = [[0, 22], [95, 66], [210, 36], [327, 80], [440, 10], [591, 54], [667, 35], [772, 78], [894, 24], [988, 64], [1080, 30]], cr = function () { K.forEach(function (p, i) { x[i ? "lineTo" : "moveTo"](p[0], meta + p[1]); }); };
    x.fillStyle = col(e.a); x.fillRect(0, 0, 1080, 1920);
    x.beginPath(); cr(); x.lineTo(1080, 0); x.lineTo(0, 0); x.closePath(); x.fillStyle = col(e.h); x.fill();
    x.beginPath(); cr(); x.strokeStyle = "#fff"; x.lineWidth = 9; x.stroke();
    var lato = function (t, av, gol, perde, y, img) {
      x.save(); x.beginPath(); x.arc(226, y + 168, 158, 0, 7); x.fillStyle = "#ffffff33"; x.fill(); x.beginPath(); x.arc(226, y + 168, 144, 0, 7); x.fillStyle = "#fff"; x.fill(); x.clip();
      var z = 144 * (ZOOM[t] || 1) * ((SQ[t] || {}).f ? 1 : .78); if (img) x.drawImage(img, 226 - z, y + 168 - z, 2 * z, 2 * z); x.restore();
      x.fillStyle = "#fff"; x.textAlign = "left"; x.textBaseline = "alphabetic"; var n = nome(t).split(/ (?=\S{3})/); x.font = "800 " + (n.length > 1 ? 158 : 176) + "px SofiaStretto";
      n.forEach(function (w, i) { x.fillText(w, 424, y + (n.length > 1 ? 154 + i * 136 : 226)); });
      x.globalAlpha = perde ? .6 : 1; x.textAlign = "right"; x.font = "900 430px SofiaStretto"; x.fillText(gol, 1004, y + 690); x.globalAlpha = 1;
      var L = (e.pf[t] || []).filter(function (p) { return p[2]; }).sort(function (a, b) { return b[2] - a[2]; }).map(function (p) { return breve(p[0]) + (p[2] > 1 ? "  " + p[2] : ""); }).concat((e.pf[av] || []).filter(function (p) { return p[5]; }).map(function (p) { return breve(p[0]) + " (aut.)"; }));
      if (L.length > 6) L = L.slice(0, 5).concat("e altri " + (L.length - 5)); x.textAlign = "left"; x.font = "600 46px Sofia"; L.forEach(function (w, i) { x.fillText(w, 76, y + 692 - (L.length - 1 - i) * 60); });
    };
    lato(e.h, e.a, e.hs, e.hs < e.as, 76, R[0]); lato(e.a, e.h, e.as, e.as < e.hs, 950, R[1]);
    x.fillStyle = "#EDF3F6"; x.fillRect(0, 1744, 1080, 176); x.fillStyle = "#10263A"; x.textAlign = "left"; x.font = "800 82px SofiaStretto"; x.fillText("Inverno Cup 2026", 76, 1858);
    x.textAlign = "right"; x.font = "600 38px Sofia"; x.fillStyle = "#566B7B"; x.fillText(e.day + "ª giornata, " + gm(dt(e)), 1004, 1852);
    return c;
  });
}
function condividi(id) {
  var e = D.ev.find(function (x) { return x.id === id; });
  immagine(e).then(function (c) { c.toBlob(function (b) {
    var f = new File([b], (nome(e.h) + " " + e.hs + "-" + e.as + " " + nome(e.a)).replace(/[^\w -]/g, "") + ".png", { type: "image/png" });
    if (!pc() && navigator.canShare && navigator.canShare({ files: [f] })) navigator.share({ files: [f] }).catch(function () { });
    else { var a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = f.name; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000); }
  }, "image/png"); });
}
/* ---------- disegno e navigazione ---------- */
var apertaPrima = "", SEZIONI = [["home", "Home"], ["partite", "Partite"], ["classifica", "Classifica"], ["squadre", "Squadre"], ["giocatori", "Giocatori"]];
/* segna nell'elenco la voce aperta accanto (solo sul computer) */
function segna() {
  var q = S.tab === "partite" ? "#partita-" + partitaScelta() : S.tab === "squadre" ? "#squadra-" + (S.tid || S.sq) : "";
  document.querySelectorAll(".lista a[href]").forEach(function (a) { if (a.getAttribute("href") === q) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
}
function disegna() {
  if (!D) { $("main").innerHTML = '<div class="dentro"><h1 class="titolo">Inverno Cup</h1><p class="nota">' + (stato === "fermo" ? "Il sito ULMi non risponde e su questo dispositivo non ci sono ancora dati salvati. Controlla la connessione e riapri l’app." : "Carico le partite…") + "</p></div>"; return; }
  var q = SQ[S.sq], R = document.documentElement.style; R.setProperty("--sq", q.c); R.setProperty("--sq2", q.d);
  var m = location.hash.slice(1).match(/^([a-z]+)(?:-(\d+))?$/) || [], nomeS = m[1] || "home", id = +m[2], scheda = "";
  if (V[nomeS]) { S.tab = nomeS; S.pid = S.tid = 0; }
  else if (pc() && nomeS === "partita") { var e = D.ev.find(function (x) { return x.id === id; }); S.tab = "partite"; if (e) { S.pid = id; S.g = e.day; } }
  else if (pc() && nomeS === "squadra") { S.tab = "squadre"; S.tid = id; }
  else if (nomeS === "installa" && daHome()) history.replaceState({ d: 0 }, "", "#" + S.tab);
  else if (F[nomeS]) scheda = F[nomeS](id);
  var w = new Date(D.when), quando = (chiave(w) === chiave(adesso()) ? "oggi" : "il " + w.getDate() + " " + MM[w.getMonth()]) + " alle " + due(w.getHours()) + ":" + due(w.getMinutes());
  $("nav").innerHTML = '<span class="marchio">Inverno Cup <b>2026</b></span>' + SEZIONI.map(function (x) { return '<a href="#' + x[0] + '"' + (x[0] === S.tab ? ' aria-current="page"' : "") + '><svg viewBox="0 0 24 24" aria-hidden="true">' + IC[x[0]] + "</svg>" + x[1] + "</a>"; }).join("") +
    '<div class="pie"><button class="cambia" data-vai="#scegli" aria-label="Cambia squadra, ora ' + esc(nome(S.sq)) + '">' + stemma(S.sq) + "<span>" + esc(nome(S.sq)) + "<small>La tua squadra</small></span>" + ICO.giu + '</button><div class="agg"><span' + (stato === "fermo" ? ' class="vecchi">Sito ULMi fermo, dati di ' : ">Dati di ") + quando + '</span><button class="giro' + (inCorso ? " gira" : "") + '" data-fai="aggiorna" aria-label="Aggiorna i dati" title="Aggiorna i dati">' + ICO.giro + "</button></div></div>";
  $("main").innerHTML = V[S.tab](); segna();
  document.title = (S.tab === "home" ? "" : mai(S.tab) + ", ") + "Inverno Cup 2026";
  document.querySelector("meta[name=theme-color]").content = S.tab === "home" && !pc() ? S.tinta || q.c : getComputedStyle(document.body).backgroundColor;
  $("foot").innerHTML = '<div class="dentro"><p class="letti' + (stato === "fermo" ? ' vecchi">Il sito ULMi non risponde: questi sono i dati letti ' : '">Dati letti ') + quando + '.</p><p>Risultati, marcatori e stemmi dal <a href="https://ulmilano.it/ulmi-winter-cup/" target="_blank" rel="noopener">sito ULMi</a>. App non ufficiale.</p><p>Versione ' + VERSIONE + "</p></div>";
  var s = $("sheet"), k = scheda ? location.hash : "";
  if (scheda) {
    var y = k === apertaPrima ? s.scrollTop : 0; $("sheetBody").innerHTML = scheda;
    if (!s.open) s.showModal(); s.scrollTop = y; document.documentElement.classList.add("fermo");
  } else if (s.open) { s.close(); document.documentElement.classList.remove("fermo"); }
  apertaPrima = k;
  if (S.chiedi === 1 && nomeS === "home") { S.chiedi = 2; vai("#scegli"); }
}
function prof() { return history.state && history.state.d || 0; }
function vai(h) {
  var n = h.slice(1).split("-")[0], id = +h.split("-")[1], accanto = pc() && (n === "partita" || n === "squadra"), tab = !!V[n] || accanto;
  if (h === location.hash) { if (tab && !accanto) scrollTo(0, 0); return; }
  history.pushState({ d: tab ? 0 : prof() + 1 }, "", h);
  /* sul computer, se la voce e' nell'elenco gia' aperto, cambia solo il dettaglio */
  if (accanto && $("pan") && document.querySelector('.lista a[href="' + h + '"]') && !$("sheet").open) {
    if (n === "partita") S.pid = id; else S.tid = id;
    $("pan").innerHTML = F[n](id); $("pan").scrollTop = 0; segna();
    var y = $("pan").getBoundingClientRect().top; if (y < 0) scrollBy(0, y - 20);
    return;
  }
  disegna(); if (tab) scrollTo(0, 0);
}
/* scelta fatta, o finestra chiusa: non si chiede piu' */
function deciso() { if (!S.chiedi) return; S.chiedi = 0; scrivi("chiedi", 0); scrivi("sq", S.sq); }
function chiudi() { if (location.hash === "#scegli") deciso(); var d = prof(); if (d) history.go(-d); else { history.replaceState({ d: 0 }, "", "#" + S.tab); disegna(); } }
addEventListener("popstate", disegna);
addEventListener("hashchange", disegna);
document.addEventListener("click", function (ev) {
  var a = ev.target.closest("a[href^='#']"); if (a) { if (ev.ctrlKey || ev.metaKey || ev.shiftKey) return; ev.preventDefault(); vai(a.getAttribute("href")); return; }
  if (ev.target === $("sheet")) { chiudi(); return; }
  var b = ev.target.closest("button"); if (!b) return; var x = b.dataset;
  if (x.vai) vai(x.vai);
  else if (x.fai === "chiudi") chiudi();
  else if (x.fai === "aggiorna") aggiorna();
  else if (x.fai === "condividi") condividi(+x.id);
  else if (x.fai === "installa" && S.inst) { S.inst.prompt(); S.inst = null; }
  else if (x.tel) { S.tel = x.tel; rifaiInvito(); }
  else if (x.sq) { S.sq = +x.sq; deciso(); scrivi("sq", S.sq); S.tab = "home"; history.replaceState({ d: 0 }, "", "#home"); disegna(); scrollTo(0, 0); }
  else if (x.vista) { S.vista = x.vista; suPartite(); disegna(); }
  else if (x.g) cambiaG(+x.g);
  else if (x.larga) { S.larga = x.larga === "1"; scrivi("larga", S.larga); disegna(); }
  else if (x.gioc) { S.gioc = x.gioc; disegna(); }
});
/* cambiando giornata o filtro la partita aperta accanto torna quella proposta */
function suPartite() { S.pid = 0; if (/^#partita-/.test(location.hash)) history.replaceState({ d: 0 }, "", "#partite"); }
document.addEventListener("change", function (ev) { if (ev.target.id === "fp") { S.filtroP = +ev.target.value; suPartite(); disegna(); } if (ev.target.id === "fg") { S.filtro = +ev.target.value; disegna(); } });
$("sheet").addEventListener("cancel", function (ev) { ev.preventDefault(); chiudi(); });
/* giornate: tocco sul numero, frecce della tastiera o dito di lato */
function cambiaG(g) {
  var n = document.querySelectorAll(".gg button").length; if (g < 1 || g > n || g === S.g) return; var avanti = g > S.g; S.g = g; suPartite();
  document.querySelectorAll(".gg button").forEach(function (b) { b.setAttribute("aria-pressed", +b.dataset.g === g); });
  var G = $("giornata"); G.innerHTML = giornata(); G.className = avanti ? "dadx" : "dasx";
  if ($("pan")) { $("pan").innerHTML = F.partita(partitaScelta()); segna(); }
}
var tx = 0, ty = 0, tocca = false;
document.addEventListener("touchstart", function (e) { tocca = e.touches.length === 1 && !!$("giornata") && !$("sheet").open && !!e.target.closest("main"); if (tocca) { tx = e.touches[0].clientX; ty = e.touches[0].clientY; } }, { passive: true });
document.addEventListener("touchend", function (e) { if (!tocca) return; tocca = false; var dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty; if (tx > 24 && Math.abs(dx) > 55 && Math.abs(dx) > 2 * Math.abs(dy)) cambiaG(S.g + (dx < 0 ? 1 : -1)); }, { passive: true });
addEventListener("keydown", function (e) { if ($("giornata") && !$("sheet").open && !/SELECT|INPUT/.test(e.target.tagName)) { if (e.key === "ArrowRight") cambiaG(S.g + 1); if (e.key === "ArrowLeft") cambiaG(S.g - 1); } });
var eraPc = pc(); addEventListener("resize", function () { if (pc() !== eraPc) { eraPc = pc(); disegna(); } });

/* ---------- tirare giu' per aggiornare ---------- */
/* Solo nell'app sulla schermata Home: nel browser questo gesto c'e' gia' e ricarica la pagina. */
(function () {
  if (!daHome()) return;
  document.documentElement.classList.add("app");
  var b = document.createElement("div"), SOGLIA = 120, y0 = 0, x0 = 0, su = false, tira = 0, gira = false;
  b.id = "tira"; b.setAttribute("role", "status"); b.innerHTML = "<i></i><span></span>"; document.body.appendChild(b);
  var testoB = b.lastChild, palla = b.firstChild;
  function pos(q) { b.style.opacity = Math.min(1, q * 1.6); b.style.translate = "-50% " + (q - 1) * 46 + "px"; palla.style.rotate = q * 300 + "deg"; }
  function via() { b.className = ""; b.style.opacity = 0; b.style.translate = "-50% -46px"; testoB.textContent = ""; gira = false; }
  document.addEventListener("touchstart", function (e) { su = !gira && e.touches.length === 1 && scrollY <= 0 && !$("sheet").open && !e.target.closest("#nav"); tira = 0; if (su) { y0 = e.touches[0].clientY; x0 = e.touches[0].clientX; b.className = "mano"; } }, { passive: true });
  document.addEventListener("touchmove", function (e) {
    if (!su) return; var dy = e.touches[0].clientY - y0, dx = Math.abs(e.touches[0].clientX - x0);
    if (scrollY > 0 || !tira && dx > Math.abs(dy)) { su = false; if (tira) via(); return; }
    tira = Math.max(0, Math.min(1, (dy - 14) / SOGLIA)); pos(tira);
  }, { passive: true });
  function fine(e) {
    if (!su) return; su = false; if (tira < 1 || e.type === "touchcancel") { via(); return; }
    gira = true; b.className = "gira"; b.style.opacity = 1; b.style.translate = "-50% 0px"; testoB.textContent = "Aggiorno";
    var t = Date.now(), p = aggiorna() || Promise.resolve();
    p.then(function () { setTimeout(function () { b.className = "fatto"; testoB.textContent = stato === "ok" ? "Aggiornato" : "Il sito ULMi non risponde"; setTimeout(via, stato === "ok" ? 900 : 2200); }, Math.max(0, 700 - (Date.now() - t))); });
  }
  document.addEventListener("touchend", fine, { passive: true }); document.addEventListener("touchcancel", fine, { passive: true });
})();
/* ---------- avvio ---------- */
D = leggi("dati", null); disegna();
(D ? Promise.resolve() : fetch("data.json").then(function (r) { return r.json(); }).then(function (j) { D = j; disegna(); }).catch(function () { })).then(aggiorna);
var nascosta = 0;
document.addEventListener("visibilitychange", function () { if (document.hidden) nascosta = Date.now(); else if (Date.now() - nascosta > 6e4) aggiorna(); });
if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(function () { });
