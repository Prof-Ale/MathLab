# Catálogo de módulos — contrato `mathlab.catalogo-modulos/1`

`catalogo-modulos.json` (raiz) é o contrato público entre o MathLab (pai,
este repositório) e o MathLab Aulas Visuais (nave-mãe). A nave-mãe consome
este arquivo gerado; ele não é editado à mão fora de uma revisão curricular
registrada.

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
- Campos opcionais de decisão: `naturezaVinculo`, `posicaoSalaProfAle` e
  `observacaoDecisao` registram divergências declaradas entre Guia do
  Currículo Priorizado, BNCC e a realidade de sala (recomposição,
  antecipação, reforço, OE). Divergência declarada não move o módulo.

## Origem desta versão (2026-12-16)

95 módulos decididos pelo Prof. Alê em lotes, após auditoria das propostas
contra o texto oficial da BNCC (MEC) e cruzamento com os 69 objetivos do
Guia do Currículo Priorizado SP 2027 por código idêntico. BNCC declarado é
declaração revisada, não validação pedagógica automática: na nave-mãe, a
sugestão de módulo nasce sugerida e só o clique do professor aprova.

## Validação

```bash
node tools/validar-catalogo-modulos.mjs catalogo-modulos.json
```

Sem dependências. Rejeita ids duplicados, ano fora de 6–12, código BNCC
malformado e `confirmado` sem revisor/data. Com `--ids ids.json`, também
rejeita link para módulo inexistente.
