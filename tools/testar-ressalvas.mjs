#!/usr/bin/env node
// Regressões das ressalvas da homologação do pai (2026-12-16).
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const checks=[
 ['indices formata coeficiente',html.includes("f=x=>String(Math.round(x*100)/100)")&&html.includes('${f(1-w)}B')],
 ['abrir grava #id',html.includes("history.pushState(null,'','#'+cur.id)")],
 ['home limpa hash só com módulo aberto',html.includes('tinhaModulo&&location.hash')],
 ['splash não bloqueia deep link',html.includes("MODS.some(m=>m.id===h))return")],
 ['canvas mobile reduzido',html.includes('innerWidth<=680?212:260')],
];
let fail=0;
for(const [nome,ok] of checks){console.log((ok?'ok':'FALHA')+' - '+nome);if(!ok)fail++}
process.exit(fail?1:0);
