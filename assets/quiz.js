/* Beyond p-values, Auswahlfragen im Abschnitt „Prüfe dich“ (in allen drei Workshop-Repos gleich).

   Schreibweise im Kapitel (Pandoc-Aufgabenliste, Rückmeldung als eingerückter Unterpunkt):

     ::: {.ws-frage}
     **Frage 1.** Fragetext

     - [ ] Antwort, die nicht passt
       - Naheliegend, aber … (warum sie nicht passt)
     - [x] Antwort, die passt
       - Genau. … (warum sie passt)
     :::

   Ohne JavaScript bleibt die Liste stehen: Antworten, Rückmeldungen und die passende
   Antwort (Häkchen) sind lesbar. Mit JavaScript wird daraus eine Auswahl:
   - Die Antworten sind Knöpfe (Tab, Pfeiltasten, Enter oder Leertaste).
   - Ein Klick zeigt sofort das Urteil (Symbol und Wort) und die Rückmeldung zu genau
     dieser Antwort. Die passende Antwort in Teal mit Haken, eine nicht passende in Sand
     mit Kreuz. Die passende wird nicht verraten, solange man sie nicht wählt.
   - Jede Antwort bleibt jederzeit anklickbar. Gewählte Antworten behalten ihr Urteil und
     ihre Rückmeldung, bis „Fragen zurücksetzen“ alles wieder auf Anfang stellt.
   - Die Reihenfolge wird beim Laden gemischt und bleibt, solange die Seite offen ist.
   - Nichts wird gezählt, bewertet oder gespeichert (kein localStorage, keine Cookies).

   Zweiter Teil: Zufall zum Anfassen (.ws-zufall), Münze oder Würfel per Klick, siehe
   unten bei zufallBauen. Anleitung: Hub-Repo, Feedback/Bausteine-Zufall-Textknopf.md. */
