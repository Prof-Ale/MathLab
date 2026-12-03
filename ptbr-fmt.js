/* ptbr-fmt.js — formatador e auditor de números e textos em português do Brasil.
 *
 * Fonte única da verdade. No MathLab, uma cópia idêntica fica embutida no index.html entre os
 * marcadores PTBR-FMT:INICIO e PTBR-FMT:FIM (o teste testes-ptbr.mjs confere que as duas são iguais).
 * Para atualizar a cópia do HTML: node sync-ptbr.mjs
 * O mesmo arquivo existe no repositório mathlab-aulas-visuais (js/ptbr-fmt.js): altere nos dois.
 *
 * Regras que ele aplica:
 *   - vírgula nos decimais, ponto nos milhares (1.234,5), sinal de menos "−" (U+2212);
 *   - sem ruído de ponto flutuante (1.6900000000000002 vira 1,69);
 *   - singular quando o valor é maior que zero e no máximo 1 ("1 hora", "0,5 litro", "2 horas");
 *   - R$ sempre com duas casas, % e ° colados ao número, notação científica com expoente sobrescrito.
 *
 * Uso nos geradores:   PT.num(x, {max:2})   PT.moeda(x)   PT.pct(12.5)   PT.graus(112.5)
 *                      PT.un(2.5, 'm')      PT.q(n, 'litro')   PT.sci(1.4e25, {casas:2})
 * Uso nos testes:      PT.auditar(texto) devolve a lista de problemas (vazia = texto correto).
 */
