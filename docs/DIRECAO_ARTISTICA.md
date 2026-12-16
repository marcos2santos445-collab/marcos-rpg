# MARCOS RPG — Direção artística v2.1

**Situação:** estilo v2.1 **APROVADO em 14/12/2026** (Etapa 1). Etapa 2 (mago completo) entregue no mesmo dia. Em seguida o usuário achou o visual "fofo/infantil" e pediu um estilo mais sério: a **v3 foi APROVADA em 14/12/2026** e substitui a v2.1 (que fica só para comparação). O mago v3 já tem as 9 animações (ver abaixo).

## Estilo v3 — visual mais sério (APROVADO em 14/12/2026)

O usuário mostrou uma imagem de referência (mata fechada, tons terrosos, personagens realistas) e escolheu:
- **Proporção ~5 cabeças:** mago com cabeça de 10 px, 49 px da cabeça aos pés, ~63 px com o chapéu. Quadro 64×72, origem (32, 69). Visto em 3/4, virado para a direita.
- **Dia sob a copa:** mata fechada, quase sem céu, luz entrando em manchas no chão e raios discretos, névoa clara acima do riacho. Sério sem ficar sombrio.
- **Inimigos naturais:** sem carinhas. Primeiro exemplo: slime gelatinoso translúcido, com restos engolidos por dentro e reflexo molhado.
- **Amostra primeiro:** só o mago parado, o slime parado e um trecho do Bosque (320×180). As 9 animações do mago v2.1 só serão redesenhadas se a amostra for aprovada (a lógica do jogo não muda).

Regras novas da v3:
- **Paleta em rampas** (`src/art/v3/palette.ts`, 18 rampas, do escuro ao claro). Sombra, vinheta e mancha de sol são sempre um passo na rampa (`darken`/`lighten`), então nada sai da paleta. Nenhuma cor se repete entre rampas (há teste).
- Cores terrosas e dessaturadas; o roxo da identidade MARCOS continua no manto, só que apagado e adulto. A magia arcana é o ponto de cor mais forte da cena; fungos vermelho-alaranjados são o acento quente.
- **Contorno marrom quase preto** (`#17130f`); o slime usa contorno verde-escuro, para parecer gosma.
- **Luz de recorte:** os pixels da borda que recebem luz (direita e topo) sobem um tom, para os personagens se destacarem do fundo escuro.
- Cenário em 7 camadas: fundo com névoa → troncos distantes → copa → troncos do meio (casca, musgo, fungos, raízes) → samambaias e riacho → chão com grama e sol → moldura da frente e vinheta.

Ajuste pedido no mesmo dia (mago e clima mais próximos da referência):
- Mago com mais volume e camadas: capa longa caindo atrás, capa curta com capuz, manto aberto na frente mostrando uma túnica de couro, cinto largo com bolsinha, manga em sino com dobras, pernas afastadas, chapéu em curva com a ponta caída, sobrancelhas e cabelo aparecendo, cajado de galho torto com garras em volta do cristal e uma folhinha.
- Bosque mais rico: massas de grama fofas, manchas de sol e raios mais marcados, textura de folhas na copa.
- **Rosto simples** (pedido do usuário, como na referência): o rosto é só pele morena com luz e sombra, sem olhos, nariz, boca ou óculos desenhados. A aba do chapéu faz sombra na testa. Na escala do combate isso deixa o personagem mais sóbrio e adulto. Substitui, na v3, o rosto com óculos e olhos visíveis da identidade original (o usuário pode pedir de volta um traço discreto dos óculos).

### Mago v3: quadro e animações

- Quadro **100×88**, origem **(45, 85)** (centro dos pés). O quadro é largo para o cajado caber nos golpes.
- Peças desenhadas numa pose (capa, botas, saia do manto, tronco, capa curta, cabeça, chapéu, braço, cajado), para trocar roupas por nível sem refazer as animações.
- Sem expressões no rosto (o rosto é simples); a emoção vem da pose e do chapéu.
- Braço em duas partes (ombro → cotovelo → mão), com uma linha de sombra em volta para não se misturar com a roupa. Na posição base, o braço desce junto ao corpo e o antebraço vem para a frente segurar o cajado.

**Quatro visuais com as mesmas poses (pedidos de 14/12/2026).** Em todos, o mago tem **cabelo crespo/cacheado e volumoso** (como o do usuário); nos visuais com chapéu, os cachos aparecem atrás, por baixo da aba.

| Visual | Quando | Roupa | Cajado | Nome dos arquivos |
|---|---|---|---|---|
| Túnica franjada | **nível 1 (Aprendiz)** | **sem chapéu**; túnica rústica de pano marrom desbotado e gasto (mais apagado que o galho), com rasgos (buraco no peito, corte na lateral, pedaço arrancado da barra e um rasgo em diagonal na saia) e as bordas desfiadas: decote em V, mangas curtas e largas, costura franjada descendo pela frente, parte de cima até o quadril e camada de baixo até acima do joelho (inspirada na foto de referência, mais curta); pernas de fora e sapatos simples | galho bruto e grosso, torto, com nós, um toco quebrado e a ponta em forquilha; **sem pedra e sem brilho** | `mage_apprentice_<ação>` |
| Túnica lisa | **guardado** | sem chapéu; túnica lisa com cordão fino, calça e sapatos | vara reta e lisa, mais polida, um pouco mais alta que ele | `mage_plain_<ação>` |
| Trapos | **depois do Rei Slime** (decidido em 15/12/2026; é a primeira roupa achada, com +1 de defesa) | túnica de pano gasto até o joelho, remendos, rasgo, corda na cintura, gola desfiada, pernas e pés enrolados em faixas, chapéu de pano mole | galho bruto e grosso, torto, com nós, um toco quebrado e a ponta em forquilha; **sem pedra e sem brilho** | `mage_tattered_<ação>` |
| Manto | **guardado** | manto com capa longa, capa curta, botas e chapéu com faixa de couro | cajado com garras e cristal arcano | `mage_adept_<ação>` |

Os Trapos entram ao vencer o Rei Slime (15/12/2026). A ordem dos outros dois visuais guardados ainda vai ser decidida.

