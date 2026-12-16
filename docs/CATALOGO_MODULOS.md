# Catálogo de módulos — contrato `mathlab.catalogo-modulos/1`

`catalogo-modulos.json` (raiz) é o contrato público entre o MathLab (pai,
este repositório) e o MathLab Aulas Visuais (nave-mãe). A nave-mãe consome
este arquivo; ele não é editado à mão fora de uma revisão curricular
registrada. Quem gera: o arquivo nasce das planilhas de decisão curricular
revisadas pelo Prof. Alê (lotes com `revisadoPor`/`revisadoEm` por módulo),
convertidas para este JSON pelo assistente (Spock) e validadas por
`tools/validar-catalogo-modulos.mjs` antes de qualquer commit. Edição
manual direta sem revisão registrada quebra a proveniência.

## Formato

```json
{
  "schema": "mathlab.catalogo-modulos/1",
  "versao": "2026-12-16",
  "modulos": [
    {
      "id": "fra",
      "ano": 6,
      "nome": "Frações",
      "bncc": ["EF06MA07", "EF06MA09", "EF06MA10"],
      "status": "confirmado",
      "revisadoPor": "Prof. Alê",
      "revisadoEm": "2026-12-16"
    }
  ]
}
```

- `id`: identificador imutável do módulo (link `MathLab/#<id>`). Renomear
  quebra links e progresso de alunos — não renomear.
- `ano`: 6–9 (Fundamental) ou 10–12 (Ensino Médio: 1ª/2ª/3ª série).
- `bncc`: habilidades BNCC do vínculo decidido. Lista vazia = sem vínculo
  direto declarado (aprofundamento), nunca vínculo inventado.
- `status`: `sugerido` ou `confirmado`. `confirmado` exige `revisadoPor` e
  `revisadoEm`; `sugerido` nunca traz `revisadoPor`.
- `naturezaVinculo`: obrigatório quando algum código BNCC é de outro ano
  ou etapa que o do módulo (progressão, recomposição, aprofundamento,
  vínculo parcial). Sem ela, o validador rejeita — código de outro ano sem
  natureza declarada é lido como erro, não como decisão.
- Campos opcionais de decisão: `posicaoSalaProfAle` e `observacaoDecisao`
  registram divergências declaradas entre Guia do Currículo Priorizado,
  BNCC e a realidade de sala (recomposição, antecipação, reforço, OE).
  Divergência declarada não move o módulo.

## Origem desta versão (2026-12-16)

95 módulos decididos pelo Prof. Alê em lotes, após auditoria das propostas
contra o texto oficial da BNCC (MEC) e cruzamento com os 69 objetivos do
Guia do Currículo Priorizado SP 2027 por código idêntico. Proveniência dos
textos: dos 99 códigos distintos, 54 estavam fora do banco BNCC verificado
do repositório; esses foram conferidos contra o PDF oficial da BNCC no MEC
durante a auditoria (existência e sentido da habilidade) — conferência do
assistente, não revisão pessoal do Prof. Alê sobre cada texto. BNCC declarado é
declaração revisada, não validação pedagógica automática: na nave-mãe, a
sugestão de módulo nasce sugerida e só o clique do professor aprova.

## Validação

```bash
node tools/validar-catalogo-modulos.mjs catalogo-modulos.json --app-ids tools/catalogo-app-ids.json
node tools/testar-validador.mjs
```

Sem dependências. Rejeita ids duplicados, ano fora de 6–12, código BNCC
malformado, `confirmado` sem revisor/data e código de outro ano/etapa sem
`naturezaVinculo`. Com `--app-ids`, exige que os ids sejam exatamente os do
catálogo do app (snapshot `tools/catalogo-app-ids.json`, com fonte e commit
do Aulas Visuais; atualizar o snapshot quando o app ganhar/perder módulo).
Com `--ids ids.json`, também rejeita link para módulo inexistente.
`tools/testar-validador.mjs` cobre os casos negativos. O workflow
`.github/workflows/validar-catalogo.yml` roda os dois comandos a cada push
e PR que toque o catálogo ou `tools/`.

Limite honesto: o validador confere formato e consistência interna.
"Catálogo válido" não significa vínculo curricular certo — isso é a decisão
docente registrada em `revisadoPor`/`revisadoEm`.

## `vinculosObjetivos` — registro sugerido objetivo ↔ módulo (2026-12-16)

Campo opcional e aditivo do contrato `/1` (consumidores antigos podem
ignorá-lo; nenhum `id`, `ano` ou lista `bncc` confirmada muda). Registra os
18 objetivos do Guia Priorizado que a baseline já marcava COBERTOS por tarefa
direta de módulo existente, mas sem módulo convergente por código+ano — o que
faltava era o registro do vínculo, não módulo novo — mais os 4 objetivos do
módulo `retas` (OBJ-002, OBJ-005, OBJ-009, OBJ-017). São 52 vínculos
objetivo↔módulo, **todos `status: "sugerido"`**, com `natureza` declarada
(`foco`, `retomada`, `reforço`, `fora-do-ano`, `antecipação/reforço`),
`evidencia` e `fonte` por vínculo. Nenhum vínculo nasce aprovado: promover a
`confirmado` exige decisão docente registrada (`revisadoPor`/`revisadoEm` no
próprio vínculo), e o validador rejeita sugerido com revisor, vínculo sem
evidência/fonte, natureza fora do vocabulário e duplicata no mesmo módulo.

### Caso `retas` (EF06MA07 / EF07MA10) — proposta, não decisão

Reauditoria do app em `cf04f4f`: o módulo `retas` já declara
`bncc: [EF06MA01, EF06MA07, EF07MA10]` no `index.html` e já tem grupos de
questões estáveis para OBJ-002/005/009/017 (naturais, frações, decimais em
medida e fração↔decimal no mesmo ponto). O catálogo confirmado, porém, lista
só `EF06MA01` para `retas` — divergência app × catálogo. Esta proposta
registra os vínculos como sugeridos e **não** promove EF06MA07/EF07MA10 para
a lista `bncc` confirmada: EF06MA07 é do próprio ano do módulo (foco
plausível) e EF07MA10 é do ano seguinte (natureza a declarar, ex.:
antecipação no 6º com retomada no 7º). A decisão é do Prof. Alê.

Limite registrado: a reauditoria encontrou divergência app × catálogo nos
códigos declarados de 61 dos 95 módulos (o app declara códigos de recomposição
e de outros anos que o catálogo confirmado não lista, e vice-versa em poucos
casos). Corrigir isso em massa seria decisão editorial, não conserto técnico;
fica fora deste PR e pede revisão lote a lote.
