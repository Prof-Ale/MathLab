#!/usr/bin/env node
/**
 * testes-ptbr.mjs — teste de regressão da formatação pt-BR do MathLab.
 *
 * Uso:
 *   node testes-ptbr.mjs [arquivo.html] [--rodadas=N] [--seed=N] [--modulo=a,b] [--origem] [--verbose]
 *
 *   --rodadas=N   sorteios por gerador (padrão 600)
 *   --seed=N      semente (padrão 20261017); a mesma semente repete a mesma falha
 *   --modulo=a,b  só esses módulos (ids do MODS)
 *   --origem      os geradores que ainda dependem da rede de segurança do mk() também reprovam
 *   --verbose     lista cada gerador que depende da rede, com um exemplo
 *
 * Em quatro blocos:
 *   1. Formatador (ptbr-fmt.js): casos de número, moeda, porcentagem, graus, notação científica, plural e auditoria.
 *   2. Cópia embutida: o trecho PTBR-FMT dentro do index.html é idêntico a ptbr-fmt.js (senão: node sync-ptbr.mjs).
 *   3. Texto que o aluno vê: enunciado, alternativas, explicação, dicas e mensagens de todos os geradores passam em
 *      PT.auditar (sem ponto decimal, sem "1,2.5", sem "1.6900000000000002", sem "1.455e+25", sem "1 horas").
 *   4. Origem: repete o bloco 3 com a rede de segurança do mk() desligada (window.PT_REDE=false) e mostra quantos
 *      geradores ainda escrevem errado e dependem dela. Aviso por padrão; falha com --origem.
 */
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import PT from './ptbr-fmt.js';
import { carregarApp } from './lib-carga-app.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opt = (n, p) => { const a = args.find(x => x.startsWith(`--${n}=`)); return a ? a.split('=')[1] : p; };
const flag = n => args.includes(`--${n}`);
const RODADAS = Number(opt('rodadas', 600));
const SEMENTE = Number(opt('seed', 20261017));
const SO = opt('modulo', '') ? opt('modulo', '').split(',') : null;
const ORIGEM = flag('origem'), VERBOSE = flag('verbose');
const arqArg = args.find(a => !a.startsWith('--'));
const HTML = arqArg || ['index.html', 'index (2).html'].map(n => join(__dirname, n)).find(p => existsSync(p));
if (!HTML || !existsSync(HTML)) { console.error('Não encontrei o HTML. Passe o caminho ou deixe index.html na mesma pasta.'); process.exit(1); }

let falhas = 0;
const falha = msg => { falhas++; console.log(`  ✗ ${msg}`); };

// ---- 1. Formatador ---------------------------------------------------------------------------
console.log('1. Formatador pt-BR (ptbr-fmt.js)');
const casos = [
  [PT.num(1.5), '1,5'], [PT.num(1234.5), '1234,5'], [PT.br(1234.5), '1.234,5'], [PT.br(1234567), '1.234.567'],
  [PT.num(1.6900000000000002), '1,69'], [PT.num(0.30000000000000004), '0,3'], [PT.num(88.88888888888889, { max: 2 }), '88,89'],
  [PT.num(-3.5), '−3,5'], [PT.num(-0.0001, { max: 2 }), '0'], [PT.num(8.5e-7), '0,00000085'], [PT.num(2.5, { sinal: '-' }), '2,5'],
  [PT.num(-2.5, { sinal: '-' }), '-2,5'], [PT.num('abc'), 'abc'], [PT.fixo(3.9, 2), '3,90'], [PT.fixo(1.005, 2), '1,01'], [PT.fixo(2, 0), '2'],
  [PT.moeda(24.5), 'R$ 24,50'], [PT.moeda(1440), 'R$ 1.440,00'], [PT.moeda(-5), '−R$ 5,00'], [PT.moeda(0), 'R$ 0,00'],
  [PT.pct(12.5), '12,5%'], [PT.pct(0.1 + 0.2, { max: 1 }), '0,3%'], [PT.graus(112.5), '112,5°'], [PT.graus(360 / 7, { max: 2 }), '51,43°'],
  [PT.un(2.5, 'm'), '2,5 m'], [PT.un(9.333333333333334, 'm', { max: 2 }), '9,33 m'],
  [PT.sci(1.455191522836685e25), '1,46 × 10²⁵'], [PT.sci(0.000058), '5,8 × 10⁻⁵'], [PT.sci(9.999e3), '1 × 10⁴'], [PT.sci(-3200), '−3,2 × 10³'],
  [PT.parse('R$ 1.234,50'), 1234.5], [PT.parse('2.5'), 2.5], [PT.parse('1.000'), 1000], [PT.parse('−3,5%'), -3.5],
  [PT.q(1, 'hora'), '1 hora'], [PT.q(2, 'hora'), '2 horas'], [PT.q('0,5', 'litro'), '0,5 litro'], [PT.q(1.5, 'litro'), '1,5 litros'],
  [PT.q(0, 'real'), '0 reais'], [PT.q(1, 'real'), '1 real'], [PT.q(3, 'mês'), '3 meses'], [PT.q(1, 'vez'), '1 vez'], [PT.q('2,5', 'hora'), '2,5 horas'],
  [PT.q('10³', 'vez'), '10³ vezes'], [PT.q(4.5, 'minuto'), '4,5 minutos'], [PT.q(0.1 + 0.2, 'hora'), '0,3 hora'], [PT.big(1.455191522836685e25), '1,46 × 10²⁵'], [PT.big(123456), '123456'], [PT.qn(2.5, 'litro'), '2,5 litros'], [PT.qn(1, 'quadra'), '1 quadra'], [PT.pl(5, 'mão', 'mãos'), 'mãos'],
  [PT.pluralizar('animal'), 'animais'], [PT.pluralizar('luz'), 'luzes'], [PT.pluralizar('homem'), 'homens'], [PT.pluralizar('limão'), 'limões'],
];
for (const [got, esp] of casos) if (!Object.is(got, esp) && !(Number.isNaN(got) && Number.isNaN(esp))) falha(`esperado ${JSON.stringify(esp)}, veio ${JSON.stringify(got)}`);
if (!Number.isNaN(PT.parse('x'))) falha('PT.parse("x") deveria ser NaN');