**Cena da primeira roupa** (`src/art/v3/outfitScene.ts`, 15/12/2026, **aprovada e já no jogo**; na prévia `/arte.html`, logo no topo). Curta e com as poses que o mago já tem, escolha do usuário: na Clareira (cenário da batalha 12), ao lado da poça que sobrou do Rei (gosma verde rasa com bolhas, contornada para não sumir na grama), o aprendiz se abaixa, estica a mão, puxa um pano velho pingando gosma, some numa nuvem de poeira (bolotas cor de terra clara, com luz em cima) e reaparece de Trapos, com o chapéu saindo da nuvem; ajeita o chapéu e ergue o galho com o brilho dourado da vitória (sem cor arcana no galho). 16 quadros, ~4,4 s, e depois o mago parado de Trapos em loop. Quadro 150×100, origem (50, 96). A frase embaixo: "Roupas da vila. Ainda servem." No jogo, a tela é `src/screens/outfitCutscene.ts`: o recorte 192×108 da Clareira (`OUTFIT_SCENE3_STAGE`, com o fundo de `outfitSceneBackdrop3`), a cena uma vez, depois o mago parado em loop; a frase e o botão aparecem só quando a cena acaba. Testes em `test/outfit-scene-art.test.ts`. As cores arcanas só aparecem no Aprendiz durante as magias (preparar, lançar e a barreira da defesa), saindo da ponta do galho. Um teste garante que o galho não tem nenhuma cor arcana nas outras animações.

| Animação | Quadros | Duração | Observação |
|---|---|---|---|
| `mage_apprentice_idle` | 6 | 1,00 s (loop) | respira; chapéu e barra balançam; cristal pulsa |
| `mage_apprentice_walk` | 6 | 0,66 s (loop) | anda no lugar (o jogo move o sprite); pés levantam, corpo sobe e desce |
| `mage_apprentice_attack` | 8 | 0,80 s | prepara por trás da cabeça → giro com rastro → **impacto no quadro 5** → acomodação |
| `mage_apprentice_defend` | 5 | 0,60 s | recua e firma o cajado; barreira arcana em arco, com brilho correndo |
| `mage_apprentice_hurt` | 3 | 0,33 s | tranco para trás; o jogo pisca por cima |
| `mage_apprentice_charge` | 4 | 0,48 s (loop) | cajado erguido, energia crescendo na ponta |
| `mage_apprentice_cast` | 5 | 0,45 s | aponta o cajado; **a magia sai no quadro 2** (projétil é sprite separado) |
| `mage_apprentice_victory` | 6 | 1,03 s | agacha, pula com o cajado no alto, brilhos dourados; fica no último quadro |
| `mage_apprentice_death` | 5 | 1,33 s | cambaleia, ajoelha e cai de costas; chapéu e cajado no chão; fica no último quadro |

Conferência automática (`test/art-v3.test.ts`), para os quatro visuais: só cores da paleta v3, nada cortado na borda, pés na linha de origem quando estão no chão (inclusive deitado), loops sem "pulo" na emenda, nomes no padrão.

Aprendiz (túnica franjada) **aprovado em 14/12/2026**.

### Inimigos do Bosque v3 (Etapa 3 — 14/12/2026)

- Quadro comum **64×40**, origem **(38, 37)** (centro dos pés). A origem fica à direita porque os inimigos olham para a esquerda e precisam de espaço para o bote.
- Naturais, sem carinha (o rato tem só o olho pequeno de bicho). Menores que o mago.
- Cada um tem 4 animações.
- **Quem anda e quem fica fixo** (decisão de 14/12/2026):
  - **Andam** (Slime, Rato Selvagem, Graveto Vivo): o jogo leva o inimigo até perto do mago, ele ataca e volta. O bote dentro da animação é curto.
  - **Fixos** (Cogumelo Selvagem e Planta Carnívora Jovem, enraizados): nunca saem do lugar. Atacam à distância: no quadro de ataque soltam um projétil (nuvem de esporos ou semente) que voa até o mago, e o dano acontece quando ele chega. A lista fica em `ENEMY3_FIXED` (`src/art/v3/enemy.ts`).

| Inimigo | Visual | Parado | Ataque | Dano | Derrota |
|---|---|---|---|---|---|
| Slime (`slime_forest_*`) | gosma verde translúcida, restos engolidos, reflexo molhado | 4 quadros, ondula | 7 quadros: achata, estica, salta e espirra (**acerta no quadro 4**) | 3 quadros: espremido para trás | 5 quadros: derrete até virar poça |
| Rato Selvagem (`rat_forest_*`) | rato do mato magro, pelo marrom-acinzentado arrepiado, orelha rosada, rabo pelado | 4 quadros: respira, fareja, rabo balança | 6 quadros: agacha, salta e morde (**acerta no quadro 4**) | 3 quadros: tranco com o olho fechado | 4 quadros: desaba e fica de lado, patas para cima |
| Planta Carnívora Jovem (`plant_forest_*`) | planta nova enraizada num montinho de terra: folhas no chão, caule curvo e armadilha de duas folhas (por dentro vinho escuro, cerdas finas na borda) | 4 quadros: a armadilha respira e balança | 6 quadros: recua, estica o caule e cospe uma semente dura (**a semente sai no quadro 4**) | 3 quadros: a armadilha é jogada para trás | 5 quadros: murcha e a armadilha cai no chão |
| Graveto Vivo (`twig_forest_*`) | galho seco e torto: casca escura com nós e musgo, raízes como pernas, gravetos como braços, folhas na ponta | 4 quadros: balança como galho ao vento | 6 quadros: arma o braço e chicoteia, soltando lascas (**acerta no quadro 4**) | 3 quadros: tranco para trás | 5 quadros: cambaleia, tomba e se parte em dois |
| Cogumelo Selvagem (`mushroom_forest_*`) | cogumelo grande do mato: chapéu ferrugem com borda rasgada e verrugas claras, lamelas escuras, anel no talo, terra na base, raízes | 4 quadros: chapéu balança | 6 quadros: agacha, pula no lugar e solta uma nuvem de esporos (**a nuvem sai no quadro 4**) | 3 quadros: chapéu tomba para trás | 5 quadros: murcha, dobra e o chapéu cai no chão |

Conferência automática: só cores da paleta, nada cortado na borda, parado e dano pisando na linha de origem, derrota terminando no chão, nomes no padrão e quadro do acerto válido.

### Bosque completo v3 (Etapa 4 — 14/12/2026)

O Bosque dos Iniciantes tem **4 trechos** (escolha do usuário entre 4 opções). Todos são 320×180, com os pés dos personagens na linha y 152. O desenho grande de cada trecho é sempre o mesmo; de uma fase para outra mudam só os detalhes pequenos (posição e quantidade de flores, pedras, cipós, poças).