(function () {
  "use strict";

  var EINLADUNG = "Probier aus, was du mitgenommen hast. Du kannst jede Antwort anklicken " +
    "und lesen, was dahintersteckt. Nichts wird gezählt oder gespeichert.";
  var WORT_PASST = "Stimmt";
  var WORT_NICHT = "Stimmt nicht ganz";
  var BUCHSTABEN = "ABCDEFGH";
  var zaehler = 0;

  function mischen(liste) {
    for (var i = liste.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = liste[i]; liste[i] = liste[j]; liste[j] = t;
    }
    return liste;
  }

  /* Eine Antwort aus der Aufgabenliste lesen: Text (ohne Kästchen), passt ja/nein,
     Rückmeldung (Inhalt des eingerückten Unterpunkts). Pandoc schreibt
     <li><label><input type="checkbox" checked>Text</label><ul><li>Rückmeldung</li></ul></li>,
     bei einer lockeren Liste steht das label zusätzlich in einem <p>. */
  function antwortLesen(li) {
    var box = li.querySelector("input[type=checkbox]");
    if (!box) { return null; }
    var label = box.closest("label");
    var text = document.createElement("span");
    text.className = "ws-opt__text";
    var quelle = label || box.parentNode;
    Array.prototype.forEach.call(quelle.childNodes, function (n) {
      if (n === box) { return; }
      if (n.nodeType === 1 && (n.tagName === "UL" || n.tagName === "OL")) { return; }
      text.appendChild(n.cloneNode(true));
    });
    var rueck = document.createElement("div");
    rueck.className = "ws-opt__rueck";
    Array.prototype.forEach.call(li.children, function (k) {
      if (k.tagName === "UL" || k.tagName === "OL") {
        Array.prototype.forEach.call(k.children, function (u) {
          var frag = document.createElement("div");
          frag.innerHTML = u.innerHTML;
          /* ein einzelner Satz ohne <p> bekommt einen Absatz */
          if (!frag.querySelector("p")) { var p = document.createElement("p"); p.innerHTML = u.innerHTML; rueck.appendChild(p); }
          else { while (frag.firstChild) { rueck.appendChild(frag.firstChild); } }
        });
      }
    });
    return { passt: box.checked || box.hasAttribute("checked"), text: text, rueck: rueck };
  }

  function frageBauen(frage) {
    var liste = frage.querySelector("ul.task-list");
    if (!liste || frage.classList.contains("ws-frage--aktiv")) { return null; }
    var antworten = [];
    Array.prototype.forEach.call(liste.children, function (li) {
      if (li.tagName !== "LI") { return; }
      var a = antwortLesen(li);
      if (a) { antworten.push(a); }
    });
    if (antworten.length < 2) { return null; }
    zaehler++;
    var id = "ws-frage-" + zaehler;

    /* Fragetext: alles vor der Liste. Er benennt die Gruppe der Antwortknöpfe. */
    var titel = liste.previousElementSibling;
    if (titel && !titel.id) { titel.id = id + "-text"; }

    var gruppe = document.createElement("ul");
    gruppe.className = "ws-optionen";
    gruppe.setAttribute("role", "list");
    if (titel) { gruppe.setAttribute("aria-labelledby", titel.id); }

    mischen(antworten).forEach(function (a, i) {
      var li = document.createElement("li");
      li.className = "ws-opt";
      li.setAttribute("data-passt", a.passt ? "ja" : "nein");

      var knopf = document.createElement("button");
      knopf.type = "button";
      knopf.className = "ws-opt__knopf";
      knopf.setAttribute("aria-expanded", "false");
      knopf.setAttribute("aria-controls", id + "-fb-" + i);
      var marke = document.createElement("span");
      marke.className = "ws-opt__marke";
      marke.setAttribute("aria-hidden", "true");
      marke.textContent = BUCHSTABEN.charAt(i);
      var sr = document.createElement("span");
      sr.className = "visually-hidden";
      sr.textContent = "Antwort " + BUCHSTABEN.charAt(i) + ": ";
      var status = document.createElement("span");
      status.className = "visually-hidden ws-opt__sr";
      knopf.appendChild(marke);
      knopf.appendChild(sr);
      knopf.appendChild(a.text);
      knopf.appendChild(status);

      /* Rückmeldung: zugeklappt wie eine Lösung (die Klassen sagen auch dem Glossar,
         dass der Text noch verborgen ist). Das Raster klappt sie weich auf. */
      var fb = document.createElement("div");
      fb.className = "ws-opt__fb callout-collapse collapse";
      fb.id = id + "-fb-" + i;
      var innen = document.createElement("div");
      innen.className = "ws-opt__fb-innen";
      var urteil = document.createElement("p");
      urteil.className = "ws-opt__urteil";
      urteil.textContent = a.passt ? WORT_PASST : WORT_NICHT;
      innen.appendChild(urteil);
      innen.appendChild(a.rueck);
      fb.appendChild(innen);

      li.appendChild(knopf);
      li.appendChild(fb);
      gruppe.appendChild(li);
    });

    var ansage = document.createElement("p");
    ansage.className = "visually-hidden ws-frage__ansage";
    ansage.setAttribute("aria-live", "polite");

    liste.parentNode.insertBefore(gruppe, liste);
    liste.parentNode.insertBefore(ansage, liste);
    liste.parentNode.removeChild(liste);
    frage.classList.add("ws-frage--aktiv");

    function waehlen(li) {
      var knopf = li.querySelector(".ws-opt__knopf");
      var fb = li.querySelector(".ws-opt__fb");
      var passt = li.getAttribute("data-passt") === "ja";
      li.classList.add("ws-opt--gewaehlt", passt ? "ws-opt--passt" : "ws-opt--nicht");
      li.querySelector(".ws-opt__sr").textContent = ", " + (passt ? WORT_PASST : WORT_NICHT).toLowerCase();
      knopf.setAttribute("aria-expanded", "true");
      fb.classList.add("show");
      /* erst leeren, dann setzen: dieselbe Antwort zweimal wird zweimal vorgelesen */
      ansage.textContent = "";
      setTimeout(function () { ansage.textContent = fb.textContent.replace(/\s+/g, " ").trim(); }, 60);
    }

    var knoepfe = Array.prototype.slice.call(gruppe.querySelectorAll(".ws-opt__knopf"));
    knoepfe.forEach(function (k, i) {
      k.addEventListener("click", function () { waehlen(k.parentNode); });
      /* Pfeiltasten wandern zwischen den Antworten einer Frage, Pos1 und Ende springen. */
      k.addEventListener("keydown", function (e) {
        var ziel = null;
        if (e.key === "ArrowDown" || e.key === "ArrowRight") { ziel = knoepfe[(i + 1) % knoepfe.length]; }
        else if (e.key === "ArrowUp" || e.key === "ArrowLeft") { ziel = knoepfe[(i - 1 + knoepfe.length) % knoepfe.length]; }
        else if (e.key === "Home") { ziel = knoepfe[0]; }
        else if (e.key === "End") { ziel = knoepfe[knoepfe.length - 1]; }
        if (ziel) { e.preventDefault(); ziel.focus(); }
      });
    });

    return {
      zuruecksetzen: function () {
        Array.prototype.forEach.call(gruppe.children, function (li) {
          li.classList.remove("ws-opt--gewaehlt", "ws-opt--passt", "ws-opt--nicht");
          li.querySelector(".ws-opt__sr").textContent = "";
          li.querySelector(".ws-opt__knopf").setAttribute("aria-expanded", "false");
          li.querySelector(".ws-opt__fb").classList.remove("show");
        });
        ansage.textContent = "";
      }
    };
  }

  /* ---------- Zufall zum Anfassen (.ws-zufall) ----------
     Schreibweise im Kapitel (Münze: Zahl der Würfe je Klick; Würfel: Zielzahl):

       ::: {.ws-zufall data-art="muenze" data-wuerfe="10"}
       **Probier es aus.** Wirf eine Münze zehnmal. Wie oft fällt Kopf?

       [Mit einer echten Münze geht es auch: zehnmal werfen und Kopf zählen.]{.ws-ohne-skript}
       :::

       ::: {.ws-zufall data-art="wuerfel" data-ziel="6"}
       **Probier es aus.** Würfle, bis eine Sechs fällt.

       [Mit einem echten Würfel geht es auch: würfeln, bis die Sechs fällt, und die Würfe davor zählen.]{.ws-ohne-skript}
       :::

     Ein Klick wirft (Münze: alle Würfe einer Runde auf einmal; Würfel: ein Wurf). Die
     Ergebnisse sammeln sich in einer Reihe, darunter steht ein Satz, der angesagt wird
     (aria-live). „Von vorn“ leert alles. Echte Zufallszahlen aus dem Browser
     (crypto.getRandomValues), deshalb nennt der Text keine festen Ergebnisse. Es gibt
     nichts zu treffen und nichts wird bewertet, gezählt oder gespeichert. Ohne Skript und
     im Druck steht statt der Knöpfe der Satz mit der Klasse ws-ohne-skript. */
  var ZAHLWORT = ["", "Einmal", "Zweimal", "Dreimal", "Viermal", "Fünfmal", "Sechsmal",
    "Siebenmal", "Achtmal", "Neunmal", "Zehnmal", "Elfmal", "Zwölfmal"];
  var AUGEN = ["", "Eins", "Zwei", "Drei", "Vier", "Fünf", "Sechs"];
  var MUENZE_RUNDEN = 12;   /* so viele Runden zeigt die Reihe, ältere fallen vorn heraus */

  /* gleichverteilte ganze Zahl 0 … n-1 */
  function zufall(n) {
    var c = window.crypto;
    if (c && c.getRandomValues) {
      var a = new Uint32Array(1);
      var grenze = Math.floor(4294967296 / n) * n;
      do { c.getRandomValues(a); } while (a[0] >= grenze);
      return a[0] % n;
    }
    return Math.floor(Math.random() * n);
  }

  function zufallBauen(box) {
    if (box.classList.contains("ws-zufall--aktiv")) { return; }
    var wuerfel = box.getAttribute("data-art") === "wuerfel";
    var n = Math.max(1, Math.min(1000, parseInt(box.getAttribute("data-wuerfe"), 10) || 10));
    var ziel = Math.max(1, Math.min(6, parseInt(box.getAttribute("data-ziel"), 10) || 6));

    /* Der Satz für ohne Skript: steht er allein in einem Absatz, verschwindet der ganze Absatz */
    Array.prototype.forEach.call(box.querySelectorAll(".ws-ohne-skript"), function (s) {
      var p = s.parentElement;
      if (p && p !== box && p.tagName === "P" && p.textContent.trim() === s.textContent.trim()) {
        p.classList.add("ws-ohne-skript");
      }
    });

    var bedienung = document.createElement("div");
    bedienung.className = "ws-zufall__bedienung";
    var los = document.createElement("button");
    los.type = "button";
    los.className = "ws-zufall__los";
    los.textContent = box.getAttribute("data-knopf") ||
      (wuerfel ? "Würfeln" : (ZAHLWORT[n] || n + "-mal") + " werfen");
    var neu = document.createElement("button");
    neu.type = "button";
    neu.className = "ws-zufall__neu";
    neu.textContent = "Von vorn";
    bedienung.appendChild(los);
    bedienung.appendChild(neu);

    var reihe = document.createElement("div");
    reihe.className = "ws-zufall__reihe";
    var name = document.createElement("span");
    name.className = "ws-zufall__name";
    name.id = "ws-zufall-" + (++zaehler) + "-name";
    name.textContent = wuerfel ? "Würfe:" : "Kopf je Runde:";
    var liste = document.createElement("ol");
    liste.className = "ws-zufall__liste";
    liste.setAttribute("aria-labelledby", name.id);
    reihe.appendChild(name);
    reihe.appendChild(liste);

    var stand = document.createElement("p");
    stand.className = "ws-zufall__stand";
    stand.setAttribute("aria-live", "polite");

    box.appendChild(bedienung);
    box.appendChild(reihe);
    box.appendChild(stand);
    box.classList.add("ws-zufall--aktiv", wuerfel ? "ws-zufall--wuerfel" : "ws-zufall--muenze");

    var serie = [];        /* Würfel: Augen der laufenden Serie; Münze: Kopf je Runde */
    var fertig = false;    /* Würfel: Zielzahl gefallen, der nächste Klick beginnt neu */
    var runde = 0;

    function leer() {
      serie = []; fertig = false; runde = 0;
      liste.innerHTML = "";
      stand.textContent = wuerfel ? "Noch kein Wurf." : "Noch keine Runde.";
      neu.disabled = true;
    }

    function stein(text, klasse, sr) {
      var li = document.createElement("li");
      li.className = "ws-zufall__stein" + (klasse ? " " + klasse : "");
      if (sr) {
        var bild = document.createElement("span");
        bild.className = "ws-zufall__bild";
        bild.setAttribute("aria-hidden", "true");
        bild.textContent = text;
        var leise = document.createElement("span");
        leise.className = "visually-hidden";
        leise.textContent = sr;
        li.appendChild(bild);
        li.appendChild(leise);
      } else {
        li.textContent = text;
      }
      liste.appendChild(li);
      return li;
    }

    function werfen() {
      if (wuerfel) {
        if (fertig) { serie = []; fertig = false; liste.innerHTML = ""; }
        var augen = zufall(6) + 1;
        serie.push(augen);
        var treffer = augen === ziel;
        var li = stein("", "ws-zufall__stein--a" + augen + (treffer ? " ws-zufall__stein--ziel" : ""), String(augen));
        li.setAttribute("data-augen", String(augen));
        var k = serie.length;
        var satz = "Wurf " + k + ": eine " + AUGEN[augen] + ".";
        if (treffer) {
          fertig = true;
          satz += k === 1
            ? " Gleich beim ersten Wurf, diesmal gibt es nichts zu verschweigen. Der nächste Wurf beginnt eine neue Runde."
            : " Gemeldet wird „Eine " + AUGEN[ziel] + "!“, nicht erwähnt " +
              (k === 2 ? "ist der eine Wurf davor." : "sind die " + (k - 1) + " Würfe davor.") +
              " Der nächste Wurf beginnt eine neue Runde.";
        } else {
          satz += " Noch keine " + AUGEN[ziel] + ".";
        }
        stand.textContent = satz;
      } else {
        var kopf = 0;
        for (var i = 0; i < n; i++) { kopf += zufall(2); }
        runde++;
        serie.push(kopf);
        while (liste.children.length >= MUENZE_RUNDEN) { liste.removeChild(liste.firstChild); }
        Array.prototype.forEach.call(liste.children, function (x) { x.classList.remove("ws-zufall__stein--neu"); });
        stein(String(kopf), "ws-zufall__stein--neu");
        stand.textContent = "Runde " + runde + ": " + kopf + " von " + n + (n === 1 ? " Wurf" : " Würfen") + " Kopf.";
      }
      neu.disabled = false;
    }

    los.addEventListener("click", werfen);
    neu.addEventListener("click", function () {
      leer();
      los.focus();
    });
    leer();
  }

  function start() {
    Array.prototype.forEach.call(document.querySelectorAll("main.content .ws-zufall"), zufallBauen);
    var fragen = document.querySelectorAll("main.content .ws-frage");
    if (!fragen.length) { return; }
    var gruppen = [];   /* je Kasten „Prüfe dich“: { kasten, fragen: [] } */
    Array.prototype.forEach.call(fragen, function (f) {
      var gebaut = frageBauen(f);
      if (!gebaut) { return; }
      var kasten = f.closest(".ws-pruefe") || f.parentElement;
      var g = null;
      gruppen.forEach(function (x) { if (x.kasten === kasten) { g = x; } });
      if (!g) { g = { kasten: kasten, fragen: [] }; gruppen.push(g); }
      g.fragen.push(gebaut);
    });

    gruppen.forEach(function (g) {
      g.kasten.classList.add("ws-pruefe--aktiv");
      /* Einladung oben im Kasten, nur wenn man auch klicken kann */
      var ein = document.createElement("p");
      ein.className = "ws-pruefe__einladung";
      ein.textContent = EINLADUNG;
      g.kasten.insertBefore(ein, g.kasten.firstChild);

      var fuss = document.createElement("div");
      fuss.className = "ws-pruefe__fuss";
      var zurueck = document.createElement("button");
      zurueck.type = "button";
      zurueck.className = "ws-pruefe__zurueck";
      zurueck.textContent = "Fragen zurücksetzen";
      fuss.appendChild(zurueck);
      /* Der Knopf steht nach der letzten Frage, vor einer offenen Aufgabe („Sag es weiter“). */
      var letzte = g.kasten.querySelectorAll(".ws-frage--aktiv");
      letzte = letzte[letzte.length - 1];
      if (letzte && letzte.parentNode === g.kasten) { g.kasten.insertBefore(fuss, letzte.nextSibling); }
      else { g.kasten.appendChild(fuss); }

      zurueck.addEventListener("click", function () {
        g.fragen.forEach(function (f) { f.zuruecksetzen(); });
      });
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
