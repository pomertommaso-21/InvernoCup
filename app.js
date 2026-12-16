"use strict";
var VERSIONE = "2026-12-16.4";
/* Da dove arrivano i dati: il sito ULMi li pubblica in forma leggibile dalle app.
   Se il torneo cambia anno, basta cambiare TORNEO e le squadre qui sotto. */
var ULMI = "https://ulmilano.it/wp-json/sportspress/v2/", TORNEO = 187, MEDIA = "https://ulmilano.it/wp-content/media/";
var GIORNATE = 9, IN_ICE = 5;
/* n nome, c colore, d colore che risalta sul primo, l stemma, e tipo di file, f=1 stemma che riempie il cerchio,
   h e m: finale del file grande e di quello medio, quando non sono -1024x1024 e -300x300 */
var SQ = {
  7208: { n: "Alan Sorrenti", c: "#1B3FA0", d: "#FFD21F", l: "2026/10/ALAN-SORRENTI", f: 1 },
  6124: { n: "Real Boscone", c: "#2A2D31", d: "#E9DFC7", l: "2026/06/real-boscone", e: "jpeg", h: "", f: 1 },
  7209: { n: "Real Gaina", c: "#0C7469", d: "#BFF5E6", l: "2026/10/Real-Gaina" },
  7206: { n: "Nemesis", c: "#182B62", d: "#E3BE62", l: "2026/10/WhatsApp-Image-2026-10-27-at-12.24.03", e: "jpeg", h: "-896x1024", m: "-262x300" },
  7204: { n: "Project 7", c: "#34424F", d: "#FFFFFF", l: "2026/10/PROJECT-7-1" },
  4322: { n: "Picanha", c: "#0B5FD0", d: "#FFD9D2", l: "2025/11/PICANHA-MAGLIA", h: "", f: 1 },
  6120: { n: "Outlaw7", c: "#33363B", d: "#FF8A80", l: "2026/06/outlaw_seven_logo_trasparente-1" },
  7207: { n: "Sert Vigo", c: "#A81C30", d: "#BFE3FA", l: "2026/10/SERT-VIGO" },
  7205: { n: "Dreamers F.C.", c: "#2B241A", d: "#E2AE5B", l: "2026/10/dreamers_fc_logo-pdf", e: "jpg", f: 1 },
  6157: { n: "Euphoria", c: "#B8430A", d: "#FFE45C", l: "2026/06/EUPHORIA", f: 1 }
};
var CAMPI = { 136: "Campo 1", 137: "Campo 2", 138: "Campo 3", 139: "Campo 4" };
var GG = ["domenica", "lunedì", "martedì", "mercoledì", "giovedì", "venerdì", "sabato"];
var MM = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"];