| Trecho | Fases | Como é |
|---|---|---|
| Trilha da Entrada (`trilha`) | 1–3 | mata mais aberta e clara, céu aparecendo entre as copas, campo de grama no lugar do riacho, trilha batida mais larga, placa rústica de madeira (sem texto, só um entalhe de seta), florzinhas e borboletas |
| Beira do Riacho (`riacho`) | 4–6 | riacho largo, pedras com musgo dentro da água e na margem, taboas, cogumelinhos na margem |
| Mata Fechada (`mata`) | 7–10 | a mata da amostra aprovada, um pouco mais escura, com cipós grossos, tronco caído e folhas secas no chão |
| Toca do Rei Slime (`toca`) | 11–12 | clareira com o céu aberto e um feixe de luz forte, lago de gosma no lugar do riacho, gosma escorrendo dos troncos, montinhos e poças de gosma, tronco caído |

- O caminho onde se luta (x 60–262, y 138–160) fica sempre livre: um teste confere que não há pedra, placa, tronco, água nem gosma nessa faixa.
- A lista de fases de cada trecho fica num lugar só: `FOREST_ZONES` em `src/art/v3/forest.ts`. Se a distribuição das 12 fases mudar (ver a atenção de 08/12/2026 no documento mestre), basta mudar essa lista.
- A amostra aprovada (`deepForest()`) continua igual e guardada.

### Efeitos v3 (Etapa 5, primeira parte — 14/12/2026)

Arquivo `src/art/v3/effects.ts`, nomes `fx_<efeito>`. Seguem a regra da seção 4: **sem contorno**, bem claros, e o violeta arcano só no efeito Arcano. São só desenhos: não mudam nenhuma regra do combate (hoje o jogo só tem técnicas de cajado; as magias virão depois).

Cada efeito diz onde é preso:

| Efeito | Preso em | Quadros | Como é |
|---|---|---|---|
| Impacto | ponto do golpe | 4 · 0,23 s | estrela clara que abre e se solta em lascas (usada no Golpe) |
| Explosão | pés do alvo | 6 · 0,5 s | clarão, bola de fogo, coluna de fumaça cinza-amarronzada, brasas |
| Projétil | voa da mão até o alvo | 3 em loop | bola de energia clara com rastro (usada na Magia) |
| Escudo | pés de quem se protege | 6 · 0,51 s | barreira curva de vidro à frente, com um brilho que passa |
| Cura | pés do alvo | 6 · 0,72 s | anel claro no chão, faixas de luz e brilhos verdes e dourados subindo |
| Fogo | pés do alvo | 6 · 0,62 s | chamas sobem, tremem e viram brasa e fumaça |
| Gelo | pés do alvo | 6 · 0,7 s | geada no chão, cristais pontudos sobem e se quebram |
| Raio | pés do alvo | 5 · 0,31 s | aviso fraco, raio em zigue-zague com galhos, clarão no chão, faíscas |
| Veneno | pés do alvo | 6 · 0,72 s | nuvem roxa baixa e bolhas verdes que sobem e estouram |
| Arcano | pés do alvo | 6 · 0,74 s | círculo de runas violeta no chão e uma coluna de luz com faíscas |

- O **Escudo** é diferente da barreira violeta do "Defender" do mago: na demonstração, o mago usa a pose de preparar magia para o Escudo.
- Conferência automática: só cores da paleta, nenhuma cor de contorno, violeta só no Arcano, nada cortado na borda, todo quadro tem desenho, só o projétil em loop e todos os outros com menos de 1 s.

### Interface de batalha v3 (Etapa 5, segunda parte — 14/12/2026)

Formato **misto** (escolha do usuário entre 3 opções), pensado para o celular em pé:

- **Dentro da cena** (pixel): barrinha de vida segmentada sobre cada personagem (fica mais escura com 30% ou menos), números de dano (claros) e de cura (verdes) desenhados em dobro para ler no celular, seta no alvo escolhido (toque no inimigo para escolher) e o ícone de "Defendendo".
- **Embaixo** (painéis com cantos de pixel): título e rodada; ordem dos turnos com retratinhos (quem age agora fica com borda dourada, quem caiu fica apagado); nome, estado, vida e mana do mago; dica ("Sua vez!", "Vez de Rato…"); botões Atacar e Defender; técnicas com a contagem de recarga num selo; relato com as 4 últimas linhas; quadro de Vitória (3 estrelas, página nova da história e "Próxima batalha"; sem XP nem ouro desde 15/12/2026) ou Derrota (tentar de novo).
- Botões com pelo menos 44 px de altura, que afundam ao tocar e ficam apagados quando não dá para usar.

Peças em `src/art/v3/ui.ts`: ícones 9×9 (vida, mana, atacar, defender, estrela, ouro, tomate), ícones de estado 7×7 (defendendo, envenenado, queimando, atordoado, lento, fortalecido, enfraquecido — os do documento mestre, prontos para quando existirem), barrinha, números, seta e molduras de painel e de botão.

A prévia em `/arte.html` (`src/art/v2/battlePreview.ts`) usa o **motor de combate de verdade** (as mesmas regras e números do jogo), sem mexer no save. A batalha 1 termina como no documento mestre (3 ataques, 90/100 de vida). Na prévia, as 3 técnicas vêm liberadas só para mostrar os botões. Levar isso para a tela de batalha do jogo é a Etapa 6.

### Etapa 6, primeira parte: a batalha do jogo com a arte v3 (14/12/2026)

Ordem escolhida pelo usuário: **a batalha primeiro**; o início, o Foco (Pomodoro) e os ícones das outras telas ficam para as próximas partes.

- A tela de batalha do jogo agora é a do formato misto aprovado na Etapa 5. A lógica ficou separada em 3 camadas:
  - **regras:** só o motor (`src/game/combat/battle.ts`), sem nenhuma mudança;
  - **animação:** `src/screens/battleScene.ts` desenha a cena num `<canvas>` (cenário da fase, mago, inimigos, barrinhas, números, seta, efeitos). O dano só aparece quando o golpe acerta, porque a tela aplica a regra do motor no quadro do acerto;
  - **interface:** `src/screens/battle.ts` e `battle.css` (painéis, botões, relato e resultado).
