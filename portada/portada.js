// Harlynk Worth — portada. Sin datos externos: la calculadora corre solo en el navegador y no guarda nada.
(function () {
  "use strict";
  var raiz = document.documentElement;
  var APP = "app.html";

  // Quien abre Worth desde el ícono de la pantalla de inicio entra directo a la app.
  var instalada = window.navigator.standalone === true || (window.matchMedia && matchMedia("(display-mode: standalone)").matches);
  if (instalada) { location.replace(APP); return; }

  raiz.classList.add("js");

  // ── Idioma: el mismo ajuste que usa la app ("idioma" en localStorage).
  function idiomaInicial() {
    try { var g = localStorage.getItem("idioma"); if (g === "es" || g === "en") return g; } catch (e) {}
    return /^es\b/i.test(navigator.language || "") ? "es" : "en";
  }
  var TITULOS = {
    es: "Harlynk Worth — Tu patrimonio neto, privado y seguro",
    en: "Harlynk Worth — Your net worth, private and secure",
  };
  function ponerIdioma(l, guardar) {
    raiz.lang = l;
    document.title = TITULOS[l];
    if (guardar) { try { localStorage.setItem("idioma", l); } catch (e) {} }
    calcular();
    calcularFuturo();
  }
  document.getElementById("idioma").addEventListener("click", function () { ponerIdioma(raiz.lang === "es" ? "en" : "es", true); });

  // ── Menú en teléfono
  var menu = document.getElementById("menu"), links = document.getElementById("links");
  menu.addEventListener("click", function () {
    var abierto = links.classList.toggle("abierto");
    menu.setAttribute("aria-expanded", abierto ? "true" : "false");
  });
  links.addEventListener("click", function (e) {
    if (e.target.closest("a")) { links.classList.remove("abierto"); menu.setAttribute("aria-expanded", "false"); }
  });

  // ── Aparición al bajar
  var revelar = document.querySelectorAll(".revelar");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("visto"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    revelar.forEach(function (el) { io.observe(el); });
  } else revelar.forEach(function (el) { el.classList.add("visto"); });

  // ── Calculadora
  var $ = function (id) { return document.getElementById(id); };
  var campos = document.querySelectorAll(".js-num");
  var moneda = $("moneda"), rango = $("r");

  function leer(v) {
    v = String(v || "").replace(/[^\d.,]/g, "");
    if (!v) return 0;
    // "1.250.000" o "1,250,000" → miles; "1250,5" → decimal
    var ultPunto = v.lastIndexOf("."), ultComa = v.lastIndexOf(",");
    var sepDec = ultPunto > ultComa ? "." : ",";
    var partes = v.split(sepDec);
    if (partes.length > 1 && partes[partes.length - 1].length !== 3) {
      var dec = partes.pop();
      return parseFloat(partes.join("").replace(/[.,]/g, "") + "." + dec) || 0;
    }
    return parseFloat(v.replace(/[.,]/g, "")) || 0;
  }
  function dinero(n, corto, cod) {
    cod = cod || moneda.value;
    var opc = { style: "currency", currency: cod, maximumFractionDigits: 0 };
    if (corto && Math.abs(n) >= 1e6) { opc.notation = "compact"; opc.maximumFractionDigits = 1; }
    var loc = raiz.lang === "es" ? (cod === "COP" ? "es-CO" : cod === "MXN" ? "es-MX" : cod === "EUR" ? "es-ES" : "es-US") : "en-US";
    try { return new Intl.NumberFormat(loc, opc).format(n); } catch (e) { return "$" + Math.round(n).toLocaleString(); }
  }
  function valores() {
    var o = {};
    campos.forEach(function (c) { o[c.dataset.k] = leer(c.value); });
    return o;
  }
  // Valor futuro con aportes al final de cada mes; tasa mensual equivalente a la anual.
  function futuro(pv, aporte, anual, meses) {
    var r = Math.pow(1 + anual, 1 / 12) - 1;
    if (r === 0) return pv + aporte * meses;
    var f = Math.pow(1 + r, meses);
    return pv * f + aporte * (f - 1) / r;
  }
  function mesesHastaMillon(pv, aporte, anual) {
    var meta = 1e6;
    if (pv >= meta) return 0;
    for (var m = 1; m <= 600; m++) if (futuro(pv, aporte, anual, m) >= meta) return m;
    return -1;
  }
  function calcular() {
    var v = valores();
    var activos = v.efectivo + v.inversiones + v.propiedades + v.otros;
    var deudas = v.hipoteca + v.prestamos;
    var neto = activos - deudas;
    var anual = parseFloat(rango.value) / 100;
    $("r-val").textContent = rango.value + "%";

    var el = $("neto");
    el.textContent = dinero(neto);
    el.classList.toggle("negativo", neto < 0);
    $("activos").textContent = dinero(activos, true);
    $("deudas").textContent = dinero(deudas, true);
    var total = activos + deudas;
    $("b-a").style.width = (total ? (activos / total) * 100 : 50) + "%";
    $("b-d").style.width = (total ? (deudas / total) * 100 : 50) + "%";

    // Proyección a 10 años: activos crecen a la tasa elegida y se suman los aportes. Las deudas se mantienen.
    var pts = [], max = 0, min = Infinity;
    for (var m = 0; m <= 120; m += 3) {
      var n = futuro(neto, v.mensual, anual, m);
      pts.push(n); max = Math.max(max, n); min = Math.min(min, n);
    }
    $("p10").textContent = dinero(pts[pts.length - 1], true);
    var W = 320, H = 120, pad = 8, lo = Math.min(0, min), hi = max === lo ? lo + 1 : max;
    var xy = pts.map(function (p, i) {
      return [(i / (pts.length - 1)) * W, H - pad - ((p - lo) / (hi - lo)) * (H - pad * 2)];
    });
    var d = xy.map(function (p, i) { return (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1); }).join(" ");
    $("proy-linea").setAttribute("d", d);
    $("proy-area").setAttribute("d", d + " L" + W + " " + H + " L0 " + H + " Z");

    var meses = mesesHastaMillon(neto, v.mensual, anual), txt = $("millon");
    txt.textContent = "";
    var b = document.createElement("b");
    if (moneda.value !== "USD" && moneda.value !== "EUR" && moneda.value !== "GBP" && moneda.value !== "CAD") return;
    if (meses === 0) {
      b.textContent = raiz.lang === "es" ? "¡Ya eres millonario!" : "You're already a millionaire!";
      txt.appendChild(b);
    } else if (meses > 0) {
      var anios = meses / 12;
      var cuando = anios < 1 ? (raiz.lang === "es" ? meses + " meses" : meses + " months") : (raiz.lang === "es" ? (Math.round(anios * 10) / 10).toString().replace(".", ",") + " años" : (Math.round(anios * 10) / 10) + " years");
      txt.appendChild(document.createTextNode(raiz.lang === "es" ? "A este ritmo llegarías a tu primer millón en " : "At this pace you'd reach your first million in "));
      b.textContent = cuando; txt.appendChild(b);
      txt.appendChild(document.createTextNode("."));
    }
  }
  function formatear(c) {
    var n = leer(c.value);
    c.value = n ? new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(n) : "";
  }
  campos.forEach(function (c) {
    c.addEventListener("input", calcular);
    c.addEventListener("blur", function () { formatear(c); });
    c.addEventListener("focus", function () { if (c.value === "0") c.value = ""; c.select(); });
  });
  rango.addEventListener("input", calcular);
  moneda.addEventListener("change", calcular);


  // ── Calculadora de valor futuro
  var camposFv = document.querySelectorAll(".js-fv"), monedaFv = $("moneda-fv");
  var rN = $("fv-n"), rR = $("fv-r"), rI = $("fv-i"), rG = $("fv-g");
  function valoresFv() {
    var o = {};
    camposFv.forEach(function (c) { o[c.dataset.k] = leer(c.value); });
    return o;
  }
  function num(x) { return raiz.lang === "es" ? String(x).replace(".", ",") : String(x); }
  // Simula mes a mes: interés compuesto mensual, aporte al final de cada mes, aporte sube cada 12 meses.
  function simular(inicial, mensual, anios, anual, subida) {
    var r = Math.pow(1 + anual, 1 / 12) - 1, saldo = inicial, aportado = inicial, aporte = mensual;
    var serie = [{ total: saldo, aportes: aportado }], cruce = -1;
    for (var m = 1; m <= anios * 12; m++) {
      saldo = saldo * (1 + r) + aporte;
      aportado += aporte;
      if (m % 12 === 0) {
        serie.push({ total: saldo, aportes: aportado });
        if (cruce < 0 && saldo - aportado > aportado) cruce = m / 12;
        aporte *= 1 + subida;
      }
    }
    return { total: saldo, aportes: aportado, serie: serie, cruce: cruce };
  }
  function trazo(vals, max, W, H, pad) {
    return vals.map(function (v, i) {
      var x = (i / (vals.length - 1)) * W, y = H - pad - (v / max) * (H - pad * 2);
      return (i ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1);
    }).join(" ");
  }
  function calcularFuturo() {
    var v = valoresFv(), n = parseInt(rN.value, 10), R = parseFloat(rR.value) / 100, inf = parseFloat(rI.value) / 100, g = parseFloat(rG.value) / 100;
    $("fv-n-val").textContent = n;
    $("fv-r-val").textContent = num(rR.value) + "%";
    $("fv-i-val").textContent = num(rI.value) + "%";
    $("fv-g-val").textContent = num(rG.value) + "%";
    $("fv-anios").textContent = n;
    document.querySelectorAll(".atajos button").forEach(function (b) { b.classList.toggle("activo", parseFloat(b.dataset.r) === parseFloat(rR.value)); });

    var res = simular(v.inicial, v.mensual, n, R, g), cod = monedaFv.value;
    var ganancia = res.total - res.aportes;
    $("fv-total").textContent = dinero(res.total, false, cod);
    $("fv-aportes").textContent = dinero(res.aportes, true, cod);
    $("fv-ganancia").textContent = dinero(ganancia, true, cod);
    $("fv-real").textContent = dinero(res.total / Math.pow(1 + inf, n), true, cod);
    var t = res.total || 1;
    $("fv-b-a").style.width = (res.aportes / t) * 100 + "%";
    $("fv-b-g").style.width = (Math.max(0, ganancia) / t) * 100 + "%";

    var W = 320, H = 120, pad = 8, max = Math.max(1, res.total);
    var tot = res.serie.map(function (p) { return p.total; }), apo = res.serie.map(function (p) { return p.aportes; });
    var dT = trazo(tot, max, W, H, pad), dA = trazo(apo, max, W, H, pad);
    $("fv-linea").setAttribute("d", dT);
    $("fv-area-total").setAttribute("d", dT + " L" + W + " " + H + " L0 " + H + " Z");
    $("fv-linea-m").setAttribute("d", dA);
    $("fv-area-aportes").setAttribute("d", dA + " L" + W + " " + H + " L0 " + H + " Z");
    $("fv-eje-medio").textContent = "+" + Math.round(n / 2);
    $("fv-eje-fin").textContent = "+" + n;

    var txt = $("fv-cruce"), b = document.createElement("b");
    txt.textContent = "";
    if (res.cruce > 0) {
      txt.appendChild(document.createTextNode(raiz.lang === "es" ? "Desde el año " : "From year "));
      b.textContent = res.cruce; txt.appendChild(b);
      txt.appendChild(document.createTextNode(raiz.lang === "es" ? ", tu dinero gana más que lo que tú pones. Eso es el interés compuesto." : ", your money earns more than you put in. That's compound interest."));
    } else if (ganancia > 0) {
      txt.appendChild(document.createTextNode(raiz.lang === "es" ? "Tu dinero crece " : "Your money grows "));
      b.textContent = num((Math.round((ganancia / Math.max(1, res.aportes)) * 1000) / 10).toFixed(1)) + "%"; txt.appendChild(b);
      txt.appendChild(document.createTextNode(raiz.lang === "es" ? " sobre lo que aportas. Con más años, el interés compuesto acelera." : " over what you put in. With more years, compounding speeds up."));
    }
  }
  camposFv.forEach(function (c) {
    c.addEventListener("input", calcularFuturo);
    c.addEventListener("blur", function () { formatear(c); });
    c.addEventListener("focus", function () { if (c.value === "0") c.value = ""; c.select(); });
  });
  [rN, rR, rI, rG, monedaFv].forEach(function (el) { el.addEventListener("input", calcularFuturo); el.addEventListener("change", calcularFuturo); });
  document.querySelectorAll(".atajos button").forEach(function (b) {
    b.addEventListener("click", function () { rR.value = b.dataset.r; calcularFuturo(); });
  });

  // ── Pestañas de calculadoras
  var tabs = document.querySelectorAll('.pestanas [role="tab"]');
  function abrirTab(tab, foco) {
    tabs.forEach(function (t) {
      var activa = t === tab;
      t.setAttribute("aria-selected", activa ? "true" : "false");
      t.tabIndex = activa ? 0 : -1;
      var panel = $(t.getAttribute("aria-controls"));
      panel.hidden = !activa;
      if (activa) panel.classList.add("visto");
    });
    if (foco) tab.focus();
  }
  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () { abrirTab(t); });
    t.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        abrirTab(tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length], true);
      }
    });
  });
  if (location.hash === "#valor-futuro") { abrirTab($("tab-futuro")); $("calcula").scrollIntoView(); }

  // ── Año del pie
  $("anio").textContent = String(new Date().getFullYear());

  ponerIdioma(idiomaInicial(), false);
})();