/* ---------- memoria del telefono ---------- */
function leggi(k, v) { try { var x = localStorage.getItem("ic-" + k); return x == null ? v : JSON.parse(x); } catch (e) { return v; } }
function scrivi(k, v) { try { localStorage.setItem("ic-" + k, JSON.stringify(v)); } catch (e) { } }
var S = { sq: leggi("sq", 7208), tab: "home", vista: "gg", g: 0, larga: leggi("larga", false), gioc: "gol", filtro: 0, filtroP: 0 };
if (!SQ[S.sq]) S.sq = 7208;
/* pezzi della nuova grafica: 1 acceso, 0 torna a com'era nella versione 2026-12-16.1 */
var N = { stemmi: 1, eroe: 1, partite: 1, classifica: 1, giocatori: 1, scheda: 1, confronto: 1, squadra: 1, moto: 1, condividi: 1 };
/* quanto ingrandire ogni stemma nel suo cerchio */
var ZOOM = { 7206: 1.62, 7204: 1.4, 7205: 1.24, 6124: 1.12, 7207: 1.14, 7209: 1.08, 6120: 1.16, 4322: 1.17, 7208: 1.05 };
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
  return '<span class="st' + (q.f ? "" : " pad") + '" style="--c:' + q.c + (N.stemmi && ZOOM[t] ? ";--z:" + ZOOM[t] : "") + '" aria-hidden="true"><i>' + esc(ini) + "</i>" +
    (q.l ? img(q.m || "-300x300", 1) + (hd ? img(q.h == null ? "-1024x1024" : q.h) : "") : "") + "</span>";
}
function esito(e, t) { if (!giocata(e)) return ""; var m = e.h === t ? e.hs - e.as : e.as - e.hs; return m > 0 ? "V" : m < 0 ? "P" : "N"; }
function di(t) { return D.ev.filter(function (e) { return e.h === t || e.a === t; }); }
var IC = {
  home: '<path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',
  partite: '<rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 10h16M8.5 3v4M15.500 3v4"/>',
  classifica: '<path d="M4 20V13h5v7M9 20V5h6v15M15 20v-9h5v9M3 20h18"/>',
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
function blocco(t, dentro, link) { return '<section class="blocco"><header><h2>' + t + "</h2>" + (link || "") + "</header>" + dentro + "</section>"; }
var CREPA = '<tr class="crepa" aria-hidden="true"><td colspan="11"><svg viewBox="0 0 400 20" preserveAspectRatio="none"><path class="su" d="M0 0H400V8L372 13 338 5 291 15 254 7 226 11 171 4 128 16 84 8 37 14 0 6z"/><path class="giu" d="M400 20H0V6L37 14 84 8 128 16 171 4 226 11 254 7 291 15 338 5 372 13 400 8z"/><path class="li" d="M0 6 37 14 84 8 128 16 171 4 226 11 254 7 291 15 338 5 372 13 400 8"/></svg></td></tr>';
function mosse() { var u = D.ev.filter(giocata).map(function (e) { return e.date; }).sort().slice(-1)[0], x = {}; if (!u) return x; var l = new Date(u); l.setDate(l.getDate() - (l.getDay() + 6) % 7); var k = l.getFullYear() + "-" + due(l.getMonth() + 1) + "-" + due(l.getDate()); classifica(k).forEach(function (r) { x[r.t] = r.pos; }); return x; }
function tabella2(C, solo) {
  var M = mosse(), vede = function (n) { return !solo || solo.indexOf(n) >= 0; }, h = '<div class="t2">' + (vede(IN_ICE) ? '<div class="zona ice"><p class="zt">Ice League</p>' : '<div class="zona frost"><p class="zt" style="padding-top:0">Frost League</p>');
  C.forEach(function (r) {
    if (!vede(r.pos)) return;
    if (r.pos === IN_ICE + 1 && vede(IN_ICE)) { var a = C[IN_ICE - 1], g = a.pt - r.pt; h += '</div><div class="taglio">' + crepa("var(--ice-f)") + "<span>" + (g ? "La 6ª è a " + (g === 1 ? "1 punto" : g + " punti") : "5ª e 6ª a pari punti") + '</span></div><div class="zona frost"><p class="zt">Frost League</p>'; }
    var m = (M[r.t] || r.pos) - r.pos;
    h += '<a class="rg' + (r.t === S.sq ? " io" : "") + (r.pos === 1 ? " capo" : "") + '" href="#squadra-' + r.t + '" style="--c:' + col(r.t) + '"><span class="ps">' + r.pos + '<i class="' + (m > 0 ? "su" : m < 0 ? "giu" : "") + '" aria-label="' + (m ? (m > 0 ? "salita di " : "scesa di ") + Math.abs(m) : "stabile") + '">' + (m ? Math.abs(m) : "") + "</i></span>" + stemma(r.t) + '<span class="nn">' + esc(nome(r.t)) + '<span class="pun">' + r.fm.map(function (x) { return '<i class="' + x + '"></i>'; }).join("") + '</span></span><span class="dd">' + (r.dr > 0 ? "+" : "") + String(r.dr).replace("-", "−") + "<small>" + r.g + ' gare</small></span><b class="pp">' + r.pt + "</b></a>";
  });
  return h + "</div></div>";
}
function tabella(C, larga, solo) {
  if (N.classifica && !larga) return tabella2(C, solo);
  var H = larga ? ["G", "V", "N", "P", "GF", "GS", "DR"] : ["G", "DR"], dk = { G: "g", V: "v", N: "n", P: "p", GF: "gf", GS: "gs", DR: "dr" };
  var esteso = { G: "Giocate", V: "Vinte", N: "Pareggiate", P: "Perse", GF: "Gol fatti", GS: "Gol subiti", DR: "Differenza reti" };
  var largo = window.innerWidth >= 860;
  var h = '<table class="cl' + (larga ? " larga" : "") + '"><thead><tr><th class="po"><span aria-label="Posizione"></span></th><th class="nm">Squadra</th>' + (!larga && !solo && largo ? "<th>Forma</th>" : "") + H.map(function (x) { return '<th><abbr title="' + esteso[x] + '" style="text-decoration:none">' + x + "</abbr></th>"; }).join("") + '<th class="pt">Pt</th></tr></thead><tbody>';
  C.forEach(function (r, i) {
    if (solo && solo.indexOf(r.pos) < 0) return;
    var ice = r.pos <= IN_ICE, primo = !solo ? (r.pos === 1 || r.pos === IN_ICE + 1) : (r.pos === solo[0] || r.pos === IN_ICE + 1);
    if (r.pos === IN_ICE + 1 && (!solo || solo.indexOf(IN_ICE) >= 0)) h += CREPA;
    if (primo) h += '<tr class="lega ' + (ice ? "i" : "f") + '"><td colspan="11">' + (ice ? "Ice League, prime " + IN_ICE : "Frost League, ultime " + (C.length - IN_ICE)) + "</td></tr>";
    h += '<tr class="' + (ice ? "ice" : "frost") + (r.t === S.sq ? " io" : "") + '"><td class="po">' + r.pos + '</td><td class="nm"><a href="#squadra-' + r.t + '">' + stemma(r.t) + "<span>" + esc(nome(r.t)) + "</span></a></td>" +
      (!larga && !solo && largo ? "<td>" + forma(r.fm) + "</td>" : "") +
      H.map(function (x) { var v = r[dk[x]]; return "<td>" + (x === "DR" && v > 0 ? "+" + v : String(v).replace("-", "−")) + "</td>"; }).join("") + '<td class="pt">' + r.pt + "</td></tr>";
  });
  return '<div class="foglio">' + h + "</tbody></table></div>";
}
function rigaG(g, pos, valore, sotto) {
  return '<a class="g' + (g.t === S.sq ? " io" : "") + '" href="#squadra-' + g.t + '"><span class="r">' + pos + "</span>" + stemma(g.t) + '<span class="n">' + esc(gioc(g.id)) + "<small>" + sotto + "</small></span>" + valore + "</a>";
}
function pres(n) { return n === 1 ? "1 presenza" : n + " presenze"; }

function crepa(c) { return '<svg class="cr" viewBox="0 0 400 34" preserveAspectRatio="none" aria-hidden="true"><path fill="' + c + '" d="M0 0H400V11L366 24 331 9 286 29 247 13 219 20 163 4 121 30 78 14 35 25 0 9z"/><path class="lin" d="M0 9 35 25 78 14 121 30 163 4 219 20 247 13 286 29 331 9 366 24 400 11"/></svg>'; }
function crepaV(c) { return '<svg class="crv" viewBox="0 0 34 400" preserveAspectRatio="none" aria-hidden="true"><path fill="' + c + '" d="M0 0V400H11L24 366 9 331 29 286 13 247 20 219 4 163 30 121 14 78 25 35 9 0z"/><path class="lin" d="M9 0 25 35 14 78 30 121 4 163 20 219 13 247 29 286 9 331 24 366 11 400"/></svg>'; }
function col(t) { return (SQ[t] || { c: "#34424F" }).c; }
function spezza(t) { return esc(nome(t)).replace(/ (?=\S{3})/, "<br>").replace(" ", "&nbsp;"); }
function banda(t, dentro) { return '<div class="banda' + (t === S.sq ? " mia" : "") + '" style="background:' + col(t) + '">' + '<div class="dentro riga">' + stemma(t, 1) + '<span class="nm">' + spezza(t) + "</span>" + (dentro || "") + "</div></div>"; }
function palle(n) { return '<span class="palle" aria-label="' + n + ' gol">' + "<i></i>".repeat(n) + "</span>"; }
function q0(t, e) { return col(N.eroe && e ? e.h : t); }
function breve(id) { return gioc(id).split(" ").slice(0, /^(De|Di|D’|El|La) /.test(gioc(id)) ? 2 : 1).join(" "); }
function rigaP2(e, o) {
  o = o || {}; var g = giocata(e), d = dt(e), ad = adesso(), vecchia = !g && ad - d > 3 * 864e5, es = g ? Math.sign(e.hs - e.as) : 0;
  function lato(t, av, per) {
    var L = (e.pf[t] || []).filter(function (p) { return p[2]; }).sort(function (a, b) { return b[2] - a[2]; }).map(function (p) { return esc(breve(p[0])) + (p[2] > 1 ? " <b>" + p[2] + "</b>" : ""); })
      .concat((e.pf[av] || []).filter(function (p) { return p[5]; }).map(function (p) { return esc(breve(p[0])) + " (aut.)"; }));
    return '<div class="l' + (per ? " perde" : "") + (t === S.sq ? " mia" : "") + '">' + stemma(t) + '<span class="nq">' + esc(nome(t)) + "</span>" + (L.length ? "<small>" + L.join(", ") + "</small>" : "") + "</div>";
  }
  var m = g ? '<span class="ris"><b' + (es < 0 ? ' class="perde"' : "") + ">" + e.hs + "</b><i></i><b" + (es > 0 ? ' class="perde"' : "") + ">" + e.as + "</b></span>" : vecchia ? '<span class="att">Da giocare</span>' : '<span class="ris ora">' + ora(e) + "</span>";
  var sotto = vecchia ? "era " + gm(d) : (o.data === false ? "" : gm(d) + "<br>") + (CAMPI[e.venue] || "");
  var t = es > 0 ? "90deg," + col(e.h) : es < 0 ? "270deg," + col(e.a) : "";
  return '<a class="q2' + (t ? " vin" : "") + '"' + (t ? ' style="--dir:' + t.split(",")[0] + ";--v:" + t.split(",")[1] + '"' : "") + ' href="#partita-' + e.id + '">' + lato(e.h, e.a, es < 0) + '<div class="m">' + m + "<span>" + sotto + "</span></div>" + lato(e.a, e.h, es > 0) + "</a>";
}
/* ---------- schermate ---------- */
var V = {};
V.home = function () {
  var t = S.sq, C = classifica(), r = C.find(function (x) { return x.t === t; }), M = di(t), ad = adesso();
  var pross = M.filter(function (e) { return !giocata(e) && ad - dt(e) < 2 * 36e5; })[0];
  var ult = M.filter(giocata).slice(-1)[0], prot = pross || ult, d = prot && dt(prot);
  var freccia = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
  var h = '<section class="eroe"><div class="dentro"><div class="cima"><button class="cambia" data-vai="#scegli" aria-label="Cambia squadra, ora ' + esc(nome(t)) + '">' + stemma(t) + esc(nome(t)) + freccia + '</button><button class="giro' + (inCorso ? " gira" : "") + '" data-fai="aggiorna" aria-label="Aggiorna i dati"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11a8 8 0 0 0-14.500-3.500L4 9M4 4v5h5M4 13a8 8 0 0 0 14.500 3.500L20 15M20 20v-5h-5"/></svg></button></div>';
  S.tinta = q0(t, prot);
  if (prot && N.eroe) {
    var cima = h.slice(h.indexOf('<div class="cima">'));
    if (N.moto && !S.t0) S.t0 = Date.now();
    var el = Date.now() - S.t0; h = '<section class="scontro' + (N.moto && el < 1100 ? ' entra" style="--e:-' + el + "ms" : "") + '"><a class="bande' + (pross ? "" : " fin") + '" href="#partita-' + prot.id + '">' + banda(prot.h, pross ? "" : '<b class="t">' + prot.hs + "</b>") + crepa(col(prot.h)) + crepaV(col(prot.h)) + banda(prot.a, pross ? "" : '<b class="t">' + prot.as + "</b>") + '</a><div class="dentro sopraB">' + cima + '</div></section><div class="dentro info"><a class="quandoB" href="#partita-' + prot.id + '"><b>' + ora(prot) + "</b><span><strong>" + mai(GG[d.getDay()].slice(0, 3)) + " " + gm(d) + "</strong><br>" + (CAMPI[prot.venue] || "") + "</span><em>" + (pross ? tra(d) || "ora" : "finita") + "</em></a>" +
      '<div class="statoB"><div><b>' + r.pos + "ª</b>zona " + (r.pos <= IN_ICE ? "Ice" : "Frost") + "</div><div><b>" + r.pt + "</b>punti in " + r.g + " gare</div><div>" + forma(r.fm) + "ultime partite</div></div></div><section><div>";
  } else if (prot) {
    h += '<div class="fila"><a class="sfida" href="#partita-' + prot.id + '"><p class="quando">' + (pross ? "Prossima partita, <b>" + (tra(d) || "ora") + "</b>" : "Ultima partita") + "</p>" +
      [prot.h, prot.a].map(function (x, i) { return '<div class="nome' + (x === t ? " mia" : "") + '">' + stemma(x) + "<span>" + esc(nome(x)) + (pross ? "" : " " + (i ? prot.as : prot.hs)) + "</span></div>"; }).join("") +
      '<p class="quando">' + mai(lungo(d)) + " alle " + ora(prot) + ", " + (CAMPI[prot.venue] || "campo da definire") + "</p></a>";
    h += '<div class="stato"><div><b>' + r.pos + "ª</b>" + (r.pos <= IN_ICE ? "in zona Ice" : "in zona Frost") + "</div><div><b>" + r.pt + "</b>punti in " + r.g + (r.g === 1 ? " gara" : " gare") + "</div><div><span>" + forma(r.fm) + "</span><br>ultime partite</div></div></div>";
  }
  h += '</div></section><div class="dentro">';
  var oggi = D.ev.filter(function (e) { return chiave(dt(e)) === chiave(ad); });
  h += '<div class="colonne"><div>';
  if (oggi.length) h += blocco(dt(oggi[0]).getHours() >= 18 ? "Stasera" : "Oggi", '<div class="foglio">' + oggi.map(function (e) { return rigaP(e, { data: false }); }).join("") + "</div>");
  if (ult && pross) {
    var gg = (ult.pf[t] || []).filter(function (p) { return p[2]; }).map(function (p) { return esc(gioc(p[0])) + (p[2] > 1 ? " " + p[2] : ""); });
    h += blocco("Ultimo risultato", '<div class="foglio">' + rigaP(ult, { di: t }) + "</div>" + (gg.length ? '<p class="nota">Gol ' + esc(nome(t)) + ": " + gg.join(", ") + "</p>" : senzaTab(ult) ? '<p class="nota">I marcatori non sono ancora sul sito ULMi.</p>' : ""));
  }
  h += blocco("Il cammino", '<div class="camm">' + M.slice().sort(function (a, b) { return a.day - b.day; }).filter(function (e) { return e.day <= GIORNATE; }).map(function (e) {
    var av = e.h === t ? e.a : e.h, es = esito(e, t), g = giocata(e);
    return '<a class="' + (es || "da") + '" href="#partita-' + e.id + '" aria-label="' + e.day + "ª giornata, " + esc(nome(av)) + '">' + stemma(av) + "<span>" + (g ? (e.h === t ? e.hs + "-" + e.as : e.as + "-" + e.hs) : ad - dt(e) > 3 * 864e5 ? "–" : dt(e).getDate() + "/" + (dt(e).getMonth() + 1)) + "</span></a>"; }).join("") + "</div>");
  var gs = giocatori().filter(function (g) { return g.t === t && g.gol; }).sort(perGol).slice(0, 5);
  if (gs.length) h += blocco("Chi segna", '<div class="foglio">' + gs.map(function (g) { return rigaG(g, gs.filter(function (x) { return x.gol > g.gol; }).length + 1, '<span class="q">' + g.gol + "</span>", pres(g.pr)); }).join("") + "</div>");
  h += "</div><div>";
  var da = Math.max(1, Math.min(r.pos - 2, C.length - 4)), solo = [0, 1, 2, 3, 4].map(function (i) { return da + i; });
  if (window.innerWidth >= 860) solo = C.map(function (x) { return x.pos; });
  h += blocco("Classifica", tabella(C, false, solo), '<a href="#classifica">Vedi tutta</a>');
  return h + "</div></div></div>";
};
function giornataDiOggi() {
  var ad = adesso(), f = D.ev.filter(function (e) { return !giocata(e) && dt(e) > ad - 2 * 36e5; })[0], u = D.ev.filter(giocata).slice(-1)[0];
  /* si apre sull'ultima giornata giocata finche' mancano piu' di 7 giorni alla prossima */
  if (f && dt(f) - ad < 7 * 864e5) return f.day; return u ? u.day : f ? f.day : 1;
}
V.partite = function () {
  var n = Math.max.apply(null, [GIORNATE].concat(D.ev.map(function (e) { return e.day; })));
  S.g = S.g || giornataDiOggi();
  var h = '<div class="dentro"><h1 class="titolo">Partite</h1><div class="segm" role="group" aria-label="Come vedere le partite">' + [["gg", "Giornate"], ["cal", "Calendario"]].map(function (x) { return '<button data-vista="' + x[0] + '" aria-pressed="' + (S.vista === x[0]) + '">' + x[1] + "</button>"; }).join("") + "</div>";
  if (S.vista === "gg") {
    h += '<div class="gg" style="--n:' + n + '" role="group" aria-label="Giornata">';
    for (var i = 1; i <= n; i++) { var pg = D.ev.filter(function (e) { return e.day === i; }), q = pg.filter(giocata).length; h += '<button data-g="' + i + '" aria-pressed="' + (i === S.g) + '" aria-label="' + i + 'ª giornata"' + (q && q < pg.length ? ' class="manca"' : "") + ">" + i + "</button>"; }
    h += '</div><div id="giornata">' + giornata() + "</div>";
  } else {
    h += '<div class="filtro"><select id="fp" aria-label="Squadra">' + opzioni(S.filtroP) + "</select></div>" + calendario();
  }
  return h + "</div>";
};
function opzioni(v) { return '<option value="0">Tutte le squadre</option>' + Object.keys(SQ).map(Number).sort(function (a, b) { return a === S.sq ? -1 : b === S.sq ? 1 : nome(a).localeCompare(nome(b)); }).map(function (t) { return '<option value="' + t + '"' + (t === v ? " selected" : "") + ">" + esc(nome(t)) + "</option>"; }).join(""); }
function giornata() {
  var E = D.ev.filter(function (e) { return e.day === S.g; }), q = E.filter(giocata), gol = q.reduce(function (s, e) { return s + e.hs + e.as; }, 0);
  var conta = {}; E.forEach(function (e) { var k = e.date.slice(0, 10); conta[k] = (conta[k] || 0) + 1; });
  var base = Object.keys(conta).sort(function (a, b) { return conta[b] - conta[a]; })[0];
  if (!base) return '<p class="vuoto">Nessuna partita in questa giornata.</p>';
  return '<p class="giorno">' + mai(lungo(new Date(base + "T12:00:00"))) + "<span>" + (q.length ? gol + " gol in " + (q.length === 1 ? "1 partita" : q.length + " partite") : "da giocare") + '</span></p><div class="' + (N.partite ? "pile" : "foglio griglia") + '">' + E.map(function (e) { return (N.partite ? rigaP2 : rigaP)(e, { data: e.date.slice(0, 10) !== base }); }).join("") + "</div>" +
    (q.length && q.length < E.length ? '<p class="nota">Il puntino segna le giornate con partite ancora da giocare.</p>' : "");
}
function calendario() {
  var E = D.ev.filter(function (e) { return !S.filtroP || e.h === S.filtroP || e.a === S.filtroP; }), ad = adesso(), h = "";
  function gruppi(L, inv) {
    var G = {}; L.forEach(function (e) { (G[e.date.slice(0, 10)] = G[e.date.slice(0, 10)] || []).push(e); });
    var K = Object.keys(G).sort(); if (inv) K.reverse();
    return K.map(function (k) { var g = G[k], dd = g.map(function (e) { return e.day; }).filter(function (x, i, a) { return a.indexOf(x) === i; }); return '<p class="giorno">' + mai(lungo(new Date(k + "T12:00:00"))) + "<span>" + dd.join(" e ") + 'ª giornata</span></p><div class="' + (N.partite ? "pile" : "foglio griglia") + '">' + g.map(function (e) { return (N.partite ? rigaP2 : rigaP)(e, { data: false, di: S.filtroP }); }).join("") + "</div>"; }).join("");
  }
  var fut = E.filter(function (e) { return !giocata(e) && ad - dt(e) < 3 * 864e5; }), sosp = E.filter(function (e) { return !giocata(e) && ad - dt(e) >= 3 * 864e5; }), fatte = E.filter(giocata);
  if (fut.length) h += '<section class="blocco"><h2>Da giocare</h2>' + gruppi(fut) + "</section>";
  if (sosp.length) h += '<section class="blocco"><h2>Senza una nuova data</h2><p class="nota" style="margin:4px 0 9px">La data prevista è passata e sul sito ULMi non c’è ancora il risultato.</p><div class="foglio griglia">' + sosp.map(function (e) { return rigaP(e); }).join("") + "</div></section>";
  if (fatte.length) h += '<section class="blocco"><h2>Giocate</h2>' + gruppi(fatte, true) + "</section>";
  return h;
}
V.classifica = function () {
  var C = classifica(), tot = 3 * GIORNATE;
  var h = '<div class="dentro"><h1 class="titolo">Classifica</h1><div class="segm" role="group" aria-label="Dettaglio della classifica"><button data-larga="0" aria-pressed="' + !S.larga + '">Compatta</button><button data-larga="1" aria-pressed="' + S.larga + '">Completa</button></div><div style="margin-top:14px">' + tabella(C, S.larga) + "</div>" +
    '<p class="nota">Dopo le ' + GIORNATE + " giornate le prime " + IN_ICE + " vanno in Ice League, le altre in Frost League. A pari punti contano nell’ordine: vittorie, differenza reti, gol fatti, gol subiti, scontro diretto.</p>" +
    '<div class="colonne">';
  h += blocco("Fin dove possono arrivare", '<div class="foglio corsa">' + C.map(function (r) { return '<a class="' + (r.t === S.sq ? "io" : "") + '" href="#squadra-' + r.t + '" aria-label="' + esc(nome(r.t)) + ": " + r.pt + " punti, al massimo " + r.max + '">' + stemma(r.t) + '<span class="barra" style="--pt:' + r.pt / tot * 100 + "%;--max:" + r.max / tot * 100 + '%"><i></i><b></b></span><span class="v"><b>' + r.pt + "</b> / " + r.max + "</span></a>"; }).join("") + "</div>" +
    '<p class="nota">Le squadre non hanno giocato lo stesso numero di partite. La parte piena sono i punti fatti, quella chiara i punti che possono ancora prendere.</p>');
  h += blocco("Tutti contro tutti", '<div class="foglio scorri"><table class="inc"><thead><tr><th></th>' + C.map(function (r) { return '<th scope="col" aria-label="' + esc(nome(r.t)) + '">' + stemma(r.t) + "</th>"; }).join("") + "</tr></thead><tbody>" + C.map(function (r) {
    return '<tr><th scope="row" aria-label="' + esc(nome(r.t)) + '">' + stemma(r.t) + "</th>" + C.map(function (c) {
      if (c.t === r.t) return '<td class="se"></td>';
      var e = D.ev.find(function (e) { return e.day <= GIORNATE && (e.h === r.t && e.a === c.t || e.a === r.t && e.h === c.t); }); if (!e) return "<td></td>";
      var g = giocata(e), k = esito(e, r.t);
      return '<td class="' + (k || "da") + '"><a href="#partita-' + e.id + '">' + (g ? (e.h === r.t ? e.hs + "-" + e.as : e.as + "-" + e.hs) : adesso() - dt(e) > 3 * 864e5 ? "–" : dt(e).getDate() + "/" + (dt(e).getMonth() + 1)) + "</a></td>";
    }).join("") + "</tr>"; }).join("") + "</tbody></table></div>" + '<p class="nota">Si legge per riga: verde se la squadra a sinistra ha vinto.</p>');
  return h + "</div></div>";
};
V.giocatori = function () {
  var G = giocatori().filter(function (g) { return !S.filtro || g.t === S.filtro; }), mancano = D.ev.filter(function (e) { return senzaTab(e) && (!S.filtro || e.h === S.filtro || e.a === S.filtro); }).length;
  var h = '<div class="dentro stretto"><h1 class="titolo">Giocatori</h1><div class="segm" role="group" aria-label="Classifica giocatori">' + [["gol", "Marcatori"], ["car", "Cartellini"]].map(function (x) { return '<button data-gioc="' + x[0] + '" aria-pressed="' + (S.gioc === x[0]) + '">' + x[1] + "</button>"; }).join("") + '</div><div class="filtro"><select id="fg" aria-label="Squadra">' + opzioni(S.filtro) + '</select></div><div style="margin-top:14px">';
  if (S.gioc === "gol") {
    G = G.filter(function (g) { return g.gol; }).sort(perGol);
    var Gt = G; if (N.giocatori && G.length > 3) {
      h += '<div class="podio">' + G.slice(0, 3).map(function (g, i) { var q = SQ[g.t] || { c: "#34424F", d: "#fff" }; return '<a class="fig f' + (i + 1) + '" style="--c:' + q.c + ";--d:" + q.d + '" href="#squadra-' + g.t + '"><span class="num" aria-hidden="true">' + (/^0*$/.test(g.nu) ? "" : esc(g.nu)) + "</span>" + stemma(g.t) + '<b class="go">' + g.gol + "<small>gol</small></b><span class=\"chi\">" + esc(gioc(g.id)) + "</span><span class=\"dq\">" + esc(nome(g.t)) + ", " + pres(g.pr) + "</span></a>"; }).join("") + "</div>"; Gt = G.slice(3);
    }
    h += '<div class="foglio">' + (Gt.map(function (g) { return rigaG(g, G.filter(function (x) { return x.gol > g.gol; }).length + 1, '<span class="q">' + g.gol + "</span>", esc(nome(g.t)) + ", " + pres(g.pr)); }).join("") || '<p class="vuoto">Nessun gol registrato.</p>') + "</div>";
  } else {
    G = G.filter(function (g) { return g.gi || g.ro; }).sort(function (a, b) { return b.ro - a.ro || b.gi - a.gi || gioc(a.id).localeCompare(gioc(b.id)); });
    h += '<div class="foglio senza">' + (G.map(function (g) { return rigaG(g, "", '<span class="cart" aria-label="' + g.gi + " gialli, " + g.ro + ' rossi">' + '<i class="ca"></i>'.repeat(g.gi) + '<i class="ca r"></i>'.repeat(g.ro) + "</span>", esc(nome(g.t)) + ", " + pres(g.pr)); }).join("") || '<p class="vuoto">Nessun cartellino.</p>') + "</div>" + '<p class="nota">Al quinto giallo si salta la partita successiva. Il conto riparte da zero nella seconda fase.</p>';
  }
  if (mancano) h += '<p class="nota">' + (mancano === 1 ? "Manca il tabellino di 1 partita già giocata" : "Mancano i tabellini di " + mancano + " partite già giocate") + ": sul sito ULMi c’è solo il risultato.</p>";
  return h + "</div></div>";
};

/* ---------- schede ---------- */
function sopra(t, col) { return '<div class="sopra' + (col ? " col" : "") + '"><span>' + t + '</span><button class="chiudi" data-fai="chiudi" aria-label="Chiudi"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg></button></div>'; }
var F = {};
F.partita = function (id) {
  var e = D.ev.find(function (x) { return x.id === id; }); if (!e) return "";
  var g = giocata(e), d = dt(e), C = classifica(), ad = adesso();
  var h = sopra((e.day ? e.day + "ª giornata, " : "") + lungo(d) + (g ? "" : " alle " + ora(e)) + (CAMPI[e.venue] ? ", " + CAMPI[e.venue] : "")) + '<div class="corpo"><div class="tab">' + [[e.h, e.hs, e.as], [e.a, e.as, e.hs]].map(function (x) { return '<a href="#squadra-' + x[0] + '"' + (g && x[1] < x[2] ? ' class="perde"' : "") + ">" + stemma(x[0]) + "<span>" + esc(nome(x[0])) + '</span><span class="t">' + (g ? x[1] : "") + "</span></a>"; }).join("") + "</div>";
  if (N.scheda) h = '<div class="scontro sch"><div class="bande">' + banda(e.h, g ? '<b class="t' + (e.hs < e.as ? " perde" : "") + '">' + e.hs + "</b>" : "") + crepa(col(e.h)) + banda(e.a, g ? '<b class="t' + (e.as < e.hs ? " perde" : "") + '">' + e.as + "</b>" : "") + '</div></div><button class="chiudi sul" data-fai="chiudi" aria-label="Chiudi"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg></button><div class="corpo"><p class="dataS"><b>' + mai(lungo(d)) + (g ? "" : ", " + ora(e)) + "</b><br>" + (e.day ? e.day + "ª giornata, " : "") + (CAMPI[e.venue] || "") + "</p>" + (N.condividi && g ? '<button class="bot cond" data-fai="condividi" data-id="' + e.id + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3M7.500 7.500 12 3l4.500 4.500M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg>Condividi il risultato</button>' : "");
  if (g && senzaTab(e)) h += '<div class="foglio"><p class="vuoto">Marcatori e formazioni non sono ancora sul sito ULMi. Compariranno qui da soli quando li pubblicano.</p></div>';
  else if (g) {
    var lato = function (t, o, f) { return "<div><h3>" + stemma(t) + esc(nome(t)) + "</h3>" + f(t, o) + "</div>"; };
    h += blocco("Marcatori", '<div class="foglio lati">' + [[e.h, e.a, e.hs], [e.a, e.h, e.as]].map(function (x) { return lato(x[0], x[1], function (t, o) {
      var L = (e.pf[t] || []).filter(function (p) { return p[2]; }).sort(function (a, b) { return b[2] - a[2]; }), A = (e.pf[o] || []).filter(function (p) { return p[5]; }), s = 0;
      var li = L.map(function (p) { s += p[2]; return "<li><span>" + esc(gioc(p[0])) + (N.scheda ? palle(p[2]) + "</span></li>" : '</span><span class="x">' + p[2] + "</span></li>"); }).join("") + A.map(function (p) { s += p[5]; return "<li><span>" + esc(gioc(p[0])) + '<small>autogol</small></span><span class="x">' + p[5] + "</span></li>"; }).join("");
      return li || x[2] ? "<ul>" + li + "</ul>" + (s < x[2] ? "<small>" + (x[2] - s === 1 ? "1 gol" : x[2] - s + " gol") + " senza marcatore</small>" : "") : "<small>Nessun gol</small>"; }); }).join("") + "</div>");
    if ([e.h, e.a].some(function (t) { return (e.pf[t] || []).some(function (p) { return p[3] || p[4]; }); }))
      h += blocco("Cartellini", '<div class="foglio lati">' + [e.h, e.a].map(function (t) { return lato(t, 0, function () { return "<ul>" + (e.pf[t] || []).filter(function (p) { return p[3] || p[4]; }).map(function (p) { return "<li><span>" + esc(gioc(p[0])) + '</span><span class="cart" style="margin-left:auto" aria-label="' + p[3] + " gialli, " + p[4] + ' rossi">' + '<i class="ca"></i>'.repeat(p[3]) + '<i class="ca r"></i>'.repeat(p[4]) + "</span></li>"; }).join("") + "</ul>"; }); }).join("") + "</div>");
    h += blocco("Formazioni", '<div class="foglio lati">' + [e.h, e.a].map(function (t) { return lato(t, 0, function () { return "<ul>" + (e.pf[t] || []).slice().sort(function (a, b) { return (+a[1] || 999) - (+b[1] || 999); }).map(function (p) { return '<li><span class="nu">' + (/^0*$/.test(p[1]) ? "" : esc(p[1])) + "</span><span>" + esc(gioc(p[0])) + "</span></li>"; }).join("") + "</ul>"; }); }).join("") + "</div>");
  } else {
    if (ad - d > 3 * 864e5) h += '<p class="nota">La data prevista è passata e sul sito ULMi non c’è ancora il risultato.</p>';
    var A = C.find(function (r) { return r.t === e.h; }), B = C.find(function (r) { return r.t === e.a; }), G = giocatori();
    var media = function (r, k) { return r.g ? (r[k] / r.g).toFixed(1).replace(".", ",") : "–"; };
    var bomb = function (t) { var m = G.filter(function (x) { return x.t === t && x.gol; }).sort(perGol)[0]; return m ? esc(gioc(m.id)) + ", " + m.gol : "–"; };
    if (A && B && N.confronto) {
      var num = function (r, k) { return r.g ? r[k] / r.g : 0; };
      h += blocco("A confronto", '<div class="foglio cfr">' + [["Punti", A.pt, B.pt, 0], ["Gol fatti a partita", num(A, "gf"), num(B, "gf"), 1], ["Gol subiti a partita", num(A, "gs"), num(B, "gs"), 1]].map(function (x) {
        var mx = Math.max(x[1], x[2]) || 1, f = function (v) { return x[3] ? v.toFixed(1).replace(".", ",") : v; };
        return '<div class="cf"><p><b>' + f(x[1]) + "</b>" + x[0] + "<b>" + f(x[2]) + '</b></p><div class="bb"><span><i style="width:' + x[1] / mx * 100 + "%;--b:" + col(e.h) + '"></i></span><span><i style="width:' + x[2] / mx * 100 + "%;--b:" + col(e.a) + '"></i></span></div></div>'; }).join("") +
        '<div class="cf due"><div>' + A.pos + "ª in classifica<br>" + forma(A.fm) + "</div><div>" + B.pos + "ª in classifica<br>" + forma(B.fm) + "</div></div></div>");
      var bm = function (t) { var m = G.filter(function (x) { return x.t === t && x.gol; }).sort(perGol)[0]; if (!m) return ""; var q = SQ[t]; return '<a class="fig" style="--c:' + q.c + ";--d:" + q.d + '" href="#squadra-' + t + '"><span class="num" aria-hidden="true">' + (/^0*$/.test(m.nu) ? "" : esc(m.nu)) + "</span>" + stemma(t) + '<b class="go">' + m.gol + '<small>gol</small></b><span class="chi">' + esc(gioc(m.id)) + "</span></a>"; };
      h += blocco("Da tenere d’occhio", '<div class="podio due">' + bm(e.h) + bm(e.a) + "</div>");
    } else if (A && B) h += blocco("A confronto", '<div class="foglio"><table class="conf"><tbody>' + [["Posizione", A.pos + "ª", B.pos + "ª"], ["Punti", A.pt, B.pt], ["Partite giocate", A.g, B.g], ["Gol fatti a partita", media(A, "gf"), media(B, "gf")], ["Gol subiti a partita", media(A, "gs"), media(B, "gs")], ["Ultime partite", forma(A.fm), forma(B.fm)], ["Miglior marcatore", bomb(e.h), bomb(e.a), 1]].map(function (x) { return "<tr><td" + (x[3] ? ' class="pic"' : "") + ">" + x[1] + "</td><th>" + x[0] + "</th><td" + (x[3] ? ' class="pic"' : "") + ">" + x[2] + "</td></tr>"; }).join("") + "</tbody></table></div>");
  }
  return h + "</div>";
};
F.squadra2 = function (t, r, q, G) {
  var h = '<div style="--sq:' + q.c + ";--sq2:" + q.d + '"><div class="testa"><div class="riga">' + stemma(t, 1) + '<span class="nm">' + spezza(t) + '</span></div><svg class="cr" viewBox="0 0 400 34" preserveAspectRatio="none" aria-hidden="true"><path class="pag" d="M400 34H0V9L35 25 78 14 121 30 163 4 219 20 247 13 286 29 331 9 366 24 400 11z"/></svg></div><button class="chiudi sul" data-fai="chiudi" aria-label="Chiudi"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg></button><div class="corpo">';
  h += '<div class="num4"><div><b>' + r.pos + "ª</b>zona " + (r.pos <= IN_ICE ? "Ice" : "Frost") + "</div><div><b>" + r.pt + "</b>punti in " + r.g + "</div><div><b>" + r.v + "-" + r.n + "-" + r.p + "</b>vinte, pari, perse</div><div><b>" + r.gf + "-" + r.gs + "</b>gol fatti, subiti</div></div>";
  if (t !== S.sq && SQ[t]) h += '<button class="bot" data-sq="' + t + '">Segui questa squadra</button>';
  var M = di(t).sort(function (a, b) { return a.day - b.day; }).filter(function (e) { return e.day <= GIORNATE; });
  h += blocco("Il cammino", '<div class="camm">' + M.map(function (e) { var av = e.h === t ? e.a : e.h, es = esito(e, t); return '<a class="' + (es || "da") + '" href="#partita-' + e.id + '" aria-label="' + e.day + "ª giornata, " + esc(nome(av)) + '">' + stemma(av) + "<span>" + (giocata(e) ? (e.h === t ? e.hs + "-" + e.as : e.as + "-" + e.hs) : adesso() - dt(e) > 3 * 864e5 ? "–" : dt(e).getDate() + "/" + (dt(e).getMonth() + 1)) + "</span></a>"; }).join("") + "</div>");
  var b = G[0] && G[0].gol ? G[0] : null;
  if (b) h += blocco("Miglior marcatore", '<div class="podio"><div class="fig f1" style="--c:' + q.c + ";--d:" + q.d + '"><span class="num" aria-hidden="true">' + (/^0*$/.test(b.nu) ? "" : esc(b.nu)) + "</span>" + stemma(t) + '<b class="go">' + b.gol + '<small>gol</small></b><span class="chi">' + esc(gioc(b.id)) + '</span><span class="dq">' + pres(b.pr) + ", " + (b.gol / b.pr).toFixed(1).replace(".", ",") + " gol a partita</span></div></div>");
  h += blocco("Rosa", G.length ? '<div class="rosa">' + G.slice().sort(function (a, b) { return (+a.nu || 999) - (+b.nu || 999); }).map(function (g) { var n = gioc(g.id).split(" "), c = breve(g.id), nn = gioc(g.id).slice(c.length + 1);
    return '<div class="mf"><div class="su"><b>' + (/^0*$/.test(g.nu) ? "–" : esc(g.nu)) + '</b><span class="cart">' + '<i class="ca"></i>'.repeat(g.gi) + '<i class="ca r"></i>'.repeat(g.ro) + '</span></div><div class="gi"><strong>' + esc(c) + "</strong><span>" + esc(nn) + "</span><small>" + pres(g.pr) + "</small>" + (g.gol ? palle(Math.min(g.gol, 1)).replace("</span>", "<em>" + g.gol + "</em></span>") : "") + "</div></div>"; }).join("") + '</div><p class="nota">Contano solo le partite con il tabellino pubblicato.</p>' : '<div class="foglio"><p class="vuoto">Nessuna formazione pubblicata.</p></div>');
  return h + "</div></div>";
};
F.squadra = function (t) {
  var C = classifica(), r = C.find(function (x) { return x.t === t; }); if (!r) return "";
  var q = SQ[t] || { c: "#34424F", d: "#fff" }, G = giocatori().filter(function (g) { return g.t === t; }).sort(function (a, b) { return b.gol - a.gol || b.pr - a.pr || gioc(a.id).localeCompare(gioc(b.id)); });
  if (N.squadra) return F.squadra2(t, r, q, G);
  var h = '<div style="--sq:' + q.c + '">' + sopra(r.pos <= IN_ICE ? "In zona Ice League" : "In zona Frost League", 1) + '<div class="squ"><h1>' + stemma(t) + "<span>" + esc(nome(t)) + '</span></h1><div class="cifre"><div><b>' + r.pos + "ª</b>posizione</div><div><b>" + r.pt + "</b>punti in " + r.g + "</div><div><b>" + r.v + "-" + r.n + "-" + r.p + "</b>vinte, pari, perse</div><div><b>" + r.gf + "-" + r.gs + "</b>gol fatti e subiti</div></div>" +
    (t === S.sq || !SQ[t] ? "" : '<button class="bot su" data-sq="' + t + '">Segui questa squadra</button>') + '</div></div><div class="corpo">';
  h += blocco("Partite", '<div class="foglio">' + di(t).map(function (e) { return rigaP(e, { di: t }); }).join("") + "</div>");
  h += blocco("Giocatori", G.length ? '<div class="foglio">' + G.map(function (g) { return '<div class="g" style="grid-template-columns:32px 1fr auto auto"><span class="r">' + (/^0*$/.test(g.nu) ? "" : esc(g.nu)) + '</span><span class="n">' + esc(gioc(g.id)) + "<small>" + pres(g.pr) + '</small></span><span class="cart" aria-label="' + g.gi + " gialli, " + g.ro + ' rossi">' + '<i class="ca"></i>'.repeat(g.gi) + '<i class="ca r"></i>'.repeat(g.ro) + '</span><span class="q" aria-label="' + g.gol + ' gol">' + (g.gol || "") + "</span></div>"; }).join("") + '</div><p class="nota">Il numero grande a destra sono i gol. Contano solo le partite con il tabellino pubblicato.</p>' : '<div class="foglio"><p class="vuoto">Nessuna formazione pubblicata.</p></div>');
  return h + "</div>";
};
F.scegli = function () {
  return sopra("Quale squadra segui?") + '<div class="corpo"><div class="foglio scelta">' + Object.keys(SQ).map(Number).sort(function (a, b) { return nome(a).localeCompare(nome(b)); }).map(function (t) { return '<button data-sq="' + t + '" aria-pressed="' + (t === S.sq) + '">' + stemma(t) + esc(nome(t)) + "</button>"; }).join("") + '</div><p class="nota">La prima pagina e il colore dell’app seguono la squadra scelta.</p></div>';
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
    if (navigator.canShare && navigator.canShare({ files: [f] })) navigator.share({ files: [f] }).catch(function () { });
    else { var a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = f.name; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000); }
  }, "image/png"); });
}
/* ---------- disegno e navigazione ---------- */
var apertaPrima = "";
function disegna() {
  if (!D) { $("main").innerHTML = '<div class="dentro"><h1 class="titolo">Inverno Cup</h1><p class="nota">' + (stato === "fermo" ? "Il sito ULMi non risponde e su questo dispositivo non ci sono ancora dati salvati. Controlla la connessione e riapri l’app." : "Carico le partite…") + "</p></div>"; return; }
  var q = SQ[S.sq], R = document.documentElement.style; R.setProperty("--sq", q.c); R.setProperty("--sq2", q.d);
  var m = location.hash.slice(1).match(/^([a-z]+)(?:-(\d+))?$/) || [], nomeS = m[1] || "home", scheda = "";
  if (V[nomeS]) S.tab = nomeS; else if (F[nomeS]) scheda = F[nomeS](+m[2]);
  $("nav").innerHTML = '<span class="marchio">Inverno Cup 2026</span>' + [["home", "Home"], ["partite", "Partite"], ["classifica", "Classifica"], ["giocatori", "Giocatori"]].map(function (x) { return '<a href="#' + x[0] + '"' + (x[0] === S.tab ? ' aria-current="page"' : "") + '><svg viewBox="0 0 24 24" aria-hidden="true">' + IC[x[0]] + "</svg>" + x[1] + "</a>"; }).join("");
  $("main").innerHTML = V[S.tab]();
  document.title = (S.tab === "home" ? "" : mai(S.tab) + ", ") + "Inverno Cup 2026";
  document.querySelector("meta[name=theme-color]").content = S.tab === "home" ? S.tinta || q.c : getComputedStyle(document.body).backgroundColor;
  var w = new Date(D.when), quando = (chiave(w) === chiave(adesso()) ? "oggi" : "il " + w.getDate() + " " + MM[w.getMonth()]) + " alle " + due(w.getHours()) + ":" + due(w.getMinutes());
  $("foot").innerHTML = '<div class="dentro">' + (stato === "fermo" ? '<p class="vecchi">Il sito ULMi non risponde: questi sono i dati letti ' + quando + ".</p>" : "<p>Dati letti " + quando + "</p>") + '<p>Risultati, marcatori e stemmi dal <a href="https://ulmilano.it/ulmi-winter-cup/" target="_blank" rel="noopener">sito ULMi</a>. App non ufficiale.</p><p>Versione ' + VERSIONE + "</p></div>";
  var s = $("sheet"), k = scheda ? location.hash : "";
  if (scheda) {
    var y = k === apertaPrima ? s.scrollTop : 0; $("sheetBody").innerHTML = scheda;
    if (!s.open) s.showModal(); s.scrollTop = y; document.documentElement.classList.add("fermo");
  } else if (s.open) { s.close(); document.documentElement.classList.remove("fermo"); }
  apertaPrima = k;
}
function prof() { return history.state && history.state.d || 0; }
var scrolli = {};
function vai(h) {
  var n = h.slice(1).split("-")[0], tab = !!V[n], prima = S.tab;
  if (h === location.hash) { if (tab) scrollTo(0, 0); return; }
  if (tab) scrolli[prima] = scrollY;
  history.pushState({ d: tab ? 0 : prof() + 1 }, "", h); disegna();
  if (tab) scrollTo(0, 0);
}
function chiudi() { var d = prof(); if (d) history.go(-d); else { history.replaceState({ d: 0 }, "", "#" + S.tab); disegna(); } }
addEventListener("popstate", disegna);
addEventListener("hashchange", disegna);
document.addEventListener("click", function (ev) {
  var a = ev.target.closest("a[href^='#']"); if (a) { ev.preventDefault(); vai(a.getAttribute("href")); return; }
  if (ev.target === $("sheet")) { chiudi(); return; }
  var b = ev.target.closest("button"); if (!b) return; var x = b.dataset;
  if (x.vai) vai(x.vai);
  else if (x.fai === "chiudi") chiudi();
  else if (x.fai === "aggiorna") aggiorna();
  else if (x.fai === "condividi") condividi(+x.id);
  else if (x.sq) { S.sq = +x.sq; scrivi("sq", S.sq); S.tab = "home"; var d = prof(); history.replaceState({ d: 0 }, "", "#home"); disegna(); scrollTo(0, 0); }
  else if (x.vista) { S.vista = x.vista; disegna(); }
  else if (x.g) cambiaG(+x.g);
  else if (x.larga) { S.larga = x.larga === "1"; scrivi("larga", S.larga); disegna(); }
  else if (x.gioc) { S.gioc = x.gioc; disegna(); }
});
document.addEventListener("change", function (ev) { if (ev.target.id === "fp") { S.filtroP = +ev.target.value; disegna(); } if (ev.target.id === "fg") { S.filtro = +ev.target.value; disegna(); } });
$("sheet").addEventListener("cancel", function (ev) { ev.preventDefault(); chiudi(); });
/* giornate: tocco sul numero, frecce della tastiera o dito di lato */
function cambiaG(g) {
  var n = document.querySelectorAll(".gg button").length; if (g < 1 || g > n || g === S.g) return; var avanti = g > S.g; S.g = g;
  document.querySelectorAll(".gg button").forEach(function (b) { b.setAttribute("aria-pressed", +b.dataset.g === g); });
  var G = $("giornata"); G.innerHTML = giornata(); G.className = N.moto ? (avanti ? "dadx" : "dasx") : "";
}
var tx = 0, ty = 0, tocca = false;
document.addEventListener("touchstart", function (e) { tocca = e.touches.length === 1 && !!$("giornata") && !$("sheet").open && !!e.target.closest("main"); if (tocca) { tx = e.touches[0].clientX; ty = e.touches[0].clientY; } }, { passive: true });
document.addEventListener("touchend", function (e) { if (!tocca) return; tocca = false; var dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty; if (tx > 24 && Math.abs(dx) > 55 && Math.abs(dx) > 2 * Math.abs(dy)) cambiaG(S.g + (dx < 0 ? 1 : -1)); }, { passive: true });
addEventListener("keydown", function (e) { if ($("giornata") && !$("sheet").open && !/SELECT|INPUT/.test(e.target.tagName)) { if (e.key === "ArrowRight") cambiaG(S.g + 1); if (e.key === "ArrowLeft") cambiaG(S.g - 1); } });
var largoPrima = innerWidth >= 860; addEventListener("resize", function () { var l = innerWidth >= 860; if (l !== largoPrima) { largoPrima = l; disegna(); } });

/* ---------- tirare giu' per aggiornare ---------- */
/* Solo nell'app sulla schermata Home: nel browser questo gesto c'e' gia' e ricarica la pagina. */
(function () {
  if (!(navigator.standalone || window.matchMedia && matchMedia("(display-mode: standalone)").matches)) return;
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
