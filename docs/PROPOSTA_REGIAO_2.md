# Proposta: Região 2 (rascunho de 15/12/2026)

**Decidido em 15/12/2026:**
- tema C, a vila enterrada (seção 3); os goblins passam para a Região 3;
- a escada de níveis (seção 2);
- os cinco inimigos e seus papéis (seção 4); os números saem da simulação, depois;
- as três magias da loja e o ouro do Pomodoro em 25 e 50 (seção 5).

**Feito:** o ouro novo do Pomodoro, a loja de magias, a cura do Fungo, a arte dos quatro inimigos comuns, as 11 batalhas (seção 6), o início, o mapa e a história da região (seção 7) e o chefe com o epílogo (etapa 8, seções 9 e 10). **A Região 2 está completa no jogo desde 15/12/2026.**

## 1. O que já estava combinado

- **Documento mestre, seção 8:**
  - a Região 2 cobre os níveis 5 a 9, com o tema "Despertar arcano";
  - os goblins estavam reservados para ela; com o tema C (15/12/2026), passam para a Região 3.
- **Regiões:** têm cerca de 12 fases, com um chefe no fim. Vencer o chefe libera a região seguinte.
- **Magias:** entram na loja com o nível 5 e o Rei Slime vencido. Até agora o jogador só tem o Pulso Arcano.
- **Gancho da história:** o epílogo do Bosque pergunta de quem era a coroa, o que aconteceu com a vila e se o mestre sabia.
- **Recompensas:** batalhas não pagam XP nem ouro. Só as atividades fazem o mago subir.

## 2. Ritmo: a mesma escada do Bosque, um degrau acima --- DECIDIDO em 15/12/2026

| Nível | XP total | Pomodoros de 25 min (total desde o início) |
|---|---|---|
| 5 (fim do Bosque) | 1.240 | ~12 |
| 6 | 1.800 | 18 |
| 7 | 2.500 | 25 |
| 8 | 3.360 | 34 |
| 9 | 4.400 | 44 |

**A escada proposta:**
- batalhas 1 a 3 no nível 5, ou seja, logo depois do Rei;
- 4 a 6 pedem o nível 6;
- 7 a 9 pedem o nível 7;
- 10 e 11 pedem o nível 8;
- o chefe trava até o nível 9, como o Rei trava até o 5.

**Duração:** a Região 2 custa uns **32 Pomodoros** depois do Bosque.
- No ritmo combinado (~700 XP/dia, Pomodoros e objetivos), são **5 dias**. O Bosque leva 2 a 3.
- Com 1 Pomodoro por dia e nada mais, é um mês.
- A região fica mais longa que a primeira, como esperado.

## 3. Tema e história: a vila enterrada --- DECIDIDO em 15/12/2026

O usuário escolheu entre três caminhos: (A) o Forte dos Goblins, (B) pântano ou caverna com variações dos bichos do Bosque e (C) a vila enterrada. Ficou com o C.

**A vila:**
- O Bosque cresceu por cima de uma vila antiga. O mago desce até ela pelo **poço** da Clareira dos Cogumelos.
- Lá embaixo, a vila continua inteira, só que enterrada: ruas de pedra, casas com móveis, uma capela com o sino e o salão da vila, com raízes atravessando o teto.
- **Não tem moradores vivos.** Ninguém lembra o nome da vila, e esse é o mistério.
- **Clima:** melancólico, como o do Bosque.
- **Ambiente:** diferente do Bosque, escuro, com luz âmbar de lamparinas e brilho azulado de fungos.

**Trechos da história**, no mesmo formato do Bosque (os textos ainda vão ser escritos):

| Fases | Trecho |
|---|---|
| 1–3 | O Poço |
| 4–6 | As Ruas de Baixo |
| 7–9 | A Capela |
| 10–11 | O Salão |
| 12 | O chefe: o Dono da Coroa |
| Depois do 12 | Epílogo: o nome da vila e de quem era a coroa |

**Ganchos:**
- A Região 2 responde **o que aconteceu com a vila**.
- Os goblins, agora na **Região 3** (níveis 10 a 19), podem ser **quem a fez cair**.
- O mestre continua uma ausência. Uma pista dele no caminho fica como ideia.