const tipos = t => PT.auditar(t).map(p => p.tipo).join(',');
const auditoria = [
  ['4.5%', 'ponto-decimal'], ['112.5°', 'ponto-decimal'], ['(1 + 2 × 0.1)', 'ponto-decimal'], ['x = 3.5.', 'ponto-decimal'],
  ['R$ 24.5,00', 'ponto-decimal,separadores-misturados'], ['Os fatores são 1,2 e 1,2.5.', 'separadores-misturados'],
  ['9.333333333333334 m', 'ponto-decimal,numero-longo'], ['1.2100000000000002', 'ponto-decimal,numero-longo'], ['0,3333333333', 'numero-longo'],
  ['1.455191522836685e+25', 'ponto-decimal,numero-longo,notacao-e'], ['1 horas', 'um-plural'], ['1 centenas e 2 unidades', 'um-plural'],
  ['em 1 vezes', 'um-plural'], ['x = −0', 'menos-zero'],
  // textos corretos: não podem ser acusados
  ['R$ 1.440 ÷ R$ 1.000 = 1,44', ''], ['2.500.000 habitantes', ''], ['0,000033 = 3,3 × 10⁻⁵', ''], ['0,0000085', ''], ['1 hora e 2 horas', ''],
  ['n − 1 vezes', ''], ['11 horas', ''], ['21 reais', ''], ['0,5 litro', ''], ['1,5 hora', ''], ['−0,5', ''], ['1 cm e 1 m', ''],
  ['A razão é 3.000 para 4.000', ''], ['1:2.000', ''],
];
for (const [t, esp] of auditoria) if (tipos(t) !== esp) falha(`auditar(${JSON.stringify(t)}) → "${tipos(t)}", esperado "${esp}"`);
const norm = [
  ['4.5%', '4,5%'], ['R$ 24.5,00 e R$ 10.25,00 e R$ 12,00', 'R$ 24,50 e R$ 10,25 e R$ 12,00'], ['= 1.44. A raiz é 1.2, ou seja', '= 1,44. A raiz é 1,2, ou seja'],
  ['9.333333333333334 m', '9,33 m'], ['1.6900000000000002', '1,69'], ['1.455191522836685e+25', '1,46 × 10²⁵'], ['1.000 e 2.500.000', '1.000 e 2.500.000'],
  ['1 partes, 1 reais, 1 meses, 1 questões, 1 vezes, 1 pães', '1 parte, 1 real, 1 mês, 1 questão, 1 vez, 1 pão'], ['n − 1 vezes', 'n − 1 vezes'],
  ['0,000033 e 0,0000085', '0,000033 e 0,0000085'], ['0,3333333333', '0,33'],
];
for (const [t, esp] of norm) if (PT.normalizar(t) !== esp) falha(`normalizar(${JSON.stringify(t)}) → ${JSON.stringify(PT.normalizar(t))}, esperado ${JSON.stringify(esp)}`);
console.log(`  ${casos.length + auditoria.length + norm.length} casos, ${falhas} falha(s)`);

