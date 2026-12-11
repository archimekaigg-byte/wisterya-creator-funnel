(function () {
  var $ = function (i) { return document.getElementById(i); };
  var unb = function (s) { return Uint8Array.from(atob(s), function (c) { return c.charCodeAt(0); }); };
  function el(tag, text, cls) { var e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; }
  function sum(a, k) { return (a || []).reduce(function (n, x) { return n + (x[k] || 0); }, 0); }
  var names; try { names = new Intl.DisplayNames(["it"], { type: "region" }); } catch (e) {}
  function list(title, rows, label) {
    var box = document.createDocumentFragment();
    box.appendChild(el("h3", title));
    if (!rows || !rows.length) { box.appendChild(el("div", "Ancora nessun dato", "empty")); return box; }
    rows.forEach(function (r) {
      var d = el("div", null, "row"); d.appendChild(el("span", label(r)));
      d.appendChild(el("i", r.visitors + " visitatori · " + r.pageviews + " viste")); box.appendChild(d);
    });
    return box;
  }
  function site(s) {
    var w = document.createDocumentFragment();
    w.appendChild(el("h2", s.name));
    var cards = el("div", null, "cards");
    var vis = sum(s.devices, "visitors"), pv = sum(s.days, "pageviews");
    [[vis, "Visitatori"], [pv, "Pagine viste"]].forEach(function (c) {
      var d = el("div", null, "card"); d.appendChild(el("b", String(c[0]))); d.appendChild(el("span", c[1])); cards.appendChild(d);
    });
    w.appendChild(cards);
    var byPath = {}; (s.paths || []).forEach(function (p) { byPath[p.path] = p.visitors; });
    if (s.flows && s.flows.length) {
      w.appendChild(el("h3", "Percorsi"));
      s.flows.forEach(function (f) {
        var first = f.first.reduce(function (n, p) { return n + (byPath[p] || 0); }, 0);
        var d = el("div", null, "row");
        if (f.second) {
          var second = byPath[f.second] || 0;
          d.appendChild(el("span", f.name + " (" + f.first.join(", ") + " → " + f.second + ")"));
          d.appendChild(el("i", first + " → " + second + (first ? " · " + Math.round(100 * second / first) + "%" : "")));
        } else {
          d.appendChild(el("span", f.name + " (" + f.first.join(", ") + ")"));
          d.appendChild(el("i", first + " visitatori"));
        }
        w.appendChild(d);
      });
      w.appendChild(el("p", "Primo numero: visitatori della prima pagina. Secondo: quanti arrivano alla seconda. I clic sul pulsante finale non vengono contati.", "note"));
    }
    w.appendChild(el("h3", "Visitatori per giorno"));
    var days = s.days || [], max = Math.max.apply(null, days.map(function (d) { return d.visitors; }).concat([1]));
    var bar = el("div", null, "bar"), dl = el("div", null, "dl");
    days.forEach(function (d) {
      var b = el("div"); b.style.height = Math.max(3, Math.round(100 * d.visitors / max)) + "%"; b.title = d.day + ": " + d.visitors; bar.appendChild(b);
      dl.appendChild(el("span", d.day.slice(8) + "/" + d.day.slice(5, 7)));
    });
    w.appendChild(bar); w.appendChild(dl);
    w.appendChild(list("Pagine", s.paths, function (r) { var l = (s.labels || {})[r.path]; return l ? l + " (" + r.path + ")" : r.path; }));
    w.appendChild(list("Provenienza", s.referrers, function (r) { return r.name || "Diretto / sconosciuto"; }));
    w.appendChild(list("Paesi", s.countries, function (r) { if (r.name === "Others") return "Altri paesi"; try { return names.of(r.name) || r.name; } catch (e) { return r.name; } }));
    w.appendChild(list("Dispositivi", s.devices, function (r) { return ({ mobile: "Telefono", desktop: "Computer", tablet: "Tablet" })[r.name] || "Altro"; }));
    return w;
  }
  $("f").addEventListener("submit", function (ev) {
    ev.preventDefault(); $("err").textContent = "";
    var btn = ev.target.querySelector("button"); btn.disabled = true;
    var get = function (u) { return fetch(u, { cache: "no-store" }).then(function (r) { return r.json(); }); };
    Promise.all([get("/stats/key.json"), get("/stats/data.json")]).then(function (files) {
      var k = files[0], p = files[1];
      return crypto.subtle.importKey("raw", new TextEncoder().encode($("pw").value), "PBKDF2", false, ["deriveKey"]).then(function (base) {
        return crypto.subtle.deriveKey({ name: "PBKDF2", salt: unb(k.salt), iterations: k.it, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
      }).then(function (pwKey) { return crypto.subtle.decrypt({ name: "AES-GCM", iv: unb(k.iv) }, pwKey, unb(k.ct)); })
      .then(function (pkcs8) { return crypto.subtle.importKey("pkcs8", pkcs8, { name: "RSA-OAEP", hash: "SHA-256" }, false, ["decrypt"]); })
      .then(function (priv) { return crypto.subtle.decrypt({ name: "RSA-OAEP" }, priv, unb(p.wk)); })
      .then(function (raw) { return crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["decrypt"]); })
      .then(function (aes) { return crypto.subtle.decrypt({ name: "AES-GCM", iv: unb(p.iv) }, aes, unb(p.ct)); });
    }).then(function (buf) {
      var d = JSON.parse(new TextDecoder().decode(buf));
      $("f").style.display = "none";
      $("sub").textContent = "Dati aggiornati al " + d.updated + ". Periodo: dal " + d.since + ".";
      var out = $("out"); out.textContent = ""; d.sites.forEach(function (s) { out.appendChild(site(s)); });
    }).catch(function () { $("err").textContent = "Password non corretta."; btn.disabled = false; });
  });
})();