- Continua igual ao que a tela antiga fazia: carregar o nível e as técnicas do save, salvar a vitória (desde 15/12/2026 sem pagar XP nem ouro), "Tentar de novo" na derrota e "Voltar ao início".
- O cenário é a fase do Bosque com o mesmo número da batalha (batalhas 1–3 na Trilha, 4–5 no Riacho).
- Além de tocar no inimigo na cena, aparece uma fileira "Alvo:" com um botão por inimigo, para quem usa teclado ou leitor de tela.
- Todos os níveis usam, por enquanto, o visual do Aprendiz (túnica franjada): a ordem dos outros visuais ainda vai ser decidida.
- A prévia em `/arte.html` passou a ser a **mesma tela do jogo**, com um save temporário só na memória.
- O jogo ficou maior porque a arte é gerada no aparelho: o pacote de JavaScript foi para cerca de 155 kB (52 kB compactado).
- O início, o Foco, os ícones e a limpeza ficaram para a segunda parte.

### Etapa 6, segunda parte: início, Foco e ícones (14/12/2026)

- **Início:** o cartão do mago mostra uma cena v3 (`src/screens/miniScene.ts`) com a "câmera" aproximada (recorte de 192×108 da cena de 320×180): o Aprendiz parado no trecho do Bosque da próxima batalha. Os vaga-lumes e o cenário antigo saíram. O ícone da campanha é o retratinho do inimigo, o mesmo recorte da ordem dos turnos.
- **Foco (Pomodoro):** a arena virou a mesma cena pequena, com o mago treinando contra o próximo inimigo (golpe, impacto, o inimigo revida). Não tem números nem vida: é só desenho. Quando o Pomodoro é pausado, a cena congela.
- **Ícones:** todas as telas usam os ícones v3 (`src/art/v3/ui.ts`). Entraram 4 novos: presente (Desejos), visto (feito/comprado), pergaminho (Objetivos) e disquete (backup). O ícone de seta antigo saiu, porque só a batalha antiga usava.
- **Limpeza:** cerca de 700 linhas de CSS da batalha e da arena antigas saíram de `src/styles.css`, só as regras cujas classes não aparecem em mais nenhuma tela. Nas regras compartilhadas, saiu só o seletor antigo. O cenário antigo em `var(--forest)` deixou de ser instalado.
- **Mantidos de propósito:** `src/art/sprites.ts` e `src/art/scene.ts` (arte v1) não são mais usados pelo jogo, mas continuam porque a página `/arte.html` (comparação) e os testes antigos ainda usam. Apagar fica para quando você decidir.
- O pacote ficou um pouco menor: JavaScript em cerca de 149 kB (49 kB compactado) e CSS em 23 kB.

### Região 2: amostra da vila enterrada (APROVADA em 15/12/2026)

Ainda não está no jogo. Fica na primeira seção de `/arte.html`.

