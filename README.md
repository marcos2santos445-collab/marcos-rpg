# MARCOS RPG

Jogo de produtividade com RPG, jogado no navegador e instalável na tela
inicial do celular (PWA). Visão completa e decisões em
[MARCOS_DOCUMENTO_MESTRE.md](MARCOS_DOCUMENTO_MESTRE.md).

## Comandos

Rode no terminal, dentro desta pasta:

| Comando | O que faz |
|---|---|
| `npm install` | Baixa as bibliotecas (só na primeira vez ou após mudanças no `package.json`) |
| `npm run dev` | Abre o jogo em http://localhost:5173 (atualiza sozinho ao salvar arquivos) |
| `npm run dev:celular` | Igual, mas acessível pelo celular na mesma rede Wi-Fi (use o endereço "Network" que aparecer) |
| `npm test` | Roda os testes automáticos |
| `npm run build` | Confere os tipos e gera a versão final em `dist/` (é ela que vai para a hospedagem) |

## Estrutura

```text
src/
  core/balance.ts        # TODOS os números de balanceamento (provisórios)
  game/progression/      # XP e níveis
  game/characters/       # atributos do mago
  game/combat/           # regras do combate por turnos e lista de batalhas
  game/enemies/          # catálogo de inimigos (números dos inimigos ficam aqui)
  game/skills/           # técnicas de cajado e magias (spells.ts), com as regras de compra da loja
  game/story/            # textos da história do Bosque e regras de quando aparecem
  art/                   # pixel art desenhada por código (sprites, ícones, cenário)
    v2/                  # direção artística v2.1 (anterior, só para comparação)
    v3/                  # direção artística v3: mago, inimigos, cenário, efeitos e interface (demonstração em /arte.html)
  productivity/          # Pomodoro, objetivos (Dia a Vida, contadores) e desejos
  storage/               # salvamento local e backup em arquivo
  screens/               # telas (início, batalha, foco, objetivos, desejos, loja), todas com a arte v3
                         #   (battleScene.ts: cena da batalha · miniScene.ts: cena do início e do Foco
                         #    · story.ts: páginas da história e diário · cutscene.ts: a carta do mestre)
public/icons/            # ícones do app
test/                    # testes automáticos
```

Regra: números de balanceamento ficam só em `src/core/balance.ts`.
