// [claude .leon 2026-12-17] Juego en línea: buscar rival y conectarse a la sala (con reconexión si se corta).
import { WS, sesion, miNombre } from './cuenta.js';

// Busca rival. Resuelve con {sala, asiento} o null si se cancela.
export function buscarRival(juego, cancelar) {
  return new Promise((res) => {
    const s = sesion();
    const q = new URLSearchParams({ juego, nombre: miNombre(), token: s?.token || '' });
    const w = new WebSocket(`${WS}/ws/buscar?${q}`);
    w.onmessage = (e) => { const d = JSON.parse(e.data); if (d.tipo === 'emparejado') res(d); };
    w.onerror = () => res(null);
    cancelar.fn = () => { try { w.close(); } catch {} res(null); };
  });
}

// Conecta a la sala; llama alEstado(datos) con cada novedad. Devuelve {enviar, cerrar}.
export function conectarSala({ sala, asiento }, alEstado, alAviso) {
  let w, vivo = true, intentos = 0;
  const abrir = () => {
    w = new WebSocket(`${WS}/ws/sala/${sala}?asiento=${asiento}`);
    w.onopen = () => { intentos = 0; };
    w.onmessage = (e) => alEstado(JSON.parse(e.data));
    w.onclose = () => {
      if (!vivo) return;
      if (intentos++ < 10) { alAviso && alAviso('Reconectando…'); setTimeout(abrir, 1500); }
      else alAviso && alAviso('Se perdió la conexión.');
    };
  };
  abrir();
  return {
    enviar: (m) => { try { w.send(JSON.stringify(m)); } catch {} },
    cerrar: () => { vivo = false; try { w.close(); } catch {} },
  };
}

export const fmtReloj = (ms) => {
  ms = Math.max(0, ms);
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