- **Fundo** (`src/art/v3/village.ts`, `buriedVillage()`): mesmo quadro do Bosque (320×180, pés na linha y 152, caminho da luta livre). De trás para a frente: teto de terra com torrões, escuro da caverna com névoa fria, casas distantes com vigas (algumas janelas acesas), a capela com o sino de bronze, raízes descendo do teto e entrando nos telhados, a casa da esquerda (porta entreaberta, janela acesa e lamparina pendurada), a casa da direita (telhado rompido por uma raiz grossa), rua de pedras gastas com musgo nas frestas e terra caída do teto, a luz âmbar das lamparinas, fungos azulados com halo frio, poeira dourada, a raiz grossa da frente e entulho (barril partido, pedras, telha). Vinheta nas bordas.
- **Cores novas** (`palette.ts`): três rampas, sem repetir cores das outras: **pedra** (`stone`, 8 tons frios), **lamparina** (`lamp`, âmbar, 6 tons) e **brilho dos fungos** (`glow`, azul-esverdeado, 6 tons). O violeta continua só para o arcano.
- **Raiz Rastejante** (`src/art/v3/crawlingRoot.ts`, `root_village_*`): nó de raízes enroladas, baixo e largo, sobre quatro pernas de raiz, com terra presa, uma pedrinha e um prego velho da vila, raizinhas pálidas penduradas e fungos azulados acesos no alto. Sem carinha, olha para a esquerda, mesmo quadro dos inimigos (64×40). **Parada:** 4 quadros (1 s, loop): o nó respira, os brotos balançam e a raiz-chicote se mexe. **Ataque:** 6 quadros (~0,7 s): ergue o chicote, recua e o estala rente ao chão, espirrando terra e lascas (**acerta no quadro 4**). Anda até o mago, como o Graveto. **Dano:** 3 quadros (~0,3 s): tranco para trás e o chicote se debate. **Derrota:** 5 quadros (~1,3 s; fica no último): o chicote cai, as pernas abrem, o nó murcha no chão e os fungos se apagam.
- **Rato do Porão** (`src/art/v3/cellarRat.ts`, `cellarRat_village_*`, APROVADO em 15/12/2026): primo do Rato Selvagem que cresceu no escuro dos porões. Desenho próprio (o `rat.ts` do Bosque não mudou). Maior e corcunda, pelo cinza-chumbo frio (rampa de pedra, sem o marrom do Rato do Bosque), lombo eriçado (arrepia mais ao atacar), uma falha de pelo e uma cicatriz no flanco, orelha rasgada, garras claras e rabo grosso e torto. O olho é pequeno e escuro, com um pontinho âmbar da lamparina (some quando ele fecha o olho). Mesmas 4 animações e tempos do Rato: **parado** 4 quadros (0,8 s, loop), **ataque** 6 quadros (agacha, salta e morde; **acerta no quadro 4**), **dano** 3 quadros, **derrota** 4 quadros (cai de lado, patas para cima). Anda até o mago.
- **Fungo-Lanterna** (`src/art/v3/lantern.ts`, `lantern_village_*`, APROVADO em 15/12/2026): o fungo que acende as paredes da vila. Chapéu em sino, alto e fino, que brilha azul-esverdeado por dentro (rampa `glow`; a luz sai pela boca do sino, nas lamelas), num talo pálido e curvo que nasce de um toco podre com musgo; dois fungos menores ao pé; um halo frio de pontos esparsos em volta do chapéu (sem contorno, como os efeitos), que cresce quando ele acende. Sem carinha. **Fixo**, como o Cogumelo e a Planta: o toco nunca sai do lugar. **Parado:** 4 quadros (1,2 s, loop), o chapéu balança e a luz pulsa. **Ataque:** 6 quadros (~0,7 s), recolhe, se inclina e sopra uma nuvem de esporos que brilham (**sai no quadro 4**; projétil `lantern3Spores`, o dano é quando chega no mago). **Curar** (`lantern3Heal`): 5 quadros (~0,8 s), o chapéu acende, pulsa e solta faíscas de luz para cima. **Dano:** 3 quadros, tomba para trás e a luz falha. **Derrota:** 5 quadros (~1,3 s), a luz falha, o talo dobra e o chapéu cai no chão, apagado.
- **Sentinela Oca** (`src/art/v3/sentinel.ts`, `sentinel_village_*`, 15/12/2026, **APROVADA em 15/12/2026**): a armadura do guarda da vila, de pé sem ninguém dentro. Ferro frio (rampa de pedra) com manchas de ferrugem, musgo nos ombros e no topo do elmo, escudo redondo de tábuas com aro de ferro amassado e umbo, espada curta enferrujada com cabo de couro. O elmo é oco: pela fenda do visor só se vê escuro, com um brilho azulado de fungo lá dentro (que falha no dano e apaga na derrota); o pescoço também é só escuro. Sem rosto. **Redesenhada no mesmo dia no tamanho do mago** (~57 px), a pedido do usuário: usa um quadro próprio de 96×72, como o Rei Slime, e ganhou o que sobrou da sobreveste de pano, cinto com fivela, saiote de placas, joelheira e ferrugem escorrendo dos rebites. **Parada:** 4 quadros (1,3 s, loop), range de leve e o brilho pisca. **Ataque:** 6 quadros (~0,8 s), ergue a espada bem acima do elmo, avança um passo e golpeia de cima para baixo com faíscas na pedra (**acerta no quadro 4**); anda até o mago. **Dano:** 3 quadros, tranco e o elmo pula. **Derrota:** 9 quadros (~2,3 s; fica no último), os joelhos dobram e a armadura desmonta (o elmo cai e rola, o peitoral oco tomba, escudo e espada no chão) e então **uma sombra sobe de dentro da armadura** pela gola: fumaça escura com cabeça e ombros, sem rosto, com a borda no azul frio do brilho que havia no elmo; depois se desfaz no ar e sobram só as peças.
- **Dono da Coroa, de armadura** (`src/art/v3/crownLord.ts`, `crownlord_village_*`, 15/12/2026, **AMOSTRA APROVADA em 15/12/2026** na versão gasta: só parado e ataque por enquanto): fase 1 do chefe da vila. O último senhor da vila, maior que o mago e que a Sentinela (~74 px, quadro próprio de 120×96, origem em (74, 93)). **Refeito no mesmo dia mais gasto e abandonado**, a pedido do usuário (a primeira versão, com friso de ouro, manto vermelho vivo e brasão dourado, parecia "chefe de luxo"): ferro escuro amassado, com ferrugem escorrendo dos rebites e uma lâmina do saiote faltando; nada de ouro; manto de pano desbotado e sujo (vermelho apagado com manchas de pano cru), com furos e a barra em tiras de comprimentos diferentes; sobreveste puída e rasgada na diagonal, com o brasão da vila (uma coroa) quase apagado; cinto gasto com a ponta solta; musgo na gola, no elmo e pendurado da ombreira, e uma raiz enrolada nela. O único metal amarelado é o aro do elmo, de latão escurecido, torto, com dois tocos de dente e o do meio arrancado: o lugar da coroa, vazio. Pela fenda em T do visor, uma brasa âmbar fraca (a sombra lá dentro) que pulsa. Espadão velho com dentes na lâmina, ferrugem e uma ponta da guarda quebrada. O pano e a ferrugem não recebem a luz de recorte (viravam pontinhos vermelhos vivos). **Parado:** 4 quadros (1,8 s, loop), apoiado no espadão com a ponta no chão, respira, o manto balança e a brasa pulsa. **Ataque:** 6 quadros (~0,9 s), arranca o espadão do chão, ergue com as duas mãos e desce num golpe com faíscas na pedra (**acerta no quadro 4**); anda até o mago. Na prévia, a galeria passou a mostrar os quadros maiores (Sentinela e chefe) em duas colunas, para não ficarem um por cima do outro.
- **Dono da Coroa: dano, troca de fase e a sombra** (mesmo arquivo, 15/12/2026, **APROVADOS em 15/12/2026**). **Dano:** 3 quadros (~0,36 s), tranco de ferro, o elmo pula e a brasa falha. **Troca de fase** (`crownlord_village_fall`, faz o papel da "derrota" da armadura): 9 quadros (~2,6 s); a brasa acende forte, os joelhos dobram, a armadura desmonta (o elmo cai e rola, vazio; o peitoral tomba com a gola escura para cima; grevas, ombreira com a raiz, o espadão e o manto esfarrapado aberto no chão) e a sombra sobe pela gola, com o aro quebrado subindo até a cabeça dela; o último quadro é igual ao primeiro da sombra parada. **Sombra parada** (`crownlord_village_shadow_idle`): 4 quadros (~1,6 s, loop), fica sobre as peças (escolha do usuário: ela não anda, ataca de longe). Fumaça escura (contorno) de ombros largos, cauda fina presa na gola, braços compridos pendurados até perto do chão com dedos de fumaça, cabeça sem rosto com a brasa âmbar dos olhos (que pulsa) e o aro quebrado torto na cabeça; a borda é âmbar apagado (rampa da lamparina), para se recortar do fundo escuro (a sombra da Sentinela tem borda azul fria). - **Sombra do Dono da Coroa: ataque, aviso, golpe forte, dano e derrota** (mesmo arquivo, **APROVADOS em 15/12/2026**). **Ataque de longe** (`shadow_attack`, 6 quadros, ~0,9 s): recua, junta a fumaça e estica o braço da frente, soltando um **sopro de sombra** (17×10, fumaça escura com borda âmbar e rastro desfiado) no quadro 4. **Aviso** (`shadow_charge`, 4 quadros, ~0,8 s): tira o aro quebrado da cabeça e ergue acima dela; o aro acende âmbar, com halo e faíscas. **Pronta** (`shadow_charged`, 2 quadros em loop): segura o aro aceso no alto até o golpe (é o turno do mago para reagir). **Golpe forte** (`shadow_heavy`, 6 quadros, ~1 s): desce o aro e solta uma **onda de sombra** maior (26×16) com a brasa do aro no meio (losango âmbar), no quadro 3. **Dano** (`shadow_hurt`, 3 quadros): a fumaça se espalha com furos e os olhos falham. **Derrota** (`shadow_death`, 8 quadros, ~2,4 s): a fumaça se espalha, o aro cai apagado nas peças, e a sombra sobe e se desfaz no ar; fica só a armadura no chão com o aro em cima.
- Na prévia, os botões "Inimigo" trocam quem aparece na cena da vila; "Curar" só vale para o Fungo. Desde 15/12/2026 o fundo da vila é o cenário de todas as batalhas da Região 2 (e do início, do Foco e das páginas da história da região); as 11 batalhas também podem ser jogadas na prévia da tela de batalha.
- Testes: `test/region2-art.test.ts`.