## 4. Inimigos --- PAPÉIS DECIDIDOS em 15/12/2026 (os números saem da simulação, depois)

A ideia é que cada inimigo novo ensine **uma** coisa nova ao jogador. Eles são as coisas que a vila deixou para trás:

| Inimigo | O que é | Papel | O que ensina |
|---|---|---|---|
| Raiz Rastejante | as raízes que invadiram as casas (parente do Graveto) | o básico da região | nada de novo; é a régua |
| Rato do Porão | variação do Rato, maior e mais escuro | rápido e frágil, age antes do mago | escolher alvo |
| Sentinela Oca | a armadura do guarda da vila, vazia e cheia de musgo | defesa física alta, resistência mágica baixa | usar magia: o cajado quase não passa |
| Fungo-Lanterna | fungo que brilha nas paredes e solta esporos | cura o aliado mais ferido a cada poucos turnos | prioridade de alvo e dano em área (Pulso Arcano) |
| O Dono da Coroa (chefe) | o que sobrou do último senhor da vila, uma sombra que procura a coroa que o mago carrega | regra própria, como o Rei | o fecho da história |

**Mudanças no motor de combate:**
- Só a cura do Fungo-Lanterna é um comportamento novo.
- A Sentinela usa uma coisa que já existe: a defesa contra o cajado e a resistência contra a magia.
- A regra do chefe será proposta mais adiante.

**Arte:**
- Cada inimigo novo precisa de 4 animações no estilo v3, e a região precisa de um fundo novo (a vila enterrada).
- O Rato do Porão e a Raiz Rastejante podem nascer de desenhos que já existem. A Sentinela, o Fungo-Lanterna e o chefe precisam de desenho novo.
- Seguindo a regra de não produzir em massa, a proposta é fazer primeiro **uma amostra** para aprovação: o fundo da vila e a Raiz Rastejante. Só depois vêm os outros.

## 5. Loja de magias e ouro --- DECIDIDOS em 15/12/2026

As três magias (valores provisórios):

| Magia | Mana | Efeito | Preço | Libera no |
|---|---|---|---|---|
| Seta Arcana | 6 | 2,2× o poder mágico em 1 inimigo | 300 | nível 5 |
| Barreira Arcana | 8 | o próximo golpe recebido causa só 25% do dano | 400 | nível 6 |
| Cura Arcana | 12 | recupera 25% da vida | 500 | nível 7 |

**O problema do ouro:**
- O ouro dos objetivos chega a uns 750 por dia no teto. Já o Pomodoro dá só 10 de ouro (25 min) ou 20 (50 min).
- Quem usa só o Pomodoro junta uns 320 de ouro na Região 2 inteira e compra 1 magia das 3.
- **Decidido:** o Pomodoro sobe para **25 de ouro (25 min) e 50 (50 min)**. Assim, quem usa só o Pomodoro junta uns 800 de ouro e compra 2 das 3 magias. Já está no jogo.

## 6. Batalhas e números dos inimigos --- APROVADOS e FEITOS em 15/12/2026

**No código:**
- os números estão em `src/game/enemies/catalog.ts` (`raiz`, `porao`, `fungo`, `sentinela`);
- as batalhas estão em `REGION2_BATTLES` (`src/game/combat/battles.ts`, ids `vila-01` a `vila-11`), cada uma com o nível do seu degrau;
- a escada está testada em `test/region2-battles.test.ts`.

Desde a etapa 7 elas fazem parte da campanha, logo depois do Rei. A prévia `/arte.html` também as abre (linha "Vila Sob o Bosque"), com o mago no nível do degrau e o Pulso Arcano.

**Como foi feita:** uma simulação joga cada batalha nos níveis 5 a 9 com um jogador simples, que usa o Pulso Arcano sempre que tem mana e, sem mana, ataca com o cajado. Ele mira primeiro o Fungo, depois o Rato do Porão, a Raiz e por último a Sentinela. O Pulso é garantido: o mago o aprende no Rei Slime, que abre a região. A loja, as técnicas e a defesa não entram, então quem usa mais coisas tem mais folga. No Bosque, o jogador simulado só atacava.

