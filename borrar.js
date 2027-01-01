// Abre la cuenta con la clave de recuperación, igual que haría un móvil nuevo, y la borra.
const URL_SERVIDOR = "https://osykkqdvtcwemhkugpox.supabase.co", CLAVE_PUBLICA = "sb_publishable_N72vogO1vplfSoFOtwV6oA_3HngaYYH";
const $ = (id) => document.getElementById(id); const boton = document.querySelector("#f button"); let ocupado = false, acceso = null, abierta = false;
function di(texto, mal) { $("estado").textContent = texto; $("estado").className = mal ? "mal" : ""; }
async function pide(ruta, cuerpo) {
  const cabeceras = { apikey: CLAVE_PUBLICA, "Content-Type": "application/json" }; if (acceso) cabeceras.Authorization = "Bearer " + acceso;
  const r = await fetch(URL_SERVIDOR + ruta, { method: "POST", headers: cabeceras, body: JSON.stringify(cuerpo) });
  if (!r.ok) throw Object.assign(new Error("servidor"), { estado: r.status }); return r.json();
}
$("f").addEventListener("submit", async (e) => {
  e.preventDefault(); if (ocupado) return;
  const clave = $("clave").value.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (!abierta && clave.length !== 20) { di("La clave tiene 20 letras y números. Revisa que esté entera.", true); $("clave").focus(); return; }
  if (!$("si").checked) { di("Marca la casilla para confirmar que quieres borrarla.", true); $("si").focus(); return; }
  ocupado = true; boton.setAttribute("aria-disabled", "true"); di("Borrando la cuenta…");
  try {
    if (!acceso) acceso = (await pide("/auth/v1/signup", {})).access_token;
    // Si el borrado falla a medias, al repetir la cuenta ya está abierta aquí y la clave no hace falta otra vez
    if (!abierta && !(abierta = await pide("/rest/v1/rpc/recuperar_perfil", { p_clave: clave }))) { di("No hay ninguna cuenta con esa clave. Puede que ya esté borrada. Si no, escríbenos.", true); $("clave").focus(); return; }
    await pide("/functions/v1/borrar-cuenta", {});
    $("f").reset(); acceso = null; abierta = false; di("Tu cuenta y todo lo que habías compartido se han borrado.");
  } catch (x) {
    di(x.estado === 429 ? "Demasiados intentos. Vuelve a probar dentro de una hora." : x.estado ? "El servidor no ha podido borrarla. Vuelve a intentarlo o escríbenos." : "No hay conexión con el servidor. Vuelve a intentarlo.", true);
  } finally { ocupado = false; boton.removeAttribute("aria-disabled"); }
});