### Rei Slime v3 (14/12/2026)

Caminho escolhido pelo usuário entre 3 opções: **"coroa engolida"** (as outras eram uma coroa natural de gosma endurecida e uma "montanha de gosma" sem coroa).

- Cerca de 3 vezes o tamanho do slime comum, num quadro próprio de 128×72 (origem nos pés, x 72; sobra espaço à esquerda para o pulo e para o slime que ele solta). Natural e sem rosto, como os outros inimigos.
- Mais escuro e denso que o slime comum: quase todo nos tons de baixo da rampa `slime`, com a luz só no ombro direito e tufos de musgo no alto.
- Dentro da gosma: uma **coroa velha e enferrujada**, inclinada (é ela que o faz "Rei"), uma caveirinha de bicho com costelas, um galho, pedras e uma folha.
- Brotos de gosma incham na superfície: são os slimes pequenos que ele vai soltar (regra do documento mestre: "capaz de gerar slimes menores").
- Visual aprovado pelo usuário em 14/12/2026. Animações (só desenhos, não mudam regras):

| Animação | Quadros | O que faz |
|---|---|---|
| Parado | 4 (1,2 s, loop) | respira pesado, a coroa sobe e desce, bolhas sobem, brotos incham |
| Esmagada (ataque) | 7 (~0,85 s) | afunda, estica, pula para a frente e cai por cima, espirrando gosma; acerta no quadro 3. Anda até o mago como os outros slimes |
| Gerar slime | 6 (~0,85 s) | um broto incha do lado da frente, se solta, pula e cai 52 px à frente como um **slime comum**: o último quadro é igual ao slime parado, então dá para trocar pelo inimigo de verdade sem pulo |
| Dano | 3 (~0,33 s) | espremido e empurrado para trás, a coroa chacoalha lá dentro |
| Derrota | 6 (~1,7 s, fica no último) | treme, derrete numa poça grande, dois slimes pequenos fogem para os lados e a coroa velha fica caída no chão |

- Código: `src/art/v3/kingSlime.ts`. Em `/arte.html`, na Toca, com botões para cada animação (o "Gerar slime" deixa até 2 slimes comuns na cena).
- Quantos slimes ele gera, quando e com quanta vida é regra de combate: fica para quando o Rei entrar no jogo, e será discutido antes.

Arquivos: `src/art/v3/` (palette, forest, mage, slime) e `test/art-v3.test.ts`. A v2.1 continua intacta em `src/art/v2/`. Demonstração: primeira seção de `/arte.html`.

Limite honesto: a arte é desenhada por código. Para chegar ao nível de detalhe "pintado à mão" da referência, o ideal seria um artista de pixel art (Aseprite) refinar os quadros-chave, seguindo estas regras e esta paleta.

**Revisão v2.1 — decidida em 14/12/2026:** o usuário mostrou a coleção Gothicvania (Ansimuz) como referência e escolheu:
- **Mistura:** trazer da Gothicvania o contraste, as sombras puxando para o roxo/azul, o chão laranja com grama viva por cima, as árvores retorcidas e as várias camadas de profundidade, mas manter o Bosque como uma região inicial acolhedora (sem caveiras nem terror).
- **Mago mais alto:** cerca de 3 cabeças (~40 px com o chapéu).
- **Bosque de dia.**
Nada desta versão está no jogo ainda. A arte atual continua em `src/art/sprites.ts`.

Demonstração interativa: rode `npm run dev` e abra `http://localhost:5173/arte.html`.

---

## 1. Conceito

- Pixel art 2D, combate lateral (o mago à esquerda virado para a direita; os inimigos à direita virados para a esquerda).
- Fantasia medieval de aventura: nem infantil demais, nem sombria. Cores vivas nos personagens, cenário mais calmo.
- Cada personagem tem um detalhe que conta uma história pequena: remendo no manto do aprendiz, folha brotando do cajado, folha engolida dentro do slime, orelha rasgada do rato, musgo no chapéu do cogumelo.
- Tudo é desenhado do zero. As referências enviadas (Ninja Adventure, Ansimuz, Kenney, Pixel Spell FX, PVFX, Arcane Mage, Wizard Character) servem só como estudo de qualidade e organização. Nenhum pixel foi copiado e nenhum arquivo delas foi baixado. Por isso ainda não existe `ASSET_CREDITS.md`.

## 2. Paleta

60 cores em rampas (do claro ao escuro), definidas em `src/art/v2/palette.ts`. Um teste automático garante que **todo** sprite e o cenário usam só essas cores.

| Grupo | Uso |
|---|---|
| Contorno e neutros | Contorno `#1b1427` (roxo quase preto, nunca preto puro), pedras, osso, branco quente |
| Mago | Pele morena (3 tons), cabelo escuro (2), lente dos óculos, manto violeta apagado (4), tecido cru (2) |
| Couro e madeira | Botas, faixa do chapéu, cajado, troncos |
| Folhagem | 5 tons do verde-claro ao verde-escuro |
| Slime | Verde mais vivo e frio que a mata, para se destacar do cenário |
| Rato, cogumelo, terra | Rampas próprias |
| Céu e fundo | Tons apagados e azulados (o fundo nunca compete com quem luta) |
| Magia e destaque | Arcano (violeta claro), dourado, faísca — reservados para efeitos e evoluções |

Regras:
- **Sombra = descer um tom na rampa, puxando para o roxo/azul. Brilho = subir um tom, puxando para o quente.** Sem degradê suave e sem escurecer "no olho".
- O chão é laranja (terra e pedras), com uma faixa de grama verde-viva serrilhada por cima.
- No máximo 3 ou 4 tons por material em cada personagem.
- O dourado fica guardado para as evoluções (o aprendiz não tem ouro na roupa).

## 3. Tamanhos e proporções

| Item | Quadro | Tamanho visível | Origem (âncora) |
|---|---|---|---|
| Mago | 72×56 | ~40 px de altura com o chapéu | x 36, y 53 (centro dos pés) |
| Inimigos comuns | 32×32 | slime ~18×13, rato ~28×12, cogumelo ~20×19 | x 16, y 31 |
| Chefes (Rei Slime etc.) | 64×64 (a confirmar) | maiores e com silhueta própria | centro dos pés |
| Cenário de combate | 200×112 | personagens pisam em y 97 | — |

