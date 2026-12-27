// Un hilo de prueba.mjs: juega N partidas con una estrategia y comprueba que cada dilema trae su consecuencia.
import assert from 'node:assert/strict'; import { workerData, parentPort } from 'node:worker_threads'; import { juega } from './estrategias.mjs';
const { E, m, N } = workerData, R = { a: 0, b: 0, c: 0, d: 0, e: 0, f: 0, k: 0, n0: 0, finales: {} };
for (let s = 1; s <= N; s++) { const S = juega(s, E, m), sale = S.hilos.some(h => h.clave === 'dilema' && h.tipo === E.solo1), viven = S.J.filter(p => p.fuera).length; if (E.solo1 && !sale) continue; R.n0++; R.k += (S.J[0].karma + S.J[1].karma) / 2; R.finales[S.fin.clave] = (R.finales[S.fin.clave] || 0) + 1;
  if (S.fin.clave === 'dosSi') R.a++; if (viven) R.b++; if (S.mision.hecha) R.c++; if (S.reunidos) R.d++; R.e += S.J.filter(p => p.muerto).length; if (S.chuikaUsada) R.f++;
  assert.ok(S.turno <= 4); for (const h of S.hilos) if (h.clave === 'dilema') assert.ok(h.efectos.length, `dilema sin consecuencia (semilla ${s}): ${h.txt}`); }
parentPort.postMessage(R);
