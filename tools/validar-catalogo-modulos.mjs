#!/usr/bin/env node
/* Validador do contrato mathlab.catalogo-modulos/1 (Fase 1).
   Uso: node validar-catalogo-modulos.mjs catalogo.json [--ids ids.json]
   Regras: schema, ids únicos, ano 6-12, BNCC bem-formada ou vazia declarada,
   status sugerido|confirmado; confirmado exige revisadoPor+data; sugerido
   nunca pode trazer revisadoPor. Sem dependências. */
import fs from 'node:fs';
const [arquivo, ...resto] = process.argv.slice(2);
if (!arquivo) { console.error('Informe o catalogo.json'); process.exit(2); }
const cat = JSON.parse(fs.readFileSync(arquivo, 'utf8'));
const erros = [];
if (cat.schema !== 'mathlab.catalogo-modulos/1') erros.push('schema deve ser mathlab.catalogo-modulos/1');
if (!cat.versao) erros.push('versao ausente');
if (!Array.isArray(cat.modulos) || !cat.modulos.length) erros.push('modulos vazio');
const vistos = new Set();
for (const m of cat.modulos || []) {
  if (!/^[a-z0-9_]+$/.test(m.id || '')) erros.push(`id inválido: ${m.id}`);
  if (vistos.has(m.id)) erros.push(`id duplicado: ${m.id}`); vistos.add(m.id);
  if (!(m.ano >= 6 && m.ano <= 12)) erros.push(`${m.id}: ano fora de 6-12`);
  if (!m.nome) erros.push(`${m.id}: nome ausente`);
  if (!Array.isArray(m.bncc)) erros.push(`${m.id}: bncc deve ser lista (vazia = sem vínculo declarado)`);
  for (const c of m.bncc || []) if (!/^(EF(0[6-9])MA\d{2}|EM13MAT\d{3})$/.test(c)) erros.push(`${m.id}: código BNCC malformado ${c}`);
  if (!['sugerido', 'confirmado'].includes(m.status)) erros.push(`${m.id}: status deve ser sugerido|confirmado`);
  if (m.status === 'confirmado' && (!m.revisadoPor || !/^\d{4}-\d{2}-\d{2}$/.test(m.revisadoEm || ''))) erros.push(`${m.id}: confirmado exige revisadoPor e revisadoEm AAAA-MM-DD`);
  if (m.status === 'sugerido' && m.revisadoPor) erros.push(`${m.id}: sugerido não pode trazer revisadoPor`);
}
const i = resto.indexOf('--ids');
if (i >= 0) { const ids = JSON.parse(fs.readFileSync(resto[i + 1], 'utf8'));
  for (const id of ids) if (!vistos.has(id)) erros.push(`link para módulo inexistente: ${id}`); }
if (erros.length) { console.error(erros.join('\n')); process.exit(1); }
console.log(`Catálogo válido: ${cat.modulos.length} módulos, schema ${cat.schema}, versão ${cat.versao}.`);
