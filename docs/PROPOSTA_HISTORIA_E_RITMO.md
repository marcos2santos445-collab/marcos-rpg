# Proposta: ritmo mais lento e história do Bosque (14/12/2026)

**Situação:** aprovada pelo usuário em 14/12/2026, com todas as recomendações: aceitar a queda de nível dos saves, Rei Slime exige nível 5 e a magia acorda no meio da luta (opção B).

**Andamento:** etapas 1 (ritmo), 2 (textos da história) e 3 (batalhas 6 a 11) feitas em 14/12/2026. A cutscene da carta também está pronta. As etapas 4 e 5 estão pendentes.

### Como a etapa 2 ficou no jogo

- **Textos:** ficam em `src/game/story/bosque.ts`, com 7 capítulos e 4 páginas do diário, separados da lógica e da interface. As telas estão em `src/screens/story.ts` e `story.css`.
- **Antes das batalhas:** quando você toca em "Lutar", os capítulos ainda não lidos daquele trecho aparecem antes da luta, uma página por vez ("Continuar", depois "Para a batalha"). Atrás do texto aparece a cena do Bosque, apagada e escura. Quem já tinha passado de batalhas antes da história existir lê o que perdeu antes da próxima luta.
- **Diário:** um cartão novo no início, com ícone de livro. Ele fica dourado com "Página nova" quando um marco de nível (2 a 5) libera uma página. Tocando em "Ler", as páginas novas aparecem e, depois, o diário completo, onde dá para reler tudo que já foi lido.
- **Epílogo:** aparece ao voltar ao início depois de vencer a batalha 12, quando ela existir.
- **Save (versão 7):** guarda o que já foi lido (`seenStory`). Saves antigos começam sem nada lido.
- Os capítulos das batalhas 7, 10 e 12 só aparecem quando essas batalhas existirem (etapas 3 e 4).

**Decisões já confirmadas pelo usuário (14/12/2026):**

1. O Rei Slime fica no fim do Bosque, como uma luta de sobrevivência que deixa a coroa como mistério.
2. Não há magia no Bosque. O Despertar arcano acontece durante a luta contra o Rei Slime. A magia passa a exigir **nível 5 e o Rei vencido**.
3. Ritmo: nível 5 com cerca de **dois dias** de uso normal.
4. Tom da história: **sério e melancólico**.

---

## 1. Ritmo (números)

"Uso normal" aqui é cerca de 700 XP por dia: 5 Pomodoros de 25 min (500 XP) e alguns objetivos (200 XP).

**Proposta:** dobrar a curva de XP (`XP_CURVE` em `src/core/balance.ts`), de 100 / 25 / 5 para **200 / 50 / 10**. As recompensas de Pomodoro, objetivos, desejos e batalhas **não mudam**.

| Nível | Hoje: XP total | Hoje: tempo | Proposta: XP total | Proposta: tempo |
|---|---|---|---|---|
| 2 | 100 | 1 Pomodoro | 200 | 2 Pomodoros |
| 5 (Despertar arcano) | 620 | menos de 1 dia | 1.240 | **cerca de 2 dias** |
| 10 | 2.820 | 4 dias | 5.640 | cerca de 8 dias |
| 20 | 16.720 | 24 dias | 33.440 | cerca de 7 semanas |
| 30 | 51.620 | 2,5 meses | 103.240 | cerca de 5 meses |

Por que mexer na curva e não nas recompensas: o jogador continua vendo os mesmos números ("+100 XP" por Pomodoro). Só o caminho entre os níveis fica mais longo.

**Contradição que precisa da sua decisão:** o nível é calculado a partir do XP acumulado. Com a curva nova, o seu save atual (100 XP) volta do nível 2 para o nível 1. As técnicas compradas continuam suas. Por ser um protótipo que só você usa, recomendo **aceitar**. A alternativa é converter o XP dos saves antigos.

---

## 2. Regras do Despertar arcano

Hoje a loja libera as magias só pelo nível 5. A regra nova é **nível 5 e o Rei Slime vencido**.

**Contradição:** o documento mestre diz que "nível recomendado não é requisito obrigatório". Se alguém vencer o Rei no nível 3, a magia acordaria na história, mas a loja continuaria fechada até o nível 5. Seria incoerente.

**Proposta (recomendada):** o Rei Slime só aceita o desafio a partir do **nível 5**. Na tela aparece algo como "O Rei não se mexe. Você ainda não está pronto (nível 5)". Esta é a única exceção à regra, e vale só para o chefe de cada região. As batalhas comuns continuam livres.

**Como a magia acorda "durante a luta":** há duas formas.

- **A. Cena depois da vitória:** o aprendiz vence o Rei por pouco, só com o cajado, e uma cena curta mostra a coroa reagindo e a magia acordando. **Não mexe no motor de combate.**
- **B. Evento no meio da luta (recomendado):** quando a vida do mago cai abaixo de cerca de 30%, a luta para, aparece uma cena curta, e o mago ganha **uma** magia para usar ali mesmo e terminar a luta. É mais emocionante e combina com a sobrevivência, mas **muda o motor de combate**: é um evento novo e uma magia nova. Os números ficariam para decidir na etapa do Rei.

