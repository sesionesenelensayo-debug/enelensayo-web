// [claude .leon 2026-12-17] Motor de ajedrez propio (alfa-beta + tablas de posición), sobre chess.js. Niveles 1–3.
const VAL = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
const PST = {
  p: [0,0,0,0,0,0,0,0, 50,50,50,50,50,50,50,50, 10,10,20,30,30,20,10,10, 5,5,10,25,25,10,5,5, 0,0,0,20,20,0,0,0, 5,-5,-10,0,0,-10,-5,5, 5,10,10,-20,-20,10,10,5, 0,0,0,0,0,0,0,0],
  n: [-50,-40,-30,-30,-30,-30,-40,-50, -40,-20,0,0,0,0,-20,-40, -30,0,10,15,15,10,0,-30, -30,5,15,20,20,15,5,-30, -30,0,15,20,20,15,0,-30, -30,5,10,15,15,10,5,-30, -40,-20,0,5,5,0,-20,-40, -50,-40,-30,-30,-30,-30,-40,-50],
  b: [-20,-10,-10,-10,-10,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,10,10,5,0,-10, -10,5,5,10,10,5,5,-10, -10,0,10,10,10,10,0,-10, -10,10,10,10,10,10,10,-10, -10,5,0,0,0,0,5,-10, -20,-10,-10,-10,-10,-10,-10,-20],
  r: [0,0,0,0,0,0,0,0, 5,10,10,10,10,10,10,5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, 0,0,0,5,5,0,0,0],
  q: [-20,-10,-10,-5,-5,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,5,5,5,0,-10, -5,0,5,5,5,5,0,-5, 0,0,5,5,5,5,0,-5, -10,5,5,5,5,5,0,-10, -10,0,5,0,0,0,0,-10, -20,-10,-10,-5,-5,-10,-10,-20],
  k: [-30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -20,-30,-30,-40,-40,-30,-30,-20, -10,-20,-20,-20,-20,-20,-20,-10, 20,20,0,0,0,0,20,20, 20,30,10,0,0,10,30,20],
};

function evaluar(ch) {
  let s = 0;
  const b = ch.board();
  for (let f = 0; f < 8; f++) for (let c = 0; c < 8; c++) {
    const p = b[f][c];
    if (!p) continue;
    const i = p.color === 'w' ? f * 8 + c : (7 - f) * 8 + c;
    const v = VAL[p.type] + PST[p.type][i];
    s += p.color === 'w' ? v : -v;
  }
  return s;
}

function ordenar(movs) {
  return movs.sort((a, b) => (b.captured ? VAL[b.captured] * 10 - VAL[b.piece] : 0) - (a.captured ? VAL[a.captured] * 10 - VAL[a.piece] : 0));
}

function ab(ch, prof, alfa, beta, max) {
  if (prof === 0) return evaluar(ch);
  const movs = ch.moves({ verbose: true });
  if (!movs.length) return ch.inCheck() ? (max ? -99999 - prof : 99999 + prof) : 0;
  if (ch.isDraw()) return 0;
  ordenar(movs);
  if (max) {
    let v = -Infinity;
    for (const m of movs) { ch.move(m); v = Math.max(v, ab(ch, prof - 1, alfa, beta, false)); ch.undo(); alfa = Math.max(alfa, v); if (beta <= alfa) break; }
    return v;
  }
  let v = Infinity;
  for (const m of movs) { ch.move(m); v = Math.min(v, ab(ch, prof - 1, alfa, beta, true)); ch.undo(); beta = Math.min(beta, v); if (beta <= alfa) break; }
  return v;
}

// nivel 1: casi al azar con preferencia por capturar · 2: profundidad 2 · 3: profundidad 3
export function mejorJugada(ch, nivel = 2) {
  const movs = ordenar(ch.moves({ verbose: true }));
  if (!movs.length) return null;
  if (nivel <= 1) {
    const caps = movs.filter(m => m.captured);
    return Math.random() < 0.6 && caps.length ? caps[0] : movs[(Math.random() * movs.length) | 0];
  }
  const blancas = ch.turn() === 'w', prof = nivel >= 3 ? 3 : 2;
  let mejor = [], nota = blancas ? -Infinity : Infinity;
  for (const m of movs) {
    ch.move(m);
    const v = ab(ch, prof - 1, -Infinity, Infinity, !blancas);
    ch.undo();
    if (v === nota) mejor.push(m);
    else if (blancas ? v > nota : v < nota) { nota = v; mejor = [m]; }
  }
  return mejor[(Math.random() * mejor.length) | 0];
}
