#!/usr/bin/env node
/* Validador do contrato mathlab.catalogo-modulos/1.
   Uso: node tools/validar-catalogo-modulos.mjs catalogo-modulos.json [--app-ids tools/catalogo-app-ids.json] [--ids ids.json]
   Regras de formato e consistência interna — NÃO valida se o vínculo
   curricular está certo; isso é decisão docente registrada.
   - schema, ids únicos, ano 6-12, BNCC bem-formada ou vazia declarada;
   - confirmado exige revisadoPor+data; sugerido nunca traz revisadoPor;
   - código de outro ano/etapa que o do módulo exige naturezaVinculo
     declarada (progressão, recomposição, aprofundamento, parcial...);
   - vinculosObjetivos (opcional, aditivo): objetivo do Guia Priorizado
     com ano/bimestre/BNCC/natureza/evidência/fonte; sugerido nunca traz
     revisadoPor, confirmado exige revisadoPor+data no próprio vínculo;
     vínculo sugerido NÃO promove código para a lista bncc confirmada;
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
  if (m.vinculosObjetivos !== undefined) {
    if (!Array.isArray(m.vinculosObjetivos)) erros.push(`${m.id}: vinculosObjetivos deve ser lista`);
    const vistosV = new Set();
    for (const v of m.vinculosObjetivos || []) {
      const rot = `${m.id}/${v.objetivoId || '?'}`;
      if (!/^OBJ-\d{3}$/.test(v.objetivoId || '')) erros.push(`${rot}: objetivoId deve ser OBJ-NNN`);
      if (vistosV.has(v.objetivoId)) erros.push(`${rot}: vínculo duplicado no módulo`);
      vistosV.add(v.objetivoId);
      if (!(v.ano >= 6 && v.ano <= 12)) erros.push(`${rot}: ano fora de 6-12`);
      if (!(v.bimestre >= 1 && v.bimestre <= 4)) erros.push(`${rot}: bimestre fora de 1-4`);
      if (!Array.isArray(v.bncc) || !v.bncc.length) erros.push(`${rot}: bncc do vínculo deve ser lista não vazia`);
      for (const c of v.bncc || []) if (anoDoCodigo(c) === null) erros.push(`${rot}: código BNCC malformado ${c}`);
      if (!['foco', 'base', 'retomada', 'reforço', 'fora-do-ano', 'antecipação/reforço', 'aprofundamento'].includes(v.natureza))
        erros.push(`${rot}: natureza inválida: ${v.natureza}`);
      if (!['sugerido', 'confirmado'].includes(v.status)) erros.push(`${rot}: status do vínculo deve ser sugerido|confirmado`);
      if (v.status === 'confirmado' && (!v.revisadoPor || !/^\d{4}-\d{2}-\d{2}$/.test(v.revisadoEm || '')))
        erros.push(`${rot}: vínculo confirmado exige revisadoPor e revisadoEm AAAA-MM-DD`);
      if (v.status === 'sugerido' && v.revisadoPor) erros.push(`${rot}: vínculo sugerido não pode trazer revisadoPor`);
      if (!v.evidencia || !v.fonte) erros.push(`${rot}: vínculo exige evidencia e fonte (sem evidência, sem vínculo)`);
    }
  }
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
const nVinc = cat.modulos.reduce((a, m) => a + (m.vinculosObjetivos?.length || 0), 0);
console.log(`Catálogo válido: ${cat.modulos.length} módulos, ${nVinc} vínculos de objetivo, schema ${cat.schema}, versão ${cat.versao}.`);
