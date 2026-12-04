// Harlynk Worth — portada privada: idioma, menú y formulario de inicio de sesión (solo por invitación).
(function () {
  "use strict";
  var raiz = document.documentElement, $ = function (id) { return document.getElementById(id); };
  var A = window.HarlynkAcceso, s = A.sesion();

  // Quien abre Worth desde el ícono de la pantalla de inicio y ya tiene sesión entra directo a la app.
  var instalada = window.navigator.standalone === true || (window.matchMedia && matchMedia("(display-mode: standalone)").matches);
  if (instalada && s) { location.replace("app.html"); return; }

  raiz.classList.add("js");

  // ── Idioma: el mismo ajuste que usa la app ("idioma" en localStorage).
  function idiomaInicial() {
    try { var g = localStorage.getItem("idioma"); if (g === "es" || g === "en") return g; } catch (e) {}
    return /^es\b/i.test(navigator.language || "") ? "es" : "en";
  }
  var TITULOS = { es: "Harlynk Worth — En desarrollo · fase de prueba privada", en: "Harlynk Worth — In development · private test phase" };
  function ponerIdioma(l, guardar) {
    raiz.lang = l; document.title = TITULOS[l];
    if (guardar) { try { localStorage.setItem("idioma", l); } catch (e) {} }
  }
  $("idioma").addEventListener("click", function () { ponerIdioma(raiz.lang === "es" ? "en" : "es", true); });

  // ── Menú en teléfono
  var menu = $("menu"), links = $("links");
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

  // ── Inicio de sesión
  var form = $("form-entrar");
  if (s) {
    form.innerHTML = '<h2><span class="es">Sesión iniciada</span><span class="en">Signed in</span></h2>' +
      '<p class="sub"><span class="es">Entraste como </span><span class="en">Signed in as </span><b></b></p>' +
      '<a class="btn btn-verde btn-ancho" href="app.html"><span class="es">Abrir la app</span><span class="en">Open the app</span></a>' +
      '<button class="btn btn-blanco btn-ancho" type="button" id="salir" style="margin-top:10px"><span class="es">Cerrar sesión</span><span class="en">Sign out</span></button>';
    form.querySelector("b").textContent = s.u;
    $("salir").addEventListener("click", function () { A.salir(); location.reload(); });
  } else {
    var intentos = 0, esperaHasta = 0;
    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      var err = $("error"), btn = $("btn-entrar"), u = $("usuario").value, c = $("clave").value, es = raiz.lang === "es";
      err.textContent = "";
      if (!u.trim() || !c) { err.textContent = es ? "Escribe tu usuario y tu contraseña." : "Enter your username and password."; return; }
      if (Date.now() < esperaHasta) { var seg = Math.ceil((esperaHasta - Date.now()) / 1000); err.textContent = es ? "Espera " + seg + " segundos e inténtalo de nuevo." : "Wait " + seg + " seconds and try again."; return; }
      btn.disabled = true;
      try { await A.entrar(u, c, $("recordar").checked); location.href = "app.html"; }
      catch (x) {
        intentos++; if (intentos >= 5) esperaHasta = Date.now() + 30000 * Math.pow(2, intentos - 5);
        err.textContent = x.message === "red" ? (es ? "No hay conexión. Inténtalo de nuevo." : "No connection. Please try again.") : (es ? "Usuario o contraseña incorrectos." : "Wrong username or password.");
        $("clave").value = ""; btn.disabled = false;
      }
    });
  }

  // ── Año del pie
  $("anio").textContent = String(new Date().getFullYear());
  ponerIdioma(idiomaInicial(), false);
})();
