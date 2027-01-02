// Abre la cuenta con Google o con la clave de recuperación, igual que haría un móvil nuevo, y la borra.
const URL_SERVIDOR = "https://osykkqdvtcwemhkugpox.supabase.co", CLAVE_PUBLICA = "sb_publishable_N72vogO1vplfSoFOtwV6oA_3HngaYYH", CLIENTE_GOOGLE = "665739720584-h2tn12fpi4a6iqdckn0rfae9fbro48j8.apps.googleusercontent.com";
const $ = (id) => document.getElementById(id); const boton = document.querySelector("#f button"); let ocupado = false, acceso = null, abierta = false;
function di(texto, mal) { $("estado").textContent = texto; $("estado").className = mal ? "mal" : ""; }
function ocupar(si) { ocupado = si; if (si) boton.setAttribute("aria-disabled", "true"); else boton.removeAttribute("aria-disabled"); }
function fallo(x) { di(x.estado === 429 ? "Demasiados intentos. Vuelve a probar dentro de una hora." : x.estado ? "El servidor no ha podido hacerlo. Vuelve a intentarlo o escríbenos." : "No hay conexión con el servidor. Vuelve a intentarlo.", true); }
async function pide(ruta, cuerpo) {
  const cabeceras = { apikey: CLAVE_PUBLICA, "Content-Type": "application/json" }; if (acceso) cabeceras.Authorization = "Bearer " + acceso;
  const r = await fetch(URL_SERVIDOR + ruta, { method: "POST", headers: cabeceras, body: JSON.stringify(cuerpo) });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error("servidor"), { estado: r.status, codigo: j.message }); return j;
}
// Google firma la huella de un número que solo conoce esta página; el servidor comprueba que coinciden
async function conGoogle() {
  const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join(""), numero = hex(crypto.getRandomValues(new Uint8Array(32)));
  google.accounts.id.initialize({ client_id: CLIENTE_GOOGLE, nonce: hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(numero))), callback: async ({ credential }) => {
    if (ocupado) return; ocupar(true); di("Buscando tu cuenta…");
    try {
      acceso = null; acceso = (await pide("/auth/v1/token?grant_type=id_token", { provider: "google", id_token: credential, nonce: numero })).access_token;
      let yo = null; try { yo = (await pide("/rest/v1/rpc/mi_mundo", {})).yo; } catch (x) { if (x.codigo !== "sin_perfil") throw x; }
      // Sin cuenta no se guarda nada: se borra también el correo que acaba de llegar
      if (!yo) { await pide("/functions/v1/borrar-cuenta", {}); acceso = null; di("Ese Google no tiene ninguna cuenta de NaturDex.", true); return; }
      abierta = true; $("entrada").hidden = true; $("quien").hidden = false; $("quien").textContent = `Has entrado en la cuenta de ${yo.nombre}.`; di("");
    } catch (x) { acceso = null; fallo(x); } finally { ocupar(false); }
  } });
  google.accounts.id.renderButton($("google"), { type: "standard", theme: "outline", size: "large", text: "continue_with", shape: "pill", locale: "es", width: Math.min(360, $("google").clientWidth) });
}
$("f").addEventListener("submit", async (e) => {
  e.preventDefault(); if (ocupado) return;
  const clave = $("clave").value.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (!abierta && clave.length !== 20) { di("Entra con Google o escribe tu clave entera, de 20 letras y números.", true); $("clave").focus(); return; }
  if (!$("si").checked) { di("Marca la casilla para confirmar que quieres borrarla.", true); $("si").focus(); return; }
  ocupar(true); di("Borrando la cuenta…");
  try {
    if (!acceso) acceso = (await pide("/auth/v1/signup", {})).access_token;
    // Si el borrado falla a medias, al repetir la cuenta ya está abierta aquí y no hace falta entrar otra vez
    if (!abierta && !(abierta = await pide("/rest/v1/rpc/recuperar_perfil", { p_clave: clave }))) { di("No hay ninguna cuenta con esa clave. Puede que ya esté borrada. Si no, escríbenos.", true); $("clave").focus(); return; }
    await pide("/functions/v1/borrar-cuenta", {});
    $("f").reset(); acceso = null; abierta = false; $("entrada").hidden = false; $("quien").hidden = true; di("Tu cuenta y todo lo que habías compartido se han borrado.");
  } catch (x) { fallo(x); } finally { ocupar(false); }
});