**O que a simulação mostrou:**
- Com os números provisórios, o Pulso Arcano vencia tudo já no nível 4. Ele acerta todos os inimigos com 3× o poder mágico.
- Os inimigos da região são sempre os mesmos, então a escada precisa vir das **combinações**: cada degrau apresenta um inimigo novo, como no Bosque.

**Números propostos** (os de antes entre parênteses):

| Inimigo | Vida | Ataque | Defesa | Velocidade | Resistência mágica | Por quê |
|---|---|---|---|---|---|---|
| Raiz Rastejante | 80 | 16 | 10 | 9 | 30 | a régua; a resistência faz o Pulso não resolver sozinho |
| Rato do Porão | 45 | 16 | 4 | 15 | 10 | mais rápido que o mago (12 a 13,5 nos níveis 5–8): age antes; cai com dois Pulsos |
| Fungo-Lanterna | 90 (40) | 14 (8) | 5 (3) | 8 (5) | 30 (0) | precisa durar alguns turnos para a cura (25% a cada 2 turnos) fazer diferença |
| Sentinela Oca | 215 (70) | 22 (11) | 50 (25) | 7 (4) | 0 | o cajado tira só ~11 por golpe no nível 7; o Pulso tira 51 |

**A escada proposta** (vida que sobra ao mago no nível pedido; X = derrota):

| # | Trecho | Batalha | Inimigos | Nível pedido | Vida no nível pedido | Um nível abaixo |
|---|---|---|---|---|---|---|
| 1 | O Poço | Raiz no poço | Raiz | 5 | 98/140 (70%) | --- |
| 2 | O Poço | Ratos do porão | 2× Rato do Porão | 5 | 84/140 (60%) | --- |
| 3 | O Poço | O fundo do poço | Raiz, Rato do Porão | 5 | 70/140 (50%) | --- |
| 4 | As Ruas de Baixo | Luz azul | Fungo, 2× Raiz | 6 | 61/150 (41%) | X |
| 5 | As Ruas de Baixo | Rua das lamparinas | Fungo, Raiz, Rato do Porão | 6 | 61/150 (41%) | X |
| 6 | As Ruas de Baixo | Jardim de esporos | 2× Fungo, Rato do Porão | 6 | 28/150 (19%) | X |
| 7 | A Capela | O guarda da porta | Sentinela, Raiz | 7 | 62/160 (39%) | X |
| 8 | A Capela | Sino calado | Sentinela, 2× Rato do Porão | 7 | 36/160 (23%) | X |
| 9 | A Capela | Nave tomada | Sentinela, 2× Raiz | 7 | 36/160 (23%) | X |
| 10 | O Salão | Guarda do salão | 2× Sentinela, Rato do Porão | 8 | 49/170 (29%) | X |
| 11 | O Salão | Vigília | 2× Sentinela, Fungo | 8 | 40/170 (24%) | X |

A folga segue o desenho do Bosque: o primeiro degrau é tranquilo e os seguintes ficam mais apertados no fim de cada trecho. Os nomes das batalhas são sugestões.

**Ponto de atenção:** só com o cajado, o mago não vence nenhuma batalha da 4 em diante, nem no nível 9. Na Região 2, a magia vira **obrigatória**. Isso combina com "Despertar arcano", o tema dos níveis 5 a 9, e com a Sentinela ensinando a usar magia. Mas é uma mudança em relação ao Bosque, onde só atacar bastava.

## 7. Início, mapa e história --- APROVADOS em 15/12/2026

**Decidido:** o nome no jogo é **"A Vila Sob o Bosque"**; o mesmo fundo aprovado vale para as 11 batalhas; os textos abaixo foram aprovados como estão, com a pista do mestre no diário do nível 7.

