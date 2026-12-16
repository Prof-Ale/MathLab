#!/usr/bin/env node
/* Testes negativos do validador: cada caso deve ser REJEITADO. */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const base = JSON.parse(fs.readFileSync('catalogo-modulos.json', 'utf8'));
function roda(cat, extra = []) {
  const f = path.join(os.tmpdir(), `cat-teste-${process.pid}.json`);
  fs.writeFileSync(f, JSON.stringify(cat));
  try { execFileSync('node', ['tools/validar-catalogo-modulos.mjs', f, ...extra], { stdio: 'pipe' }); return 0; }
  catch (e) { return e.status; } finally { fs.unlinkSync(f); }
}
const casos = [];
{ const c = structuredClone(base); const m = c.modulos.find(x => x.id === 'radicais'); delete m.naturezaVinculo;
  casos.push(['código EF em módulo EM sem naturezaVinculo', roda(c) !== 0]); }
{ const c = structuredClone(base); const m = c.modulos.find(x => x.id === 'cart'); delete m.naturezaVinculo;
  casos.push(['código de outro ano EF sem naturezaVinculo', roda(c) !== 0]); }
{ const c = structuredClone(base); c.modulos[0].id = 'inexistente';
  casos.push(['id fora do catálogo do app', roda(c, ['--app-ids', 'tools/catalogo-app-ids.json']) !== 0]); }
{ const c = structuredClone(base); c.modulos.pop();
  casos.push(['módulo do app ausente no catálogo', roda(c, ['--app-ids', 'tools/catalogo-app-ids.json']) !== 0]); }
{ const c = structuredClone(base); delete c.modulos[0].revisadoPor;
  casos.push(['confirmado sem revisadoPor', roda(c) !== 0]); }
casos.push(['catálogo íntegro aceito', roda(base, ['--app-ids', 'tools/catalogo-app-ids.json']) === 0]);
let falhou = 0;
for (const [nome, ok] of casos) { console.log(`${ok ? 'ok' : 'FALHOU'} - ${nome}`); if (!ok) falhou++; }
process.exit(falhou ? 1 : 0);