const PT = (() => {
  'use strict';

  const MENOS = '−';
  const SUP = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻', '−': '⁻' };

  // ---- números ------------------------------------------------------------------------------

  // Arredonda para `c` casas, meio para longe do zero, sem os erros do binário (1.005 → 1,01).
  function arred(x, c) {
    if (!Number.isFinite(x)) return x;
    c = c == null ? 0 : c;
    const s = String(Math.abs(x));
    const sg = x < 0 ? -1 : 1;
    if (/e/i.test(s)) return sg * Number(Math.abs(x).toFixed(Math.min(Math.max(c, 0), 100)));
    const r = Math.round(Number(s + 'e' + c));
    return sg * Number(r + 'e-' + c) || 0;
  }

  // "8.5e-7" → "0.00000085" (String(x) usa expoente para números muito pequenos ou muito grandes).
  function expande(s) {
    const m = /^(\d+)(?:\.(\d+))?e([+-]?\d+)$/i.exec(s);
    if (!m) return s;
    const i = m[1], f = m[2] || '', e = +m[3];
    const dig = i + f, pos = i.length + e;
    if (pos <= 0) return '0.' + '0'.repeat(-pos) + dig;
    if (pos >= dig.length) return dig + '0'.repeat(pos - dig.length);
    return dig.slice(0, pos) + '.' + dig.slice(pos);
  }

  // Lê "1.234,5", "R$ 24,50", "12,5%", "−3" ou "2.5" (ponto decimal) e devolve número, ou NaN.
  function parse(t) {
    if (typeof t === 'number') return t;
    let s = String(t == null ? '' : t).replace(/R\$|%|°|\s/g, '').replace(/−/g, '-');
    if (!s || !/\d/.test(s)) return NaN;
    if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
    else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
    return /^-?\d+(\.\d+)?(e[+-]?\d+)?$/i.test(s) ? Number(s) : NaN;
  }

  /* Formata um número. Opções:
   *   max     máximo de casas decimais (arredonda); sem ele, tira o ruído do ponto flutuante e arredonda dízimas
   *           (mais de seis casas depois do primeiro algarismo diferente de zero) para duas casas
   *   fixas   número exato de casas ("3,90")
   *   milhar  agrupa milhares com ponto (padrão false: 1234; use PT.br ou {milhar:true} para 1.234)
   *   sinal   caractere do menos (padrão "−", U+2212)                                          */
  function num(x, o) {
    o = o || {};
    const orig = x;
    if (typeof x === 'string') x = parse(x);
    if (typeof x !== 'number' || !Number.isFinite(x)) return String(orig);
    const neg = x < 0;
    let a = Math.abs(x), s;
    if (o.fixas != null) {
      s = expande(arred(a, o.fixas).toFixed(Math.min(o.fixas, 100)));
    } else {
      a = Number(a.toPrecision(12));
      if (o.max != null) a = arred(a, o.max);
      else if (/[.,]0*[1-9]\d{6,}$/.test(expande(String(a)))) a = a >= 0.01 ? arred(a, 2) : Number(a.toPrecision(4)); // dízima: 9,3333333333 → 9,33
      s = expande(String(a));
    }
    let [int, frac = ''] = s.split('.');
    if (o.fixas == null) frac = frac.replace(/0+$/, '');
    if (o.milhar === true && int.length > 3) int = int.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    const zero = int === '0' && !/[1-9]/.test(frac);
    return (neg && !zero ? (o.sinal || MENOS) : '') + int + (frac ? ',' + frac : '');
  }

  const br = (x, o) => num(x, Object.assign({ milhar: true }, o));            // 1234.5 → "1.234,5"
  const fixo = (x, casas, o) => num(x, Object.assign({}, o, { fixas: casas }));
  const moeda = (x, o) => {
    const t = num(x, Object.assign({ fixas: 2, milhar: true }, o));
    return t[0] === MENOS || t[0] === '-' ? t[0] + 'R$ ' + t.slice(1) : 'R$ ' + t;
  };
  const pct = (x, o) => num(x, o) + '%';           // 12.5 → "12,5%" (x já é a porcentagem)
  const graus = (x, o) => num(x, o) + '°';
  const un = (x, unidade, o) => num(x, o) + ' ' + unidade;

  // 1.4e25 → "1,4 × 10²⁵".  Opções: casas (decimais da mantissa, padrão 2).
  function sci(x, o) {
    o = o || {};
    if (typeof x === 'string') x = parse(x);
    if (!Number.isFinite(x) || x === 0) return num(x);
    let e = Math.floor(Math.log10(Math.abs(x)));
    let m = arred(x / Math.pow(10, e), o.casas == null ? 2 : o.casas);
    if (Math.abs(m) >= 10) { m /= 10; e += 1; }
    return num(m, { max: o.casas == null ? 2 : o.casas }) + ' × 10' + String(e).split('').map(c => SUP[c]).join('');
  }

  // ---- plural -------------------------------------------------------------------------------

  const PLURAL_IRREGULAR = { real: 'reais', 'mês': 'meses', vez: 'vezes', 'país': 'países', 'mão': 'mãos', 'irmão': 'irmãos', 'cidadão': 'cidadãos', 'pão': 'pães', 'avô': 'avôs', 'lápis': 'lápis', 'ônibus': 'ônibus', 'pires': 'pires', 'mil': 'mil', 'operário-dia': 'operário-dias' };

  function pluralizar(p) {
    if (Object.prototype.hasOwnProperty.call(PLURAL_IRREGULAR, p)) return PLURAL_IRREGULAR[p];
    if (/ão$/.test(p)) return p.slice(0, -2) + 'ões';
    if (/[rz]$/.test(p)) return p + 'es';
    if (/m$/.test(p)) return p.slice(0, -1) + 'ns';
    if (/[aeiou]l$/.test(p)) return p.slice(0, -1) + 'is';
    if (/ês$/.test(p)) return p.slice(0, -2) + 'eses';
    return p + 's';
  }

  // Singular quando 0 < |n| ≤ 1 (norma do Inmetro: "0,5 litro", "1 hora", "1,5 litros"). Zero fica no plural.
  function ehSingular(n) {
    const v = typeof n === 'number' ? n : parse(n);
    return Number.isFinite(v) && Math.abs(v) > 0 && Math.abs(v) <= 1;
  }

  // PT.pl(1, 'hora') → "hora"; PT.pl(2, 'hora') → "horas"; PT.pl(2, 'mão', 'mãos') para os casos fora da regra.
  function pl(n, singular, plural) {
    return ehSingular(n) ? singular : (plural || pluralizar(singular));
  }

  // PT.q(v, 'litro') → "<v> litro(s)". Número vira pt-BR (2.5 → "2,5"); texto já formatado passa como veio
  // (PT.q('1.500', 'litro') → "1.500 litros"). Só decide a concordância.
  function q(v, singular, plural) {
    return (typeof v === 'number' ? num(v) : String(v)) + ' ' + pl(v, singular, plural);
  }
  // PT.ajusta(1, 'ovos') → "ovo"; PT.ajusta(3, 'ovos') → "ovos". Para palavras que vêm de lista, já no plural.
  function ajusta(n, palavraPlural) {
    return ehSingular(n) ? singularDe(palavraPlural) : palavraPlural;
  }
  // Número grande sem expoente do JavaScript: até 10^15 escreve inteiro, acima disso usa notação científica.
  function big(x, o) {
    return Math.abs(x) < 1e15 ? num(x, o) : sci(x, o);
  }
  // PT.qn(2.5, 'litro') → "2,5 litros": formata o número e concorda.
  function qn(x, singular, o, plural) {
    return num(x, o) + ' ' + pl(x, singular, plural);
  }

  // ---- auditoria ----------------------------------------------------------------------------

  const PLURAIS_COM_1 = [
    'partes', 'quadras', 'litros', 'vezes', 'horas', 'dias', 'reais', 'alunos', 'minutos', 'pessoas', 'anos', 'meses',
    'semanas', 'metros', 'graus', 'bolas', 'livros', 'carros', 'lados', 'segundos', 'quilos', 'gramas', 'centímetros',
    'quilômetros', 'milímetros', 'cartas', 'fichas', 'moedas', 'notas', 'canetas', 'balas', 'figurinhas', 'maçãs',
    'laranjas', 'ingressos', 'bolinhas', 'dados', 'meninos', 'meninas', 'crianças', 'jogadores', 'times', 'questões',
    'respostas', 'caixas', 'pacotes', 'sacos', 'vértices', 'arestas', 'faces', 'ângulos', 'triângulos', 'quadrados',
    'retângulos', 'círculos', 'unidades', 'dezenas', 'centenas', 'milhares', 'operários', 'máquinas', 'torneiras',
    'páginas', 'passos', 'cortes', 'camisas', 'sorvetes', 'doces', 'pães', 'ovos', 'copos', 'jarras', 'garrafas'
  ];
  const RE_UM_PLURAL = new RegExp('(?<![\\d,.]|[−+*×÷/^-]\\s?)\\b1 (' + PLURAIS_COM_1.join('|') + ')(?![\\p{L}-])', 'u');
  const RE_MILHAR = /^\d{1,3}(\.\d{3})+$/;

  /* Devolve a lista de problemas de formatação pt-BR de um texto: [{tipo, trecho}].
   * Tipos: ponto-decimal, separadores-misturados, numero-longo, notacao-e, um-plural, menos-zero. */
  function auditar(texto) {
    const t = String(texto == null ? '' : texto);
    const out = [];
    for (const m of t.matchAll(/(?<![\d.,])\d+(?:\.\d+)+(?!\d)/g)) {
      if (!RE_MILHAR.test(m[0])) out.push({ tipo: 'ponto-decimal', trecho: m[0] });
    }
    for (const m of t.matchAll(/\d\.\d{1,2},\d+|\d,\d+\.\d/g)) out.push({ tipo: 'separadores-misturados', trecho: m[0] });
    for (const m of t.matchAll(/\d[.,]0*[1-9]\d{6,}/g)) out.push({ tipo: 'numero-longo', trecho: m[0] });
    for (const m of t.matchAll(/\d(?:[.,]\d+)?e[+-]?\d{2,}/gi)) out.push({ tipo: 'notacao-e', trecho: m[0] });
    const um = RE_UM_PLURAL.exec(t);
    if (um) out.push({ tipo: 'um-plural', trecho: um[0] });
    if (/(^|[^\d,.])−0(?![,\d])/.test(t)) out.push({ tipo: 'menos-zero', trecho: '−0' });
    return out;
  }

  /* Corrige o que dá para corrigir sem saber a conta: ponto decimal → vírgula, ruído de ponto flutuante
   * (1.6900000000000002 → 1,69), expoente do JavaScript (1.4e+25 → 1,4 × 10²⁵) e "1 partes" → "1 parte".
   * Serve de rede de segurança no mk() do MathLab e para textos já prontos (apostilas, JSON importado).
   * A correção certa continua sendo formatar na origem com PT.num / PT.q: o testes-ptbr.mjs lista os
   * geradores que ainda dependem desta rede. */
  function arrumaNumero(m) {
    const x = parse(m);
    if (!Number.isFinite(x)) return m;
    const dec = (m.split(/[.,]/)[1] || '').length;
    if (/e/i.test(m)) return sci(x);
    if (/[.,]0*[1-9]\d{6,}$/.test(m)) return num(x, { max: Math.abs(x) >= 0.01 ? 2 : 6 });
    return dec ? num(x) : m;
  }
  function singularDe(p) {
    if (Object.prototype.hasOwnProperty.call(PLURAL_IRREGULAR, p) && PLURAL_IRREGULAR[p] === p) return p; // invariável: lápis, ônibus
    const irr = Object.keys(PLURAL_IRREGULAR).find(k => PLURAL_IRREGULAR[k] === p && k !== p);
    if (irr) return irr;
    if (/ões$/.test(p)) return p.slice(0, -3) + 'ão';
    if (/ns$/.test(p)) return p.slice(0, -2) + 'm';
    if (/[rz]es$/.test(p)) return p.slice(0, -2);
    if (/ais$/.test(p)) return p.slice(0, -3) + 'al';
    return p.slice(0, -1);
  }
  const RE_UM_PLURAL_G = new RegExp(RE_UM_PLURAL.source, 'gu');
  function normalizar(texto) {
    let t = String(texto == null ? '' : texto);
    // "R$ ${n},00" com n = 24.5 vira "24.5,00": é o valor 24,50 (a vírgula com zeros é só um sufixo)
    t = t.replace(/(?<![\d.,])(\d+\.\d{1,2}),00(?!\d)/g, (m, v) => num(parse(v), { fixas: 2 }));
    t = t.replace(/(?<![\d.,])\d+(?:\.\d+)+(?:e[+-]?\d+)?(?!\d)/gi, m => (RE_MILHAR.test(m) ? m : arrumaNumero(m)));
    t = t.replace(/\d,0*[1-9]\d{6,}/g, arrumaNumero);
    t = t.replace(RE_UM_PLURAL_G, (m, p) => '1 ' + singularDe(p));
    return t;
  }

  return { arred, parse, num, br, fixo, moeda, pct, graus, un, sci, big, pl, ajusta, q, qn, pluralizar, ehSingular, auditar, normalizar, PLURAIS_COM_1 };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = PT;