**Feito em 15/12/2026:**
- **Campanha:** a vila continua a numeração do Bosque (a batalha 1 da vila é a 13 da campanha).
- **História:** os capítulos e o diário usam esse mesmo número.
- **Diário:** as páginas dos níveis 6 a 9 só abrem depois de vencer o Rei.
- **Ir direto para a vila:** quem clica em "Próxima batalha" depois do Rei lê o epílogo e, em seguida, "O Poço".
- **Fundo da vila:** aparece na luta, no início, no Foco e atrás das páginas.
- **Testes:** em `test/story.test.ts` e `test/region2-battles.test.ts`.

**Como fica no jogo:**
- Depois do epílogo do Rei, o cartão de batalha do início passa a mostrar a Região 2: "A Vila Sob o Bosque · Batalha 1 de 12".
- As batalhas seguem uma depois da outra, como no Bosque. Nenhuma trava por nível: os degraus são só de dificuldade.
- O chefe (12) entrou na etapa 8 (15/12/2026). Sem o nível 9, o cartão do início diz "Alguém espera no salão. Você ainda não está pronto (nível 9)."; depois da vitória e do epílogo, diz "Candeia dorme" e que o caminho continua numa próxima região.
- O fundo aprovado da vila entra na tela de batalha, no cartão do início e atrás das páginas da história da região.
- O texto do Diário deixa de dizer "no Bosque" e passa a valer para as duas regiões.

**Decisões (já tomadas):**
1. **Nome da região no jogo.** (a) **"A Vila Sem Nome"** (recomendado): é o mistério dela, e o epílogo do chefe revela o nome. (b) "Vila Enterrada", direto. (c) "A Vila Sob o Bosque".
2. **Fundo.** (a) **O mesmo fundo aprovado para as 11 batalhas** (recomendado), mudando só os detalhes pequenos, como o Bosque faz entre fases do mesmo trecho. (b) Um fundo por trecho (poço, ruas, capela, salão): mais arte nova, uma aprovação por vez, numa etapa só de arte.
3. **Os textos abaixo**, no tom do Bosque: frases curtas e melancólicas.

**Capítulos** (aparecem antes da primeira batalha de cada trecho):

> **O Poço** (antes da 1)
> O poço da Clareira não tem água.
> Tem degraus.
> Lá embaixo, uma rua de pedra continua de onde o Bosque parou.

> **As Ruas de Baixo** (antes da 4)
> As casas estão inteiras. Mesas postas, camas feitas.
> Nas paredes, os fungos acendem quando você passa,
> como se alguém ainda precisasse de luz.

> **A Capela** (antes da 7)
> O sino está no chão, rachado.
> Na porta, uma armadura monta guarda.
> Não há ninguém dentro dela. Ela não sabe disso.

> **O Salão** (antes da 10)
> No salão da vila, as cadeiras estão viradas para um trono vazio.
> Em cada encosto, um nome riscado.
> A coroa no seu bolso está quente.

**Diário** (níveis 6 a 9):

> **Nível 6** --- Lá embaixo não tem dia nem noite. / Conto o tempo pelas lamparinas que se apagam.

> **Nível 7** --- Numa das casas, um caderno aberto na mesa. / A letra parece a do mestre. / Não pode ser.

> **Nível 8** --- Usei a magia sem pensar hoje. / O mestre disse para não usar o que eu não entendo. / Ainda não entendo.

> **Nível 9** --- Alguém anda pelo salão à noite. / Procura alguma coisa. / Acho que sei o quê.

O diário do nível 7 é a **pista do mestre** que a seção 3 deixou como ideia. Ele liga o mestre à vila sem responder nada. Se preferir guardar o mestre para depois, troco por outra página.

## 8. Ordem das etapas, depois da aprovação