---

## 3. História do Bosque (versão leve)

**Formato:** um texto curto, de 2 a 4 linhas, antes de cada trecho do Bosque, uma cena do chefe e um "diário do mago" só nos marcos (níveis 2, 3, 4 e 5). Não tem NPCs desenhados por enquanto. O mestre é uma ausência, não um personagem na tela, o que também combina com a melancolia.

**Premissa:** o aprendiz estudava numa torre à beira do Bosque. Um dia o mestre partiu sem avisar e deixou só o cajado de madeira e um bilhete: *"Atravesse o Bosque. Não use o que você ainda não entende."* Isso explica por que não há magia no Bosque. O Bosque cresceu por cima de uma vila antiga, e o que a floresta engole não volta.

Os trechos usam as 12 fases que a arte do Bosque já tem:

| Fases | Trecho | Texto (rascunho) |
|---|---|---|
| Antes da 1 | **Prólogo** | A torre está em silêncio. Na mesa, o bilhete do mestre e o cajado. Lá fora, o Bosque parece mais perto do que ontem. |
| 1–3 | **A Orla** | Os slimes e os ratos não fogem mais de gente. Alguma coisa no Bosque está com fome. |
| 4–6 | **A Clareira dos Cogumelos** | Debaixo do musgo há cercas, um poço, a soleira de uma casa. Houve uma vila aqui. Ninguém se lembra do nome. |
| 7–9 | **As Raízes Fundas** | As plantas crescem sobre ossos. Entre as árvores, algo grande se arrasta e, dentro dele, brilha um ouro velho. |
| 10–11 | **O Coração do Bosque** | Os galhos se levantam sozinhos. O próprio Bosque não quer que você passe. |
| 12 | **O Rei Slime** | Ele não é um vilão. É tudo o que a vila perdeu, juntado num corpo só. E usa a coroa de alguém. |
| Depois do 12 | **Epílogo** | O Rei se desfaz. A coroa fica na lama, fria. Por dentro, uma inscrição gasta, um nome que você não conhece. O mestre sabia? |

O epílogo deixa o gancho para a segunda região (os goblins): de quem era a coroa, e o que aconteceu com a vila.

**Diário do mago (exemplos):**
- **Nível 2:** "O cajado pesa menos hoje. Ou eu pesei mais."
- **Nível 3:** "Sonhei com a torre. O lugar do mestre na mesa continuava arrumado, como se ele fosse voltar para o jantar."
- **Nível 4:** "Contei os dias desde que ele partiu. Depois parei de contar."
- **Nível 5:** "Sinto algo parado dentro de mim, esperando. O mestre disse para não usar. Ainda."

---

## 4. Ideias para o futuro (registro, sem trabalho agora)

- **Variações por bioma:** a mesma espécie com outra paleta e um detalhe próprio, como slime do pântano ou rato da caverna. Saem baratas, porque a arte é gerada por código.
- **Inimigos de elite:** uma versão maior e mais forte de cada espécie, com um detalhe próprio. É a forma barata de ter um "chefe por espécie".
- **Um chefe de verdade por região**, como o Rei Slime: desenho próprio, 5 animações e regras próprias.

---

## 5. Ordem sugerida das etapas (depois da aprovação)

1. ~~**Ritmo:** trocar a curva em `balance.ts` e atualizar testes e documento.~~ Feito em 14/12/2026.
2. ~~**Textos da história.**~~ Feito em 14/12/2026.
3. ~~**Batalhas 6 a 11.**~~ Feito em 14/12/2026 (números no documento mestre, seção 8).
3b. **Cutscene da carta** (ideia do usuário, aprovada em 14/12/2026, versão enxuta): (1) o interior da torre ao amanhecer com o aprendiz lendo a carta, com animação leve; (2) close da carta com o texto surgindo linha a linha e o botão "Atravessar o Bosque". Aparece uma vez na primeira abertura do jogo, tem "Pular", pode ser revista pelo Diário e substitui a página de texto do Prólogo. **Feita em 14/12/2026:**
   - a torre animada em loop: chama, poeira no feixe e a respiração;
   - o close da carta: pergaminho em pixel art com o texto em HTML surgindo linha a linha, como tinta da esquerda para a direita;
   - o botão "Pular" o tempo todo;
   - aparece na primeira abertura (antes do início) para quem ainda não viu, mesmo que já tenha lido o Prólogo em texto;
   - no Diário, o botão "Rever a carta do mestre".

   Arquivos: `src/art/v3/tower.ts` (arte), `src/screens/cutscene.ts` e `cutscene.css` (tela), e `LETTER` em `src/game/story/bosque.ts` (texto). No celular a cena mostra um recorte da torre (256×144), da cadeira do mestre até a janela.
4. ~~**Rei Slime e Despertar arcano:** batalha 12, exigência de nível 5, o evento (A ou B) e a primeira magia.~~ Feito em 14/12/2026 com a opção B (regras e números no documento mestre, seção 8, "Batalha 12: o Rei Slime"). Junto veio o botão "Próxima batalha" na tela de vitória.
5. **Loja:** magias liberadas por nível 5 e Rei vencido.
