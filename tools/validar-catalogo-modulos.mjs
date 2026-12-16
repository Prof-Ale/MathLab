#!/usr/bin/env node
/* Validador do contrato mathlab.catalogo-modulos/1.
   Uso: node tools/validar-catalogo-modulos.mjs catalogo-modulos.json [--app-ids tools/catalogo-app-ids.json] [--ids ids.json]
   Regras de formato e consistência interna — NÃO valida se o vínculo
   curricular está certo; isso é decisão docente registrada.
   - schema, ids únicos, ano 6-12, BNCC bem-formada ou vazia declarada;
   - confirmado exige revisadoPor+data; sugerido nunca traz revisadoPor;
   - código de outro ano/etapa que o do módulo exige naturezaVinculo
     declarada (progressão, recomposição, aprofundamento, parcial...);
   - com --app-ids, os ids devem ser exatamente os do catálogo do app
     (snapshot com fonte e commit em tools/catalogo-app-ids.json).
   Sem dependências. */
import fs from 'node:fs';
const [arquivo, ...resto] = process.argv.slice(2);
if (!arquivo) { console.error('Informe o catalogo.json'); process.exit(2); }
const cat = JSON.parse(fs.readFileSync(arquivo, 'utf8'));
const erros = [];
if (cat.schema !== 'mathlab.catalogo-modulos/1') erros.push('schema deve ser mathlab.catalogo-modulos/1');
if (!cat.versao) erros.push('versao ausente');
if (!Array.isArray(cat.modulos) || !cat.modulos.length) erros.push('modulos vazio');
const vistos = new Set();
function anoDoCodigo(c) {
  const ef = /^EF(0[6-9])MA\d{2}$/.exec(c);
  if (ef) return Number(ef[1]);
  if (/^EM13MAT\d{3}$/.test(c)) return 'EM';
  return null;
}
for (const m of cat.modulos || []) {
  if (!/^[a-z0-9_]+$/.test(m.id || '')) erros.push(`id inválido: ${m.id}`);
  if (vistos.has(m.id)) erros.push(`id duplicado: ${m.id}`); vistos.add(m.id);
  if (!(m.ano >= 6 && m.ano <= 12)) erros.push(`${m.id}: ano fora de 6-12`);
  if (!m.nome) erros.push(`${m.id}: nome ausente`);
  if (!Array.isArray(m.bncc)) erros.push(`${m.id}: bncc deve ser lista (vazia = sem vínculo declarado)`);
  for (const c of m.bncc || []) {
    const anoCodigo = anoDoCodigo(c);
    if (anoCodigo === null) { erros.push(`${m.id}: código BNCC malformado ${c}`); continue; }
    const etapaModulo = m.ano >= 10 ? 'EM' : m.ano;
    const divergente = anoCodigo === 'EM' ? etapaModulo !== 'EM' : anoCodigo !== etapaModulo;
    if (divergente && !m.naturezaVinculo)
      erros.push(`${m.id}: código ${c} é de outro ano/etapa e exige naturezaVinculo declarada`);
  }
  if (!['sugerido', 'confirmado'].includes(m.status)) erros.push(`${m.id}: status deve ser sugerido|confirmado`);
  if (m.status === 'confirmado' && (!m.revisadoPor || !/^\d{4}-\d{2}-\d{2}$/.test(m.revisadoEm || ''))) erros.push(`${m.id}: confirmado exige revisadoPor e revisadoEm AAAA-MM-DD`);
  if (m.status === 'sugerido' && m.revisadoPor) erros.push(`${m.id}: sugerido não pode trazer revisadoPor`);
}
const ia = resto.indexOf('--app-ids');
if (ia >= 0) {
  const snap = JSON.parse(fs.readFileSync(resto[ia + 1], 'utf8'));
  const idsApp = new Set(snap.ids || []);
  for (const id of idsApp) if (!vistos.has(id)) erros.push(`módulo do app ausente no catálogo: ${id}`);
  for (const id of vistos) if (!idsApp.has(id)) erros.push(`módulo do catálogo inexistente no app: ${id}`);
}
const i = resto.indexOf('--ids');
if (i >= 0) { const ids = JSON.parse(fs.readFileSync(resto[i + 1], 'utf8'));
  for (const id of ids) if (!vistos.has(id)) erros.push(`link para módulo inexistente: ${id}`); }
if (erros.length) { console.error(erros.join('\n')); process.exit(1); }
console.log(`Catálogo válido: ${cat.modulos.length} módulos, schema ${cat.schema}, versão ${cat.versao}.`);
