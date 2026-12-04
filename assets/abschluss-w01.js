/* Abschluss-Parcours Workshop 01: Stationen. Siehe Hub-Repo, Feedback/Parcours-Bauanleitung.md */
(function () {
  "use strict";
  var WSP = window.WSP; if (!WSP) { return; }
  var h = WSP.h;

  /* =====================================================================
     Station A „Mach es signifikant“ (Kapitel 2)
     Gedankenexperiment wie in Kapitel 2: Zeitgewinn fest 12 Sekunden (0,2 min),
     Streuung der Fahrten 3 Minuten, zwei Gruppen mit je n Fahrten (20 bis 5.000).
     t-Test wie in der App: SE = SD * Wurzel(2 / n), df = 2n - 2, zweiseitig.
     Nachgerechnet mit scipy: n = 1.720 p = 0.051, n = 1.740 p = 0.049,
     Intervall (halbe Breite) n = 20: 115 s, n = 5.000: 7,1 s.
     „signifikant“ ist hier Lehrgegenstand: Die Station führt vor, wie das Etikett kippt.
     ===================================================================== */
  WSP.station("w01-a", function (ctx) {
    var DIFF = 0.2, SD = 3, N_MIN = 20, N_MAX = 5000, A0 = -130, A1 = 150;
    var n = 100, beruehrt = false, sig = null, stoppZeig = null, tippTimer = 0;

    function rechne(nn) {
      var se = SD * Math.sqrt(2 / nn), df = 2 * nn - 2;
      return { p: h.stat.pZweiseitigT(DIFF / se, df), halb: h.stat.tInv(0.975, df) * se * 60 };
    }
    function pText(p) { return p < 0.001 ? "p < 0.001" : "p = " + p.toFixed(3); }

    /* ----- Aufbau: links die Zeitung, rechts die Messung, unten der Regler ----- */
    var wurzel = h.el("div", "w1-a");
    var blatt = h.el("div", "w1-a__blatt");
    blatt.innerHTML =
      '<div class="w1-a__kopf"><span class="w1-a__name">Bahn-Kurier</span><span class="w1-a__rubrik">Vorführung</span></div>' +
      '<div class="w1-a__zeile" aria-hidden="true"><span class="w1-a__titel"></span><span class="w1-a__strich"></span></div>' +
      '<p class="w1-a__unter"></p>' +
      '<div class="w1-a__fuss"><span class="w1-a__stempel"></span><span class="w1-a__p"></span></div>' +
      '<div class="w1-a__spalten" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></div>';
    var messung = h.el("div", "w1-a__messung wsp-tafel");
    var bild = h.el("div", "w1-a__bild");
    messung.appendChild(bild);
    var unten = h.el("div", "w1-a__unten");
    var titel = blatt.querySelector(".w1-a__titel"), unter = blatt.querySelector(".w1-a__unter");
    var stempel = blatt.querySelector(".w1-a__stempel"), pFeld = blatt.querySelector(".w1-a__p");

    function rein(html, ersatz) { var d = h.el("div", null, html || ""); return d.textContent.replace(/\s+/g, " ").trim() || ersatz; }
    var T = {
      nein: rein(ctx.text("schlagzeile-nein"), "Kein Effekt nachweisbar"),
      ja: rein(ctx.text("schlagzeile-ja"), "SmartRail wirkt!"),
      unterNein: ctx.text("unterzeile-nein"),
      unterJa: ctx.text("unterzeile-ja")
    };

    var reg = h.regler({
      name: "Fahrten je Gruppe", min: N_MIN, max: N_MAX, schritt: 20, wert: n, log: true,
      format: function (v) { return h.zahl(v, 0); },
      aendern: function (v) {
        if (stoppZeig) { stoppZeig(); stoppZeig = null; }
        if (!beruehrt) { beruehrt = true; wurzel.classList.add("ist-beruehrt"); }
        n = v; zeige(false);
      }
    });
    reg.classList.add("w1-a__regler");
    unten.appendChild(reg);
    unten.appendChild(h.el("div", "w1-a__enden", "<span>20</span><span>mehr Fahrten, derselbe Zug</span><span>5.000</span>"));

    wurzel.appendChild(blatt); wurzel.appendChild(messung); wurzel.appendChild(unten);
    ctx.buehne.appendChild(wurzel);

    /* ----- Schlagzeile schreibt sich um: erst löschen, dann neu tippen ----- */
    var steht = "";
    function schreibe(ziel) {
      clearInterval(tippTimer);
      if (h.ruhig()) { steht = ziel; titel.textContent = steht; return; }
      blatt.classList.add("ist-schreibt");
      tippTimer = setInterval(function () {
        if (ziel.indexOf(steht) !== 0) { steht = steht.slice(0, -1); }
        else if (steht.length < ziel.length) { steht = ziel.slice(0, steht.length + 1); }
        titel.textContent = steht;
        if (steht === ziel) { clearInterval(tippTimer); blatt.classList.remove("ist-schreibt"); }
      }, 24);
    }

    /* ----- Grafik: Achse in Sekunden, Maßband (fest), Intervall (wird schmaler) ----- */
    var e = null, X = null;
    var fl = h.flaeche(bild, function (svg, b, hh) {
      while (svg.firstChild) { svg.removeChild(svg.firstChild); }
      var eng = b < 440;
      X = h.skala(A0, A1, 14, b - 14);
      var yA = hh - 44, yB = Math.round(hh * 0.30), yI = Math.round(hh * 0.60);
      e = { yI: yI };
      var t = h.sv("text", { "class": "w1-a__gtitel", x: 14, y: 20 }, svg);
      t.textContent = "Zeitgewinn durch SmartRail";
      h.achse(h.sv("g", null, svg), { skala: X, y: yA, von: -120, bis: 120, schritt: eng ? 40 : 20, klein: true, titel: "Sekunden je Fahrt",
        format: function (w) { return h.zahl(w, 0); } });
      /* Null: kein Unterschied */
      h.sv("path", { "class": "w1-a__null", d: "M" + X(0).toFixed(1) + " 34V" + yA }, svg);
      var tn = h.sv("text", { "class": "w1-a__nulltext", x: X(0) - 6, y: 46, "text-anchor": "end" }, svg);
      tn.textContent = "kein Unterschied";
      /* Maßband: 0 bis 12 Sekunden, bleibt stehen */
      var g = h.sv("g", { "class": "w1-a__band" }, svg);
      h.sv("rect", { x: X(0).toFixed(1), y: yB - 8, width: (X(12) - X(0)).toFixed(1), height: 16, rx: 3 }, g);
      h.sv("path", { d: "M" + X(4).toFixed(1) + " " + (yB - 8) + "v6M" + X(8).toFixed(1) + " " + (yB - 8) + "v6" }, g);
      /* schmal (Handy): Beschriftung links vom Band, sonst rechts */
      var bx = eng ? X(0) - 8 : X(12) + 10, ba = eng ? "end" : "start";
      var tb = h.sv("text", { "class": "w1-a__bandtext", x: bx.toFixed(1), y: yB - 2, "text-anchor": ba }, svg);
      tb.textContent = eng ? "12 Sekunden" : "gemessen: 12 Sekunden";
      var tb2 = h.sv("text", { "class": "w1-a__bandtext w1-a__bandtext--leise", x: bx.toFixed(1), y: yB + 14, "text-anchor": ba }, svg);
      tb2.textContent = eng ? "bleibt immer gleich" : "bleibt, egal wie viele Fahrten";
      /* Intervall */
      e.balken = h.sv("path", { "class": "w1-a__ki" }, svg);
      e.kappen = h.sv("path", { "class": "w1-a__ki w1-a__ki--kappe" }, svg);
      h.sv("circle", { "class": "w1-a__punkt", cx: X(12).toFixed(1), cy: yI, r: 6 }, svg);
      e.text = h.sv("text", { "class": "w1-a__kitext", x: X(12).toFixed(1), y: yI + 30, "text-anchor": "middle" }, svg);
      /* rechts neben der Null-Linie, damit sie die Beschriftung nicht kreuzt */
      e.name = h.sv("text", { "class": "w1-a__kiname", x: (X(0) + 8).toFixed(1), y: yI - 16, "text-anchor": "start" }, svg);
      e.name.textContent = "95-%-Konfidenzintervall";
      malen();
    });

    function malen() {
      if (!e || !X) { return; }
      var r = rechne(n), a = X(12 - r.halb), b = X(12 + r.halb), y = e.yI;
      e.balken.setAttribute("d", "M" + a.toFixed(1) + " " + y + "H" + b.toFixed(1));
      e.kappen.setAttribute("d", "M" + a.toFixed(1) + " " + (y - 9) + "v18M" + b.toFixed(1) + " " + (y - 9) + "v18");
      e.text.textContent = h.zahl(12 - r.halb, 0) + " bis " + h.zahl(12 + r.halb, 0) + " s";
    }
    function zeige(erstes) {
      var r = rechne(n), s = r.p < 0.05;
      malen();
      pFeld.textContent = pText(r.p);
      if (s === sig) { return; }
      sig = s;
      blatt.classList.toggle("ist-sig", s);
      stempel.textContent = s ? "signifikant" : "nicht signifikant";
      unter.innerHTML = s ? T.unterJa : T.unterNein;
      if (erstes) { steht = s ? T.ja : T.nein; titel.textContent = steht; return; }
      schreibe(s ? T.ja : T.nein);
      ctx.ansagen("Schlagzeile: " + (s ? T.ja : T.nein) + " " + pText(r.p) + " bei " + h.zahl(n, 0) + " Fahrten je Gruppe. Der Zeitgewinn bleibt 12 Sekunden.");
      if (s && beruehrt) { ctx.erreicht(); }
    }
    zeige(true);

    function zeig() {
      if (stoppZeig) { stoppZeig(); }
      beruehrt = true; wurzel.classList.add("ist-beruehrt");
      var von = Math.log(n < 1000 ? n : 100), nach = Math.log(2600);
      stoppZeig = h.animiere(2200, function (t) { return t; }, function (t) {
        var v = Math.exp(von + (nach - von) * t);
        n = Math.max(N_MIN, Math.round(v / 20) * 20);
        reg.setze(n); zeige(false);
      }, function () { stoppZeig = null; ctx.erreicht(); });
    }

    return {
      zeig: zeig,
      zeigen: function () { if (fl && fl.neu) { fl.neu(); } },
      verlassen: function () {
        if (stoppZeig) { stoppZeig(); stoppZeig = null; }
        clearInterval(tippTimer); steht = sig ? T.ja : T.nein; titel.textContent = steht; blatt.classList.remove("ist-schreibt");
      }
    };
  });
})();

