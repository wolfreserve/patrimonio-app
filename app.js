"use strict";
/*
 * Patrimonio — versión de prueba sin conexiones bancarias.
 * Todo se guarda CIFRADO (AES-256-GCM) en el teléfono. La llave sale de tu código
 * con PBKDF2-SHA256 (600,000 iteraciones) y solo vive en memoria mientras la app está abierta.
 * Nada se envía a ningún servidor.
 */
(() => {
  // ───────────────────────── Constantes ─────────────────────────
  const ITERACIONES = 600000;
  const BLOQUEO_MS = 2 * 60 * 1000; // se bloquea tras 2 min en segundo plano
  const DIAS_RECORDAR_RESPALDO = 7;

  const TIPOS = {
    efectivo: { clase: "activo" },
    inversiones: { clase: "activo" },
    retiro: { clase: "activo" },
    cripto: { clase: "activo" },
    inmuebles: { clase: "activo" },
    vehiculos: { clase: "activo" },
    empresas: { clase: "activo" },
    otros_activos: { clase: "activo" },
    tarjetas: { clase: "pasivo" },
    hipotecas: { clase: "pasivo" },
    prestamos: { clase: "pasivo" },
    otras_deudas: { clase: "pasivo" },
  };
  const MONEDAS = ["USD", "COP", "MXN", "EUR", "ARS", "CLP", "PEN", "DOP", "GTQ", "CRC", "UYU", "HNL", "BOB", "PYG", "NIO", "CAD", "GBP", "AUD"];

  // ───────────────────────── Idiomas ─────────────────────────
  // Inglés por defecto. La preferencia no es un dato sensible: se guarda sin cifrar
  // para poder mostrar la pantalla de bloqueo en el idioma correcto.
  const TEXTOS = {
    en: {
      locale: "en-US",
      "tipo.efectivo": "Cash & banks", "tipo.inversiones": "Investments", "tipo.retiro": "Retirement",
      "tipo.cripto": "Crypto", "tipo.inmuebles": "Real estate", "tipo.vehiculos": "Vehicles",
      "tipo.empresas": "Businesses", "tipo.otros_activos": "Other assets", "tipo.tarjetas": "Credit cards",
      "tipo.hipotecas": "Mortgages", "tipo.prestamos": "Loans", "tipo.otras_deudas": "Other debts",
      "clase.activo": "asset", "clase.pasivo": "liability",
      borrar: "Delete", limpiar: "Clear", codigo: "Code",
      tocaCampo: "Tap the field and type your code.",
      crearInstr: "Create a code of at least 6 digits. It protects your data, which is stored encrypted on this phone.",
      continuar: "Continue", preferirLetras: "I prefer a code with letters",
      importante: "Important:", avisoOlvido: "if you forget this code there is no way to recover your data. Nobody can open it without it.",
      restaurarDesde: "Restore from a backup", minimo6: "The code must be at least 6 characters.",
      repetirInstr: "Type the same code again to confirm it.", crearEntrar: "Create and enter",
      crearInstrCorta: "Create a code of at least 6 digits.", noCoinciden: "The codes don't match. Start over.",
      protegiendo: "Protecting…", abrirInstr: "Enter your code to open.", abrir: "Open",
      tieneLetras: "My code has letters: use keyboard", olvide: "I forgot my code: start over",
      confirmaOlvido1: "Without your password, saved data can't be opened. Starting over DELETES everything on this phone. Continue?",
      confirmaOlvido2: "Final confirmation: delete everything and start over? If you have a backup, you can restore it with its password.",
      espera: "Wait {s} seconds.", abriendo: "Opening…", incorrecto: "Incorrect code.",
      resumen: "Summary", cuentas: "Accounts", ajustes: "Settings", bloquear: "Lock",
      desde: "since {f}", sinRespaldoN: "More than {n} days without a backup · Back up now",
      patrimonioNeto: "Net worth", graficaVacia: "The chart appears once you record values on at least two dates.",
      activos: "Assets", deudas: "Debts", distribucion: "Asset allocation",
      sinCuentas: "You don't have any accounts yet.", primeraCuenta: "Add my first account",
      graficaAria: "Net worth over time", min: "Min.", max: "Max.",
      "rango.1M": "1M", "rango.3M": "3M", "rango.6M": "6M", "rango.YTD": "YTD", "rango.1Y": "1Y", "rango.ALL": "ALL",
      "periodo.1M": "Past month", "periodo.3M": "Past 3 months", "periodo.6M": "Past 6 months", "periodo.YTD": "Year to date", "periodo.1Y": "Past year", "periodo.ALL": "All time",
      maximo: "High", minimo: "Low", unSoloPunto: "Update your values on different dates to see your trend.",
      actualizado: "Updated {f}", sinValor: "No value",
      cuentasVacio: "Add your accounts, investments, properties and debts with the + button.",
      agregarCuenta: "Add account", editarCuenta: "Edit account", nuevaCuenta: "New account",
      nombre: "Name", ejemploNombre: "E.g. Chase savings, House, Tesla", tipo: "Type", moneda: "Currency",
      valorActual: "Current value", fecha: "Date", notaDeudas: "For debts, enter the balance you owe as a positive number.",
      guardar: "Save", agregar: "Add", cancelar: "Cancel", escribeNombre: "Enter a name.", valorInvalido: "Invalid value.",
      cuentaActualizada: "Account updated", cuentaAgregada: "Account added",
      nuevoValor: "New value", actualizarValor: "Update value", historial: "History", borrarRegistro: "Delete entry",
      eliminarCuenta: "Delete account", escribeValor: "Enter a valid value.", valorActualizado: "Value updated",
      confirmaBorrarRegistro: "Delete the entry from {f}?", confirmaEliminar: 'Delete "{n}" and all its history?',
      cuentaEliminada: "Account deleted",
      monedas: "Currencies", monedaPrincipal: "Main currency", tasa: "Colombian pesos per 1 US dollar",
      respaldo: "Backup", ultimoRespaldo: "Last backup: {f}", sinRespaldo: "You haven't made a backup yet.",
      notaRespaldo: "The backup is protected with your password. Save it to Google Drive from the Share menu.",
      respaldarAhora: "Back up now", restaurar: "Restore from backup", seguridad: "Security",
      cambiarCodigo: "Change code", exportarCSV: "Export to CSV (not encrypted)",
      borrarTodo: "Delete all data on this phone", idioma: "Language",
      pie: "Harlynk Worth · test version {v}<br/>Your data never leaves this phone except in backups you make.",
      tasaInvalida: "Invalid rate", guardado: "Saved",
      confirmaBorrarTodo: "This deletes EVERYTHING on this phone. Did you make a backup?",
      escribeBORRAR: "Type DELETE to confirm", palabraBorrar: "DELETE",
      respaldoListo: "Backup ready", noEsRespaldo: "That file is not a Harlynk Worth backup",
      restaurarTitulo: "Restore backup", restaurarInstr: "Backup from {f}. Enter the password you had when you made it, or your old code if it is from before accounts.",
      codigoRespaldo: "Backup password (or old code)", reemplaza: "This <strong>replaces</strong> all current data on this phone.",
      descifrando: "Decrypting…", respaldoRestaurado: "Backup restored", codigoRespaldoIncorrecto: "Incorrect password or code for this backup.",
      restaurarBtn: "Restore", codigoActual: "Current code", codigoNuevo: "New code", repiteNuevo: "Repeat the new code",
      notaRespaldosViejos: "Previous backups will still open with the old code.", cambiar: "Change",
      minimo6Corto: "At least 6 characters.", nuevosNoCoinciden: "The new codes don't match.",
      actualNoCorrecto: "The current password is not correct.", codigoCambiado: "Code changed",
      confirmaCSV: "The CSV is NOT encrypted: anyone who opens it will see your numbers. Continue?",
      csvCabecera: ["account", "type", "class", "currency", "date", "value"],
      necesitaHttps: "Open this app from a secure (https) address in Safari.",
      "bienvenidaTitulo": "Your net worth, private and secure.",
      "crearCuenta": "Create account",
      "registroTitulo": "Create your account",
      "migracionCuenta": "Your data is safe. Now create your account to protect it.",
      "correo": "Email",
      "contrasena": "Password",
      "contrasenaAyuda": "At least 8 characters, with letters and numbers.",
      "repiteContrasena": "Confirm password",
      "pais": "Country",
      "paisVista": "Language: {l} · Currency: {m}",
      "notaContrasena": "Your password protects your data and your backups. If you forget it, it can't be recovered, so keep it somewhere safe.",
      "correoInvalido": "Enter a valid email.",
      "contrasenaDebil": "Use at least 8 characters, with letters and numbers.",
      "contrasenasNoCoinciden": "The passwords don't match.",
      "creandoCuenta": "Creating your account…",
      "pinTitulo": "Create a 4-digit PIN",
      "pinInstr": "You'll use it to open the app quickly.",
      "pinRepite": "Enter your PIN again",
      "pinNoCoincide": "The PINs don't match. Try again.",
      "bioTitulo": "Unlock with {b}?",
      "bioInstr": "Open Harlynk Worth with {b} instead of typing your PIN. Your PIN and password keep working.",
      "activarBio": "Enable {b}",
      "ahoraNo": "Not now",
      "bioNoSoportado": "This device can't use {b} securely in this app. Use your PIN.",
      "bioError": "{b} was not set up. You can try again in Settings.",
      "bioActivado": "{b} enabled",
      "bioFallo": "{b} didn't work. Enter your PIN.",
      "huella": "fingerprint",
      "biometria": "biometrics",
      "holaDeNuevo": "Welcome back",
      "escribePin": "Enter your PIN",
      "usarBio": "Use {b}",
      "usarContrasena": "Use my password",
      "pinIncorrecto": "Incorrect PIN. {n} attempts left.",
      "pinBloqueado": "Too many incorrect PIN attempts. Sign in with your password to create a new PIN.",
      "entrarConContrasena": "Sign in with your password",
      "credencialesIncorrectas": "Incorrect email or password.",
      "entrar": "Sign in",
      "olvideContrasena": "I forgot my password: start over",
      "migracionTitulo": "New: your Harlynk Worth account",
      "migracionInstr": "Open the app with your current code one last time. Then create your account: your data stays exactly as it is.",
      "perfil": "Profile",
      "cambiarPais": "Change the language to {l} and the main currency to {m}?",
      "tasasTitulo": "Exchange rates",
      "tasaLinea": "{m} per 1 US dollar",
      "sinTasasNecesarias": "You use a single currency. Rates show up here when you add an account in another currency.",
      "faltaTasa": "Missing exchange rate for {m} · Add it in Settings",
      "tasaParaCuenta": "1 US dollar = how many {m}?",
      "cambiarContrasena": "Change password",
      "contrasenaActual": "Current password",
      "contrasenaNueva": "New password",
      "contrasenaCambiada": "Password changed",
      "notaRespaldosContrasena": "Previous backups still open with the old password.",
      "cambiarPin": "Change PIN",
      "crearPin": "Create PIN",
      "pinCambiado": "PIN updated",
      "desactivarBio": "Turn off {b}",
      "bioDesactivado": "{b} turned off",
      "verTutorial": "View tutorial",
      "saltar": "Skip",
      "siguiente": "Next",
      "anterior": "Back",
      "empezar": "Get started",
      "tut1Titulo": "Your net worth, in one place",
      "tut1Texto": "Add what you own (cash, investments, real estate, vehicles, businesses) and what you owe. Harlynk Worth shows your net worth: assets minus debts.",
      "tut2Titulo": "Add your accounts",
      "tut2Texto": "In Accounts, tap + and choose the type, currency and current value. Assets show in green and debts in red.",
      "tut3Titulo": "Update values over time",
      "tut3Texto": "Tap an account to update its value. Each update builds your history, and you can set past dates too.",
      "tut4Titulo": "Watch your progress",
      "tut4Texto": "The Summary chart shows how your net worth grows. Change the period and slide your finger to see any date.",
      "tut5Titulo": "Private and secure",
      "tut5Texto": "Everything is encrypted on your phone. Unlock with your PIN or Face ID, and back up to Google Drive from Settings: backups are protected with your password.",
    },
    es: {
      locale: "es-US",
      "tipo.efectivo": "Efectivo y bancos", "tipo.inversiones": "Inversiones", "tipo.retiro": "Retiro",
      "tipo.cripto": "Cripto", "tipo.inmuebles": "Inmuebles", "tipo.vehiculos": "Vehículos",
      "tipo.empresas": "Empresas", "tipo.otros_activos": "Otros activos", "tipo.tarjetas": "Tarjetas de crédito",
      "tipo.hipotecas": "Hipotecas", "tipo.prestamos": "Préstamos", "tipo.otras_deudas": "Otras deudas",
      "clase.activo": "activo", "clase.pasivo": "pasivo",
      borrar: "Borrar", limpiar: "Limpiar", codigo: "Código",
      tocaCampo: "Toca el campo y escribe tu código.",
      crearInstr: "Crea un código de al menos 6 números. Protege tus datos, que se guardan cifrados en este teléfono.",
      continuar: "Continuar", preferirLetras: "Prefiero un código con letras",
      importante: "Importante:", avisoOlvido: "si olvidas este código no hay forma de recuperar los datos. Nadie puede abrirlos sin él.",
      restaurarDesde: "Restaurar desde un respaldo", minimo6: "El código debe tener al menos 6 caracteres.",
      repetirInstr: "Escribe el mismo código otra vez para confirmarlo.", crearEntrar: "Crear y entrar",
      crearInstrCorta: "Crea un código de al menos 6 números.", noCoinciden: "Los códigos no coinciden. Empieza de nuevo.",
      protegiendo: "Protegiendo…", abrirInstr: "Escribe tu código para abrir.", abrir: "Abrir",
      tieneLetras: "Mi código tiene letras: usar teclado", olvide: "Olvidé mi código: empezar de cero",
      confirmaOlvido1: "Sin tu contraseña no se pueden abrir los datos guardados. Empezar de cero BORRA todo lo de este teléfono. ¿Continuar?",
      confirmaOlvido2: "Última confirmación: ¿borrar todo y empezar de cero? Si tienes un respaldo, podrás restaurarlo con su contraseña.",
      espera: "Espera {s} segundos.", abriendo: "Abriendo…", incorrecto: "Código incorrecto.",
      resumen: "Resumen", cuentas: "Cuentas", ajustes: "Ajustes", bloquear: "Bloquear",
      desde: "desde {f}", sinRespaldoN: "Hace más de {n} días sin respaldo · Respaldar ahora",
      patrimonioNeto: "Patrimonio neto", graficaVacia: "La gráfica aparece cuando registres valores en al menos dos fechas.",
      activos: "Activos", deudas: "Deudas", distribucion: "Distribución de activos",
      sinCuentas: "Aún no tienes cuentas.", primeraCuenta: "Agregar mi primera cuenta",
      graficaAria: "Evolución del patrimonio neto", min: "Mín.", max: "Máx.",
      "rango.1M": "1M", "rango.3M": "3M", "rango.6M": "6M", "rango.YTD": "Año", "rango.1Y": "1A", "rango.ALL": "Todo",
      "periodo.1M": "Último mes", "periodo.3M": "Últimos 3 meses", "periodo.6M": "Últimos 6 meses", "periodo.YTD": "En lo que va del año", "periodo.1Y": "Último año", "periodo.ALL": "Desde el inicio",
      maximo: "Máximo", minimo: "Mínimo", unSoloPunto: "Actualiza tus valores en fechas distintas para ver tu tendencia.",
      actualizado: "Actualizado {f}", sinValor: "Sin valor",
      cuentasVacio: "Agrega tus cuentas, inversiones, propiedades y deudas con el botón +.",
      agregarCuenta: "Agregar cuenta", editarCuenta: "Editar cuenta", nuevaCuenta: "Nueva cuenta",
      nombre: "Nombre", ejemploNombre: "Ej. Chase ahorros, Casa, Tesla", tipo: "Tipo", moneda: "Moneda",
      valorActual: "Valor actual", fecha: "Fecha", notaDeudas: "Para deudas escribe el saldo que debes, en positivo.",
      guardar: "Guardar", agregar: "Agregar", cancelar: "Cancelar", escribeNombre: "Escribe un nombre.", valorInvalido: "Valor inválido.",
      cuentaActualizada: "Cuenta actualizada", cuentaAgregada: "Cuenta agregada",
      nuevoValor: "Nuevo valor", actualizarValor: "Actualizar valor", historial: "Historial", borrarRegistro: "Borrar registro",
      eliminarCuenta: "Eliminar cuenta", escribeValor: "Escribe un valor válido.", valorActualizado: "Valor actualizado",
      confirmaBorrarRegistro: "¿Borrar el registro del {f}?", confirmaEliminar: '¿Eliminar "{n}" y todo su historial?',
      cuentaEliminada: "Cuenta eliminada",
      monedas: "Monedas", monedaPrincipal: "Moneda principal", tasa: "Pesos colombianos por 1 dólar",
      respaldo: "Respaldo", ultimoRespaldo: "Último respaldo: {f}", sinRespaldo: "Aún no has hecho un respaldo.",
      notaRespaldo: "El respaldo queda protegido con tu contraseña. Guárdalo en Google Drive desde el menú Compartir.",
      respaldarAhora: "Respaldar ahora", restaurar: "Restaurar desde respaldo", seguridad: "Seguridad",
      cambiarCodigo: "Cambiar código", exportarCSV: "Exportar a CSV (sin cifrar)",
      borrarTodo: "Borrar todos los datos de este teléfono", idioma: "Idioma",
      pie: "Harlynk Worth · versión de prueba {v}<br/>Tus datos nunca salen del teléfono salvo en los respaldos que tú hagas.",
      tasaInvalida: "Tasa inválida", guardado: "Guardado",
      confirmaBorrarTodo: "Esto borra TODO de este teléfono. ¿Hiciste un respaldo?",
      escribeBORRAR: "Escribe BORRAR para confirmar", palabraBorrar: "BORRAR",
      respaldoListo: "Respaldo listo", noEsRespaldo: "Ese archivo no es un respaldo de Harlynk Worth",
      restaurarTitulo: "Restaurar respaldo", restaurarInstr: "Respaldo del {f}. Escribe la contraseña que tenías cuando lo hiciste, o tu código anterior si es de antes de las cuentas.",
      codigoRespaldo: "Contraseña del respaldo (o código anterior)", reemplaza: "Esto <strong>reemplaza</strong> todos los datos actuales de este teléfono.",
      descifrando: "Descifrando…", respaldoRestaurado: "Respaldo restaurado", codigoRespaldoIncorrecto: "Contraseña o código incorrecto para este respaldo.",
      restaurarBtn: "Restaurar", codigoActual: "Código actual", codigoNuevo: "Nuevo código", repiteNuevo: "Repite el nuevo código",
      notaRespaldosViejos: "Los respaldos anteriores seguirán abriéndose con el código viejo.", cambiar: "Cambiar",
      minimo6Corto: "Mínimo 6 caracteres.", nuevosNoCoinciden: "Los códigos nuevos no coinciden.",
      actualNoCorrecto: "La contraseña actual no es correcta.", codigoCambiado: "Código cambiado",
      confirmaCSV: "El CSV NO va cifrado: cualquiera que lo abra verá tus cifras. ¿Continuar?",
      csvCabecera: ["cuenta", "tipo", "clase", "moneda", "fecha", "valor"],
      necesitaHttps: "Abre esta app desde una dirección segura (https) en Safari.",
      "bienvenidaTitulo": "Tu patrimonio, privado y seguro.",
      "crearCuenta": "Crear cuenta",
      "registroTitulo": "Crea tu cuenta",
      "migracionCuenta": "Tus datos están a salvo. Ahora crea tu cuenta para protegerlos.",
      "correo": "Correo electrónico",
      "contrasena": "Contraseña",
      "contrasenaAyuda": "Mínimo 8 caracteres, con letras y números.",
      "repiteContrasena": "Repite la contraseña",
      "pais": "País",
      "paisVista": "Idioma: {l} · Moneda: {m}",
      "notaContrasena": "Tu contraseña protege tus datos y tus respaldos. Si la olvidas no se puede recuperar, así que guárdala en un lugar seguro.",
      "correoInvalido": "Escribe un correo válido.",
      "contrasenaDebil": "Usa mínimo 8 caracteres, con letras y números.",
      "contrasenasNoCoinciden": "Las contraseñas no coinciden.",
      "creandoCuenta": "Creando tu cuenta…",
      "pinTitulo": "Crea un PIN de 4 dígitos",
      "pinInstr": "Lo usarás para abrir la app rápidamente.",
      "pinRepite": "Escribe tu PIN otra vez",
      "pinNoCoincide": "Los PIN no coinciden. Inténtalo de nuevo.",
      "bioTitulo": "¿Desbloquear con {b}?",
      "bioInstr": "Abre Harlynk Worth con {b} en vez de escribir tu PIN. Tu PIN y tu contraseña siguen funcionando.",
      "activarBio": "Activar {b}",
      "ahoraNo": "Ahora no",
      "bioNoSoportado": "Este dispositivo no puede usar {b} de forma segura en esta app. Usa tu PIN.",
      "bioError": "{b} no se activó. Puedes intentarlo de nuevo en Ajustes.",
      "bioActivado": "{b} activado",
      "bioFallo": "{b} no funcionó. Escribe tu PIN.",
      "huella": "huella",
      "biometria": "biometría",
      "holaDeNuevo": "Hola de nuevo",
      "escribePin": "Escribe tu PIN",
      "usarBio": "Usar {b}",
      "usarContrasena": "Usar mi contraseña",
      "pinIncorrecto": "PIN incorrecto. Te quedan {n} intentos.",
      "pinBloqueado": "Demasiados intentos con el PIN. Entra con tu contraseña para crear un PIN nuevo.",
      "entrarConContrasena": "Entra con tu contraseña",
      "credencialesIncorrectas": "Correo o contraseña incorrectos.",
      "entrar": "Entrar",
      "olvideContrasena": "Olvidé mi contraseña: empezar de cero",
      "migracionTitulo": "Nuevo: tu cuenta Harlynk Worth",
      "migracionInstr": "Abre la app con tu código actual por última vez. Luego crea tu cuenta: tus datos se quedan tal como están.",
      "perfil": "Perfil",
      "cambiarPais": "¿Cambiar el idioma a {l} y la moneda principal a {m}?",
      "tasasTitulo": "Tasas de cambio",
      "tasaLinea": "{m} por 1 dólar",
      "sinTasasNecesarias": "Usas una sola moneda. Las tasas aparecen aquí cuando agregues una cuenta en otra moneda.",
      "faltaTasa": "Falta la tasa de cambio de {m} · Agrégala en Ajustes",
      "tasaParaCuenta": "¿1 dólar equivale a cuántos {m}?",
      "cambiarContrasena": "Cambiar contraseña",
      "contrasenaActual": "Contraseña actual",
      "contrasenaNueva": "Nueva contraseña",
      "contrasenaCambiada": "Contraseña cambiada",
      "notaRespaldosContrasena": "Los respaldos anteriores se siguen abriendo con la contraseña anterior.",
      "cambiarPin": "Cambiar PIN",
      "crearPin": "Crear PIN",
      "pinCambiado": "PIN actualizado",
      "desactivarBio": "Desactivar {b}",
      "bioDesactivado": "{b} desactivado",
      "verTutorial": "Ver tutorial",
      "saltar": "Saltar",
      "siguiente": "Siguiente",
      "anterior": "Atrás",
      "empezar": "Empezar",
      "tut1Titulo": "Tu patrimonio, en un solo lugar",
      "tut1Texto": "Agrega lo que tienes (efectivo, inversiones, inmuebles, vehículos, empresas) y lo que debes. Harlynk Worth te muestra tu patrimonio neto: activos menos deudas.",
      "tut2Titulo": "Agrega tus cuentas",
      "tut2Texto": "En Cuentas, toca + y elige el tipo, la moneda y el valor actual. Los activos se ven en verde y las deudas en rojo.",
      "tut3Titulo": "Actualiza los valores con el tiempo",
      "tut3Texto": "Toca una cuenta para actualizar su valor. Cada actualización construye tu historial, y también puedes poner fechas pasadas.",
      "tut4Titulo": "Mira tu progreso",
      "tut4Texto": "La gráfica del Resumen muestra cómo crece tu patrimonio. Cambia el periodo y desliza el dedo para ver cualquier fecha.",
      "tut5Titulo": "Privado y seguro",
      "tut5Texto": "Todo está cifrado en tu teléfono. Desbloquea con tu PIN o Face ID, y respalda en Google Drive desde Ajustes: los respaldos quedan protegidos con tu contraseña.",
    },
  };
  const VERSION_APP = "2.0";
  let idioma = (() => {
    try {
      return localStorage.getItem("idioma") === "es" ? "es" : "en";
    } catch {
      return "en";
    }
  })();
  function t(clave, vars = {}) {
    let s = TEXTOS[idioma][clave] ?? TEXTOS.en[clave] ?? clave;
    if (typeof s !== "string") return s;
    for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, v);
    return s;
  }
  const nombreTipo = (k) => t(`tipo.${k}`);
  function cambiarIdioma(nuevo) {
    idioma = nuevo === "es" ? "es" : "en";
    try {
      localStorage.setItem("idioma", idioma);
    } catch {
      /* sin almacenamiento: solo dura esta sesión */
    }
    document.documentElement.lang = idioma;
  }
  document.documentElement.lang = idioma;

  const enc = new TextEncoder();
  const dec = new TextDecoder();
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // ───────────────────────── Estado ─────────────────────────
  let llave = null; // CryptoKey, solo en memoria
  let datos = null; // datos descifrados, solo en memoria
  let vista = "resumen";
  let ocultoDesde = 0;
  let intentosFallidos = 0;
  let esperaHasta = 0;

  // ───────────────────────── Utilidades ─────────────────────────
  const esc = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const isoLocal = (d) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const hoy = () => isoLocal(new Date());
  const nuevoId = () => crypto.randomUUID();
  const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
  const desdeB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

  function dinero(valor, moneda, decimales = 0) {
    return new Intl.NumberFormat(t("locale"), {
      style: "currency",
      currency: moneda,
      minimumFractionDigits: decimales,
      maximumFractionDigits: decimales,
    }).format(valor);
  }
  function fechaCorta(iso) {
    const [a, m, d] = iso.split("-").map(Number);
    return new Date(a, m - 1, d).toLocaleDateString(t("locale"), { day: "numeric", month: "short", year: "numeric" });
  }
  function aviso(texto) {
    const el = $("#aviso");
    el.textContent = texto;
    el.classList.remove("oculto");
    clearTimeout(aviso.t);
    aviso.t = setTimeout(() => el.classList.add("oculto"), 2600);
  }
  function leerNumero(texto) {
    // Acepta "1,234.56" y "1234,56"
    let t = String(texto).trim().replace(/[^\d.,-]/g, "");
    if (t.includes(",") && t.includes(".")) t = t.replace(/,/g, "");
    else if (t.includes(",")) t = /,\d{1,2}$/.test(t) ? t.replace(",", ".") : t.replace(/,/g, "");
    const n = Number(t);
    return Number.isFinite(n) ? n : NaN;
  }

  // ───────────────────────── Almacén (IndexedDB) ─────────────────────────
  const almacen = {
    db: null,
    abrir() {
      if (this.db) return Promise.resolve(this.db);
      return new Promise((ok, mal) => {
        const r = indexedDB.open("patrimonio", 1);
        r.onupgradeneeded = () => r.result.createObjectStore("kv");
        r.onsuccess = () => ok((this.db = r.result));
        r.onerror = () => mal(r.error);
      });
    },
    async obtener(k) {
      const db = await this.abrir();
      return new Promise((ok, mal) => {
        const r = db.transaction("kv").objectStore("kv").get(k);
        r.onsuccess = () => ok(r.result);
        r.onerror = () => mal(r.error);
      });
    },
    async guardar(k, v) {
      const db = await this.abrir();
      return new Promise((ok, mal) => {
        const t = db.transaction("kv", "readwrite");
        t.objectStore("kv").put(v, k);
        t.oncomplete = () => ok();
        t.onerror = () => mal(t.error);
      });
    },
    async borrar(k) {
      const db = await this.abrir();
      return new Promise((ok) => {
        const t = db.transaction("kv", "readwrite");
        t.objectStore("kv").delete(k);
        t.oncomplete = () => ok();
      });
    },
  };

  // ───────────────────────── Bóveda (v2) ─────────────────────────
  // Una llave maestra aleatoria (AES-256-GCM) cifra los datos. Esa llave se guarda
  // "envuelta" (cifrada) por separado con: la contraseña, el PIN y Face ID/huella (WebAuthn PRF).
  // Cualquiera de las tres abre la bóveda. Los respaldos llevan solo la envoltura de la contraseña.
  const MAX_FALLOS_PIN = 5;
  let reg = null; // registro de la bóveda en memoria

  async function derivarLlave(codigo, salBytes) {
    const base = await crypto.subtle.importKey("raw", enc.encode(codigo), "PBKDF2", false, ["deriveKey"]);
    return crypto.subtle.deriveKey(
      { name: "PBKDF2", salt: salBytes, iterations: ITERACIONES, hash: "SHA-256" },
      base,
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt", "decrypt"],
    );
  }
  async function cifrar(k, obj) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, k, enc.encode(JSON.stringify(obj)));
    return { iv: b64(iv), ct: b64(ct) };
  }
  async function descifrar(k, iv, ct) {
    const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: desdeB64(iv) }, k, desdeB64(ct));
    return JSON.parse(dec.decode(pt));
  }
  const aleatorio = (n) => crypto.getRandomValues(new Uint8Array(n));
  const nuevaMaestra = () => crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt", "decrypt"]);
  async function envolver(kek, mk) {
    const crudo = await crypto.subtle.exportKey("raw", mk);
    const iv = aleatorio(12);
    const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, kek, crudo);
    return { iv: b64(iv), ct: b64(ct) };
  }
  async function desenvolver(kek, env) {
    const crudo = await crypto.subtle.decrypt({ name: "AES-GCM", iv: desdeB64(env.iv) }, kek, desdeB64(env.ct));
    return crypto.subtle.importKey("raw", crudo, { name: "AES-GCM" }, true, ["encrypt", "decrypt"]);
  }
  async function envolturaSecreto(secreto, mk) {
    const s = aleatorio(16);
    return { sal: b64(s), ...(await envolver(await derivarLlave(secreto, s), mk)) };
  }
  const abrirEnvoltura = async (secreto, env) => desenvolver(await derivarLlave(secreto, desdeB64(env.sal)), env);

  function datosVacios() {
    return { version: 2, perfil: {}, ajustes: { monedaBase: "USD", tasas: {}, ultimoRespaldo: null }, cuentas: [] };
  }
  /** Lleva datos de versiones anteriores al formato actual sin perder nada. */
  function normalizarDatos(d) {
    d.ajustes = d.ajustes || {};
    d.ajustes.tasas = d.ajustes.tasas || {};
    if (d.ajustes.tasaCOP && !d.ajustes.tasas.COP) d.ajustes.tasas.COP = d.ajustes.tasaCOP;
    delete d.ajustes.tasaCOP;
    d.perfil = d.perfil || {};
    d.cuentas = d.cuentas || [];
    d.version = 2;
    return d;
  }

  const guardarRegistro = () => almacen.guardar("boveda2", reg);
  async function guardarDatos() {
    reg.datos = await cifrar(llave, datos);
    await guardarRegistro();
  }

  async function crearCuenta({ correo, contrasena, pais }, datosIniciales) {
    const mk = await nuevaMaestra();
    datos = normalizarDatos(datosIniciales || datosVacios());
    datos.perfil = { ...datos.perfil, correo, pais };
    reg = {
      v: 2,
      correo,
      pais,
      datos: await cifrar(mk, datos),
      claves: { contrasena: await envolturaSecreto(contrasena, mk), pin: null, bio: null },
      pinFallos: 0,
    };
    await guardarRegistro();
    llave = mk;
  }

  async function abrirConLlave(mk) {
    datos = normalizarDatos(await descifrar(mk, reg.datos.iv, reg.datos.ct));
    llave = mk;
  }
  async function abrirConContrasena(correo, contrasena) {
    reg = await almacen.obtener("boveda2");
    if (correo.trim().toLowerCase() !== reg.correo) throw new Error("credenciales");
    await abrirConLlave(await abrirEnvoltura(contrasena, reg.claves.contrasena));
    reg.pinFallos = 0;
    await guardarRegistro();
  }
  async function abrirConPin(pin) {
    reg = await almacen.obtener("boveda2");
    try {
      await abrirConLlave(await abrirEnvoltura(pin, reg.claves.pin));
      reg.pinFallos = 0;
      await guardarRegistro();
    } catch {
      reg.pinFallos = (reg.pinFallos || 0) + 1;
      if (reg.pinFallos >= MAX_FALLOS_PIN) reg.claves.pin = null; // a partir de aquí, solo con contraseña
      await guardarRegistro();
      throw new Error("pin");
    }
  }
  async function ponerPin(pin) {
    reg.claves.pin = await envolturaSecreto(pin, llave);
    reg.pinFallos = 0;
    await guardarRegistro();
  }
  async function cambiarContrasena(actual, nueva) {
    await abrirEnvoltura(actual, reg.claves.contrasena); // falla si la actual no es correcta
    reg.claves.contrasena = await envolturaSecreto(nueva, llave);
    await guardarRegistro();
  }

  // ── Face ID / huella con passkeys (WebAuthn PRF): la cara o el dedo producen la llave.
  const nombreBio = () =>
    /iPhone|iPad/.test(navigator.userAgent) ? "Face ID" : /Android/.test(navigator.userAgent) ? t("huella") : t("biometria");
  async function soportaBio() {
    try {
      return !!(window.PublicKeyCredential && (await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()));
    } catch {
      return false;
    }
  }
  async function kekDesdePrf(salida) {
    const base = await crypto.subtle.importKey("raw", salida, "HKDF", false, ["deriveKey"]);
    return crypto.subtle.deriveKey(
      { name: "HKDF", hash: "SHA-256", salt: enc.encode("harlynk-worth"), info: enc.encode("llave-biometrica") },
      base,
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt", "decrypt"],
    );
  }
  async function salidaPrf(credId, salPrf) {
    const a = await navigator.credentials.get({
      publicKey: {
        challenge: aleatorio(32),
        allowCredentials: [{ type: "public-key", id: credId }],
        userVerification: "required",
        timeout: 60000,
        extensions: { prf: { eval: { first: salPrf } } },
      },
    });
    const r = a.getClientExtensionResults().prf?.results?.first;
    if (!r) throw new Error("sin-prf");
    return r;
  }
  async function activarBio() {
    const salPrf = aleatorio(32);
    const cred = await navigator.credentials.create({
      publicKey: {
        rp: { name: "Harlynk Worth" },
        user: { id: aleatorio(16), name: reg.correo, displayName: reg.correo },
        challenge: aleatorio(32),
        pubKeyCredParams: [
          { type: "public-key", alg: -7 },
          { type: "public-key", alg: -257 },
        ],
        authenticatorSelection: { authenticatorAttachment: "platform", residentKey: "preferred", userVerification: "required" },
        timeout: 60000,
        extensions: { prf: { eval: { first: salPrf } } },
      },
    });
    const ext = cred.getClientExtensionResults().prf;
    if (!ext || (!ext.enabled && !ext.results)) throw new Error("sin-prf");
    const salida = ext.results?.first || (await salidaPrf(cred.rawId, salPrf));
    reg.claves.bio = { credId: b64(cred.rawId), salPrf: b64(salPrf), ...(await envolver(await kekDesdePrf(salida), llave)) };
    await guardarRegistro();
  }
  async function abrirConBio() {
    reg = await almacen.obtener("boveda2");
    const b = reg.claves.bio;
    const salida = await salidaPrf(desdeB64(b.credId), desdeB64(b.salPrf));
    await abrirConLlave(await desenvolver(await kekDesdePrf(salida), b));
    reg.pinFallos = 0;
    await guardarRegistro();
  }

  // ── Bóveda anterior (v1, con código): solo para pasar los datos a la cuenta nueva.
  async function abrirBovedaV1(codigo) {
    const b = await almacen.obtener("boveda");
    return descifrar(await derivarLlave(codigo, desdeB64(b.sal)), b.iv, b.ct);
  }

  function bloquear() {
    llave = null;
    datos = null;
    cerrarHoja();
    iniciar();
  }

  // ───────────────────────── Países, idioma y moneda ─────────────────────────
  const PAISES = [
    ["US", "en", "USD"], ["CO", "es", "COP"], ["MX", "es", "MXN"], ["ES", "es", "EUR"], ["AR", "es", "ARS"],
    ["CL", "es", "CLP"], ["PE", "es", "PEN"], ["EC", "es", "USD"], ["PA", "es", "USD"], ["PR", "es", "USD"],
    ["DO", "es", "DOP"], ["GT", "es", "GTQ"], ["CR", "es", "CRC"], ["UY", "es", "UYU"], ["VE", "es", "USD"],
    ["SV", "es", "USD"], ["HN", "es", "HNL"], ["BO", "es", "BOB"], ["PY", "es", "PYG"], ["NI", "es", "NIO"],
    ["CA", "en", "CAD"], ["GB", "en", "GBP"], ["AU", "en", "AUD"],
  ].map(([c, l, m]) => ({ c, l, m }));
  const nombrePais = (c) => {
    try {
      return new Intl.DisplayNames([idioma], { type: "region" }).of(c);
    } catch {
      return c;
    }
  };
  const nombreMoneda = (m) => {
    try {
      return new Intl.DisplayNames([idioma], { type: "currency" }).of(m);
    } catch {
      return m;
    }
  };
  const paisInfo = (c) => PAISES.find((p) => p.c === c) || PAISES[0];
  function paisSugerido() {
    const region = (navigator.language || "").split("-")[1]?.toUpperCase();
    return PAISES.some((p) => p.c === region) ? region : "US";
  }
  const opcionesPais = (sel) =>
    [...PAISES]
      .sort((a, b) => nombrePais(a.c).localeCompare(nombrePais(b.c), idioma))
      .map((p) => `<option value="${p.c}" ${p.c === sel ? "selected" : ""}>${esc(nombrePais(p.c))}</option>`)
      .join("");
  const nombreIdioma = (l) => (l === "es" ? "Español" : "English");

  // ───────────────────────── Pantallas de acceso ─────────────────────────
  const encabezado = () => `
    <div class="encabezado-marca">
      <img src="iconos/icono-192.png" alt="" />
      <h1 class="marca"><span class="marca-a">HARLYNK</span> <span class="marca-b">WORTH</span></h1>
      <p class="por-harlynk">BY HARLYNK TECHNOLOGIES</p>
    </div>`;
  const botonIdioma = () =>
    `<button class="enlace" id="boton-idioma">${idioma === "en" ? "Español" : "English"}</button>`;
  function conectarBotonIdioma(repintar) {
    $("#boton-idioma").onclick = () => {
      cambiarIdioma(idioma === "en" ? "es" : "en");
      repintar();
    };
  }
  function pantalla(html) {
    document.querySelector(".nav")?.remove();
    $(".flotante")?.remove();
    $("#app").innerHTML = `<div class="bloqueo">${html}</div>`;
    window.scrollTo(0, 0);
  }

  // Teclado numérico propio (iOS a veces no muestra el teclado en apps de pantalla de inicio).
  const tecladoHTML = () => `
    <div class="teclado" id="teclado">
      ${["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => `<button class="tecla" data-d="${d}">${d}</button>`).join("")}
      <button class="tecla tenue" data-d="borrar" aria-label="${t("borrar")}">⌫</button>
      <button class="tecla" data-d="0">0</button>
      <button class="tecla tenue" data-d="limpiar" aria-label="${t("limpiar")}">C</button>
    </div>`;
  /** PIN de 4 dígitos con puntos; llama alCompletar(pin) al cuarto dígito. */
  const pinHTML = () => `<div class="puntos" id="puntos" aria-live="polite">${'<i></i>'.repeat(4)}</div>${tecladoHTML()}`;
  function conectarPin(alCompletar) {
    let valor = "";
    let ocupado = false;
    const pintarPuntos = () => $$("#puntos i").forEach((p, i) => p.classList.toggle("lleno", i < valor.length));
    $$(".tecla").forEach(
      (b) =>
        (b.onclick = async () => {
          if (ocupado) return;
          const d = b.dataset.d;
          if (d === "borrar") valor = valor.slice(0, -1);
          else if (d === "limpiar") valor = "";
          else if (valor.length < 4) valor += d;
          $("#err") && ($("#err").textContent = "");
          pintarPuntos();
          if (valor.length === 4) {
            ocupado = true;
            const v = valor;
            await alCompletar(v);
            valor = "";
            ocupado = false;
            pintarPuntos();
          }
        }),
    );
  }
  function sacudir() {
    const p = $("#puntos");
    if (!p) return;
    p.classList.remove("error");
    void p.offsetWidth;
    p.classList.add("error");
  }

  async function iniciar() {
    if (await almacen.obtener("boveda2")) return pintarAcceso();
    if (await almacen.obtener("boveda")) return pintarMigracion();
    pintarBienvenida();
  }

  // ── Usuario nuevo
  function pintarBienvenida() {
    pantalla(`
      ${encabezado()}
      <p class="lema centrado">${t("bienvenidaTitulo")}</p>
      <button class="btn" id="crear-cuenta">${t("crearCuenta")}</button>
      <button class="btn secundario" id="restaurar">${t("restaurarDesde")}</button>
      <input type="file" id="archivo" accept="application/json,.json" class="oculto" />
      <div class="centrado">${botonIdioma()}</div>`);
    $("#crear-cuenta").onclick = () => pintarRegistro();
    $("#restaurar").onclick = () => $("#archivo").click();
    $("#archivo").onchange = (e) => restaurarRespaldo(e.target.files[0], true);
    conectarBotonIdioma(pintarBienvenida);
  }

  /** Formulario de cuenta. datosPrevios: datos que ya existen (migración o respaldo antiguo). */
  function pintarRegistro(datosPrevios, valores = {}) {
    const pais = valores.pais || paisSugerido();
    const mostrarPais = () => {
      const p = paisInfo($("#pais").value);
      $("#pais-vista").textContent = t("paisVista", { l: nombreIdioma(p.l), m: `${p.m} · ${nombreMoneda(p.m)}` });
    };
    pantalla(`
      ${encabezado()}
      <h2 class="centrado">${datosPrevios ? t("migracionCuenta") : t("registroTitulo")}</h2>
      <label for="correo">${t("correo")}</label>
      <input id="correo" type="email" inputmode="email" autocomplete="username" autocapitalize="off" value="${esc(valores.correo || "")}" />
      <label for="clave1">${t("contrasena")}</label>
      <input id="clave1" type="password" autocomplete="new-password" />
      <p class="ayuda">${t("contrasenaAyuda")}</p>
      <label for="clave2">${t("repiteContrasena")}</label>
      <input id="clave2" type="password" autocomplete="new-password" />
      <label for="pais">${t("pais")}</label>
      <select id="pais">${opcionesPais(pais)}</select>
      <p class="ayuda" id="pais-vista"></p>
      <div class="nota">${t("notaContrasena")}</div>
      <div class="error" id="err"></div>
      <button class="btn" id="continuar">${t("continuar")}</button>
      ${datosPrevios ? "" : `<button class="btn secundario" id="volver">${t("cancelar")}</button>`}`);
    mostrarPais();
    $("#pais").onchange = () => {
      // Cambiar de país cambia el idioma de la app al instante.
      const p = paisInfo($("#pais").value);
      if (p.l !== idioma) {
        cambiarIdioma(p.l);
        return pintarRegistro(datosPrevios, { correo: $("#correo").value, pais: p.c });
      }
      mostrarPais();
    };
    $("#volver") && ($("#volver").onclick = pintarBienvenida);
    $("#continuar").onclick = async () => {
      const correo = $("#correo").value.trim().toLowerCase();
      const c1 = $("#clave1").value;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(correo)) return ($("#err").textContent = t("correoInvalido"));
      if (c1.length < 8 || !/[A-Za-z]/.test(c1) || !/\d/.test(c1)) return ($("#err").textContent = t("contrasenaDebil"));
      if (c1 !== $("#clave2").value) return ($("#err").textContent = t("contrasenasNoCoinciden"));
      const p = paisInfo($("#pais").value);
      $("#continuar").disabled = true;
      $("#continuar").textContent = t("creandoCuenta");
      const base = datosPrevios ? normalizarDatos(datosPrevios) : datosVacios();
      if (!datosPrevios) base.ajustes.monedaBase = p.m; // usuario nuevo: moneda de su país
      cambiarIdioma(p.l);
      await crearCuenta({ correo, contrasena: c1, pais: p.c }, base);
      if (datosPrevios) await almacen.borrar("boveda"); // ya migrados y protegidos con la cuenta nueva
      pedirAlmacenamientoPersistente();
      pintarCrearPin(() => pintarOfrecerBio(() => pintarTutorial(entrar)));
    };
  }

  function pintarCrearPin(despues, cancelable) {
    let primero = null;
    pantalla(`
      ${encabezado()}
      <h2 class="centrado" id="pin-titulo">${t("pinTitulo")}</h2>
      <p class="tenue centrado" id="pin-instr">${t("pinInstr")}</p>
      <div class="error centrado" id="err"></div>
      ${pinHTML()}
      ${cancelable ? `<button class="btn secundario" id="cancelar-pin">${t("cancelar")}</button>` : ""}`);
    $("#cancelar-pin") && ($("#cancelar-pin").onclick = despues);
    conectarPin(async (pin) => {
      if (primero === null) {
        primero = pin;
        $("#pin-titulo").textContent = t("pinRepite");
        return;
      }
      if (pin !== primero) {
        primero = null;
        $("#pin-titulo").textContent = t("pinTitulo");
        $("#err").textContent = t("pinNoCoincide");
        return sacudir();
      }
      await ponerPin(pin);
      despues();
    });
  }

  async function pintarOfrecerBio(despues) {
    if (!(await soportaBio())) return despues();
    const b = nombreBio();
    pantalla(`
      ${encabezado()}
      <div class="icono-bio" aria-hidden="true">${ICONO.bio}</div>
      <h2 class="centrado">${t("bioTitulo", { b })}</h2>
      <p class="tenue centrado">${t("bioInstr", { b })}</p>
      <div class="error centrado" id="err"></div>
      <button class="btn" id="activar">${t("activarBio", { b })}</button>
      <button class="btn secundario" id="ahora-no">${t("ahoraNo")}</button>`);
    $("#ahora-no").onclick = despues;
    $("#activar").onclick = async () => {
      try {
        await activarBio();
        aviso(t("bioActivado", { b }));
        despues();
      } catch (e) {
        $("#err").textContent = e.message === "sin-prf" ? t("bioNoSoportado", { b }) : t("bioError", { b });
      }
    };
  }

  // ── Usuario que vuelve
  async function pintarAcceso(forzarContrasena) {
    reg = await almacen.obtener("boveda2");
    if (forzarContrasena || !reg.claves.pin) return pintarAccesoContrasena(!reg.claves.pin && !forzarContrasena);
    const b = nombreBio();
    pantalla(`
      ${encabezado()}
      <p class="tenue centrado">${t("holaDeNuevo")} · ${esc(ocultarCorreo(reg.correo))}</p>
      <h2 class="centrado">${t("escribePin")}</h2>
      <div class="error centrado" id="err"></div>
      ${pinHTML()}
      ${reg.claves.bio ? `<button class="btn" id="usar-bio">${ICONO.bio}<span>${t("usarBio", { b })}</span></button>` : ""}
      <button class="enlace centrado-bloque" id="usar-clave">${t("usarContrasena")}</button>`);
    conectarPin(async (pin) => {
      try {
        await abrirConPin(pin);
        entrar();
      } catch {
        sacudir();
        if (!reg.claves.pin) return pintarAccesoContrasena(true);
        $("#err").textContent = t("pinIncorrecto", { n: MAX_FALLOS_PIN - reg.pinFallos });
      }
    });
    $("#usar-clave").onclick = () => pintarAccesoContrasena(false);
    if (reg.claves.bio) {
      $("#usar-bio").onclick = async () => {
        try {
          await abrirConBio();
          entrar();
        } catch {
          $("#err").textContent = t("bioFallo", { b });
        }
      };
    }
  }
  function ocultarCorreo(c) {
    const [u, d] = (c || "").split("@");
    return u ? `${u.slice(0, 2)}•••@${d}` : "";
  }

  function pintarAccesoContrasena(pinBloqueado) {
    pantalla(`
      ${encabezado()}
      <h2 class="centrado">${t("entrarConContrasena")}</h2>
      ${pinBloqueado ? `<div class="nota">${t("pinBloqueado")}</div>` : ""}
      <label for="correo">${t("correo")}</label>
      <input id="correo" type="email" inputmode="email" autocomplete="username" autocapitalize="off" value="${esc(reg?.correo || "")}" />
      <label for="clave">${t("contrasena")}</label>
      <input id="clave" type="password" autocomplete="current-password" />
      <div class="error" id="err"></div>
      <button class="btn" id="entrar">${t("entrar")}</button>
      ${reg?.claves?.pin ? `<button class="btn secundario" id="volver-pin">${t("escribePin")}</button>` : ""}
      <button class="enlace peligro-texto centrado-bloque" id="olvide">${t("olvideContrasena")}</button>
      <div class="centrado">${botonIdioma()}</div>`);
    conectarBotonIdioma(() => pintarAccesoContrasena(pinBloqueado));
    $("#volver-pin") && ($("#volver-pin").onclick = () => pintarAcceso());
    const intentar = async () => {
      const ahora = Date.now();
      if (ahora < esperaHasta) return ($("#err").textContent = t("espera", { s: Math.ceil((esperaHasta - ahora) / 1000) }));
      $("#entrar").disabled = true;
      $("#entrar").textContent = t("abriendo");
      try {
        await abrirConContrasena($("#correo").value, $("#clave").value);
        intentosFallidos = 0;
        if (!reg.claves.pin) return pintarCrearPin(entrar, true); // PIN bloqueado: crear uno nuevo
        entrar();
      } catch {
        intentosFallidos++;
        if (intentosFallidos >= 5) esperaHasta = Date.now() + 30000 * 2 ** (intentosFallidos - 5);
        $("#err").textContent = t("credencialesIncorrectas");
        $("#entrar").disabled = false;
        $("#entrar").textContent = t("entrar");
        $("#clave").value = "";
      }
    };
    $("#entrar").onclick = intentar;
    $("#clave").onkeydown = (e) => e.key === "Enter" && intentar();
    $("#olvide").onclick = async () => {
      if (!confirm(t("confirmaOlvido1"))) return;
      if (!confirm(t("confirmaOlvido2"))) return;
      await almacen.borrar("boveda2");
      await almacen.borrar("boveda");
      reg = null;
      pintarBienvenida();
    };
  }

  // ── Migración desde la versión con código de 6 dígitos
  function pintarMigracion() {
    pantalla(`
      ${encabezado()}
      <h2 class="centrado">${t("migracionTitulo")}</h2>
      <p class="tenue centrado">${t("migracionInstr")}</p>
      <input id="cod" type="password" autocomplete="off" readonly aria-label="${t("codigo")}" />
      <div class="error" id="err"></div>
      ${tecladoHTML()}
      <button class="btn" id="abrir">${t("abrir")}</button>
      <button class="btn secundario" id="cambiar-teclado">${t("tieneLetras")}</button>`);
    $$(".tecla").forEach(
      (b) =>
        (b.onclick = () => {
          const c = $("#cod");
          if (b.dataset.d === "borrar") c.value = c.value.slice(0, -1);
          else if (b.dataset.d === "limpiar") c.value = "";
          else if (c.value.length < 64) c.value += b.dataset.d;
          $("#err").textContent = "";
        }),
    );
    $("#cambiar-teclado").onclick = () => {
      const nuevo = document.createElement("input");
      Object.assign(nuevo, { id: "cod", type: "password", autocomplete: "current-password" });
      $("#cod").replaceWith(nuevo);
      $("#teclado").classList.add("oculto");
      $("#cambiar-teclado").classList.add("oculto");
      $("#err").textContent = t("tocaCampo");
    };
    $("#abrir").onclick = async () => {
      $("#abrir").disabled = true;
      $("#abrir").textContent = t("abriendo");
      try {
        const viejos = await abrirBovedaV1($("#cod").value);
        pintarRegistro(viejos);
      } catch {
        $("#err").textContent = t("incorrecto");
        $("#abrir").disabled = false;
        $("#abrir").textContent = t("abrir");
        $("#cod").value = "";
      }
    };
  }

  function pedirAlmacenamientoPersistente() {
    navigator.storage?.persist?.().catch(() => {});
  }

  // ───────────────────────── Tutorial ─────────────────────────
  function pintarTutorial(alTerminar) {
    const pasos = [1, 2, 3, 4, 5];
    let i = 0;
    const pintarPaso = () => {
      const n = pasos[i];
      pantalla(`
        <div class="tutorial">
          <button class="enlace saltar" id="saltar">${t("saltar")}</button>
          <div class="tut-icono" aria-hidden="true">${ICONO[`tut${n}`]}</div>
          <p class="etiqueta centrado">${i + 1} / ${pasos.length}</p>
          <h2 class="centrado">${t(`tut${n}Titulo`)}</h2>
          <p class="tut-texto centrado">${t(`tut${n}Texto`)}</p>
          <div class="tut-puntos">${pasos.map((_, k) => `<i class="${k === i ? "activo" : ""}"></i>`).join("")}</div>
          <button class="btn" id="siguiente">${i === pasos.length - 1 ? t("empezar") : t("siguiente")}</button>
          ${i > 0 ? `<button class="btn secundario" id="anterior">${t("anterior")}</button>` : ""}
        </div>`);
      $("#saltar").onclick = alTerminar;
      $("#siguiente").onclick = () => (i === pasos.length - 1 ? alTerminar() : (i++, pintarPaso()));
      $("#anterior") && ($("#anterior").onclick = () => (i--, pintarPaso()));
    };
    pintarPaso();
  }

  // ───────────────────────── Cálculos ─────────────────────────
  /** Tasas guardadas como "unidades de la moneda por 1 dólar". Sin tasa conocida no se convierte (cuenta 0). */
  const tasaDe = (m) => (m === "USD" ? 1 : datos.ajustes.tasas?.[m]);
  function convertir(valor, de, a) {
    if (de === a) return valor;
    const td = tasaDe(de);
    const ta = tasaDe(a);
    if (!(td > 0) || !(ta > 0)) return 0;
    return (valor / td) * ta;
  }
  function valorActual(c) {
    if (!c.valores.length) return 0;
    return [...c.valores].sort((a, b) => a.fecha.localeCompare(b.fecha)).at(-1).valor;
  }
  function valorEnFecha(c, fecha) {
    let v = null;
    for (const e of [...c.valores].sort((a, b) => a.fecha.localeCompare(b.fecha))) {
      if (e.fecha <= fecha) v = e.valor;
    }
    return v ?? 0;
  }
  const signo = (c) => (TIPOS[c.tipo]?.clase === "pasivo" ? -1 : 1);

  function totales() {
    const base = datos.ajustes.monedaBase;
    let activos = 0;
    let pasivos = 0;
    for (const c of datos.cuentas) {
      const v = convertir(valorActual(c), c.moneda, base);
      if (signo(c) > 0) activos += v;
      else pasivos += v;
    }
    return { activos, pasivos, neto: activos - pasivos };
  }

  function historialNeto() {
    const base = datos.ajustes.monedaBase;
    const fechas = [...new Set(datos.cuentas.flatMap((c) => c.valores.map((v) => v.fecha)))].sort();
    return fechas.map((f) => ({
      fecha: f,
      neto: datos.cuentas.reduce((s, c) => s + signo(c) * convertir(valorEnFecha(c, f), c.moneda, base), 0),
    }));
  }

  // ───────────────────────── Íconos ─────────────────────────
  const ICONO = {
    bio: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M7 3H5a2 2 0 0 0-2 2v2M17 3h2a2 2 0 0 1 2 2v2M7 21H5a2 2 0 0 1-2-2v-2M17 21h2a2 2 0 0 0 2-2v-2"/><path d="M9 9v1.5M15 9v1.5M12 9v4.5h-1M9.5 16.5c1.5 1 3.5 1 5 0"/></svg>',
    tut1: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M8 40h32M12 40V22M20 40V14M28 40V18M36 40V8"/></svg>',
    tut2: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><rect x="7" y="11" width="34" height="26" rx="5"/><path d="M7 19h34M24 25v8M20 29h8"/></svg>',
    tut3: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M10 38V12M10 38h30"/><path d="M14 32l7-8 6 5 11-13"/><circle cx="38" cy="16" r="2.5"/></svg>',
    tut4: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M8 34c4-12 10-18 16-18s9 4 16-6"/><path d="M28 38h12"/><circle cx="24" cy="16" r="3"/><path d="M24 19v19" stroke-dasharray="2 4"/></svg>',
    tut5: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M24 5l15 6v11c0 10-6.5 17-15 21-8.5-4-15-11-15-21V11z"/><path d="M17 24l5 5 9-10"/></svg>',
    resumen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 17l6-6 4 4 8-8"/><path d="M14 7h7v7"/></svg>',
    cuentas: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18"/></svg>',
    ajustes: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
    candado: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
  };

  // ───────────────────────── App principal ─────────────────────────
  function entrar() {
    vista = "resumen";
    pintarNav();
    pintar();
  }

  function pintarNav() {
    document.querySelector(".nav")?.remove();
    const nav = document.createElement("nav");
    nav.className = "nav";
    nav.innerHTML = ["resumen", "cuentas", "ajustes"]
      .map((v) => `<button data-v="${v}">${ICONO[v]}${t(v)}</button>`)
      .join("");
    document.body.appendChild(nav);
    $$("button", nav).forEach((b) => (b.onclick = () => ((vista = b.dataset.v), pintar())));
  }

  function pintar() {
    $$(".nav button").forEach((b) => b.classList.toggle("activo", b.dataset.v === vista));
    $(".flotante")?.remove();
    if (vista === "resumen") pintarResumen();
    else if (vista === "cuentas") pintarCuentas();
    else pintarAjustes();
    window.scrollTo(0, 0);
  }

  function cabeza(titulo) {
    return `<div class="cabeza"><h1>${titulo}</h1><button class="icono-btn" id="candado" aria-label="${t("bloquear")}">${ICONO.candado}</button></div>`;
  }
  function conectarCandado() {
    $("#candado").onclick = bloquear;
  }

  // ── Resumen
  const RANGOS = ["1M", "3M", "6M", "YTD", "1Y", "ALL"];
  const COLOR_SUBE = "#34d399";
  const COLOR_BAJA = "#f87171";
  let rango = "ALL";

  function inicioRango(r) {
    const d = new Date();
    if (r === "1M") d.setMonth(d.getMonth() - 1);
    else if (r === "3M") d.setMonth(d.getMonth() - 3);
    else if (r === "6M") d.setMonth(d.getMonth() - 6);
    else if (r === "YTD") d.setMonth(0, 1);
    else if (r === "1Y") d.setFullYear(d.getFullYear() - 1);
    else return null;
    return isoLocal(d);
  }

  /** Serie del patrimonio neto para el periodo: un punto por cada fecha con cambios, más hoy. */
  function serieRango(r) {
    const h = hoy();
    let pts = historialNeto().filter((p) => p.fecha <= h);
    if (!pts.length) return [];
    if (pts.at(-1).fecha < h) pts.push({ fecha: h, neto: pts.at(-1).neto });
    const ini = inicioRango(r);
    if (ini) {
      const antes = pts.filter((p) => p.fecha < ini);
      const dentro = pts.filter((p) => p.fecha >= ini);
      if (antes.length && dentro[0]?.fecha !== ini) dentro.unshift({ fecha: ini, neto: antes.at(-1).neto });
      pts = dentro;
    }
    return pts;
  }

  const porcentaje = (v, base) => (base !== 0 ? ((v - base) / Math.abs(base)) * 100 : null);
  function textoCambio(v, inicio, moneda) {
    const d = v - inicio;
    const pct = porcentaje(v, inicio);
    const flecha = d > 0 ? "▲" : d < 0 ? "▼" : "•";
    return `${flecha} ${dinero(Math.abs(d), moneda)}${pct === null ? "" : ` (${d >= 0 ? "+" : "−"}${Math.abs(pct).toFixed(2)}%)`}`;
  }

  function pintarResumen() {
    const base = datos.ajustes.monedaBase;
    rango = datos.ajustes.rango || rango;
    const tot = totales();

    const porTipo = {};
    for (const c of datos.cuentas) {
      if (signo(c) < 0) continue;
      porTipo[c.tipo] = (porTipo[c.tipo] || 0) + convertir(valorActual(c), c.moneda, base);
    }
    const dist = Object.entries(porTipo)
      .filter(([, v]) => v > 0)
      .sort((a, b) => b[1] - a[1]);

    const sinRespaldo =
      datos.cuentas.length > 0 &&
      (!datos.ajustes.ultimoRespaldo ||
        Date.now() - Date.parse(datos.ajustes.ultimoRespaldo) > DIAS_RECORDAR_RESPALDO * 864e5);

    $("#app").innerHTML = `
      ${cabeza(t("resumen"))}
      <div class="contenedor">
        ${avisoTasas()}
        ${sinRespaldo ? `<button class="btn secundario" id="ir-respaldo">${t("sinRespaldoN", { n: DIAS_RECORDAR_RESPALDO })}</button>` : ""}
        ${
          datos.cuentas.length
            ? `<div class="tarjeta hero">
          <div class="etiqueta">${t("patrimonioNeto")}</div>
          <div class="cifra-grande" id="h-valor">${dinero(tot.neto, base)}</div>
          <div class="h-cambio num" id="h-cambio"></div>
          <div class="g-caja" id="g-caja"></div>
          <div class="rangos" role="tablist">${RANGOS.map((r) => `<button class="rango ${r === rango ? "activo" : ""}" data-r="${r}" role="tab">${t(`rango.${r}`)}</button>`).join("")}</div>
          <div class="g-stats" id="g-stats"></div>
        </div>`
            : ""
        }
        <div class="dos">
          <div class="tarjeta"><div class="etiqueta">${t("activos")}</div><div class="num sube">${dinero(tot.activos, base)}</div></div>
          <div class="tarjeta"><div class="etiqueta">${t("deudas")}</div><div class="num baja">${dinero(tot.pasivos, base)}</div></div>
        </div>
        ${
          dist.length
            ? `<div class="tarjeta"><div class="etiqueta">${t("distribucion")}</div><div class="dist">${dist
                .map(
                  ([tipo, v]) => `<div class="dist-fila"><div class="fila"><span>${esc(nombreTipo(tipo))}</span><span class="num tenue">${((v / tot.activos) * 100).toFixed(1)}%</span></div><div class="barra"><i data-ancho="${((v / tot.activos) * 100).toFixed(2)}"></i></div></div>`,
                )
                .join("")}</div></div>`
            : ""
        }
        ${datos.cuentas.length === 0 ? `<div class="vacio">${t("sinCuentas")}<br/><button class="btn" id="primera">${t("primeraCuenta")}</button></div>` : ""}
      </div>`;
    // El ancho se fija desde JS para cumplir la política de seguridad (sin estilos en línea).
    $$(".barra > i").forEach((i) => (i.style.width = `${i.dataset.ancho}%`));
    conectarCandado();
    $("#primera") && ($("#primera").onclick = () => hojaCuenta());
    $("#ir-respaldo") && ($("#ir-respaldo").onclick = respaldar);
    conectarAvisoTasas();
    if (datos.cuentas.length) {
      $$(".rango").forEach(
        (b) =>
          (b.onclick = async () => {
            rango = b.dataset.r;
            $$(".rango").forEach((x) => x.classList.toggle("activo", x === b));
            pintarHero(false);
            datos.ajustes.rango = rango;
            await guardarDatos();
          }),
      );
      pintarHero(true);
    }
  }

  /** Total, cambio del periodo, gráfica y máximos/mínimos. */
  function pintarHero(animarNumero) {
    const base = datos.ajustes.monedaBase;
    const serie = serieRango(rango);
    const actual = totales().neto;
    const inicio = serie[0]?.neto ?? actual;
    const sube = actual >= inicio;
    const valorEl = $("#h-valor");
    const cambioEl = $("#h-cambio");
    const ponerCambio = (v, etiqueta, colorSube) => {
      cambioEl.className = `h-cambio num ${colorSube ? "sube" : "baja"}`;
      cambioEl.innerHTML = `${esc(textoCambio(v, inicio, base))} <span class="tenue">${esc(etiqueta)}</span>`;
    };
    const normal = () => {
      valorEl.textContent = dinero(actual, base);
      ponerCambio(actual, t(`periodo.${rango}`), sube);
    };
    if (animarNumero) contarHasta(valorEl, actual, base);
    else valorEl.textContent = dinero(actual, base);
    ponerCambio(actual, t(`periodo.${rango}`), sube);

    const valores = serie.map((p) => p.neto);
    $("#g-stats").innerHTML =
      serie.length > 1
        ? `<div><span class="tenue">${t("maximo")}</span><span class="num">${dinero(Math.max(...valores), base)}</span></div>
           <div><span class="tenue">${t("minimo")}</span><span class="num">${dinero(Math.min(...valores), base)}</span></div>`
        : `<p class="tenue">${t("unSoloPunto")}</p>`;

    dibujarGrafica($("#g-caja"), serie, base, sube ? COLOR_SUBE : COLOR_BAJA, (p) => {
      if (!p) return normal();
      valorEl.textContent = dinero(p.neto, base);
      ponerCambio(p.neto, fechaCorta(p.fecha), p.neto >= inicio);
    });
  }

  function contarHasta(el, destino, moneda) {
    const inicio = performance.now();
    const dur = 900;
    const paso = (ahora) => {
      const x = Math.min(1, (ahora - inicio) / dur);
      const e = 1 - Math.pow(1 - x, 3);
      el.textContent = dinero(destino * e, moneda);
      if (x < 1) requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  }

  /** Curva suave que nunca se pasa de los valores reales (monótona, Fritsch–Carlson). */
  function rutaSuave(P) {
    const n = P.length;
    if (n < 2) return "";
    if (n === 2) return `M${P[0][0]},${P[0][1]}L${P[1][0]},${P[1][1]}`;
    const dx = [];
    const m = [];
    for (let i = 0; i < n - 1; i++) {
      dx.push(P[i + 1][0] - P[i][0]);
      m.push(dx[i] ? (P[i + 1][1] - P[i][1]) / dx[i] : 0);
    }
    const tg = [m[0]];
    for (let i = 1; i < n - 1; i++) tg.push(m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2);
    tg.push(m[n - 2]);
    for (let i = 0; i < n - 1; i++) {
      if (m[i] === 0) {
        tg[i] = 0;
        tg[i + 1] = 0;
        continue;
      }
      const a = tg[i] / m[i];
      const b = tg[i + 1] / m[i];
      const h = a * a + b * b;
      if (h > 9) {
        const k = 3 / Math.sqrt(h);
        tg[i] = k * a * m[i];
        tg[i + 1] = k * b * m[i];
      }
    }
    let d = `M${P[0][0].toFixed(1)},${P[0][1].toFixed(1)}`;
    for (let i = 0; i < n - 1; i++) {
      const c1x = P[i][0] + dx[i] / 3;
      const c1y = P[i][1] + (tg[i] * dx[i]) / 3;
      const c2x = P[i + 1][0] - dx[i] / 3;
      const c2y = P[i + 1][1] - (tg[i + 1] * dx[i]) / 3;
      d += `C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${P[i + 1][0].toFixed(1)},${P[i + 1][1].toFixed(1)}`;
    }
    return d;
  }

  function dibujarGrafica(caja, serie, moneda, color, alDeslizar) {
    if (!caja || !serie.length) return;
    const pts = serie.length === 1 ? [serie[0], { ...serie[0] }] : serie;
    const W = Math.max(260, caja.clientWidth || 320);
    const H = 210;
    const arriba = 18;
    const abajo = 26;
    const xs = pts.map((p) => Date.parse(`${p.fecha}T00:00:00`));
    const x0 = xs[0];
    const x1 = xs.at(-1);
    const derecha = 18; // espacio para que el punto final y su pulso no se corten
    const ancho = W - derecha;
    const X = (i) => (x1 === x0 ? (i === 0 ? 0 : ancho) : ((xs[i] - x0) / (x1 - x0)) * ancho);
    const vals = pts.map((p) => p.neto);
    let y0 = Math.min(...vals);
    let y1 = Math.max(...vals);
    if (y0 === y1) {
      const holgura = Math.abs(y0) * 0.05 || 1;
      y0 -= holgura;
      y1 += holgura;
    }
    const margen = (y1 - y0) * 0.12;
    y0 -= margen;
    y1 += margen;
    const Y = (v) => arriba + (1 - (v - y0) / (y1 - y0)) * (H - arriba - abajo);
    const P = pts.map((p, i) => [X(i), Y(p.neto)]);
    const linea = rutaSuave(P);
    const piso = H - abajo;
    const area = `${linea}L${P.at(-1)[0].toFixed(1)},${piso}L0,${piso}Z`;
    const yInicio = Y(pts[0].neto);
    const guias = [0.25, 0.5, 0.75].map((f) => {
      const v = y1 - (y1 - y0) * f;
      return { y: Y(v), v };
    });
    const [ux, uy] = P.at(-1);
    const fechaMedia = pts.length > 2 ? pts[Math.floor(pts.length / 2)].fecha : null;

    caja.innerHTML = `
      <svg class="g-svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${t("graficaAria")}">
        <defs>
          <linearGradient id="g-relleno" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="${color}" stop-opacity="0.38"/>
            <stop offset="0.55" stop-color="${color}" stop-opacity="0.10"/>
            <stop offset="1" stop-color="${color}" stop-opacity="0"/>
          </linearGradient>
          <linearGradient id="g-trazo" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stop-color="${color}" stop-opacity="0.55"/>
            <stop offset="1" stop-color="${color}" stop-opacity="1"/>
          </linearGradient>
          <filter id="g-brillo" x="-10%" y="-60%" width="120%" height="220%">
            <feGaussianBlur stdDeviation="5" result="b"/>
            <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
          </filter>
        </defs>
        ${guias
          .map(
            (g) => `<line class="g-guia" x1="0" x2="${W}" y1="${g.y.toFixed(1)}" y2="${g.y.toFixed(1)}"/>`,
          )
          .join("")}
        <line class="g-base" x1="0" x2="${W}" y1="${yInicio.toFixed(1)}" y2="${yInicio.toFixed(1)}"/>
        <path class="g-area" d="${area}" fill="url(#g-relleno)"/>
        <path class="g-linea" d="${linea}" stroke="url(#g-trazo)" filter="url(#g-brillo)"/>
        <circle class="g-pulso" cx="${ux}" cy="${uy}" r="5" fill="${color}">
          <animate attributeName="r" values="5;16" dur="2s" repeatCount="indefinite"/>
          <animate attributeName="opacity" values="0.45;0" dur="2s" repeatCount="indefinite"/>
        </circle>
        <circle cx="${ux}" cy="${uy}" r="4.5" fill="${color}" stroke="#11141c" stroke-width="2"/>
        <g class="g-cursor oculto" id="g-cursor">
          <line id="g-cursor-linea" x1="0" x2="0" y1="${arriba - 6}" y2="${piso}"/>
          <circle id="g-cursor-punto" r="6" fill="${color}" stroke="#ffffff" stroke-width="2.5"/>
        </g>
        <text class="g-eje" x="6" y="${H - 6}">${esc(fechaCorta(pts[0].fecha))}</text>
        ${fechaMedia ? `<text class="g-eje" x="${W / 2}" y="${H - 6}" text-anchor="middle">${esc(fechaCorta(fechaMedia))}</text>` : ""}
        <text class="g-eje" x="${W - 6}" y="${H - 6}" text-anchor="end">${esc(fechaCorta(pts.at(-1).fecha))}</text>
        <rect class="g-tactil" x="0" y="0" width="${W}" height="${H}" fill="transparent"/>
      </svg>`;

    // Animación: la línea se dibuja de izquierda a derecha y el área aparece.
    const lineaEl = $(".g-linea", caja);
    const largo = lineaEl.getTotalLength?.() || 0;
    if (largo) {
      lineaEl.style.strokeDasharray = `${largo}`;
      lineaEl.style.strokeDashoffset = `${largo}`;
      requestAnimationFrame(() => requestAnimationFrame(() => caja.classList.add("g-lista")));
    } else caja.classList.add("g-lista");

    // Deslizar el dedo: muestra el valor y el cambio en cada fecha.
    const tactil = $(".g-tactil", caja);
    const cursor = $("#g-cursor", caja);
    const cLinea = $("#g-cursor-linea", caja);
    const cPunto = $("#g-cursor-punto", caja);
    const mover = (e) => {
      const caja2 = tactil.getBoundingClientRect();
      const x = ((e.clientX - caja2.left) / caja2.width) * W;
      let k = 0;
      for (let i = 1; i < P.length; i++) if (Math.abs(P[i][0] - x) < Math.abs(P[k][0] - x)) k = i;
      cursor.classList.remove("oculto");
      cLinea.setAttribute("x1", P[k][0]);
      cLinea.setAttribute("x2", P[k][0]);
      cPunto.setAttribute("cx", P[k][0]);
      cPunto.setAttribute("cy", P[k][1]);
      alDeslizar(pts[k]);
    };
    const soltar = () => {
      cursor.classList.add("oculto");
      alDeslizar(null);
    };
    tactil.addEventListener("pointerdown", (e) => {
      tactil.setPointerCapture?.(e.pointerId);
      mover(e);
    });
    tactil.addEventListener("pointermove", (e) => (e.buttons || e.pointerType !== "mouse" ? mover(e) : null));
    tactil.addEventListener("pointerup", soltar);
    tactil.addEventListener("pointercancel", soltar);
    tactil.addEventListener("pointerleave", soltar);
  }

  // La gráfica se vuelve a dibujar si cambia el ancho de la pantalla (por ejemplo al girar el teléfono).
  let esperaRedimension;
  window.addEventListener("resize", () => {
    clearTimeout(esperaRedimension);
    esperaRedimension = setTimeout(() => datos && vista === "resumen" && $("#g-caja") && pintarHero(false), 150);
  });

  // ── Cuentas
  function pintarCuentas() {
    const base = datos.ajustes.monedaBase;
    const tot = totales();
    const valorBase = (c) => convertir(valorActual(c), c.moneda, base);
    const grupos = (clase) =>
      Object.keys(TIPOS)
        .filter((tipo) => TIPOS[tipo].clase === clase)
        .map((tipo) => ({ tipo, cuentas: datos.cuentas.filter((c) => c.tipo === tipo) }))
        .filter((g) => g.cuentas.length);

    const item = (c) => {
      const ult = [...c.valores].sort((a, b) => a.fecha.localeCompare(b.fecha)).at(-1);
      return `<button class="item" data-id="${esc(c.id)}"><div class="fila"><span class="nombre">${esc(c.nombre)}</span><span class="num monto">${dinero(valorActual(c), c.moneda)}</span></div>
        <div class="fila tenue"><span>${ult ? esc(t("actualizado", { f: fechaCorta(ult.fecha) })) : t("sinValor")}</span><span>${c.moneda !== base ? "≈ " + dinero(valorBase(c), base) : ""}</span></div></button>`;
    };
    const seccion = (clase, titulo, total) => {
      const gs = grupos(clase);
      if (!gs.length) return "";
      return `<section class="seccion seccion-${clase}">
        <div class="seccion-cabeza"><span class="seccion-titulo"><i class="punto"></i>${titulo}</span><span class="seccion-total num">${dinero(total, base)}</span></div>
        ${gs
          .map((g) => {
            const total = g.cuentas.reduce((s, c) => s + valorBase(c), 0);
            return `<div class="grupo-titulo"><span class="etiqueta">${esc(nombreTipo(g.tipo))}</span><span class="tenue num">${dinero(total, base)}</span></div>
              <div class="lista">${g.cuentas.sort((a, b) => valorBase(b) - valorBase(a)).map(item).join("")}</div>`;
          })
          .join("")}
      </section>`;
    };
    const suma = tot.activos + tot.pasivos;
    const pctActivos = suma > 0 ? (tot.activos / suma) * 100 : 50;

    $("#app").innerHTML = `
      ${cabeza(t("cuentas"))}
      <div class="contenedor con-flotante">
        ${avisoTasas()}
        ${
          datos.cuentas.length
            ? `<div class="tarjeta balance">
                <div class="balance-cols">
                  <div><div class="etiqueta"><i class="punto punto-activo"></i>${t("activos")}</div><div class="balance-cifra sube num">${dinero(tot.activos, base)}</div></div>
                  <div class="derecha"><div class="etiqueta">${t("deudas")}<i class="punto punto-pasivo"></i></div><div class="balance-cifra baja num">${dinero(tot.pasivos, base)}</div></div>
                </div>
                <div class="balance-barra"><i class="b-activo" data-ancho="${pctActivos.toFixed(2)}"></i><i class="b-pasivo"></i></div>
                <div class="fila tenue balance-pie"><span>${pctActivos.toFixed(0)}%</span><span>${t("patrimonioNeto")}: <strong class="num">${dinero(tot.neto, base)}</strong></span><span>${(100 - pctActivos).toFixed(0)}%</span></div>
              </div>
              ${seccion("activo", t("activos"), tot.activos)}
              ${seccion("pasivo", t("deudas"), tot.pasivos)}`
            : `<div class="vacio">${t("cuentasVacio")}</div>`
        }
      </div>`;
    const b = $(".b-activo");
    if (b) b.style.width = `${b.dataset.ancho}%`;
    conectarAvisoTasas();
    conectarCandado();
    $$(".item").forEach((x) => (x.onclick = () => hojaDetalle(x.dataset.id)));
    const f = document.createElement("button");
    f.className = "flotante";
    f.setAttribute("aria-label", t("agregarCuenta"));
    f.textContent = "+";
    f.onclick = () => hojaCuenta();
    document.body.appendChild(f);
  }

  // ── Hojas (modales)
  function abrirHoja(html) {
    $("#hoja-contenido").innerHTML = html;
    $("#hoja").classList.remove("oculto");
  }
  function cerrarHoja() {
    $("#hoja").classList.add("oculto");
    $("#hoja-contenido").innerHTML = "";
  }
  $("#hoja").addEventListener("click", (e) => e.target.id === "hoja" && cerrarHoja());

  const opcionesTipo = (sel) =>
    `<optgroup label="${t("activos")}">${Object.entries(TIPOS)
      .filter(([, x]) => x.clase === "activo")
      .map(([k]) => `<option value="${k}" ${k === sel ? "selected" : ""}>${nombreTipo(k)}</option>`)
      .join("")}</optgroup><optgroup label="${t("deudas")}">${Object.entries(TIPOS)
      .filter(([, x]) => x.clase === "pasivo")
      .map(([k]) => `<option value="${k}" ${k === sel ? "selected" : ""}>${nombreTipo(k)}</option>`)
      .join("")}</optgroup>`;
  const opcionesMoneda = (sel) =>
    MONEDAS.map((m) => `<option value="${m}" ${m === sel ? "selected" : ""}>${m} · ${esc(nombreMoneda(m))}</option>`).join("");

  function hojaCuenta(id) {
    const c = id ? datos.cuentas.find((x) => x.id === id) : null;
    abrirHoja(`
      <h2>${c ? t("editarCuenta") : t("nuevaCuenta")}</h2>
      <label for="n">${t("nombre")}</label><input id="n" maxlength="60" value="${c ? esc(c.nombre) : ""}" placeholder="${t("ejemploNombre")}" />
      <label for="t">${t("tipo")}</label><select id="t">${opcionesTipo(c?.tipo ?? "efectivo")}</select>
      <label for="m">${t("moneda")}</label><select id="m">${opcionesMoneda(c?.moneda ?? datos.ajustes.monedaBase)}</select>
      <div id="fila-tasa" class="oculto"><label for="tasa-cuenta" id="tasa-etiqueta"></label><input id="tasa-cuenta" inputmode="decimal" placeholder="0" /></div>
      ${
        c
          ? ""
          : `<div class="dos"><div><label for="v">${t("valorActual")}</label><input id="v" inputmode="decimal" placeholder="0" /></div>
             <div><label for="f">${t("fecha")}</label><input id="f" type="date" value="${hoy()}" max="${hoy()}" /></div></div>
             <p class="tenue">${t("notaDeudas")}</p>`
      }
      <div class="error" id="err-h"></div>
      <button class="btn" id="ok">${c ? t("guardar") : t("agregar")}</button>
      <button class="btn secundario" id="cancelar">${t("cancelar")}</button>`);
    $("#cancelar").onclick = cerrarHoja;
    // Si la moneda de la cuenta no es la principal y falta su tasa, se pide aquí mismo.
    const tasaNecesaria = () => {
      const m = $("#m").value;
      const base = datos.ajustes.monedaBase;
      return m === base ? null : [m, base].find((x) => x !== "USD" && !(datos.ajustes.tasas[x] > 0)) || null;
    };
    const mostrarTasa = () => {
      const falta = tasaNecesaria();
      $("#fila-tasa").classList.toggle("oculto", !falta);
      if (falta) $("#tasa-etiqueta").textContent = t("tasaParaCuenta", { m: falta });
    };
    $("#m").onchange = mostrarTasa;
    mostrarTasa();
    $("#ok").onclick = async () => {
      const nombre = $("#n").value.trim();
      if (!nombre) return ($("#err-h").textContent = t("escribeNombre"));
      const falta = tasaNecesaria();
      if (falta) {
        const tasa = leerNumero($("#tasa-cuenta").value);
        if (!(tasa > 0)) return ($("#err-h").textContent = t("tasaInvalida"));
        datos.ajustes.tasas[falta] = tasa;
      }
      if (c) {
        Object.assign(c, { nombre, tipo: $("#t").value, moneda: $("#m").value });
      } else {
        const valor = leerNumero($("#v").value || "0");
        if (Number.isNaN(valor) || valor < 0) return ($("#err-h").textContent = t("valorInvalido"));
        datos.cuentas.push({
          id: nuevoId(),
          nombre,
          tipo: $("#t").value,
          moneda: $("#m").value,
          valores: [{ fecha: $("#f").value || hoy(), valor }],
        });
      }
      await guardarDatos();
      cerrarHoja();
      aviso(c ? t("cuentaActualizada") : t("cuentaAgregada"));
      pintar();
    };
  }

  function hojaDetalle(id) {
    const c = datos.cuentas.find((x) => x.id === id);
    if (!c) return;
    const hist = [...c.valores].sort((a, b) => b.fecha.localeCompare(a.fecha));
    abrirHoja(`
      <h2>${esc(c.nombre)}</h2>
      <div class="tenue">${esc(nombreTipo(c.tipo))} · ${c.moneda}</div>
      <div class="cifra-grande">${dinero(valorActual(c), c.moneda, 2)}</div>
      <div class="dos"><div><label for="v">${t("nuevoValor")}</label><input id="v" inputmode="decimal" placeholder="0" /></div>
        <div><label for="f">${t("fecha")}</label><input id="f" type="date" value="${hoy()}" max="${hoy()}" /></div></div>
      <div class="error" id="err-h"></div>
      <button class="btn" id="act">${t("actualizarValor")}</button>
      <div class="etiqueta separado">${t("historial")}</div>
      <div id="hist">${hist
        .map(
          (h, i) => `<div class="historial-fila"><span>${esc(fechaCorta(h.fecha))}</span><span class="num">${dinero(h.valor, c.moneda, 2)} ${hist.length > 1 ? `<button class="mini" data-i="${i}" aria-label="${t("borrarRegistro")}">${t("borrar")}</button>` : ""}</span></div>`,
        )
        .join("")}</div>
      <button class="btn secundario" id="editar">${t("editarCuenta")}</button>
      <button class="btn peligro" id="eliminar">${t("eliminarCuenta")}</button>`);
    $("#act").onclick = async () => {
      const valor = leerNumero($("#v").value);
      const fecha = $("#f").value || hoy();
      if (Number.isNaN(valor) || valor < 0) return ($("#err-h").textContent = t("escribeValor"));
      const existente = c.valores.find((x) => x.fecha === fecha);
      if (existente) existente.valor = valor;
      else c.valores.push({ fecha, valor });
      await guardarDatos();
      cerrarHoja();
      aviso(t("valorActualizado"));
      pintar();
    };
    $$(".mini").forEach(
      (b) =>
        (b.onclick = async () => {
          const reg = hist[Number(b.dataset.i)];
          if (!confirm(t("confirmaBorrarRegistro", { f: fechaCorta(reg.fecha) }))) return;
          c.valores = c.valores.filter((x) => x !== reg);
          await guardarDatos();
          hojaDetalle(id);
          pintar();
        }),
    );
    $("#editar").onclick = () => hojaCuenta(id);
    $("#eliminar").onclick = async () => {
      if (!confirm(t("confirmaEliminar", { n: c.nombre }))) return;
      datos.cuentas = datos.cuentas.filter((x) => x.id !== id);
      await guardarDatos();
      cerrarHoja();
      aviso(t("cuentaEliminada"));
      pintar();
    };
  }

  // ── Ajustes
  /** Monedas que usa el usuario (principal + cuentas), sin el dólar, que es la referencia. */
  const monedasEnUso = () =>
    [...new Set([datos.ajustes.monedaBase, ...datos.cuentas.map((c) => c.moneda)])].filter((m) => m !== "USD");
  const monedasSinTasa = () => {
    const usadas = new Set(datos.cuentas.map((c) => c.moneda).concat(datos.ajustes.monedaBase));
    if (usadas.size < 2) return []; // con una sola moneda no hace falta convertir nada
    return [...usadas].filter((m) => m !== "USD" && !(datos.ajustes.tasas[m] > 0));
  };
  const avisoTasas = () => {
    const f = monedasSinTasa();
    return f.length ? `<button class="btn secundario aviso-tasa" id="ir-tasas">${esc(t("faltaTasa", { m: f.join(", ") }))}</button>` : "";
  };
  function conectarAvisoTasas() {
    $("#ir-tasas") && ($("#ir-tasas").onclick = () => ((vista = "ajustes"), pintar()));
  }

  async function pintarAjustes() {
    const a = datos.ajustes;
    const b = nombreBio();
    const bioPosible = await soportaBio();
    const tasas = monedasEnUso();
    $("#app").innerHTML = `
      ${cabeza(t("ajustes"))}
      <div class="contenedor">
        <div class="tarjeta">
          <div class="etiqueta">${t("perfil")}</div>
          <p class="perfil-correo">${esc(reg.correo)}</p>
          <label for="pais">${t("pais")}</label><select id="pais">${opcionesPais(reg.pais)}</select>
          <label for="idioma">${t("idioma")} · Language</label>
          <select id="idioma"><option value="en" ${idioma === "en" ? "selected" : ""}>English</option><option value="es" ${idioma === "es" ? "selected" : ""}>Español</option></select>
        </div>
        <div class="tarjeta">
          <div class="etiqueta">${t("monedas")}</div>
          <label for="base">${t("monedaPrincipal")}</label><select id="base">${opcionesMoneda(a.monedaBase)}</select>
          <div class="etiqueta separado">${t("tasasTitulo")}</div>
          ${
            tasas.length
              ? tasas.map((m) => `<label for="tasa-${m}">${esc(t("tasaLinea", { m }))}</label><input id="tasa-${m}" data-m="${m}" class="tasa" inputmode="decimal" value="${a.tasas[m] ?? ""}" />`).join("")
              : `<p class="tenue">${t("sinTasasNecesarias")}</p>`
          }
          <button class="btn secundario" id="guardar-monedas">${t("guardar")}</button>
        </div>
        <div class="tarjeta">
          <div class="etiqueta">${t("respaldo")}</div>
          <p class="tenue">${a.ultimoRespaldo ? esc(t("ultimoRespaldo", { f: new Date(a.ultimoRespaldo).toLocaleString(t("locale")) })) : t("sinRespaldo")}<br/>${t("notaRespaldo")}</p>
          <button class="btn" id="respaldar">${t("respaldarAhora")}</button>
          <button class="btn secundario" id="restaurar">${t("restaurar")}</button>
          <input type="file" id="archivo" accept="application/json,.json" class="oculto" />
        </div>
        <div class="tarjeta">
          <div class="etiqueta">${t("seguridad")}</div>
          <button class="btn secundario" id="cambiar-pin">${reg.claves.pin ? t("cambiarPin") : t("crearPin")}</button>
          ${bioPosible ? `<button class="btn secundario" id="bio">${reg.claves.bio ? t("desactivarBio", { b }) : t("activarBio", { b })}</button>` : ""}
          <button class="btn secundario" id="cambiar-clave">${t("cambiarContrasena")}</button>
          <button class="btn secundario" id="csv">${t("exportarCSV")}</button>
          <button class="btn peligro" id="borrar">${t("borrarTodo")}</button>
        </div>
        <div class="tarjeta">
          <button class="btn secundario" id="ver-tutorial">${t("verTutorial")}</button>
        </div>
        <p class="tenue centrado">${t("pie", { v: VERSION_APP })}</p>
      </div>`;
    conectarCandado();
    $("#idioma").onchange = (e) => {
      cambiarIdioma(e.target.value);
      pintarNav();
      pintar();
    };
    $("#pais").onchange = async (e) => {
      const p = paisInfo(e.target.value);
      reg.pais = p.c;
      datos.perfil.pais = p.c;
      if (confirm(t("cambiarPais", { l: nombreIdioma(p.l), m: p.m }))) {
        cambiarIdioma(p.l);
        datos.ajustes.monedaBase = p.m;
      }
      await guardarDatos();
      pintarNav();
      pintar();
    };
    $("#guardar-monedas").onclick = async () => {
      for (const i of $$(".tasa")) {
        if (!i.value.trim()) continue;
        const v = leerNumero(i.value);
        if (!(v > 0)) return aviso(t("tasaInvalida"));
        a.tasas[i.dataset.m] = v;
      }
      a.monedaBase = $("#base").value;
      await guardarDatos();
      aviso(t("guardado"));
      pintar();
    };
    $("#respaldar").onclick = respaldar;
    $("#restaurar").onclick = () => $("#archivo").click();
    $("#archivo").onchange = (e) => restaurarRespaldo(e.target.files[0], false);
    $("#cambiar-pin").onclick = () =>
      pintarCrearPin(() => {
        pintarNav();
        vista = "ajustes";
        pintar();
        aviso(t("pinCambiado"));
      }, true);
    $("#bio") &&
      ($("#bio").onclick = async () => {
        if (reg.claves.bio) {
          reg.claves.bio = null;
          await guardarRegistro();
          aviso(t("bioDesactivado", { b }));
          return pintar();
        }
        try {
          await activarBio();
          aviso(t("bioActivado", { b }));
        } catch (e) {
          aviso(e.message === "sin-prf" ? t("bioNoSoportado", { b }) : t("bioError", { b }));
        }
        pintar();
      });
    $("#cambiar-clave").onclick = hojaCambiarContrasena;
    $("#csv").onclick = exportarCSV;
    $("#ver-tutorial").onclick = () =>
      pintarTutorial(() => {
        pintarNav();
        vista = "ajustes";
        pintar();
      });
    $("#borrar").onclick = async () => {
      if (!confirm(t("confirmaBorrarTodo"))) return;
      if ((prompt(t("escribeBORRAR")) || "").trim().toUpperCase() !== t("palabraBorrar")) return;
      await almacen.borrar("boveda2");
      await almacen.borrar("boveda");
      llave = datos = reg = null;
      iniciar();
    };
  }

  function hojaCambiarContrasena() {
    abrirHoja(`
      <h2>${t("cambiarContrasena")}</h2>
      <label for="act">${t("contrasenaActual")}</label><input id="act" type="password" autocomplete="current-password" />
      <label for="n1">${t("contrasenaNueva")}</label><input id="n1" type="password" autocomplete="new-password" />
      <p class="ayuda">${t("contrasenaAyuda")}</p>
      <label for="n2">${t("repiteContrasena")}</label><input id="n2" type="password" autocomplete="new-password" />
      <div class="nota">${t("notaRespaldosContrasena")}</div>
      <div class="error" id="err-h"></div>
      <button class="btn" id="ok">${t("cambiar")}</button>
      <button class="btn secundario" id="cancelar">${t("cancelar")}</button>`);
    $("#cancelar").onclick = cerrarHoja;
    $("#ok").onclick = async () => {
      const n1 = $("#n1").value;
      if (n1.length < 8 || !/[A-Za-z]/.test(n1) || !/\d/.test(n1)) return ($("#err-h").textContent = t("contrasenaDebil"));
      if (n1 !== $("#n2").value) return ($("#err-h").textContent = t("contrasenasNoCoinciden"));
      $("#ok").disabled = true;
      try {
        await cambiarContrasena($("#act").value, n1);
      } catch {
        $("#ok").disabled = false;
        return ($("#err-h").textContent = t("actualNoCorrecto"));
      }
      cerrarHoja();
      aviso(t("contrasenaCambiada"));
    };
  }

  // ───────────────────────── Respaldos ─────────────────────────
  async function compartirOBajar(nombre, contenido, tipo) {
    const archivo = new File([contenido], nombre, { type: tipo });
    if (navigator.canShare?.({ files: [archivo] })) {
      try {
        await navigator.share({ files: [archivo] }); // sin título: Drive lo guardaría como un .txt extra
        return true;
      } catch (e) {
        if (e.name === "AbortError") return false;
      }
    }
    const url = URL.createObjectURL(archivo);
    const a = document.createElement("a");
    a.href = url;
    a.download = nombre;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    return true;
  }

  /** Respaldo v2: datos cifrados con la llave maestra + la llave maestra envuelta con la contraseña. */
  async function respaldar() {
    const copia = { ...datos, ajustes: { ...datos.ajustes, ultimoRespaldo: new Date().toISOString() } };
    const { iv, ct } = await cifrar(llave, copia);
    const contenido = JSON.stringify({
      app: "patrimonio",
      tipo: "respaldo",
      v: 2,
      creado: new Date().toISOString(),
      clave: reg.claves.contrasena,
      iv,
      ct,
    });
    const ok = await compartirOBajar(`harlynk-worth-backup-${hoy()}.json`, contenido, "application/json");
    if (ok) {
      datos.ajustes.ultimoRespaldo = copia.ajustes.ultimoRespaldo;
      await guardarDatos();
      aviso(t("respaldoListo"));
      pintar();
    }
  }

  async function restaurarRespaldo(archivo, sinCuenta) {
    if (!archivo) return;
    let r;
    try {
      r = JSON.parse(await archivo.text());
      if (r.app !== "patrimonio" || r.tipo !== "respaldo") throw new Error();
    } catch {
      return aviso(t("noEsRespaldo"));
    }
    abrirHoja(`
      <h2>${t("restaurarTitulo")}</h2>
      <p class="tenue">${esc(t("restaurarInstr", { f: new Date(r.creado).toLocaleString(t("locale")) }))}</p>
      <label for="cr">${t("codigoRespaldo")}</label><input id="cr" type="password" />
      ${sinCuenta ? "" : `<div class="nota">${t("reemplaza")}</div>`}
      <div class="error" id="err-h"></div>
      <button class="btn" id="ok">${t("restaurarBtn")}</button>
      <button class="btn secundario" id="cancelar">${t("cancelar")}</button>`);
    $("#cancelar").onclick = cerrarHoja;
    $("#ok").onclick = async () => {
      $("#ok").disabled = true;
      $("#ok").textContent = t("descifrando");
      const secreto = $("#cr").value;
      let restaurados;
      let mkRespaldo = null;
      try {
        if (r.v === 2) {
          mkRespaldo = await abrirEnvoltura(secreto, r.clave);
          restaurados = await descifrar(mkRespaldo, r.iv, r.ct);
        } else {
          restaurados = await descifrar(await derivarLlave(secreto, desdeB64(r.sal)), r.iv, r.ct);
        }
      } catch {
        $("#err-h").textContent = t("codigoRespaldoIncorrecto");
        $("#ok").disabled = false;
        $("#ok").textContent = t("restaurarBtn");
        return;
      }
      restaurados = normalizarDatos(restaurados);
      cerrarHoja();
      if (!sinCuenta) {
        // Ya hay cuenta: se reemplazan los datos y quedan protegidos con la cuenta actual.
        restaurados.perfil = datos.perfil;
        datos = restaurados;
        await guardarDatos();
        aviso(t("respaldoRestaurado"));
        return entrar();
      }
      if (r.v === 2 && restaurados.perfil?.correo) {
        // Teléfono nuevo: la cuenta viene en el respaldo y se abre con la misma contraseña.
        datos = restaurados;
        reg = {
          v: 2,
          correo: datos.perfil.correo,
          pais: datos.perfil.pais || paisSugerido(),
          datos: await cifrar(mkRespaldo, datos),
          claves: { contrasena: r.clave, pin: null, bio: null },
          pinFallos: 0,
        };
        llave = mkRespaldo;
        await guardarRegistro();
        cambiarIdioma(paisInfo(reg.pais).l);
        aviso(t("respaldoRestaurado"));
        return pintarCrearPin(() => pintarOfrecerBio(entrar));
      }
      // Respaldo anterior a las cuentas: se crea la cuenta con estos datos.
      aviso(t("respaldoRestaurado"));
      pintarRegistro(restaurados);
    };
  }

  function exportarCSV() {
    if (!confirm(t("confirmaCSV"))) return;
    const filas = [t("csvCabecera")];
    for (const c of datos.cuentas)
      for (const v of c.valores) filas.push([c.nombre, nombreTipo(c.tipo), t(`clase.${TIPOS[c.tipo].clase}`), c.moneda, v.fecha, v.valor]);
    const csv = filas.map((f) => f.map((x) => `"${String(x).replace(/"/g, '""')}"`).join(",")).join("\n");
    compartirOBajar(`harlynk-worth-${hoy()}.csv`, "﻿" + csv, "text/csv");
  }

  // ───────────────────────── Privacidad y bloqueo automático ─────────────────────────
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      ocultoDesde = Date.now();
      document.body.classList.add("privado");
    } else {
      document.body.classList.remove("privado");
      if (llave && Date.now() - ocultoDesde > BLOQUEO_MS) bloquear();
    }
  });

  // ───────────────────────── Inicio ─────────────────────────
  if ("serviceWorker" in navigator && location.protocol === "https:") {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
  if (!window.crypto?.subtle) {
    $("#app").innerHTML = `<div class="bloqueo"><h1 class="marca"><span class="marca-a">HARLYNK</span> <span class="marca-b">WORTH</span></h1><p class="tenue">${t("necesitaHttps")}</p></div>`;
  } else {
    iniciar();
  }

  // Solo para pruebas automáticas
  window.__patrimonio = { totales: () => datos && totales(), historialNeto: () => datos && historialNeto(), leerNumero };
})();