- O quadro do mago é largo porque o golpe com o cajado precisa de espaço. O corpo fica centralizado; a sobra serve para os movimentos.
- **Proporção do mago:** cerca de 3 cabeças de altura, sem contar o chapéu. Fica heroico, sobra espaço para capa e evoluções, e continua legível no celular.
- Inimigos comuns são menores que o mago. Chefes não podem ser só um inimigo ampliado: precisam de forma, detalhes e animações próprias.
- **Ampliação sempre inteira** (2×, 3×, 4×) e com "vizinho mais próximo" (`image-rendering: pixelated`). Nunca suavizar e nunca usar escala quebrada.

### Cutscene da carta: a torre e a carta (14/12/2026)

- **O que é:** o interior da torre do mestre ao amanhecer (320×180, paleta v3), em `src/art/v3/tower.ts` e na página `/arte.html`. Está no jogo como a cena de abertura.
- **O que tem:** parede de pedra úmida com musgo nas juntas, janela em arco mostrando o Bosque (o próprio desenho da fase 1, mais claro, com névoa), feixe de luz da janela até o chão e poeira discreta.
- **Os detalhes melancólicos:** uma estante com vãos onde faltam livros, a cadeira do mestre afastada e vazia, a vela no fim, o tinteiro, o envelope aberto e o cajado de galho encostado na mesa.
- **O aprendiz:** está no tapete gasto, sem o cajado, segurando a carta à frente do peito.
- **Animação (aprovada e feita):** loop de 8 quadros de 200 ms. A chama tem 3 formatos, a poeira sobe e desce 1 pixel no feixe e o tronco do aprendiz desce 1 pixel ao respirar, levando a carta junto. Só o que está perto da vela, do feixe e do aprendiz muda; o resto do quadro é sempre igual.
- **Close da carta:** pergaminho de 120×150 com bordas gastas, dobra em cruz, manchas de umidade, cantos dobrados e o lacre de cera partido. O texto é HTML na fonte do jogo, por cima do desenho.

### Rei Slime: a coroa brilha no Despertar (14/12/2026)

Animação nova `kingSlime3Awaken` (4 quadros, 0,8 s em loop), usada só
enquanto a tela do Despertar arcano está aberta: uma luz violeta
pontilhada se espalha pela gosma em volta da coroa engolida, as pedras
da coroa acendem e, no auge, o centro fica dourado. A gosma continua
aparecendo através da luz. Na batalha, o Pulso Arcano usa a animação de
lançamento do mago (`cast`) e o efeito Arcano sob cada inimigo; os
slimes que o Rei gera caem na frente dele e, se já houver um ali, o
novo anda para um segundo lugar.

## 4. Contorno, luz e detalhe

- **Contorno:** 1 pixel por fora da silhueta, na cor de contorno. As linhas de dentro usam a sombra da própria cor (ex.: dobra do manto em violeta escuro, não em preto).
- **Luz:** vem de cima e um pouco da direita. O lado direito e o topo ficam mais claros.
- **Efeitos** (rastro do golpe, faísca de impacto, magias) não têm contorno e podem ser bem claros, para "acenderem" na tela.
- **Cenário:** em camadas. Céu com nuvens chapadas → serra distante → mata distante (azul-arroxeada) → árvores retorcidas do meio (tronco roxo, copas verde-azuladas em tufos) → raios de luz discretos → chão laranja com grama viva → moldura na frente (árvore grande retorcida com oco e raízes, cipós). Quanto mais longe, mais azul, apagado e sem contorno. A trilha onde os personagens pisam é a parte mais calma.

## 5. Sistema modular do mago

O mago é montado em camadas. Cada camada é desenhada a partir de uma **pose**: a posição do tronco e da mão, o ângulo do cajado, o balanço do chapéu, etc.

| Camada | Aprendiz (nível 1) | Pode mudar com o nível |
|---|---|---|
| Corpo e rosto | pele morena, rosto 3/4 | expressão |
| Cabelo / barba | curto e escuro / sem barba | penteado, barba (opcional) |
| Acessório | óculos | brincos, amuletos |
| Manto | violeta apagado, cinto de corda, remendo | cores, bordados, símbolos arcanos |
| Capa | nenhuma | capa a partir de "Mago arcano" |
| Chapéu | cone mole com faixa de couro | aba, gema, runas |
| Cajado | galho com uma folha | cristal, orbe, elementos |
| Efeitos | rastro e faísca simples | auras, partículas elementais |

- **Variação barata:** trocar só as cores do manto e do chapéu (`ClothColors`). Um bom uso é o "Despertar arcano" (nível 5).
- **Variação média:** trocar uma peça (chapéu ou cajado) usando as mesmas poses.
- **Grande marco:** é possível trocar o conjunto inteiro de folhas de um nível (por exemplo, nível 30), se a evolução pedir uma silhueta nova.

### Proposta de faixas de evolução

O texto original diz "1–5" e "5–10", e os dois incluem o nível 5. A proposta é o nível novo começar exatamente no marco:

| Níveis | Visual |
|---|---|
| 1–4 | Aprendiz |
| 5–9 | Despertar arcano (o cajado ganha a orbe azul do mago atual) |
| 10–19 | Mago arcano |
| 20–29 | Mago elemental |
| 30–49 | Convergência |
| 50+ | Artes superiores |

## 6. Animações

Toda animação tem começo, meio e fim claros, e é curta para não travar o ritmo do combate por turnos.

