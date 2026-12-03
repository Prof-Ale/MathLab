#!/usr/bin/env node
/**
 * sync-ptbr.mjs
 * Copia ptbr-fmt.js para dentro do index.html, entre os marcadores PTBR-FMT:INICIO e PTBR-FMT:FIM.
 * O index.html é um arquivo único (os testes e o app leem só ele), por isso o formatador precisa estar embutido.
 *
 * Uso:
 *   node sync-ptbr.mjs            grava a cópia no index.html
 *   node sync-ptbr.mjs --conferir só confere (exit 1 se a cópia estiver diferente)
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const dir = dirname(fileURLToPath(import.meta.url));
const arqHtml = join(dir, 'index.html');
const html = readFileSync(arqHtml, 'utf8');
// O index.html do MathLab usa CRLF: a cópia segue o mesmo fim de linha do arquivo, para não misturar.
const EOL = html.includes('\r\n') ? '\r\n' : '\n';
const fonte = readFileSync(join(dir, 'ptbr-fmt.js'), 'utf8').replace(/\r\n/g, '\n').trimEnd().replace(/\n/g, EOL);
const INI = '/*PTBR-FMT:INICIO*/', FIM = '/*PTBR-FMT:FIM*/';
const bloco = `${INI}${EOL}${fonte}${EOL}${FIM}`;

const i = html.indexOf(INI), f = html.indexOf(FIM);
let novo;
if (i >= 0 && f > i) {
  novo = html.slice(0, i) + bloco + html.slice(f + FIM.length);
} else {
  // primeira vez: entra logo depois do <script> principal (o maior do arquivo)
  const re = /<script>\r?\n/g; let m, melhor = null, melhorTam = -1;
  while ((m = re.exec(html))) {
    const fim = html.indexOf('</script>', m.index);
    if (fim - m.index > melhorTam) { melhorTam = fim - m.index; melhor = m; }
  }
  if (!melhor) { console.error('Não achei o <script> principal.'); process.exit(1); }
  const pos = melhor.index + melhor[0].length;
  novo = html.slice(0, pos) + bloco + EOL + html.slice(pos);
}
if (process.argv.includes('--conferir')) {
  if (novo !== html) { console.error('A cópia do formatador no index.html está diferente de ptbr-fmt.js. Rode: node sync-ptbr.mjs'); process.exit(1); }
  console.log('Cópia do formatador no index.html está em dia.'); process.exit(0);
}
if (novo !== html) { writeFileSync(arqHtml, novo); console.log('index.html atualizado com ptbr-fmt.js.'); }
else console.log('Nada a fazer: index.html já está em dia.');