1. ~~**Documento:** registrar o tema, a escada, os papéis dos inimigos e as magias.~~ Feito em 15/12/2026.
2. **Amostra de arte:** o fundo da vila enterrada e a Raiz Rastejante (parada e atacando). **Aprovada em 15/12/2026.** A Raiz já tem as 4 animações (parada, ataque, dano e derrota). Está em `/arte.html`, primeira seção. Ainda não aparece no jogo.
3. ~~**Loja de magias**~~ e ouro do Pomodoro: feitos em 15/12/2026.
4. ~~**Motor:** a cura do Fungo-Lanterna e os testes.~~ Feito em 15/12/2026 (regra no documento mestre, testes em `test/healer.test.ts`).
5. **Arte** dos outros inimigos, um por vez. Rato do Porão: feito e aprovado em 15/12/2026. Fungo-Lanterna: feito e aprovado em 15/12/2026; já está no catálogo (`fungo`, atributos provisórios) e na tela de batalha, mas em nenhuma batalha. Sentinela Oca: feita em 15/12/2026 e refeita no mesmo dia no tamanho do mago, com a sombra saindo da armadura na derrota (pedidos do usuário), e aprovada em 15/12/2026; também no catálogo (`sentinela`, atributos provisórios) e na tela de batalha, em nenhuma batalha. Com isso, os quatro inimigos comuns estão desenhados e aprovados (o chefe fica para a etapa 8). **Etapa 5 concluída.**
6. ~~**Batalhas da Região 2:** simulação, escada e testes.~~ Feito em 15/12/2026 (seção 6).
7. ~~**Início e mapa:** mostrar a Região 2 depois do Rei, com os textos da história.~~ Feito em 15/12/2026 (seção 7).
8. **Chefe:** desenho, regra e luta. Regra escolhida em 15/12/2026 (seção 9). Ordem: (a) ~~regras no motor, testes e simulação dos números~~ (feito e aprovado em 15/12/2026); (b) amostra de arte, o senhor de armadura parado e atacando (feita em 15/12/2026, `src/art/v3/crownLord.ts`, na prévia `/arte.html`; refeita mais gasta e abandonada a pedido do usuário e aprovada em 15/12/2026); (c) o resto da arte (em andamento: o dano, a troca de fase e a sombra parada feitos e aprovados em 15/12/2026; o ataque de longe, o aviso, o golpe forte, o dano e a derrota da sombra feitos e aprovados em 15/12/2026: arte do chefe completa); (d) ~~a luta no jogo e o epílogo~~ (feito em 15/12/2026: batalha `vila-12`, a 24 da campanha, com `minLevel 9`; a cena mostra a armadura caindo, os guardas desabando, o aviso com o aro erguido e o golpe forte, e a dica da vez avisa "Defender ou a Barreira Arcana seguram"; o cartão antes da luta e o epílogo entram na história; testes em `test/crown-scene.test.ts`, `test/story.test.ts` e `test/region2-battles.test.ts`).

## 9. O chefe: o Dono da Coroa --- REGRA ESCOLHIDA e NÚMEROS APROVADOS em 15/12/2026

O usuário viu três opções (armadura e sombra; golpe da coroa avisado; chamar guardas) e pediu para **juntar as três**. Para a luta não virar bagunça, elas ficam divididas em duas fases, cada uma com uma lição:

**Fase 1: o senhor de armadura, no trono**
- O cajado quase não passa e a magia entra inteira, como na Sentinela.
- De tempos em tempos, no lugar do ataque, **chama um guarda** (desenho da Sentinela Oca), com no máximo 2 guardas vivos. Nunca passam de 3 inimigos na tela.
- Ensina: magia e dano em área (o Pulso Arcano acerta o senhor e os guardas).

**Fase 2: a sombra** (quando a vida dele chega à metade)
- A armadura cai e a sombra sai. A armadura segura o golpe que passaria da metade: a sombra sempre aparece.
- **Os guardas desabam junto**: sem o senhor, as armaduras ficam vazias de verdade.
- A sombra resiste à magia; o cajado volta a valer.
- A cada 3 turnos ela **ergue o aro quebrado** do elmo (o jogo avisa: "Dono da Coroa ergue o aro quebrado. O próximo golpe vai ser forte.") e, no turno seguinte, dá um golpe forte. Defender ou a Barreira Arcana seguram. Era "ergue a coroa", mas a coroa está com o mago e é o que ela procura; trocado em 15/12/2026 por escolha do usuário.
- A sombra **fica sobre a armadura caída** e ataca de longe, como o Fungo (escolha do usuário em 15/12/2026): as peças continuam na cena.
- Ensina: trocar de arma e se proteger na hora certa.

