// [claude .leon 2026-12-17] Damas chinas (estrella de 121 casillas) — reglas compartidas por el servidor y la página.
// Coordenadas axiales (q, r); s = -q - r. Estrella = todo punto con las tres coordenadas ≤ 4 o las tres ≥ -4.
export const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]];
export const k = (q, r) => q + ',' + r;
export const deK = (s) => s.split(',').map(Number);

export const CASILLAS = [];
for (let q = -8; q <= 8; q++) for (let r = -8; r <= 8; r++) {
  const s = -q - r;
  if ((q <= 4 && r <= 4 && s <= 4) || (q >= -4 && r >= -4 && s >= -4)) CASILLAS.push(k(q, r));
}
const ES = new Set(CASILLAS);
export const existe = (q, r) => ES.has(k(q, r));

// 2 jugadores: el 0 sale de abajo (r > 4) y llega arriba (r < -4); el 1 al revés.
export const SALIDA = [CASILLAS.filter(c => deK(c)[1] > 4), CASILLAS.filter(c => deK(c)[1] < -4)];
export const META = [SALIDA[1], SALIDA[0]];

export function inicial() {
  const t = {};
  SALIDA[0].forEach(c => (t[c] = 0));
  SALIDA[1].forEach(c => (t[c] = 1));
  return { tablero: t, turno: 0, ganador: null, jugadas: 0 };
}

// Destinos de una ficha: un paso a una vecina vacía, o cadenas de saltos sobre cualquier ficha.
export function destinos(t, desde) {
  const [q, r] = deK(desde);
  const out = new Set();
  for (const [dq, dr] of DIRS) {
    const c = k(q + dq, r + dr);
    if (existe(q + dq, r + dr) && t[c] === undefined) out.add(c);
  }
  const vistos = new Set([desde]);
  const cola = [[q, r]];
  while (cola.length) {
    const [a, b] = cola.pop();
    for (const [dq, dr] of DIRS) {
      const m = k(a + dq, b + dr), d = k(a + 2 * dq, b + 2 * dr);
      if (t[m] !== undefined && existe(a + 2 * dq, b + 2 * dr) && t[d] === undefined && !vistos.has(d)) {
        vistos.add(d); out.add(d); cola.push([a + 2 * dq, b + 2 * dr]);
      }
    }
  }
  return [...out];
}

export function gano(t, j) { return META[j].every(c => t[c] === j); }

export function mover(est, j, desde, hasta) {
  if (est.ganador !== null || est.turno !== j || est.tablero[desde] !== j) return false;
  if (!destinos(est.tablero, desde).includes(hasta)) return false;
  delete est.tablero[desde];
  est.tablero[hasta] = j;
  est.jugadas++;
  if (gano(est.tablero, j)) est.ganador = j;
  est.turno = 1 - j;
  if (est.jugadas >= 400 && est.ganador === null) est.ganador = 'empate';
  return true;
}

// Computadora: la jugada que más avanza hacia la meta (con un poco de azar y prioridad a las rezagadas).
const dist = (a, b) => { const [q1, r1] = deK(a), [q2, r2] = deK(b); return (Math.abs(q1 - q2) + Math.abs(r1 - r2) + Math.abs(q1 + r1 - q2 - r2)) / 2; };
const APICE = [null, null];
for (const j of [0, 1]) APICE[j] = META[j].reduce((m, c) => (Math.abs(deK(c)[1]) > Math.abs(deK(m)[1]) ? c : m));

// Computadora: la jugada que más acerca sus fichas a la punta de la meta (prioriza las rezagadas, un poco de azar).
export function jugadaCPU(est, j) {
  const meta = new Set(META[j]), ap = APICE[j];
  let mejor = null, nota = -1e9;
  for (const [c, v] of Object.entries(est.tablero)) {
    if (v !== j) continue;
    const d0 = dist(c, ap);
    for (const d of destinos(est.tablero, c)) {
      let n = (d0 - dist(d, ap)) * 10 + d0 * 0.8;
      if (meta.has(c) && !meta.has(d)) n -= 60;
      if (!meta.has(c) && meta.has(d)) n += 5;
      n += Math.random() * 3;
      if (n > nota) { nota = n; mejor = [c, d]; }
    }
  }
  return mejor;
}
