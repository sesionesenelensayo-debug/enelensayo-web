// [claude .leon 2026-12-17] Cuenta de jugador de En el Ensayo: sin cuenta se juega como invitado; con cuenta se guardan estadísticas.
export const API = 'https://eem-juegos.enelensayomedia.workers.dev';
export const WS = API.replace('https', 'wss');

export const sesion = () => JSON.parse(localStorage.getItem('eem_cuenta') || 'null');
export function nombreInvitado() {
  let n = localStorage.getItem('eem_invitado');
  if (!n) { n = 'Invitado' + (1000 + Math.floor(Math.random() * 9000)); localStorage.setItem('eem_invitado', n); }
  return n;
}
export const miNombre = () => sesion()?.nombre || nombreInvitado();

async function post(ruta, datos) {
  const r = await fetch(API + ruta, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(datos) });
  return r.json();
}
export async function entrar(nombre, clave, nueva) {
  const r = await post(nueva ? '/registro' : '/entrar', { nombre, clave });
  if (r.token) localStorage.setItem('eem_cuenta', JSON.stringify({ token: r.token, nombre: r.nombre }));
  return r;
}
export function salir() { localStorage.removeItem('eem_cuenta'); }
export async function yo() {
  const s = sesion();
  if (!s) return null;
  const r = await fetch(API + '/yo?token=' + encodeURIComponent(s.token)).then(x => x.json()).catch(() => null);
  if (r && r.error === 'sin sesión') { salir(); return null; }
  return r;
}
export async function resultadoCPU(juego, gano) {
  const s = sesion();
  if (s) post('/resultado', { token: s.token, juego, gano }).catch(() => {});
}
export const ranking = (juego) => fetch(API + '/ranking?juego=' + juego).then(r => r.json()).catch(() => []);

// Barra de cuenta (pinta en el elemento dado y vuelve a pintar al entrar o salir)
export function barraCuenta(el, juego, alCambiar) {
  const pinta = async () => {
    const s = sesion();
    if (!s) {
      el.innerHTML = `<span>Juegas como <b>${miNombre()}</b>.</span> <button class="mini" data-a="entrar">Entrar / crear cuenta</button>
        <small>Con cuenta se guardan tus estadísticas y tu nivel.</small>`;
    } else {
      const d = await yo();
      const st = d?.stats?.[juego];
      el.innerHTML = `<span>👤 <b>${s.nombre}</b>${st ? ` · Nivel <b>${st.elo}</b> · ${st.ganadas}G ${st.perdidas}P ${st.empates}E · vs compu ${st.cpu_ganadas}/${st.cpu_jugadas}` : ''}</span>
        <button class="mini" data-a="salir">Salir</button>`;
    }
    el.querySelector('[data-a=entrar]')?.addEventListener('click', () => dialogo(pinta));
    el.querySelector('[data-a=salir]')?.addEventListener('click', () => { salir(); pinta(); alCambiar && alCambiar(); });
  };
  pinta();
  return pinta;
}

function dialogo(alListo) {
  const d = document.createElement('div');
  d.className = 'modal';
  d.innerHTML = `<form><h3>Tu cuenta de jugador</h3>
    <input name="n" placeholder="Nombre de jugador" maxlength="20" autocomplete="username" required>
    <input name="c" type="password" placeholder="Contraseña (6 o más)" autocomplete="current-password" required>
    <p class="err"></p>
    <div><button class="boton" value="entrar">Entrar</button> <button class="boton rosa" value="crear">Crear cuenta</button></div>
    <small>No pedimos correo. Si olvidas la contraseña, crea otra cuenta.</small>
    <button type="button" class="cerrar">✕</button></form>`;
  document.body.appendChild(d);
  const f = d.querySelector('form');
  d.querySelector('.cerrar').onclick = () => d.remove();
  f.onsubmit = async (e) => {
    e.preventDefault();
    const r = await entrar(f.n.value, f.c.value, e.submitter?.value === 'crear');
    if (r.error) f.querySelector('.err').textContent = r.error;
    else { d.remove(); alListo(); }
  };
}