**Feito (15/12/2026):** as duas regras novas estão no motor (`src/game/combat/battle.ts`), com testes em `test/crown-rules.test.ts`. O chefe (`coroa`) e o guarda (`guarda`, desenho da Sentinela) estão no catálogo, mas em nenhuma batalha.

**Números APROVADOS em 15/12/2026** (simulação; testados em `test/crown-rules.test.ts`):

| | Vida | Ataque | Defesa | Velocidade | Resistência mágica | Regra |
|---|---|---|---|---|---|---|
| Dono da Coroa, de armadura | 500 | 14 | 50 | 8 | 0 | chama um guarda a cada 2 turnos (até 2 vivos) |
| Guarda Oco | 60 | 12 | 50 | 7 | 0 | um Pulso Arcano no nível 9 (63) derruba |
| A sombra (com 30% da vida, 150) | --- | 8 | 0 | 10 | 150 | a cada 3 turnos prepara um golpe de 8× o ataque |

**Mudança em relação ao combinado:** a armadura cai com **30%** da vida, não com a metade. Com a metade, a sombra teria 260 de vida, que só o cajado tira (26 por golpe): a segunda fase passaria de 10 rodadas.

**Simulação** (vida que sobra ao mago; X = derrota):

| Jeito de jogar | Nível 8 | Nível 9 | Nível 10 |
|---|---|---|---|
| Simples: Pulso sempre que tem mana, senão cajado; ignora o aviso | X | 6/180 | 89/190 |
| Atento: igual, mas na sombra usa o cajado e se defende quando ela ergue o aro | X | 52/180 (16 rodadas) | 83/190 |
| Com a loja: atento, mais Barreira Arcana no aviso e Golpe Forte | X | 82/180 | 113/190 |

O golpe forte tira 51 de quem ignora o aviso, 25 de quem se defende e 13 com a Barreira (nível 9).

**Custo:** duas regras novas no motor (troca de fase e golpe avisado; chamar ajudantes já existe, do Rei). É o chefe mais caro em arte: o senhor de armadura, a passagem para a sombra, a sombra e a pose do golpe avisado. Os números saem da simulação, para aprovação.

## 10. O epílogo da vila --- ESCOLHAS e TEXTOS APROVADOS em 15/12/2026 (no jogo)

**Escolhas do usuário:**
- **Nome:** a vila se chama **Candeia**. A inscrição dentro da coroa, que no Bosque era "um nome que você não conhece", agora se lê inteira: "Aldo, senhor de Candeia".
- **A coroa:** o mago a **devolve**, encaixando-a no lugar vazio do aro, sobre a armadura caída. A história da Região 2 se fecha.
- **Gancho:** aponta para **quem fez a vila cair** (a Região 3, onde podem estar os goblins), sem dizer quem.

**Textos**, no tom das outras páginas:

> **O Dono da Coroa** (antes da 12, a batalha 24 da campanha)
> A armadura que anda pelo salão à noite para diante de você.
> Pela fenda do elmo, uma brasa procura alguma coisa.
> Ela estende a mão para o seu bolso.

> **Epílogo** (depois da 12)
> A sombra se desfaz. O aro cai sobre a armadura, apagado.
> Por dentro da coroa, o nome gasto agora se lê inteiro: Aldo, senhor de Candeia.
> Você encaixa a coroa no lugar vazio. Serve.
> Nas paredes, os fungos se apagam, um por um.
> Candeia pode dormir.
> Nas portas do salão, marcas de garras.
> De fora para dentro.

O cartão do chefe retoma o diário do nível 9 ("Alguém anda pelo salão à noite. / Procura alguma coisa."). As linhas do epílogo vieram das prévias das escolhas; as do cartão do chefe são novas.

**No jogo**, o epílogo aparece em **duas páginas seguidas** ("Epílogo", com as 4 primeiras linhas, e "Candeia", com as 3 últimas), porque cada página da história tem de 2 a 4 linhas. O texto é o mesmo, sem nenhuma palavra mudada.