// ---- 2. Cópia embutida ------------------------------------------------------------------------
console.log('2. Cópia do formatador dentro do index.html');
{
  const html = readFileSync(HTML, 'utf8').replace(/\r\n/g, '\n');
  const i = html.indexOf('/*PTBR-FMT:INICIO*/'), f = html.indexOf('/*PTBR-FMT:FIM*/');
  const fonte = readFileSync(join(__dirname, 'ptbr-fmt.js'), 'utf8').replace(/\r\n/g, '\n').trimEnd();
  if (i < 0 || f < i) falha('marcadores PTBR-FMT:INICIO/FIM não encontrados no HTML (rode: node sync-ptbr.mjs)');
  else if (html.slice(i + '/*PTBR-FMT:INICIO*/'.length, f).trim() !== fonte) falha('a cópia no HTML difere de ptbr-fmt.js (rode: node sync-ptbr.mjs)');
  else console.log('  cópia idêntica');
}

// ---- 3 e 4. Geradores -------------------------------------------------------------------------
const { MODS, semear } = carregarApp({ html: HTML, semente: SEMENTE });
const mods = MODS.filter(m => !SO || SO.includes(m.id));
const textos = q => [q.q, ...(q.o || []), q.e, ...(q.h || []), ...((q.ms || []).filter(Boolean))].filter(x => typeof x === 'string');

function varrer(rotulo) {
  const achados = new Map(); // gerador -> {tipos:Set, exemplo}
  let total = 0, questoes = 0;
  for (const m of mods) for (const [nivel, arr] of Object.entries(m.gens || {})) arr.forEach((fn, i) => {
    const nome = `${m.id} N${nivel} gerador ${i + 1}`; total++;
    semear(`ptbr ${nome}`);
    for (let r = 0; r < RODADAS; r++) {
      let q; try { q = fn(); } catch { break; }
      if (!q || !Array.isArray(q.o)) continue;
      questoes++;
      for (const t of textos(q)) for (const p of PT.auditar(t)) {
        const a = achados.get(nome) || { tipos: new Set(), exemplo: `${p.tipo}: "${p.trecho}" em "${t.slice(0, 90)}"` };
        a.tipos.add(p.tipo); achados.set(nome, a);
      }
    }
  });
  console.log(`  ${rotulo}: ${total} geradores, ${questoes} questões sorteadas`);
  return achados;
}

console.log(`3. Texto que o aluno vê (${RODADAS} sorteios por gerador, semente ${SEMENTE})`);
globalThis.PT_REDE = true;
const final = varrer('com a rede do mk()');
for (const [nome, a] of final) falha(`${nome}: ${[...a.tipos].join(', ')} | ${a.exemplo}`);
if (!final.size) console.log('  nenhum problema de formatação pt-BR');

console.log('4. Origem dos geradores (rede de segurança do mk() desligada)');
globalThis.PT_REDE = false;
const cru = varrer('sem a rede');
globalThis.PT_REDE = true;
if (cru.size) {
  const porMod = {};
  for (const nome of cru.keys()) { const id = nome.split(' ')[0]; porMod[id] = (porMod[id] || 0) + 1; }
  console.log(`  ${cru.size} gerador(es) ainda dependem da rede: ${Object.entries(porMod).map(([k, v]) => `${k} (${v})`).join(', ')}`);
  console.log('  Corrija na origem com PT.num / PT.fixo / PT.moeda / PT.pct / PT.graus / PT.q (veja ptbr-fmt.js).');
  if (VERBOSE) for (const [nome, a] of cru) console.log(`    - ${nome}: ${a.exemplo}`);
  else console.log('  (use --verbose para ver um exemplo de cada)');
  if (ORIGEM) for (const nome of cru.keys()) falha(`${nome} depende da rede de segurança (--origem)`);
} else console.log('  nenhum gerador depende da rede: tudo já nasce em pt-BR');

console.log(falhas ? `\n${falhas} falha(s).` : '\nTudo certo: formatação pt-BR íntegra.');
process.exit(falhas ? 1 : 0);