/* Abschluss-Parcours Workshop 01, Teil b: Stationen B, C, D und F.
   Siehe Hub-Repo, Feedback/Parcours-Bauanleitung.md. Alle Sätze stehen in abschluss.qmd. */
(function () {
  "use strict";
  var WSP = window.WSP; if (!WSP) { return; }
  var h = WSP.h;

  /* ---------- kleine Helfer dieser Datei ---------- */
  function de(x, n) {
    var s = Math.abs(x).toFixed(n == null ? 1 : n).split(".");
    s[0] = s[0].replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    return (x < 0 && Number(Math.abs(x).toFixed(n == null ? 1 : n)) !== 0 ? "\u2212" : "") + s.join(",");
  }
  function kurz(html) { return String(html || "").replace(/<\/?p[^>]*>/g, "").replace(/^\s+|\s+$/g, ""); }
  function klemme(x, a, b) { return x < a ? a : (x > b ? b : x); }
  function runde(x, schritt) { return Math.round(x / schritt) * schritt; }
  function leere(k) { while (k.firstChild) { k.removeChild(k.firstChild); } }
  function attr(e, o) { for (var k in o) { if (o.hasOwnProperty(k)) { e.setAttribute(k, o[k]); } } return e; }
  function npdf(x, m, s) { var z = (x - m) / s; return Math.exp(-0.5 * z * z) / (s * 2.5066282746310002); }
  function weich(t) { return 1 - Math.pow(1 - t, 3); }
  function ruhig() { return !!(h.ruhig && h.ruhig()); }
  /* Zeitverlauf dieser Datei: schritt(t) mit t von 0 bis 1, danach fertig(). Liefert eine Stopp-Funktion.
     Bei ruhiger Bewegung sofort am Ziel. */
  function laufe(dauer, kurve, schritt, fertig) {
    var aus = false, t0 = null;
    if (ruhig() || dauer <= 1) { schritt(1); if (fertig) { fertig(); } return function () {}; }
    function bild(jetzt) {
      if (aus) { return; }
      if (t0 === null) { t0 = jetzt; }
      var q = klemme((jetzt - t0) / dauer, 0, 1);
      schritt(kurve ? kurve(q) : q);
      if (q < 1) { window.requestAnimationFrame(bild); } else if (fertig) { fertig(); }
    }
    window.requestAnimationFrame(bild);
    return function () { aus = true; };
  }
  function spaeter(ms, fn) { return window.setTimeout(fn, ruhig() ? Math.min(ms, 40) : ms); }
  /* Wert, der seinem Ziel nachfedert (für die Durchschnittsmarke) */
  function nachlauf(start, schritt) {
    var v = start, ziel = start, an = false;
    function bild() {
      if (!an) { return; }
      v += (ziel - v) * 0.16;
      if (Math.abs(ziel - v) < 0.002) { v = ziel; an = false; }
      schritt(v);
      if (an) { window.requestAnimationFrame(bild); }
    }
    return {
      ziel: function (x) { ziel = x; if (ruhig()) { v = x; an = false; schritt(v); } else if (!an) { an = true; window.requestAnimationFrame(bild); } },
      setze: function (x) { v = ziel = x; an = false; schritt(v); }
    };
  }
  /* Griff in einer SVG: unsichtbare große Trefferfläche, sichtbarer Kreis, Doppelpfeil */
  function svgGriff(eltern, klasse, senkrecht) {
    var g = h.sv("g", { "class": "w1-griff " + (klasse || "") }, eltern);
    h.sv("circle", { "class": "w1-griff__flaeche", r: 22 }, g);
    h.sv("circle", { "class": "w1-griff__puls", r: 13 }, g);
    h.sv("circle", { "class": "wsp-griff w1-griff__kreis", r: 13 }, g);
    h.sv("path", { "class": "w1-griff__pfeil", d: senkrecht ? "M0 -7l-4 4M0 -7l4 4M0 7l-4 -4M0 7l4 -4" : "M-7 0l4 -4M-7 0l4 4M7 0l-4 -4M7 0l-4 4" }, g);
    return g;
  }
  function setze(g, x, y) { g.setAttribute("transform", "translate(" + x.toFixed(1) + "," + y.toFixed(1) + ")"); }

  /* =====================================================================
     Station B: Gleiche Zahl, zwei Welten (Kapitel 3 und 4)
     Zwei Hügel: ohne SmartRail fest bei 12,5 Minuten, mit SmartRail verschiebbar.
     Ein Griff ändert die Streuung beider Hügel. d = Unterschied ÷ Streuung.
     ===================================================================== */
  WSP.station("w01-b", function (ctx) {
    var M0 = 12.5, X0 = -10, X1 = 35, SD_MIN = 2, SD_MAX = 8, U_MAX = 6, PMAX = npdf(0, 0, SD_MIN);
    var z = { u: 2, sd: 4 };              /* Unterschied und Streuung in Minuten */
    var fest = { schmal: null, breit: null };
    var beruehrt = false, zuletztFest = null, warte = null, stoppZeig = null, B = 600;
    var X = function () { return 0; }, Y = function () { return 0; }, yBasis = 0, pxMin = 1;

    var wurzel = h.el("div", "w1-b");
    var links = h.el("div", "w1-b__links");
    var hinweis = h.el("p", "w1-b__hinweis");
    var bild = h.el("div", "w1-b__bild");
    links.appendChild(hinweis); links.appendChild(bild);
    var seite = h.el("div", "w1-b__seite wsp-tafel");
    seite.innerHTML =
      '<div class="w1-b__d"><span class="w1-b__dname">Cohens d</span><span class="w1-b__dwert"></span><span class="w1-b__formel"></span><span class="w1-b__naehe" aria-hidden="true"></span></div>' +
      '<div class="w1-b__zeile w1-b__zeile--u"><span class="w1-b__zname">Unterschied</span><span class="w1-b__zwert"></span><span class="w1-b__spur"><i></i></span></div>' +
      '<div class="w1-b__zeile w1-b__zeile--s"><span class="w1-b__zname">Streuung</span><span class="w1-b__zwert"></span><span class="w1-b__spur"><i></i></span></div>' +
      '<div class="w1-b__welten">' +
      '<div class="w1-b__welt" data-welt="schmal"><div class="w1-b__mini"></div><div class="w1-b__wtext"></div></div>' +
      '<div class="w1-b__welt" data-welt="breit"><div class="w1-b__mini"></div><div class="w1-b__wtext"></div></div>' +
      '</div>';
    wurzel.appendChild(links); wurzel.appendChild(seite);
    ctx.buehne.appendChild(wurzel);
    var dWert = seite.querySelector(".w1-b__dwert"), dFeld = seite.querySelector(".w1-b__d"), dFormel = seite.querySelector(".w1-b__formel");
    var dNaehe = seite.querySelector(".w1-b__naehe");
    var FANG = 0.4;   /* Einrasten: so nah (in Minuten) zieht der Griff auf genau d = 0.50 */
    var uWert = seite.querySelector(".w1-b__zeile--u .w1-b__zwert"), uSpur = seite.querySelector(".w1-b__zeile--u i");
    var sWert = seite.querySelector(".w1-b__zeile--s .w1-b__zwert"), sSpur = seite.querySelector(".w1-b__zeile--s i");

    function dZahl() { return z.u / z.sd; }
    function trifft() { return Math.abs(dZahl() - 0.5) < 0.0005; }
    function welt() { return z.sd <= 3 ? "schmal" : (z.sd >= 6 ? "breit" : null); }

    /* ----- Grafik ----- */
    var e = {};
    function huegel(m, sd, zu) {
      var d = "", i, n = 96, x, a = Math.max(X0, m - 4 * sd), b = Math.min(X1, m + 4 * sd);
      for (i = 0; i <= n; i++) {
        x = a + (b - a) * i / n;
        d += (i ? "L" : "M") + X(x).toFixed(1) + " " + Y(npdf(x, m, sd)).toFixed(1);
      }
      return zu ? d + "L" + X(b).toFixed(1) + " " + yBasis + "L" + X(a).toFixed(1) + " " + yBasis + "Z" : d;
    }
    function baue(svg) {
      e.achse = h.sv("g", { "class": "w1-achse" }, svg);
      e.grauF = h.sv("path", { "class": "w1-b__flaeche w1-b__flaeche--ohne" }, svg);
      e.navyF = h.sv("path", { "class": "w1-b__flaeche w1-b__flaeche--mit" }, svg);
      e.grauM = h.sv("line", { "class": "w1-b__mitte w1-b__mitte--ohne" }, svg);
      e.navyM = h.sv("line", { "class": "w1-b__mitte w1-b__mitte--mit" }, svg);
      e.grauL = h.sv("path", { "class": "w1-b__linie w1-b__linie--ohne" }, svg);
      e.navyL = h.sv("path", { "class": "w1-b__linie w1-b__linie--mit" }, svg);
      e.grauT = h.sv("text", { "class": "w1-b__name w1-b__name--ohne" }, svg);
      e.grauT1 = h.sv("tspan", {}, e.grauT); e.grauT2 = h.sv("tspan", { "class": "w1-b__namezahl" }, e.grauT);
      e.navyT = h.sv("text", { "class": "w1-b__name w1-b__name--mit", "text-anchor": "end" }, svg);
      e.navyT1 = h.sv("tspan", {}, e.navyT); e.navyT2 = h.sv("tspan", { "class": "w1-b__namezahl" }, e.navyT);
      e.grauT1.textContent = "ohne SmartRail"; e.navyT1.textContent = "mit SmartRail";
      e.balU = h.sv("line", { "class": "w1-b__bal w1-b__bal--u" }, svg);
      e.balS = h.sv("line", { "class": "w1-b__bal w1-b__bal--s" }, svg);
      e.gSchieb = svgGriff(svg, "w1-b__gschieb");
      e.gBreit = svgGriff(svg, "w1-b__gbreit");

      /* Ziehen: am Hügel selbst und an seinem Griff */
      var u0 = 0;
      var schieb = {
        start: function () { halt(); u0 = z.u; wurzel.classList.add("ist-zug"); },
        zug: function (p) {
          var roh = u0 - p.dx / pxMin, ziel = z.sd / 2;
          setU(klemme(Math.abs(roh - ziel) < FANG ? ziel : runde(roh, 0.25), 0, U_MAX));
        },
        ende: function () { wurzel.classList.remove("ist-zug"); }
      };
      h.ziehen(e.navyF, schieb); h.ziehen(e.gSchieb, schieb);
      var s0 = 0;
      h.ziehen(e.gBreit, {
        start: function () { halt(); s0 = z.sd; wurzel.classList.add("ist-zug"); },
        zug: function (p) {
          var roh = s0 + p.dx / pxMin, ziel = 2 * z.u;
          setSd(klemme(ziel >= SD_MIN && ziel <= SD_MAX && Math.abs(roh - ziel) < FANG ? ziel : runde(roh, 0.5), SD_MIN, SD_MAX));
        },
        ende: function () { wurzel.classList.remove("ist-zug"); }
      });
      h.griff(e.gSchieb, {
        name: "Mittlere Verspätung mit SmartRail", min: M0 - U_MAX, max: M0, schritt: 0.25, grob: 1,
        wert: function () { return M0 - z.u; },
        setzen: function (v) { halt(); setU(klemme(runde(M0 - v, 0.25), 0, U_MAX)); },
        text: function (v) { return de(v, 2) + " Minuten, Unterschied " + de(M0 - v, 2) + " Minuten, d = " + dZahl().toFixed(2); }
      });
      h.griff(e.gBreit, {
        name: "Streuung beider Hügel", min: SD_MIN, max: SD_MAX, schritt: 0.5, grob: 2,
        wert: function () { return z.sd; },
        setzen: function (v) { halt(); setSd(klemme(runde(v, 0.5), SD_MIN, SD_MAX)); },
        text: function (v) { return de(v, 1) + " Minuten, d = " + dZahl().toFixed(2); }
      });
    }
    function achse() {
      leere(e.achse);
      var yA = yBasis + 30, v, eng = B < 430;
      h.sv("line", { x1: X(X0), x2: X(X1), y1: yA, y2: yA, "class": "w1-achse__linie" }, e.achse);
      h.sv("line", { x1: X(X0), x2: X(X1), y1: yBasis, y2: yBasis, "class": "w1-achse__boden" }, e.achse);
      for (v = -10; v <= 35; v += 5) {
        h.sv("line", { x1: X(v), x2: X(v), y1: yA, y2: yA + 5, "class": "w1-achse__strich" }, e.achse);
        if (!eng || v % 10 === 0) {
          h.sv("text", { x: X(v), y: yA + 19, "text-anchor": "middle", "class": "w1-achse__zahl" }, e.achse).textContent = de(v, 0);
        }
      }
      h.sv("text", { x: (X(X0) + X(X1)) / 2, y: yA + 37, "text-anchor": "middle", "class": "w1-achse__titel" }, e.achse).textContent = "Verspätung (Minuten)";
    }
    function male() {
      if (!e.grauF) { return; }
      var mN = M0 - z.u, yTop = 44;
      e.grauF.setAttribute("d", huegel(M0, z.sd, true)); e.grauL.setAttribute("d", huegel(M0, z.sd, false));
      e.navyF.setAttribute("d", huegel(mN, z.sd, true)); e.navyL.setAttribute("d", huegel(mN, z.sd, false));
      attr(e.grauM, { x1: X(M0), x2: X(M0), y1: yTop, y2: yBasis });
      attr(e.navyM, { x1: X(mN), x2: X(mN), y1: yTop, y2: yBasis });
      attr(e.grauT1, { x: X(M0) + 7, y: 20 }); attr(e.grauT2, { x: X(M0) + 7, y: 37 });
      attr(e.navyT1, { x: X(mN) - 7, y: 20 }); attr(e.navyT2, { x: X(mN) - 7, y: 37 });
      e.grauT2.textContent = de(M0, 2) + " min"; e.navyT2.textContent = de(mN, 2) + " min";
      attr(e.balU, { x1: X(mN), x2: X(M0), y1: yBasis + 9, y2: yBasis + 9 });
      attr(e.balS, { x1: X(mN), x2: X(mN + z.sd), y1: yBasis + 19, y2: yBasis + 19 });
      e.balU.style.opacity = z.u > 0.01 ? 1 : 0;
      setze(e.gSchieb, X(mN), Y(npdf(0, 0, z.sd)));
      setze(e.gBreit, X(M0 + z.sd), Y(npdf(z.sd, 0, z.sd)));
      /* Tafel */
      dWert.textContent = dZahl().toFixed(2);
      dFormel.textContent = de(z.u, 2) + " min ÷ " + de(z.sd, 1) + " min";
      dFeld.classList.toggle("ist-ziel", trifft());
      /* Nähe zu 0.50, ohne Wertung: wohin es noch geht */
      var ab = dZahl() - 0.5, nah = trifft() ? "genau 0.50" : (Math.abs(ab) <= 0.15 ? (ab < 0 ? "fast: etwas weiter auseinander" : "fast: etwas enger zusammen") : "Ziel: d = 0.50");
      if (dNaehe.textContent !== nah) { dNaehe.textContent = nah; }
      uWert.textContent = de(z.u, 2) + " min"; sWert.textContent = de(z.sd, 1) + " min";
      uSpur.style.transform = "scaleX(" + (z.u / SD_MAX).toFixed(4) + ")";
      sSpur.style.transform = "scaleX(" + (z.sd / SD_MAX).toFixed(4) + ")";
      if (e.gSchieb.wspGriff) { e.gSchieb.wspGriff.neu(); }
      if (e.gBreit.wspGriff) { e.gBreit.wspGriff.neu(); }
    }
    function sag() {
      var w = welt(), name;
      if (fest.schmal && fest.breit) { name = "beide"; }
      else if (!beruehrt) { name = "start"; }
      else if (w && fest[w]) { name = "fest-" + w; }
      else if (zuletztFest && trifft() && !w) { name = "fest-" + zuletztFest; }
      else if (w) { name = w; }
      else { name = "mitte"; }
      if (hinweis.getAttribute("data-name") !== name) {
        hinweis.setAttribute("data-name", name);
        hinweis.innerHTML = kurz(ctx.text(name));
      }
    }
    function pruefe() {
      if (warte) { clearTimeout(warte); warte = null; }
      var w = welt();
      if (w && trifft() && !(fest[w] && fest[w].u === z.u && fest[w].sd === z.sd)) {
        warte = setTimeout(function () { warte = null; if (ctx.aktiv()) { halteFest(w); } }, ruhig() ? 150 : 600);
      }
    }
    function neu() { beruehrt = true; wurzel.classList.add("ist-beruehrt"); male(); sag(); pruefe(); }
    function setU(v) { if (v !== z.u) { z.u = v; neu(); } }
    function setSd(v) { if (v !== z.sd) { z.sd = v; neu(); } }

    /* ----- die zwei Welten in der Tafel ----- */
    function miniBild(w, st) {
      var k = seite.querySelector('[data-welt="' + w + '"]'), mini = k.querySelector(".w1-b__mini"), t = k.querySelector(".w1-b__wtext");
      leere(mini);
      if (!st) {
        k.classList.remove("ist-fest");
        t.innerHTML = kurz(ctx.text("leer-" + w));
        return;
      }
      var s = h.sv("svg", { viewBox: "0 0 120 62", "aria-hidden": "true" }, mini), xx = function (v) { return (v - X0) / (X1 - X0) * 120; },
        yy = function (p) { return 56 - p / PMAX * 52; };
      function pf(m) {
        var d = "", i, x;
        for (i = 0; i <= 60; i++) { x = X0 + (X1 - X0) * i / 60; d += (i ? "L" : "M") + xx(x).toFixed(1) + " " + yy(npdf(x, m, st.sd)).toFixed(1); }
        return d;
      }
      h.sv("path", { d: pf(M0) + "L120 56L0 56Z", "class": "w1-b__flaeche--ohne" }, s);
      h.sv("path", { d: pf(M0 - st.u) + "L120 56L0 56Z", "class": "w1-b__flaeche--mit" }, s);
      h.sv("path", { d: pf(M0), "class": "w1-b__linie w1-b__linie--ohne" }, s);
      h.sv("path", { d: pf(M0 - st.u), "class": "w1-b__linie w1-b__linie--mit" }, s);
      h.sv("line", { x1: xx(M0 - st.u), x2: xx(M0), y1: 59.5, y2: 59.5, "class": "w1-b__bal w1-b__bal--u" }, s);
      t.innerHTML = '<span class="w1-b__wd">d\u00a0=\u00a00.50</span><span class="w1-b__wmin">' + de(st.u, 2) + "\u00a0min</span>";
      k.classList.remove("ist-fest"); void k.offsetWidth; k.classList.add("ist-fest");
    }
    function halteFest(w) {
      fest[w] = { u: z.u, sd: z.sd }; zuletztFest = w;
      miniBild(w, fest[w]);
      ctx.ansagen("Festgehalten: " + (w === "schmal" ? "schmale" : "breite") + " Hügel, d = 0.50, Unterschied " + de(z.u, 2) + " Minuten.");
      sag();
      if (fest.schmal && fest.breit) {
        ctx.erreicht(kurz(ctx.text("einsicht-zahlen")).replace("{a}", de(fest.schmal.u, 2)).replace("{b}", de(fest.breit.u, 2)));
      }
    }

    var zeigLauf = 0;
    function halt() { zeigLauf++; if (stoppZeig) { stoppZeig(); stoppZeig = null; } }
    function fahre(u1, sd1, dann) {
      var u0 = z.u, s0 = z.sd, lauf = zeigLauf;
      stoppZeig = laufe(900, weich, function (t) {
        if (lauf !== zeigLauf) { return; }
        z.u = u0 + (u1 - u0) * t; z.sd = s0 + (sd1 - s0) * t; male();
      }, function () {
        if (lauf !== zeigLauf) { return; }
        z.u = u1; z.sd = sd1; male(); stoppZeig = null; if (dann) { dann(); }
      });
    }

    var fl = h.flaeche(bild, function (svg, b, hoehe) {
      if (!e.grauF) { baue(svg); }
      if (b < 120 || hoehe < 120) { return; }   /* versteckt oder noch ohne Größe */
      B = b;
      var rand = b < 430 ? 14 : 16;
      yBasis = Math.round(hoehe - 72);
      pxMin = (b - 2 * rand) / (X1 - X0);
      X = function (v) { return rand + (v - X0) * pxMin; };
      Y = function (p) { return yBasis - p / PMAX * (yBasis - 62); };
      achse(); male();
    });
    miniBild("schmal", null); miniBild("breit", null);
    male(); sag();

    return {
      zeig: function () {
        halt(); if (warte) { clearTimeout(warte); warte = null; }
        beruehrt = true; wurzel.classList.add("ist-beruehrt");
        var lauf = zeigLauf;
        fahre(1, 2, function () {
          halteFest("schmal");
          spaeter(700, function () {
            if (lauf !== zeigLauf || !ctx.aktiv()) { return; }
            fahre(3, 6, function () { halteFest("breit"); });
          });
        });
      },
      verlassen: function () { halt(); if (warte) { clearTimeout(warte); warte = null; } },
      zeigen: function () { if (fl && fl.neu) { fl.neu(); } },
      bild: function () {
        var s = h.sv("svg", { viewBox: "0 0 120 80" });
        function pf(m, sd, y0, k) {
          var d = "", i, x;
          for (i = 0; i <= 50; i++) { x = i / 50 * 120; d += (i ? "L" : "M") + x.toFixed(1) + " " + (y0 - k * Math.exp(-0.5 * Math.pow((x - m) / sd, 2))).toFixed(1); }
          return d;
        }
        h.sv("path", { d: pf(34, 5, 36, 30), "class": "w1-b__linie w1-b__linie--ohne" }, s);
        h.sv("path", { d: pf(26, 5, 36, 30), "class": "w1-b__linie w1-b__linie--mit" }, s);
        h.sv("path", { d: pf(88, 16, 74, 14), "class": "w1-b__linie w1-b__linie--ohne" }, s);
        h.sv("path", { d: pf(64, 16, 74, 14), "class": "w1-b__linie w1-b__linie--mit" }, s);
        return s;
      }
    };
  });

  /* =====================================================================
     Station D: Die Schublade (Kapitel 6)
     Die 40 Studien der App aus Kapitel 6 (Seed 42): gemessener Zeitgewinn, Standardfehler,
     signifikant ja/nein (Zeitgewinn ÷ Standardfehler > 1.96). Mit numpy aus der App-Logik
     gerechnet und hier fest abgelegt. Durchschnitt aller 40: 1,93; der 23 signifikanten: 2,53.
     ===================================================================== */
  var STUDIEN = [[1.987, 0.999, 1], [-0.032, 1.921, 0], [3.292, 1.571, 1], [0.342, 1.358, 0], [2.136, 0.65, 1], [0.727, 0.65, 0], [1.345, 0.493, 1], [2.352, 1.786, 0], [3.006, 1.362, 1], [2.263, 1.533, 0], [1.95, 0.433, 1], [1.412, 1.952, 0], [-0.561, 1.732, 0], [1.468, 0.74, 1], [1.682, 0.691, 1], [2.733, 0.693, 1], [2.305, 0.887, 1], [-0.185, 1.24, 0], [2.354, 1.091, 1], [1.667, 0.866, 0], [1.067, 1.379, 0], [2.381, 0.623, 1], [2.894, 0.867, 1], [2.918, 0.986, 1], [1.052, 1.13, 0], [1.488, 1.656, 0], [2.238, 0.719, 1], [3.193, 1.223, 1], [1.354, 1.348, 0], [1.912, 0.474, 1], [0.482, 1.372, 0], [1.195, 0.673, 0], [2.41, 0.504, 1], [4.602, 1.918, 1], [1.86, 1.945, 0], [3.699, 1.693, 1], [2.321, 0.887, 1], [1.641, 0.556, 1], [2.54, 1.495, 0], [3.698, 1.104, 1]];

  WSP.station("w01-d", function (ctx) {
    var WAHR = 2, A0 = -1, A1 = 5, N = STUDIEN.length;
    var pkt = [], i;
    for (i = 0; i < N; i++) { pkt.push({ v: STUDIEN[i][0], sig: !!STUDIEN[i][2], p: 0, von: 0, hx: 0, hy: 0, sx: 0, sy: 0, el: null }); }
    pkt.sort(function (a, b) { return a.v - b.v; });
    var nicht = pkt.filter(function (q) { return !q.sig; });
    var summeAlle = 0; pkt.forEach(function (q) { summeAlle += q.v; });
    var MITTEL_ALLE = summeAlle / N;
    var filter = false, offen = false, laeuft = false, lauf = 0, stopp = null, beruehrt = false, dannAuf = false;
    var X = function () { return 0; }, yA = 0, yS = 0, SH = 64, r = 7, B = 600, Hh = 300, gezeigt = MITTEL_ALLE;

    var wurzel = h.el("div", "w1-d");
    var bild = h.el("div", "w1-d__bild");
    var seite = h.el("div", "w1-d__seite wsp-tafel");
    seite.innerHTML =
      '<button type="button" class="w1-schalter" role="switch" aria-checked="false"><span class="w1-schalter__bahn"><span class="w1-schalter__knauf"></span></span><span class="w1-schalter__name">Nur Signifikantes wird gedruckt</span></button>' +
      '<div class="w1-d__zahlen">' +
      '<span class="w1-d__zn">Gedruckt</span><span class="w1-d__zw" data-z="n"></span>' +
      '<span class="w1-d__zn w1-d__zn--d">Durchschnitt gedruckt</span><span class="w1-d__zw w1-d__zw--d" data-z="m"></span>' +
      '<span class="w1-d__zn">Wahrer Effekt</span><span class="w1-d__zw">2,00\u00a0min</span>' +
      '<span class="w1-d__zn">Abweichung</span><span class="w1-d__zw" data-z="a"></span>' +
      '</div>' +
      '<p class="w1-d__status"></p>' +
      '<div class="w1-d__legende"><span><i class="w1-d__lp w1-d__lp--sig"></i>signifikant</span><span><i class="w1-d__lp"></i>nicht signifikant</span></div>';
    var auf = h.knopf("Schublade aufziehen", { leise: true, klick: function () { setOffen(!offen); } });
    auf.classList.add("w1-d__auf"); auf.disabled = true;
    seite.insertBefore(auf, seite.querySelector(".w1-d__legende"));
    wurzel.appendChild(bild); wurzel.appendChild(seite);
    ctx.buehne.appendChild(wurzel);
    var schalter = seite.querySelector(".w1-schalter"), status = seite.querySelector(".w1-d__status");
    var zN = seite.querySelector('[data-z="n"]'), zM = seite.querySelector('[data-z="m"]'), zA = seite.querySelector('[data-z="a"]');
    schalter.addEventListener("click", function () { dannAuf = false; setFilter(!filter); });

    var e = {};
    function baue(svg) {
      var defs = h.sv("defs", {}, svg), cp = h.sv("clipPath", { id: "w1d-ausschnitt" }, defs);
      e.clip = h.sv("rect", {}, cp);
      e.achse = h.sv("g", { "class": "w1-achse" }, svg);
      e.band = h.sv("rect", { "class": "w1-d__band" }, svg);
      e.wahr = h.sv("line", { "class": "w1-d__wahr" }, svg);
      e.innen = h.sv("rect", { "class": "w1-d__innen", rx: 6 }, svg);
      e.alle = h.sv("g", { "class": "w1-d__alle" }, svg);
      e.alleL = h.sv("line", {}, e.alle);
      e.alleT = h.sv("text", {}, e.alle);
      e.geister = h.sv("g", {}, svg);
      nicht.forEach(function (q) { q.geist = h.sv("circle", { "class": "w1-d__geist" }, e.geister); });
      e.punkte = h.sv("g", {}, svg);
      pkt.forEach(function (q) { q.el = h.sv("circle", { "class": "w1-d__p" + (q.sig ? " w1-d__p--sig" : "") }, e.punkte); });
      e.frontClip = h.sv("g", { "clip-path": "url(#w1d-ausschnitt)" }, svg);
      e.front = h.sv("g", { "class": "w1-d__front", role: "button", tabindex: "0", "aria-label": "Schublade" }, e.frontClip);
      e.frontR = h.sv("rect", { "class": "w1-d__frontr", rx: 6 }, e.front);
      e.frontG = h.sv("rect", { "class": "w1-d__frontg", rx: 3.5 }, e.front);
      e.frontT = h.sv("text", { "class": "w1-d__frontt", "text-anchor": "middle" }, e.front);
      e.rand = h.sv("rect", { "class": "w1-d__rand", rx: 6 }, svg);
      e.wahrT = h.sv("text", { "class": "w1-d__wahrt", "text-anchor": "middle" }, svg);
      e.mittel = h.sv("g", { "class": "w1-d__mittel" }, svg);
      e.mittelL = h.sv("line", {}, e.mittel);
      e.mittelR = h.sv("rect", { rx: 10 }, e.mittel);
      e.mittelT = h.sv("text", { "text-anchor": "middle" }, e.mittel);
      e.wahrT.textContent = "Wahrer Effekt: 2,00";
      var frontSperre = 0;
      e.front.addEventListener("click", function () { if (Date.now() > frontSperre) { setOffen(!offen); } });
      e.front.addEventListener("keydown", function (ev) {
        if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); setOffen(!offen); }
      });
      var gezogen = false;
      h.ziehen(e.front, {
        start: function () { gezogen = false; },
        zug: function (p) {
          if (!gezogen && Math.abs(p.dy) > 10) { gezogen = true; setOffen(p.dy > 0); }
        },
        ende: function (p, ev) {
          frontSperre = Date.now() + 450;
          if (!gezogen && ev && ev.type === "pointerup") { setOffen(!offen); }
          gezogen = false;
        }
      });
    }
    /* Punkte stapeln, ohne dass sich zwei überdecken. Mit reihenMax (Schublade) weicht ein Punkt
       lieber zur Seite aus, als höher zu steigen. */
    function schwarm(liste, yUnten, feldY, feldX, reihenMax, xMin, xMax) {
      var gesetzt = [], abstand = 2 * r + 1.5, stufe = abstand * 0.9;
      function frei(x, y) {
        for (var j = 0; j < gesetzt.length; j++) {
          if (Math.pow(x - gesetzt[j].x, 2) + Math.pow(y - gesetzt[j].y, 2) < abstand * abstand - 0.01) { return false; }
        }
        return true;
      }
      liste.forEach(function (q) {
        var x0 = X(q.v), x = x0, y = yUnten, k, m, gefunden = false, seit;
        for (m = 0; m < 30 && !gefunden; m++) {
          seit = (m % 2 ? 1 : -1) * Math.ceil(m / 2) * abstand * 0.5;
          x = x0 + seit;
          if (reihenMax && (x < xMin || x > xMax)) { continue; }
          for (k = 0; k < (reihenMax || 40); k++) {
            y = yUnten - k * stufe;
            if (frei(x, y)) { gefunden = true; break; }
          }
          if (!reihenMax) { break; }
        }
        gesetzt.push({ x: x, y: y }); q[feldX] = x; q[feldY] = y;
      });
    }
    function ordne(b, hoehe) {
      B = b; Hh = hoehe;
      var eng = b < 430, rand = eng ? 12 : 20, v;
      r = eng ? 5.5 : klemme(Math.min(b / 85, (hoehe - 180) / 22), 6.5, 10);
      SH = Math.round(2 * r + 2 * (2 * r + 1.5) * 0.9 + 26);
      yS = hoehe - SH - 3; yA = yS - 44;
      var px = (b - 2 * rand) / (A1 - A0);
      X = function (w) { return rand + (w - A0) * px; };
      leere(e.achse);
      h.sv("line", { x1: X(A0), x2: X(A1), y1: yA, y2: yA, "class": "w1-achse__linie" }, e.achse);
      for (v = A0; v <= A1; v++) {
        h.sv("line", { x1: X(v), x2: X(v), y1: yA, y2: yA + 5, "class": "w1-achse__strich" }, e.achse);
        h.sv("text", { x: X(v), y: yA + 19, "text-anchor": "middle", "class": "w1-achse__zahl" }, e.achse).textContent = de(v, 0);
      }
      h.sv("text", { x: X(A0) - 4, y: yA + 37, "class": "w1-achse__titel" }, e.achse).textContent = b < 520 ? "Zeitgewinn (Minuten)" : "Gemessener Zeitgewinn (Minuten)";
      schwarm(pkt, yA - r - 3, "hy", "hx");
      schwarm(nicht, yS + SH - 13 - r - 3, "sy", "sx", 3, X(A0) + r, X(A1) - r);
      attr(e.wahr, { x1: X(WAHR), x2: X(WAHR), y1: 26, y2: yA });
      attr(e.wahrT, { x: X(WAHR), y: 18 });
      var sx = X(A0) - 8, sb = X(A1) - X(A0) + 16;
      attr(e.innen, { x: sx, y: yS, width: sb, height: SH });
      attr(e.rand, { x: sx, y: yS, width: sb, height: SH });
      attr(e.clip, { x: sx, y: yS, width: sb, height: SH });
      attr(e.frontR, { x: sx, y: yS, width: sb, height: SH + 8 });
      attr(e.frontG, { x: sx + sb / 2 - 26, y: yS + 3.5, width: 52, height: 6 });
      attr(e.frontT, { x: sx + sb / 2, y: yS + 16 + (SH - 16) / 2 + 5 });
      attr(e.alleL, { x1: X(MITTEL_ALLE), x2: X(MITTEL_ALLE), y1: 48, y2: yS + SH });
      attr(e.alleT, { x: X(MITTEL_ALLE) + 7, y: yA + 37 });
      e.alleT.textContent = "mit Schublade: " + de(MITTEL_ALLE, 2);
      front(); male(true);
    }
    function front() {
      if (!e.front) { return; }
      var aufgezogen = offen || laeuft;
      e.front.style.transform = "translateY(" + (aufgezogen ? SH - 13 : 0) + "px)";
      var drin = 0; nicht.forEach(function (q) { if (q.p > 0.5) { drin++; } });
      e.frontT.textContent = drin ? drin + " Studien in der Schublade" : "Schublade";
      e.front.setAttribute("aria-label", drin ? "Schublade mit " + drin + " Studien, " + (offen ? "offen" : "geschlossen") : "Schublade, leer");
      wurzel.classList.toggle("ist-offen", offen);
      wurzel.classList.toggle("ist-voll", filter && !laeuft && !offen);
    }
    function male(sofort) {
      if (!e.punkte) { return; }
      var n = 0, s = 0;
      pkt.forEach(function (q) {
        var y = q.hy + (q.sy - q.hy) * q.p, x = q.sig ? q.hx : q.hx + (q.sx - q.hx) * q.p;
        q.el.setAttribute("cx", x.toFixed(1)); q.el.setAttribute("cy", y.toFixed(1)); q.el.setAttribute("r", r);
        if (q.p < 0.5) { n++; s += q.v; }
        if (q.geist) { attr(q.geist, { cx: q.hx.toFixed(1), cy: q.hy.toFixed(1), r: r - 1 }); q.geist.style.opacity = q.p > 0.02 ? 1 : 0; }
      });
      var m = s / n;
      zN.textContent = n + " von " + N;
      zM.textContent = de(m, 2) + "\u00a0min";
      zA.textContent = (m - WAHR >= 0 ? "+" : "\u2212") + de(Math.abs(m - WAHR), 2) + "\u00a0min";
      if (feder && !sofort) { feder.ziel(m); } else { if (feder) { feder.setze(m); } maleMittel(m); }
    }
    function maleMittel(m) {
      gezeigt = m;
      if (!e.mittel) { return; }
      var x = X(m), bT = B < 430 ? 150 : 216, xt = klemme(x, X(A0) - 8 + bT / 2, X(A1) + 8 - bT / 2);
      attr(e.mittelL, { x1: x, x2: x, y1: 48, y2: yA });
      attr(e.mittelR, { x: xt - bT / 2, y: 27, width: bT, height: 21 });
      attr(e.mittelT, { x: xt, y: 42 });
      e.mittelT.textContent = (B < 430 ? "Gedruckt: " : "Durchschnitt gedruckt: ") + de(m, 2) + " min";
      var a = Math.min(X(WAHR), x), bb = Math.abs(x - X(WAHR));
      attr(e.band, { x: a, y: 44, width: bb, height: Math.max(0, yA - 44) });
    }
    var feder = nachlauf(MITTEL_ALLE, maleMittel);

    function fall(t) { if (t < 0.74) { var q = t / 0.74; return q * q; } return 1 - 0.07 * Math.sin(Math.PI * (t - 0.74) / 0.26); }
    function sagStatus() {
      var name = !filter ? "alle" : (offen ? "offen" : "filter");
      if (!laeuft) { status.innerHTML = kurz(ctx.text(name)); }
      auf.disabled = !filter || laeuft;
      auf.textContent = offen ? "Schublade zuschieben" : "Schublade aufziehen";
      schalter.setAttribute("aria-checked", filter ? "true" : "false");
    }
    function setFilter(an) {
      if (filter === an) { return; }
      beruehrt = true; wurzel.classList.add("ist-beruehrt");
      filter = an; offen = false; lauf++;
      if (stopp) { stopp(); stopp = null; }
      var meiner = lauf, ziel = an ? 1 : 0, n = nicht.length, dauerEins = 620, versatz = 70, gesamt = dauerEins + versatz * (n - 1);
      nicht.forEach(function (q) { q.von = q.p; });
      laeuft = true; sagStatus(); front();
      function ende() {
        if (meiner !== lauf) { return; }
        nicht.forEach(function (q) { q.p = ziel; });
        male(); stopp = null;
        ctx.ansagen(an ? "17 Studien liegen in der Schublade. Durchschnitt der gedruckten Studien: 2,53 Minuten." : "Alle 40 Studien sind gedruckt. Durchschnitt: 1,93 Minuten.");
        spaeter(an ? 380 : 120, function () {
          if (meiner !== lauf) { return; }
          laeuft = false; front(); sagStatus();
          if (an) { ctx.erreicht(); }
          if (an && dannAuf) {
            dannAuf = false;
            spaeter(500, function () { if (meiner === lauf && ctx.aktiv()) { setOffen(true); } });
          }
        });
      }
      spaeter(260, function () {
        if (meiner !== lauf) { return; }
        stopp = laufe(gesamt, function (t) { return t; }, function (t) {
          if (meiner !== lauf) { return; }
          nicht.forEach(function (q, k) {
            var ort = klemme((t * gesamt - (an ? k : n - 1 - k) * versatz) / dauerEins, 0, 1);
            q.p = q.von + (ziel - q.von) * (an ? fall(ort) : weich(ort));
          });
          male();
        }, ende);
      });
    }
    function setOffen(o) {
      if (!filter || laeuft || offen === o) { return; }
      offen = o; front(); sagStatus();
      if (o) { ctx.ansagen("Schublade offen. Mit allen 40 Studien läge der Durchschnitt bei 1,93 Minuten."); }
    }

    var fl = h.flaeche(bild, function (svg, b, hoehe) {
      if (!e.punkte) { baue(svg); }
      if (b < 120 || hoehe < 120) { return; }
      ordne(b, hoehe);
    });
    sagStatus(); male(true);

    return {
      zeig: function () {
        if (filter && !laeuft) { setOffen(true); ctx.erreicht(); return; }
        dannAuf = true;
        setFilter(true);
      },
      verlassen: function () {
        /* laufende Bewegung sauber zu Ende bringen, damit nichts halb hängt */
        if (laeuft) {
          lauf++; if (stopp) { stopp(); stopp = null; }
          nicht.forEach(function (q) { q.p = filter ? 1 : 0; });
          laeuft = false; dannAuf = false; male(true); front(); sagStatus();
          if (filter) { ctx.erreicht(); }
        }
      },
      zeigen: function () { if (fl && fl.neu) { fl.neu(); } },
      bild: function () {
        var s = h.sv("svg", { viewBox: "0 0 120 80" }), k;
        var px = [[30, 40], [44, 40], [58, 40], [72, 40], [86, 40], [65, 28], [79, 28], [72, 16]];
        for (k = 0; k < px.length; k++) { h.sv("circle", { cx: px[k][0], cy: px[k][1], r: 5.5, "class": "w1-d__p w1-d__p--sig" }, s); }
        h.sv("line", { x1: 14, x2: 106, y1: 48, y2: 48, "class": "w1-achse__linie" }, s);
        h.sv("rect", { x: 14, y: 54, width: 92, height: 22, rx: 4, "class": "w1-d__frontr" }, s);
        h.sv("rect", { x: 50, y: 58, width: 20, height: 4, rx: 2, "class": "w1-d__frontg" }, s);
        return s;
      }
    };
  });

  /* =====================================================================
     Station C: Lohnt sich das? (Kapitel 5)
     Gedankenexperiment aus Kapitel 5: gemessen 4 Sekunden, 180 Mio. €, 5 Mio. Fahrten in 10 Jahren.
     Kosten je gewonnener Stunde = 180.000.000 ÷ (Sekunden × 5.000.000 ÷ 3.600) = 129.600 ÷ Sekunden.
     Erst die Schwelle setzen, dann das Ergebnis aufdecken. Danach steht die Schwelle fest.
     ===================================================================== */
  WSP.station("w01-c", function (ctx) {
    var S_MAX = 300, GEMESSEN = 4;
    var lagen = [{ name: "knapper Anschluss", s: null }, { name: "Pendelstrecke", s: null }, { name: "Fernreise ohne Umstieg", s: null }];
    var schwelle = null, aufgedeckt = false, beruehrt = false, stoppZ = null, lauf = 0, gesperrtBis = 0;
    var X = function () { return 0; }, Xr = function () { return 0; }, yA = 0, B = 600, lageY = [50, 80, 110];

    function kosten(s) { return 129600 / s; }

    var wurzel = h.el("div", "w1-c");
    var links = h.el("div", "w1-c__links");
    var hinweis = h.el("p", "w1-c__hinweis");
    var bild = h.el("div", "w1-c__bild");
    links.appendChild(hinweis); links.appendChild(bild);
    var seite = h.el("div", "w1-c__seite wsp-tafel");
    seite.innerHTML =
      '<div class="w1-c__kopf">Kosten je gewonnener Stunde</div>' +
      '<div class="w1-c__zeile"><span class="w1-c__zn" data-c="sn">an deiner Schwelle</span><span class="w1-c__zw" data-c="sw"></span></div>' +
      '<div class="w1-c__zeile w1-c__zeile--g"><span class="w1-c__zn">gemessen</span><span class="w1-c__zw" data-c="gw"></span></div>' +
      '<div class="w1-c__mal"><span class="w1-c__malzahl" data-c="mal"></span><span class="w1-c__maltext">so teuer wie an deiner Schwelle</span></div>' +
      '<p class="w1-c__fuss"></p>';
    var knopf = h.knopf("Ergebnis aufdecken", { klick: function () { if (aufgedeckt) { neuAnsetzen(); } else { deckeAuf(); } } });
    knopf.classList.add("w1-c__knopf");
    seite.appendChild(knopf);
    wurzel.appendChild(links); wurzel.appendChild(seite);
    ctx.buehne.appendChild(wurzel);
    seite.querySelector(".w1-c__fuss").innerHTML = kurz(ctx.text("rechner"));
    var cSw = seite.querySelector('[data-c="sw"]'), cGw = seite.querySelector('[data-c="gw"]'),
      cMal = seite.querySelector('[data-c="mal"]'), malFeld = seite.querySelector(".w1-c__mal");

    function sag(name) {
      if (hinweis.getAttribute("data-name") !== name) { hinweis.setAttribute("data-name", name); hinweis.innerHTML = kurz(ctx.text(name)); }
    }

    var e = {};
    function baue(svg) {
      e.zone = h.sv("rect", { "class": "w1-c__zone" }, svg);
      e.achse = h.sv("g", { "class": "w1-achse" }, svg);
      e.sLinie = h.sv("line", { "class": "w1-c__slinie" }, svg);
      lagen.forEach(function (L, k) {
        L.stiel = h.sv("line", { "class": "w1-c__stiel" }, svg);
        L.punkt = h.sv("circle", { "class": "w1-c__lpunkt", r: 4.5 }, svg);
        L.g = h.sv("g", { "class": "w1-c__lage" }, svg);
        L.r = h.sv("rect", { rx: 13, height: 26, y: -13 }, L.g);
        L.t = h.sv("text", { "text-anchor": "middle", y: 4.5 }, L.g);
        h.ziehen(L.g, {
          start: function () { halt(); wurzel.classList.add("ist-zug"); },
          zug: function (p) { setLage(k, klemme(runde(Xr(p.x), 5), 0, S_MAX)); },
          ende: function () { wurzel.classList.remove("ist-zug"); }
        });
        h.griff(L.g, {
          name: "Ab wann zählt es: " + L.name, min: 0, max: S_MAX, schritt: 5, grob: 30,
          wert: function () { return L.s == null ? 0 : L.s; },
          setzen: function (v) { halt(); setLage(k, klemme(runde(v, 5), 0, S_MAX)); },
          text: function (v) { return L.s == null ? "noch nicht gesetzt" : v + " Sekunden"; }
        });
      });
      e.mess = h.sv("g", { "class": "w1-c__mess" }, svg);
      e.messIn = h.sv("g", { "class": "w1-c__messin" }, e.mess);
      e.messL = h.sv("line", {}, e.messIn);
      e.messP = h.sv("circle", { r: 6.5 }, e.messIn);
      e.messR = h.sv("rect", { rx: 11, height: 22 }, e.messIn);
      e.messT = h.sv("text", {}, e.messIn);
      e.messT.textContent = "gemessen: 4 s";
      e.sT = h.sv("text", { "class": "w1-c__stext" }, svg);
      e.sOrt = h.sv("g", {}, svg);
      e.sG = svgGriff(e.sOrt, "w1-c__sgriff");
      e.schloss = h.sv("path", { "class": "w1-c__schloss", d: "M-5 -1h10v8h-10zM-3 -1v-3a3 3 0 0 1 6 0v3" }, e.sG);
      h.ziehen(e.sG, {
        start: function () { if (aufgedeckt) { wackle(); return false; } halt(); wurzel.classList.add("ist-zug"); },
        zug: function (p) { if (!aufgedeckt) { setSchwelle(klemme(runde(Xr(p.x), 5), 5, S_MAX)); } },
        ende: function () { wurzel.classList.remove("ist-zug"); }
      });
      h.griff(e.sG, {
        name: "Deine Relevanzschwelle", min: 5, max: S_MAX, schritt: 5, grob: 30,
        wert: function () { return schwelle == null ? 5 : schwelle; },
        setzen: function (v) { if (aufgedeckt) { wackle(); return; } halt(); setSchwelle(klemme(runde(v, 5), 5, S_MAX)); },
        text: function (v) { return schwelle == null ? "noch nicht gesetzt" : v + " Sekunden" + (aufgedeckt ? ", steht fest" : ""); }
      });
    }
    function wackle() {
      var jetzt = Date.now();
      sag("gesperrt");
      if (jetzt < gesperrtBis) { return; }
      gesperrtBis = jetzt + 500;
      ctx.ansagen(hinweis.textContent);
      e.sG.classList.remove("ist-wackel"); void e.sG.getBoundingClientRect(); e.sG.classList.add("ist-wackel");
    }
    function breite(text) { return Math.round(text.length * 7.3 + 24); }
    function ordne(b, hoehe) {
      B = b;
      var eng = b < 430, rand = eng ? 14 : 22, v;
      yA = hoehe - 46;
      var px = (b - 2 * rand) / S_MAX;
      X = function (s) { return rand + s * px; };
      Xr = function (x) { return (x - rand) / px; };
      var frei = yA - 34 - 44, abst = klemme(frei / 3.4, 30, 46);
      lageY = [44 + abst * 0.5, 44 + abst * 1.5, 44 + abst * 2.5];
      leere(e.achse);
      h.sv("line", { x1: X(0), x2: X(S_MAX), y1: yA, y2: yA, "class": "w1-achse__linie" }, e.achse);
      for (v = 0; v <= S_MAX; v += 30) {
        h.sv("line", { x1: X(v), x2: X(v), y1: yA, y2: yA + (v % 60 ? 3 : 6), "class": "w1-achse__strich" }, e.achse);
        if (v % 60 === 0) {
          h.sv("text", { x: X(v), y: yA + 20, "text-anchor": "middle", "class": "w1-achse__zahl" }, e.achse).textContent = v;
          if (v) { h.sv("line", { x1: X(v), x2: X(v), y1: 34, y2: yA, "class": "w1-c__gitter" }, e.achse); }
        }
      }
      h.sv("text", { x: X(S_MAX / 2), y: yA + 38, "text-anchor": "middle", "class": "w1-achse__titel" }, e.achse).textContent = "Zeitgewinn je Fahrt (Sekunden)";
      male();
    }
    function male() {
      if (!e.zone) { return; }
      var gesetzt = schwelle != null, s = gesetzt ? schwelle : 0, xs = X(s), rechts = s <= 170;
      attr(e.zone, { x: xs, y: 30, width: Math.max(0, X(S_MAX) - xs), height: Math.max(0, yA - 30) });
      e.zone.style.opacity = gesetzt ? 1 : 0;
      attr(e.sLinie, { x1: xs, x2: xs, y1: 16, y2: yA });
      e.sLinie.style.opacity = gesetzt ? 1 : 0.35;
      setze(e.sOrt, xs, 16);
      attr(e.sT, { x: rechts ? xs + 20 : xs - 20, y: 20.5, "text-anchor": rechts ? "start" : "end" });
      e.sT.textContent = gesetzt ? "Deine Schwelle: " + s + " s" : "Deine Schwelle";
      wurzel.classList.toggle("ist-fest", aufgedeckt);
      lagen.forEach(function (L, k) {
        var text = L.s == null ? L.name : L.name + ": " + L.s + " s", w = breite(text), y = lageY[k], x;
        if (L.s == null) { x = X(0) - 6 + w / 2; } else { x = klemme(X(L.s), 2 + w / 2, B - 2 - w / 2); }
        L.t.textContent = text; attr(L.r, { x: -w / 2, width: w });
        setze(L.g, x, y);
        L.g.classList.toggle("ist-gesetzt", L.s != null);
        var sx = L.s == null ? 0 : X(L.s);
        attr(L.stiel, { x1: sx, x2: sx, y1: y + 13, y2: yA }); attr(L.punkt, { cx: sx, cy: yA });
        L.stiel.style.opacity = L.punkt.style.opacity = L.s == null ? 0 : 1;
        if (L.g.wspGriff) { L.g.wspGriff.neu(); }
      });
      /* gemessener Wert */
      var xm = X(GEMESSEN), ym = yA - 30;
      attr(e.messL, { x1: xm, x2: xm, y1: ym, y2: yA }); attr(e.messP, { cx: xm, cy: yA });
      attr(e.messR, { x: xm - 9, y: ym - 22, width: 118 }); attr(e.messT, { x: xm + 2, y: ym - 6.5 });
      e.mess.style.display = aufgedeckt ? "" : "none";
      if (e.sG.wspGriff) { e.sG.wspGriff.neu(); }
      /* Rechner */
      cSw.textContent = gesetzt ? de(kosten(s), 0) + "\u00a0€" : "offen";
      if (!aufgedeckt) { cGw.textContent = "verdeckt"; }
      malFeld.classList.toggle("ist-da", aufgedeckt);
      /* Nur die Zahl mit gleich breiten Ziffern: In „-mal“ würde tabular-nums den Bindestrich verbreitern. */
      if (gesetzt) {
        var f = s / GEMESSEN;
        cMal.innerHTML = '<span class="w1-c__malnum">' + de(f, f % 1 ? 2 : 0).replace(/,(\d)0$/, ",$1") + "</span>-mal";
      }
      knopf.disabled = !gesetzt;
      knopf.textContent = aufgedeckt ? "Neu ansetzen" : "Ergebnis aufdecken";
      knopf.classList.toggle("wsp-knopf--leise", aufgedeckt);
      seite.classList.toggle("ist-bereit", gesetzt && !aufgedeckt);
    }
    function ruehr() { if (!beruehrt) { beruehrt = true; wurzel.classList.add("ist-beruehrt"); } }
    function setLage(k, s) { if (lagen[k].s !== s) { lagen[k].s = s; ruehr(); male(); } }
    function setSchwelle(s) {
      if (schwelle !== s) { schwelle = s; ruehr(); if (!aufgedeckt) { sag("setzen"); } male(); }
    }
    function halt() { lauf++; if (stoppZ) { stoppZ(); stoppZ = null; } }
    function deckeAuf() {
      if (aufgedeckt || schwelle == null) { return; }
      halt();
      aufgedeckt = true; male(); sag("aufgedeckt");
      e.messIn.classList.remove("ist-neu"); void e.messIn.getBoundingClientRect(); e.messIn.classList.add("ist-neu");
      var meiner = lauf, ziel = kosten(GEMESSEN);
      stoppZ = laufe(900, weich, function (t) {
        if (meiner !== lauf) { return; }
        cGw.textContent = de(Math.round(ziel * t / 100) * 100, 0) + "\u00a0€";
      }, function () {
        cGw.textContent = de(ziel, 0) + "\u00a0€";
        if (meiner !== lauf) { return; }
        stoppZ = null;
        ctx.ansagen("Gemessen sind 4 Sekunden. Kosten je gewonnener Stunde: 32.400 Euro, " + cMal.textContent + " so teuer wie an deiner Schwelle.");
        ctx.erreicht();
      });
    }
    function neuAnsetzen() {
      halt(); aufgedeckt = false; sag("setzen"); male();
      if (ctx.offen) { ctx.offen(); }
    }

    var fl = h.flaeche(bild, function (svg, b, hoehe) {
      if (!e.zone) { baue(svg); }
      if (b < 120 || hoehe < 120) { return; }
      ordne(b, hoehe);
    });
    sag("fall"); male();

    return {
      /* Vorführung wie der Auftrag: erst die drei Situationen auf die Achse (nur die, die noch
         links stehen; gesetzte bleiben), dann die Schwelle, dann aufdecken. */
      zeig: function () {
        if (aufgedeckt) { cGw.textContent = de(kosten(GEMESSEN), 0) + "\u00a0€"; ctx.erreicht(); return; }
        halt(); ruehr();
        var meiner = lauf, ZIELE = [120, 60, 240];   /* knapper Anschluss, Pendelstrecke, Fernreise ohne Umstieg */
        var offen = [0, 1, 2].filter(function (k) { return lagen[k].s == null; });
        function lage(i) {
          if (meiner !== lauf) { return; }
          if (i >= offen.length) { schwelleSetzen(); return; }
          var k = offen[i], ziel = ZIELE[k];
          stoppZ = laufe(650, weich, function (t) {
            if (meiner !== lauf) { return; }
            lagen[k].s = runde(ziel * t, 5); male();
          }, function () {
            if (meiner !== lauf) { return; }
            lagen[k].s = ziel; stoppZ = null; male();
            spaeter(200, function () { lage(i + 1); });
          });
        }
        function schwelleSetzen() {
          var s0 = schwelle == null ? 5 : schwelle, s1 = schwelle == null ? 120 : schwelle;
          stoppZ = laufe(schwelle == null ? 800 : 1, weich, function (t) {
            if (meiner !== lauf) { return; }
            schwelle = runde(s0 + (s1 - s0) * t, 5); male();
          }, function () {
            if (meiner !== lauf) { return; }
            schwelle = s1; stoppZ = null; sag("setzen"); male();
            spaeter(450, function () { if (meiner === lauf && ctx.aktiv()) { deckeAuf(); } });
          });
        }
        lage(0);
      },
      verlassen: function () {
        halt();
        if (aufgedeckt) { cGw.textContent = de(kosten(GEMESSEN), 0) + "\u00a0€"; }
      },
      zeigen: function () { if (fl && fl.neu) { fl.neu(); } },
      bild: function () {
        var s = h.sv("svg", { viewBox: "0 0 120 80" });
        h.sv("rect", { x: 62, y: 14, width: 48, height: 46, "class": "w1-c__zone" }, s);
        h.sv("line", { x1: 10, x2: 110, y1: 60, y2: 60, "class": "w1-achse__linie" }, s);
        h.sv("line", { x1: 62, x2: 62, y1: 12, y2: 60, "class": "w1-c__slinie" }, s);
        h.sv("circle", { cx: 62, cy: 12, r: 6, "class": "w1-griff__kreis" }, s);
        var m = h.sv("g", { "class": "w1-c__mess" }, s);
        h.sv("circle", { cx: 14, cy: 60, r: 5 }, m);
        return s;
      }
    };
  });

  /* =====================================================================
     Station F: Schreib den Satz für den Bericht
     Zahlen: 12,5 gegen 10,5 Minuten, Streuung 4, je 50 Fahrten. Unterschied 2,0; d = 0.50;
     Standardfehler 4 × Wurzel(2 ÷ 50) = 0,8; t(98; 0,975) = 1,984; 95-%-KI 0,41 bis 3,59; p = 0.014
     (mit scipy nachgerechnet).
     ===================================================================== */
  WSP.station("w01-f", function (ctx) {
    var STEINE = [
      { id: "effekt", art: "Effekt in Minuten", wert: "2,0 min", satz: "im Mittel um 2,0\u00a0Minuten" },
      { id: "ki", art: "Konfidenzintervall", wert: "0,4 bis 3,6 min", satz: "95‑%‑KI von 0,4 bis 3,6\u00a0Minuten" },
      { id: "d", art: "Cohens d", wert: "d = 0.50", satz: "d\u00a0=\u00a00.50" },
      { id: "schwelle", art: "Relevanzschwelle", wert: "vorab 2 min", satz: "Als relevant hatten wir vorab 2\u00a0Minuten festgelegt." },
      { id: "p", art: "p‑Wert", wert: "p = 0.014", satz: "p\u00a0=\u00a00.014" },
      { id: "sig", art: "Etikett", wert: "„signifikant“", satz: "signifikant" }
    ];
    var drin = {}, lauf = 0, klickSperre = 0, neuester = null;

    var wurzel = h.el("div", "w1-f");
    var lade = h.el("div", "w1-f__lade");
    lade.appendChild(h.el("div", "w1-f__ladekopf", "Bausteine"));
    var raster = h.el("div", "w1-f__raster"); lade.appendChild(raster);
    var blatt = h.el("div", "w1-f__blatt wsp-tafel");
    blatt.innerHTML =
      '<div class="w1-f__blattkopf"><span>Bericht an den Vorstand</span><span class="w1-f__entwurf">Entwurf</span></div>' +
      '<p class="w1-f__daten"></p>' +
      '<p class="w1-f__satz" aria-live="off"></p>' +
      '<div class="w1-f__rueck"><div class="w1-f__urteil"></div><p class="w1-f__hinweis"></p></div>';
    wurzel.appendChild(lade); wurzel.appendChild(blatt);
    ctx.buehne.appendChild(wurzel);
    blatt.querySelector(".w1-f__daten").innerHTML = kurz(ctx.text("daten"));
    var satz = blatt.querySelector(".w1-f__satz"), urteil = blatt.querySelector(".w1-f__urteil"), hinweis = blatt.querySelector(".w1-f__hinweis");
    var geist = h.el("div", "w1-f__geist"); geist.setAttribute("aria-hidden", "true");

    function stein(id) { for (var k = 0; k < STEINE.length; k++) { if (STEINE[k].id === id) { return STEINE[k]; } } return null; }
    function ueberBlatt(ev) {
      var q = blatt.getBoundingClientRect();
      return ev && ev.clientX >= q.left && ev.clientX <= q.right && ev.clientY >= q.top && ev.clientY <= q.bottom;
    }

    STEINE.forEach(function (s) {
      var b = h.el("button", "w1-f__stein", '<span class="w1-f__art">' + s.art + '</span><span class="w1-f__wert">' + s.wert + "</span>");
      b.type = "button"; b.setAttribute("aria-pressed", "false"); b.setAttribute("data-stein", s.id);
      s.knopf = b; raster.appendChild(b);
      b.addEventListener("click", function () {
        if (Date.now() < klickSperre) { return; }
        setze1(s.id, !drin[s.id]);
      });
      var zieht = false;
      h.ziehen(b, {
        bezug: wurzel,
        start: function () { zieht = false; },
        zug: function (p, ev) {
          if (!zieht && Math.abs(p.dx) + Math.abs(p.dy) > 8) {
            zieht = true; lauf++;
            geist.innerHTML = b.innerHTML; geist.style.width = b.offsetWidth + "px";
            document.body.appendChild(geist); b.classList.add("ist-unterwegs");
          }
          if (zieht && ev) {
            geist.style.transform = "translate(" + (ev.clientX - b.offsetWidth / 2) + "px," + (ev.clientY - b.offsetHeight / 2) + "px) rotate(-2deg)";
            blatt.classList.toggle("ist-ziel", ueberBlatt(ev));
          }
        },
        ende: function (p, ev) {
          if (!zieht) {
            /* Antippen: Am Finger folgt kein click (der Rahmen hält touchstart an), an der Maus schon. */
            if (ev && ev.type === "pointerup") { klickSperre = Date.now() + 450; setze1(s.id, !drin[s.id]); }
            return;
          }
          zieht = false; klickSperre = Date.now() + 80;
          if (geist.parentNode) { geist.parentNode.removeChild(geist); }
          b.classList.remove("ist-unterwegs");
          var treffer = blatt.classList.contains("ist-ziel");
          blatt.classList.remove("ist-ziel");
          if (treffer) { setze1(s.id, true); }
        }
      });
    });
    satz.addEventListener("click", function (ev) {
      var m = ev.target.closest ? ev.target.closest("[data-raus]") : null;
      if (m) { setze1(m.getAttribute("data-raus"), false); var k = stein(m.getAttribute("data-raus")); if (k) { k.knopf.focus(); } }
    });

    function marke(id) {
      var s = stein(id);
      return '<button type="button" class="w1-f__marke' + (neuester === id ? " ist-neu" : "") + '" data-raus="' + id + '" aria-label="' + s.art + ' wieder herausnehmen">' + s.satz + "</button>";
    }
    function luecke(t) { return '<span class="w1-f__luecke">' + t + "</span>"; }
    function schreibe() {
      var kl = [], t = "SmartRail verringert die Verspätung ", k;
      function nb(x) { return '<span class="w1-f__nb">' + x + "</span>"; }
      if (drin.sig) { t += marke("sig") + " "; }
      t += drin.effekt ? marke("effekt") : luecke("wie viel?");
      kl.push(drin.ki ? marke("ki") : luecke("wie genau?"));
      if (drin.d) { kl.push(marke("d")); }
      if (drin.p) { kl.push(marke("p")); }
      for (k = 0; k < kl.length; k++) { t += " " + nb((k ? "" : "(") + kl[k] + (k < kl.length - 1 ? "," : ").")); }
      t += " " + (drin.schwelle ? marke("schwelle") : luecke("woran gemessen?"));
      satz.innerHTML = t;
    }
    function lage() {
      var n = 0, k; for (k in drin) { if (drin[k]) { n++; } }
      if (!n) { return ["leer", null]; }
      if (!drin.effekt) {
        if (drin.sig || drin.p) { return ["nur-etikett", false]; }
        if (drin.d) { return ["nur-d", false]; }
        return ["ohne-effekt", false];
      }
      if (!drin.ki) { return ["ohne-intervall", false]; }
      if (!drin.schwelle) { return ["ohne-schwelle", false]; }
      if (drin.sig) { return ["mit-etikett", false, "Fast"]; }
      if (drin.p) { return ["traegt-p", true]; }
      if (!drin.d) { return ["traegt-ohne-d", true]; }
      return ["traegt", true];
    }
    function zeige(still) {
      schreibe();
      var L = lage();
      hinweis.innerHTML = kurz(ctx.text(L[0]));
      leere(urteil);
      if (L[1] != null) {
        var u = h.urteil(L[1], L[1] ? "Der Satz trägt" : (L[2] || "Da fehlt noch etwas"));
        if (typeof u === "string") { urteil.innerHTML = u; } else if (u) { urteil.appendChild(u); }
      }
      blatt.classList.toggle("ist-fertig", L[1] === true);
      STEINE.forEach(function (s) { s.knopf.setAttribute("aria-pressed", drin[s.id] ? "true" : "false"); });
      if (!still) {
        ctx.ansagen(satz.textContent + " " + hinweis.textContent);
        if (L[1] === true) { ctx.erreicht(); }
      }
    }
    function setze1(id, an) {
      if (!!drin[id] === !!an) { return; }
      lauf++;
      drin[id] = !!an; neuester = an ? id : null;
      wurzel.classList.add("ist-beruehrt");
      zeige();
    }

    zeige(true);

    return {
      zeig: function () {
        lauf++;
        var meiner = lauf, plan = [], k = 0;
        if (drin.sig) { plan.push(["sig", false]); }
        ["effekt", "ki", "d", "schwelle"].forEach(function (id) { if (!drin[id]) { plan.push([id, true]); } });
        wurzel.classList.add("ist-beruehrt");
        function weiter() {
          if (meiner !== lauf) { return; }
          if (k >= plan.length) { zeige(); if (lage()[1] !== true) { ctx.erreicht(); } return; }
          drin[plan[k][0]] = plan[k][1]; neuester = plan[k][1] ? plan[k][0] : null; k++;
          zeige(true);
          spaeter(520, weiter);
        }
        weiter();
      },
      verlassen: function () {
        if (geist.parentNode) { geist.parentNode.removeChild(geist); }
        blatt.classList.remove("ist-ziel");
      },
      bild: function () {
        var s = h.sv("svg", { viewBox: "0 0 120 80" });
        h.sv("rect", { x: 22, y: 8, width: 76, height: 64, rx: 6, "class": "w1-f__bildblatt" }, s);
        h.sv("rect", { x: 32, y: 22, width: 30, height: 8, rx: 4, "class": "w1-f__bildmarke" }, s);
        h.sv("rect", { x: 66, y: 22, width: 22, height: 8, rx: 4, "class": "w1-f__bildmarke" }, s);
        h.sv("rect", { x: 32, y: 36, width: 44, height: 8, rx: 4, "class": "w1-f__bildmarke" }, s);
        h.sv("path", { d: "M34 58l7 7 14 -15", "class": "w1-f__bildhaken" }, s);
        return s;
      }
    };
  });
})();
