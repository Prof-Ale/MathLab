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
