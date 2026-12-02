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
  function dinero(n, corto) {
    var opc = { style: "currency", currency: moneda.value, maximumFractionDigits: 0 };
    if (corto && Math.abs(n) >= 1e6) { opc.notation = "compact"; opc.maximumFractionDigits = 1; }
    var loc = raiz.lang === "es" ? (moneda.value === "COP" ? "es-CO" : moneda.value === "MXN" ? "es-MX" : moneda.value === "EUR" ? "es-ES" : "es-US") : "en-US";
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

  // ── Año del pie
  $("anio").textContent = String(new Date().getFullYear());

  ponerIdioma(idiomaInicial(), false);
})();