| Animação | Quadros | Duração | Observação |
|---|---|---|---|
| `mage_apprentice_idle` | 6 | 0,91 s (loop) | respira; barra do manto, corda e chapéu balançam |
| `mage_apprentice_walk` | 6 | 0,66 s (loop) | anda no lugar (o jogo move o sprite); pé levanta, corpo sobe e desce, cajado balança |
| `mage_apprentice_attack` | 8 | 0,80 s | preparação por trás da cabeça → giro (rastro) → **impacto no quadro 5** → acomodação |
| `mage_apprentice_defend` | 5 | 0,60 s | recua e firma o cajado; barreira arcana em arco na frente, com brilho correndo |
| `mage_apprentice_hurt` | 3 | 0,33 s | tranco para trás, careta (olhos fechados, boca aberta); o jogo pisca branco no 1º quadro |
| `mage_apprentice_charge` | 4 | 0,48 s (loop) | cajado erguido, energia arcana crescendo na ponta; repete enquanto a magia carrega |
| `mage_apprentice_cast` | 5 | 0,45 s | puxa o cajado e aponta; **a magia sai no quadro 2** (o projétil é um sprite separado) |
| `mage_apprentice_victory` | 6 | 1,03 s | agacha, pula com o cajado no alto, brilhos dourados; fica no último quadro |
| `mage_apprentice_death` | 5 | 1,33 s | cambaleia, ajoelha e cai de costas; o chapéu sai e o cajado fica no chão; fica no último quadro |
| `slime_forest_idle` | 4 | 0,80 s (loop) | achata e estica |
| `slime_forest_attack` | 4 | 0,50 s | encolhe, salta, acerta no quadro 3 |
| `rat_wild_idle` | 4 | 0,72 s (loop) | fareja, rabo balança |
| `mushroom_wild_idle` | 4 | 0,80 s (loop) | quica emburrado |
| Dano (qualquer um) | — | ~0,3 s | pisca branco 2 vezes e recua 2 px (sem desenho extra) |

Expressões do rosto (camada do rosto, sem redesenhar a cabeça): normal, dor, feliz e nocaute.

Conferência automática (testes): todas as animações do mago usam só a paleta, cabem no quadro sem cortar o contorno, mantêm os pés na linha de origem quando estão no chão (inclusive deitado, no fim da derrota) e as que repetem emendam o último quadro no primeiro sem "pulo". Na demonstração, a opção "Sobrepor o quadro anterior" mostra o quadro anterior transparente, para ver se o desenho treme.

Ainda faltam (próximas etapas): as animações completas dos inimigos.

### Organização das folhas (spritesheets)

- **Uma tira horizontal por animação.** Todos os quadros têm o mesmo tamanho e ficam lado a lado, da esquerda para a direita. A página de demonstração deixa baixar cada PNG.
- Cada folha vem com dados: tamanho do quadro, número de quadros, tempo de cada quadro, origem e se repete (loop). Veja `sheetInfo()` em `src/art/v2/anim.ts`.
- Nome do arquivo: `personagem_variante_acao`, em minúsculas e sem acentos. Exemplos: `mage_apprentice_attack.png`, `slime_forest_idle.png`.
- Fundo transparente. A sombra no chão é desenhada pelo jogo, não pelo sprite.
- Esse formato abre em qualquer motor: no Canvas do navegador (o que o jogo usa), no Flame, no Godot ou no Phaser.

## 7. Arquivos-fonte e ferramentas

Hoje a fonte da verdade é o **código** em `src/art/v2/`. Cada personagem é desenhado por código, em camadas e poses. Isso facilita trocar peças, gerar variações e testar automaticamente. Os PNG são gerados a partir dele.

| Pasta / arquivo | Conteúdo |
|---|---|
| `src/art/v2/palette.ts` | paleta oficial |
| `src/art/v2/mage.ts` | mago: peças, poses e animações |
| `src/art/v2/enemies.ts` | slime, rato, cogumelo |
| `src/art/v2/forest.ts` | Bosque dos Iniciantes |
| `src/art/v2/anim.ts` | formato das animações e das folhas |
| `src/art/v2/demo.ts` + `arte.html` | página de demonstração (não entra no site publicado) |
| `test/art-v2.test.ts` | testes: paleta, tamanhos, pés na origem, nada cortado na borda |

Ferramentas recomendadas, caso você queira editar ou retocar à mão:

- **Aseprite**: o padrão da área (camadas, linha do tempo, exporta folhas com dados). É pago, mas barato, e também pode ser compilado de graça a partir do código-fonte.
- **LibreSprite**: versão gratuita derivada de uma versão antiga do Aseprite.
- **Pixelorama**: gratuito e de código aberto. Funciona no PC e no navegador.

Se uma peça passar a ser feita à mão, o PNG editado vira a fonte dela, e o código passa a carregar esse PNG. A pasta `assets/source/` só será criada quando existir o primeiro arquivo editável de verdade.

## 8. Diferenças em relação ao que já foi decidido (para você confirmar)

1. **Tecnologia:** o pedido fala em Flutter + Flame, mas o projeto virou site (PWA) em 04/12/2026 (documento mestre, seção 11). As folhas seguem um formato que serve aos dois. Nada aqui depende do Flame.
2. **Cenário:** a identidade de 11/12 mostrava o Bosque **à noite**. Em 14/12 o usuário escolheu **de dia** para a v2.1. Uma variação noturna (por exemplo, no Foco) pode usar a mesma paleta.
3. **Visão do mago:** hoje o mago aparece **de frente**. A proposta o mostra **de lado**, para o combate lateral. A tela de batalha atual também precisará ser rearrumada (Etapa 6).
4. **Visual do aprendiz:** o mago atual tem detalhes dourados e um cajado com orbe azul. Pela evolução pedida, o aprendiz começa simples (sem ouro, cajado de galho). A orbe volta no Despertar arcano.
5. **Estrutura de pastas:** a sugestão `assets/sprites/...` foi adaptada a este projeto. Como a arte é gerada por código, as fontes ficam em `src/art/v2/`. Os PNG finais irão para `public/assets/sprites/...` na integração (Etapa 6).

## 9. Próximas etapas (cada uma só depois da aprovação da anterior)

1. ~~Etapa 2: mago completo (caminhar, defender, dano, morte, preparar e lançar magia, vitória).~~ Entregue em 14/12/2026.
2. ~~Etapa 3: animações completas dos cinco inimigos comuns do Bosque~~ (slime, rato, cogumelo, Planta Carnívora Jovem e Graveto Vivo, entregues em 14/12/2026, estilo v3).
3. ~~Etapa 4: Bosque completo (variações de terreno e decoração).~~ Entregue em 14/12/2026: 4 trechos para as 12 fases.
4. ~~Etapa 5: efeitos (impacto, explosão, projétil, escudo, cura, fogo, gelo, raio, veneno, arcano) e interface de batalha.~~ Entregue em 14/12/2026.
5. Etapa 6: integração no jogo, com testes de proporção e alinhamento. Entregue em 14/12/2026 (batalha, início, Foco, ícones e limpeza do CSS antigo).
6. ~~Rei Slime (chefe com silhueta e animações próprias, que gera slimes menores).~~ Entregue em 14/12/2026 (coroa engolida, 5 animações).
