# MARCOS RPG --- Documento Mestre do Projeto

> Documento de contexto para iniciar o trabalho no Claude. Diferencie
> sempre decisões escolhidas de propostas provisórias. Não transforme
> uma sugestão em regra definitiva sem confirmação do usuário.

## 1. Visão geral

MARCOS é um jogo de produtividade com elementos de RPG, jogado no
navegador e instalável na tela inicial do celular (PWA), inspirado
em *Almost a Hero*. As atividades reais do jogador alimentam a evolução
do personagem. O jogo deve apoiar desenvolvimento pessoal e
profissional, incluindo trabalho, estudos, tarefas domésticas, projetos,
hábitos e sessões de foco.

A campanha principal deve ser zerável, mas o aplicativo também deve
manter objetivos pessoais de longo prazo após o fim da campanha (ex.:
ler 1.000 livros).

Princípios: - Mobile-first, simples, recompensador e extensível. -
Progressão deliberadamente mais difícil e significativa. - Atividades
reais são a principal fonte de XP e ouro. - Não permitir farm infinito
por repetição de combate. - O jogo não deve ser apenas uma lista de
tarefas com aparência de RPG.

## 2. Escopo por versões

**Protótipo 0.1 --- proposta:** mago, combate funcional, cinco batalhas,
três tipos de inimigos, atributos, XP, mapa linear, interface mobile
simplificada e salvamento local.

**MVP 0.2 --- proposta:** primeira região completa, tarefas, Pomodoro,
ouro, loja de magias e hub animado.

**Futuro:** novas regiões, personalização, história, vilas, reinos,
NPCs, missões secundárias e sistemas adicionais.

A primeira versão não precisava de história narrativa. **Mudança em
14/12/2026:** o usuário decidiu incluir uma história leve, de tom sério
e melancólico, começando pelo Bosque (textos curtos entre os trechos,
cena do chefe e diário do mago nos marcos). Proposta aprovada em
`docs/PROPOSTA_HISTORIA_E_RITMO.md`. Textos no jogo desde 14/12/2026
(`src/game/story/bosque.ts`; save versão 7 guarda o que já foi lido).
Cena de abertura: o aprendiz lê a carta do mestre na torre (animada),
depois a carta em close; aparece uma vez, tem "Pular" e pode ser revista
pelo Diário.

## 3. Personagem e eras mágicas

-   Personagem inicial: um único **Mago**.
-   Aparência inicial inspirada no usuário; personalização visual pode
    vir depois.
-   Aparência evolui automaticamente em marcos de nível.
-   Não haverá compra de armaduras/equipamentos inicialmente.

Eras planejadas:

  -----------------------------------------------------------------------
  Níveis                  Etapa                   Características
  ----------------------- ----------------------- -----------------------
  1--5                    Combate físico          Sem magia; ataque e
                                                  defesa com cajado e
                                                  variantes

  5--10                   Despertar arcano        Magias arcanas básicas,
                                                  sem elementos

  10--20                  Domínio arcano          Magia não elemental e
                                                  possíveis fusões
                                                  predefinidas

  20--30                  Domínio elemental       Introdução às magias
                                                  elementais

  30--50                  Convergência            Fusões elementais, como
                                                  fogo + terra

  50+                     Artes superiores        Magia pura, obscura,
                                                  angelical e outras
  -----------------------------------------------------------------------

As fronteiras de níveis precisam ser definidas sem sobreposições
ambíguas ao implementar.

## 4. Combate

### Estrutura geral

-   Combate manual por turnos individuais.
-   Mago e cada inimigo têm sua própria posição na ordem de ação.
-   Combates contra inimigo único ou grupos.
-   Dano em área será importante contra grupos.
-   Deck preparado antes da batalha; não trocar habilidades durante o
    combate.
-   Uma ação principal por turno.

### Velocidade --- DECIDIDO em 04/12/2026

Cada combatente realiza uma ação por rodada; velocidade determina apenas
a ordem, sem conceder turnos extras.

### Deck e ações

-   Seis habilidades por batalha.
-   Ataque básico e defesa básica sempre disponíveis, fora dos 6
    espaços do deck (DECIDIDO em 04/12/2026).
-   Técnicas e magias ocupam espaços do deck.
-   O jogador começa com ações físicas simples e desbloqueia novas
    habilidades gradualmente.
-   Fusões são escolhidas antes da batalha.
-   Proposta ainda não confirmada: uma habilidade fundida ocupa um único
    slot.
-   A separação exata entre ações básicas e habilidades do deck precisa
    ser detalhada.

### Dano e defesa --- DECIDIDO em 04/12/2026

-   Fórmula proporcional: `dano = Ataque × 50 ÷ (50 + Defesa)`,
    arredondado ao inteiro mais próximo, mínimo 1. (Para magias, usar
    Poder mágico contra Resistência mágica.)
-   Sem variação aleatória no protótipo (pode ser adicionada depois).
-   Ação Defender: reduz em 50% o dano recebido até o próximo turno do
    mago.
-   A constante 50 e o percentual da defesa ficam centralizados no
    balanceamento e podem ser ajustados em testes.

### Mana e cooldown

Modelo escolhido: híbrido de mana + cooldown. Uma habilidade pode
consumir mana, ter cooldown, usar ambos ou, quando justificado, nenhum
dos dois. - Cooldown contado nos turnos próprios do mago, não nos turnos
dos inimigos. - Regeneração: 5% da mana máxima por turno próprio
(regra DECIDIDA em 04/12/2026; o percentual segue sujeito a
balanceamento).

### Tipos de habilidades e efeitos

Habilidades possíveis: ataque físico, ataque mágico, dano em área,
defesa, escudo, cura, controle, fortalecimento e enfraquecimento.

Efeitos considerados: atordoamento, queimadura, veneno, escudo,
lentidão, fortalecimento e enfraquecimento. A duração deve ser contada
em turnos do personagem afetado. Regras específicas ainda precisam ser
definidas.

### Fusões

-   Combinações predefinidas, selecionadas antes da batalha.
-   Nunca fundir durante o combate.
-   Cada fusão deve ter custo, cooldown, efeito e afinidade próprios.
-   Não somar automaticamente todos os bônus das magias de origem.

### Afinidades elementais

A partir da fase elemental, inimigos podem ter fraquezas, resistências e
imunidades.

Multiplicadores propostos, ainda sujeitos a teste: - Fraqueza: 150% do
dano. - Neutro: 100%. - Resistência: 50%. - Imunidade: 0% (usar com
moderação).

Exemplo: fogo pode ser forte contra criaturas vegetais. Afinidades
começam no nível 20. Fusões têm regras próprias. Um bestiário poderá
registrar fraquezas e resistências descobertas.

### Derrota

Propostas: - Derrota não remove XP, ouro ou níveis. - O jogador pode
tentar novamente uma fase não concluída. - Pode reorganizar o deck e
fortalecer o personagem entre tentativas. - Cada nova tentativa começa
com vida e mana cheias (DECIDIDO em 04/12/2026).

## 5. Atributos

Modelo escolhido: crescimento automático por nível + pontos
distribuíveis para especialização. Distribuição livre, com recomendações
contextuais do jogo, sem bloquear escolhas.

Atributos: 1. Vida (HP) 2. Mana (MP) 3. Ataque físico 4. Poder mágico 5.
Defesa física 6. Resistência mágica 7. Velocidade

Valores ilustrativos no nível 1:

  Atributo               Valor
  -------------------- -------
  Vida                     100
  Mana                      20
  Ataque físico             10
  Poder mágico               5
  Defesa física              5
  Resistência mágica         5
  Velocidade                10

Ganhos automáticos propostos por nível:

  Atributo               Ganho
  -------------------- -------
  Vida                     +10
  Mana                      +3
  Ataque físico             +2
  Poder mágico              +2
  Defesa física             +1
  Resistência mágica        +1
  Velocidade              +0,5

Pontos de especialização propostos: - 1 ponto a cada 2 níveis, começando
no nível 3. - Por ponto: Vida +15; Mana +5; Ataque físico +2; Poder
mágico +2; Defesa física +2; Resistência mágica +2; Velocidade +0,5. -
Redistribuição gratuita no protótipo é uma possibilidade. - Nível máximo
ainda não definido. - Não introduzir limites ou retornos decrescentes
antes de testar o sistema simples.

**Todos os valores desta seção são provisórios e precisam de testes de
balanceamento.**

## 6. XP, níveis e recompensas

Ritmo --- DECIDIDO em 14/12/2026: mais lento que o equilibrado
anterior. Com uso normal (cerca de 700 XP por dia: 5 Pomodoros e alguns
objetivos), o nível 5 chega em cerca de 2 dias. As recompensas não
mudaram; só a curva dobrou. Saves antigos podem cair de nível, porque o
nível é calculado pelo XP acumulado (aceito pelo usuário). Detalhes em
`docs/PROPOSTA_HISTORIA_E_RITMO.md`.

XP necessário para passar do nível atual `n` ao próximo:

``` text
XP_next(n) = 200 + 50 * (n - 1) + 10 * (n - 1)^2
```

XP acumulado e tempo estimado (uso normal):

    Nível   XP acumulado   Tempo
  ------- -------------- ----------------
        5          1.240  cerca de 2 dias
       10          5.640  cerca de 8 dias
       20         33.440  cerca de 7 semanas
       30        103.240  cerca de 5 meses
       50        448.840  cerca de 21 meses

Recompensas sugeridas (provisórias):

  Atividade            XP   Ouro
  ----------------- ----- ------
  Pomodoro 25 min     100     10
  Pomodoro 50 min     200     20
  Tarefa simples       10     30
  Tarefa média         20     75
  Tarefa difícil       40    150

Princípios: - Atividades reais são a única fonte de XP e ouro (desde
15/12/2026). - Combate não pode permitir farm infinito. - Batalhas não
pagam XP nem ouro. - Não conceder XP/ouro
ilimitados em repetições. - XP não é perdido por inatividade ou
derrota. - Pomodoro serve para trabalho, estudo, tarefas domésticas e
projetos.

### Batalhas não pagam XP nem ouro --- DECIDIDO em 15/12/2026

Substitui a "primeira vitória" de 14/12/2026 (que pagava 10/20 na
batalha 1 até 65/130 na 12, num total de 450 XP e 900 ouro).

-   **A vida real é a única fonte de poder.** XP e ouro vêm só de
    Pomodoros, objetivos e hábitos. A batalha é onde esse poder é usado.
-   **Motivo:** só batalhando, o jogador comprava a loja inteira
    (técnicas custam 460 no total) sem usar o app; e o XP das lutas era
    um terço do caminho até o nível 5 sem esforço real.
-   **O que vencer dá:** avançar no mapa, liberar a próxima página da
    história e, no chefe, a magia. A tela de vitória mostra as estrelas,
    "Há uma página nova da história" (quando há) e "Próxima batalha".
-   O que já foi ganho em saves antigos continua valendo.
-   O ritmo combinado (nível 5 em cerca de 2 dias, ~700 XP/dia) já
    contava só com as atividades, então quase não muda.

Referências de ritmo: considerando somente 100 XP por Pomodoro de 25
minutos, nível 20 equivale a cerca de 140 horas e nível 50 a cerca de
1.870 horas (curva de 14/12/2026). São estimativas simplificadas; o balanceamento deve considerar
tarefas e hábitos.

### Hábitos e objetivos permanentes

-   Hábitos devem recompensar mais nos primeiros dias e reduzir
    gradualmente a recompensa conforme se consolidam.
-   **Hábitos --- DECIDIDOS e feitos em 17/12/2026:**
    -   Ficam na aba Objetivos, separados dos objetivos por um
        **seletor no topo: Hábitos | Objetivos** (mudado no mesmo dia; na
        primeira versão ficavam no topo do Hoje). Em Hábitos: o XP de
        hábitos do dia, "+ Novo hábito", os de **Hoje** ("N de M") e os de
        **Outros dias**. Em Objetivos: as abas Hoje, Semana, Mês, Ano e Vida,
        como antes.
    -   **Criar abre num cartão que sobe de baixo** (com o fundo
        escurecido), tanto o hábito quanto o objetivo ("+ Novo objetivo para
        hoje", "da semana"…). Fecha com "Fechar", "Cancelar", tocando fora ou
        com Esc. A tela fica só com as listas.
    -   Cada hábito vale **todo dia** ou em **dias escolhidos** (ex.: seg,
        qua e sex). Nos outros dias ele não aparece entre os de hoje (fica
        em "Outros dias", só para ver e apagar) e não conta como falha.
    -   Marca-se uma vez por dia. **Recompensa pelas vezes feitas, não
        pela sequência:** as 21 primeiras vezes pagam 20 XP e 50 de ouro;
        depois cai em linha reta até 30% (6 XP e 15 de ouro) na 66.ª vez
        (média de dias para um hábito se firmar, segundo estudos) e fica
        nesse piso para sempre. Falhar um dia não zera nada.
    -   A **sequência** (dias de hábito seguidos) aparece só como
        informação, sem bônus. Hoje ainda não feito não quebra a sequência;
        dias fora da escolha são pulados.
    -   **Teto diário próprio: 100 XP de hábitos por dia** (5 hábitos
        novos), separado do teto dos objetivos; ouro cortado na mesma
        proporção. **Número provisório**, escolhido por mim para não dar
        para farmar criando dezenas de hábitos; ajustável em
        `HABITS` (`src/core/balance.ts`).
    -   Desmarcar no mesmo dia devolve o XP, o ouro e o espaço no teto.
        Apagar não retira o que já foi recebido.
    -   Save v10 (`habits` e `habitXpByDay`); saves antigos abrem sem
        hábitos. Lógica em `src/productivity/habits.ts`.
-   Metas pessoais permanentes devem continuar após a campanha (ex.: ler
    1.000 livros).

### Objetivos e tarefas --- DECIDIDOS em 14/12/2026

-   Uma tela "Objetivos" com cinco abas: Hoje, Semana, Mês, Ano e Vida.
    As tarefas são os objetivos de Hoje.
-   Planejar e histórico (decidido em 17/12/2026): na aba Hoje, setas
    ‹ › andam de dia em dia ("Ontem", "Hoje", "Amanhã" ou a data); tocar
    no nome do dia volta para hoje, e a tela sempre abre em hoje.
    -   Dias à frente: "+ Nova tarefa para amanhã" (ou para a data)
        planeja a tarefa. Ela **só pode ser marcada no dia dela**
        (caixinha apagada); "Trazer para hoje" adianta. Quando o dia
        chega, ela entra em Hoje sozinha. Só tarefas (Dia) têm plano.
    -   Dias passados: histórico, só para ver --- o que foi concluído
        naquele dia, com a hora e a recompensa, e o XP de objetivos do
        dia. Nada é apagado: as concluídas somem de Hoje quando o dia
        vira, mas ficam guardadas e aparecem no dia em que foram feitas.
    -   Pendentes de dias anteriores continuam em Hoje com "desde 15/12".
    -   Save v11: campo `plannedFor` (AAAA-MM-DD ou vazio) nos objetivos.
-   Recompensa pela dificuldade escolhida: Simples 10 XP/30 ouro, Média
    20/75, Difícil 40/150 e o novo nível Épico 100/400 (para metas
    grandes de ano e vida).
-   Contadores (ex.: "Assistir 1.000 filmes", 0/1000): cada +1 só conta;
    os marcos de 10, 25, 50 e 75% pagam 25% da recompensa cada e o de
    100% paga a recompensa cheia. Cada marco paga uma vez só, mesmo que o
    contador desça e suba de novo. Metas abaixo de 10 (decidido em
    15/12/2026) pagam só nos 100%, como um objetivo comum --- antes, um
    contador de meta 1 passava por todos os marcos com um toque e pagava
    o dobro.
-   Itens com nome nos contadores (decidido em 14/12/2026): o +1 abre a
    janela "Registrar" com nome, data (hoje por padrão), nota de 1 a 5 e
    comentário --- só o nome é preciso para registrar, e ainda há "+1 sem
    nome". O "+…" soma vários sem nome (para o que já foi visto antes do
    app). Nome repetido (sem ligar para acentos e maiúsculas) gera aviso
    "Contar de novo?" e a pessoa decide. A "Lista" de cada contador
    mostra os mais recentes primeiro, com busca a partir de 6 itens;
    tocar num item edita. Apagar um item tira 1 do contador (marcos já
    pagos não são pagos de novo); o −1 só tira itens sem nome.
-   Teto diário: até 200 XP por dia em objetivos de Dia, Semana e Mês
    (o ouro é cortado na mesma proporção). Depois do teto, concluir ainda
    marca, mas sem XP nem ouro.
-   Teto semanal de conquistas grandes (decidido em 15/12/2026): até
    200 XP por semana (segunda a domingo) somando objetivos de Ano e Vida
    (contadores incluídos) e Desejos; ouro cortado na mesma proporção. O
    teto do dia e o da semana são separados. Motivo: sem teto, dava para
    criar e concluir 13 Épicos (ou 5 Sonhos) e chegar ao nível 5 em um
    minuto; agora quem trapaceia no limite leva uns 5 a 6 dias, mais que
    quem usa o app de verdade (2--3 dias). Desmarcar/desfazer devolve o
    espaço no teto. As abas Ano e Vida e a tela Desejos mostram "XP de
    Ano, Vida e Desejos nesta semana: N / 200". Save v8.
-   Desmarcar um objetivo concluído por engano devolve o XP e o ouro.
    Apagar não retira o que já foi recebido.
-   Pendentes continuam aparecendo; concluídos somem quando o período
    vira (dia, semana de segunda a domingo, mês, ano). Na aba Vida ficam
    sempre.
-   Hábitos com recompensa decrescente: decididos em 17/12/2026 (ver
    "Hábitos e objetivos permanentes").

### Lista de desejos --- DECIDIDA em 14/12/2026

-   Tela própria "Desejos" (cartão no início): coisas que a pessoa quer
    conquistar, como "celular novo". Não é lista de mercado.
-   Recompensa pelo tamanho, paga uma vez ao tocar "Consegui!":
    Pequena 20 XP/50 ouro, Média 50/150, Grande 100/400, Sonho 200/800
    (era 250/1.000 até 15/12/2026). Fica fora do teto diário, mas entra no
    teto semanal de conquistas grandes, junto com Ano e Vida (ver
    Objetivos). "Desfazer" devolve XP, ouro e o espaço no teto; apagar
    mantém o que já foi recebido.
-   Preço opcional e "Guardei…" (quanto já foi juntado), com barra e
    percentual. Guardar dinheiro não dá XP. Valores em reais, guardados
    em centavos.
-   Categorias --- refeitas em 17/12/2026 (antes era texto livre com
    sugestões e filtros no topo): a categoria é **escolhida por fichas**.
    Prontas: Roupas, Casa (móveis e utensílios), Jogos, Livros,
    Eletrônicos, Viagens e Experiências, mais **Geral** (quem não tem
    categoria; é a escolha inicial). "+ Nova" cria outra pelo nome
    (começa com maiúscula; grafias parecidas viram a mesma). O antigo
    "Itens para casa" virou "Casa" sozinho, nos saves existentes.
-   A lista mostra os pendentes em **blocos por categoria** (ordem das
    fichas, as criadas depois e Geral no fim; só blocos com desejos),
    cada um com a contagem e recolhível com um toque.
-   Cada desejo é uma **linha compacta** (mudado no mesmo dia, porque o
    cartão grande ocupava espaço demais): nome, tamanho, XP, quanto foi
    guardado de quanto e uma barrinha fina; à direita, o botão do presente
    é o "Consegui!". Tocar na linha abre o **cartão de detalhes**:
    recompensa, categoria (toque para "Mover para…"), barra e preço,
    "Guardei…", "Consegui!", "Desfazer" (nos conquistados) e "Apagar
    desejo".
-   "+ Novo desejo" abre o cartão que sobe de baixo (o mesmo dos
    Objetivos), com nome, tamanho, categoria e preço; ele lembra a última
    categoria usada enquanto o app está aberto.
-   Conquistados ficam numa seção recolhível, com a data da conquista.

## 7. Ouro, magias e aparência

-   Sem compra de armaduras/equipamentos na primeira versão.
-   Aparência evolui automaticamente em marcos de nível.
-   **Primeira roupa --- DECIDIDA em 15/12/2026:** ao vencer o Rei Slime
    (que pede nível 5, então o marco continua perto do nível 5), o mago
    acha os **Trapos** (túnica de pano gasto, faixas nas pernas e o
    primeiro chapéu, de pano mole; continua com o galho) e ganha **+1 de
    defesa física**, para sempre. O bônus é pequeno de propósito: é o
    que ele ganha de defesa em um nível, e a simulação mostrou que não
    muda a escada aprovada da vila nem o chefe dela (o nível 8 continua
    perdendo para o Dono da Coroa). A vitória avisa: "Nos restos do Rei,
    você acha roupas da vila e um chapéu de pano. Roupa nova: Trapos
    (Defesa física +1)." A roupa aparece na batalha, no início, no
    Pomodoro e atrás das páginas da história; o painel de atributos já
    soma o bônus. Bônus em `core/balance.ts` (`OUTFIT_FINDS`), regra
    em `game/characters/mage.ts`, testes em `test/outfit.test.ts`. As
    tabelas aprovadas da vila (seção 8) continuam medidas sem a roupa;
    com ela, cada batalha termina com até 10 de vida a mais.
-   **Cena da roupa nova --- FEITA em 15/12/2026:** uma cena curta
    (~4 s, com as poses que já existem) em que o mago estreia os Trapos,
    logo depois do epílogo do Rei, uma vez só, com "Pular" e para rever
    no Diário ("Rever a roupa nova"); aparece também para quem já tinha
    vencido o Rei. Se o jogador vai direto para a próxima batalha, a cena
    vem depois do epílogo e antes da luta. A frase é "Roupas da vila.
    Ainda servem." O id no save é `cena-trapos` (`OUTFIT_SCENE` em
    `game/story/bosque.ts`); a tela é `screens/outfitCutscene.ts`.
-   Ouro poderá comprar/desbloquear magias e habilidades.

### Loja de técnicas --- DECIDIDA em 14/12/2026

-   Para respeitar a era "Combate físico" (níveis 1--5), a loja vende
    primeiro técnicas de cajado, sem mana, só com recarga (contada nos
    turnos do próprio mago). As magias arcanas entram na loja com o nível 5
    e o Rei Slime vencido (decidido em 14/12/2026).
-   Golpe Forte: 150% do dano em 1 inimigo, recarga 2 turnos, 60 ouro,
    a partir do nível 1.
-   Varredura: 60% do dano em todos os inimigos, recarga 3 turnos, 150
    ouro, a partir do nível 2.
-   Postura Firme: defende (como Defender) e recupera 15% da vida,
    recarga 4 turnos, 250 ouro, a partir do nível 3.
-   Compra única e permanente. Por enquanto todas as técnicas compradas
    entram na batalha automaticamente. Com as magias, podem passar dos 6
    espaços do deck; ver "Loja de magias" abaixo (todas aparecem por
    enquanto).
-   Valores provisórios, centralizados em `core/balance.ts`.

### Loja de magias --- DECIDIDA e FEITA em 15/12/2026

-   Abre com o nível 5 e o Rei Slime vencido. O Pulso Arcano não é
    vendido: o mago o aprende no Despertar.
-   Seta Arcana: 6 de mana, 2,2× o poder mágico em 1 inimigo, 300 ouro,
    a partir do nível 5.
-   Barreira Arcana: 8 de mana, o próximo golpe recebido causa só 25% do
    dano, 400 ouro, a partir do nível 6.
-   Cura Arcana: 12 de mana, recupera 25% da vida, 500 ouro, a partir do
    nível 7.
-   Compra única e permanente, como as técnicas. Valores provisórios,
    em `core/balance.ts` (SPELLS e SPELL_SHOP).
-   Seta e Pulso batem contra a resistência mágica do inimigo (não a
    defesa). A Barreira dura até o próximo golpe que o mago receber,
    mesmo que demore; não acumula (com ela ativa, o botão fica
    desligado). A Cura não passa da vida máxima.
-   Na batalha, as magias compradas entram junto com as técnicas e o
    Pulso. Com tudo comprado são 7 habilidades, uma a mais que os 6
    espaços do deck. Decidido em 15/12/2026: por enquanto todas aparecem
    na batalha; a tela de montar o deck fica para quando houver mais
    habilidades (ex.: na Região 3).
-   Save versão 9 guarda as magias compradas (`ownedSpells`).

## 8. Mapa, regiões e inimigos

### Estrutura

-   Mapa dividido em regiões, cada uma com sequência de batalhas e chefe
    final.
-   Referência escolhida provisoriamente: regiões médias com cerca de 12
    fases (faixa considerada: 10--15).
-   Derrotar o chefe conclui a região e desbloqueia a próxima.
-   Nível recomendado não é requisito obrigatório; o jogador pode tentar
    desafios mais fortes.
-   Inimigos não escalam automaticamente com o nível do jogador; cada
    fase tem dificuldade fixa.
-   Dificuldade cresce por atributos, composição dos grupos e
    comportamento estratégico.
-   Categorias: comum, grupo, elite e chefe.
-   Duração-alvo sugerida: comum 3--5 ações do mago; grupo pequeno 5--8;
    grupo difícil 8--12; chefe 10--18 (provisório).

### Avanço do mapa

Escolha feita para a primeira versão: avançar apenas. Fases concluídas
não podem ser revisitadas no MVP. Fases não concluídas podem ser
tentadas novamente após derrota.

### Regiões planejadas

  Região   Faixa de nível   Tema
  -------- ---------------- ----------------------------------
  1        1--4             Aprendiz / combate físico
  2        5--9             Despertar arcano --- a vila enterrada
  3        10--19           Domínio arcano e fusões --- goblins
  4        20--29           Forças elementais
  5        30--49           Convergência e fusões elementais
  6        50+              Artes superiores

Faixas são referências e precisam de refinamento.

### Primeira região: Bosque dos Iniciantes

Nome provisório. O usuário pediu criaturas mais fracas que goblins no
início. Goblins ficam reservados para uma região posterior, como
adversários mais organizados (guerreiros, arqueiros, defensores,
curandeiros etc.); desde 15/12/2026, a Região 3.

Inimigos sugeridos: - Slime; - Cogumelo Selvagem; - Rato Selvagem; -
Planta Carnívora Jovem; - Graveto Vivo.

Chefe: Rei Slime, capaz de gerar slimes menores. Só aceita a luta a
partir do nível 5; durante ela acontece o Despertar arcano (14/12/2026).

Distribuição de referência para 12 fases: - 1--2: slimes; - 3--4: ratos
e slimes; - 5--6: cogumelos selvagens; - 7--8: plantas carnívoras; -
9--10: grupos mistos; - 11: graveto vivo e plantas; - 12: Rei Slime.

> **Atenção (08/12/2026):** as cinco batalhas do protótipo (abaixo)
> divergem desta distribuição: o rato aparece já na fase 2 e a fase 5 é
> um grupo misto. O usuário escolheu seguir a lista do protótipo; os
> cogumelos passam para a fase 6 em diante. A distribuição das fases
> 6--12 precisa ser revista quando a região for completada.

### A escada do Bosque --- DECIDIDA em 15/12/2026

Substitui as listas de 08/12 (batalhas 2--5) e 14/12/2026 (6--11).
Motivo: dava para ir até a batalha 8 no nível 1, só lutando, sem usar o
app. Agora só as batalhas 1--3 saem no nível 1, e a cada 3 batalhas o
jogo pede 1 nível a mais (as "paredes" caem junto com os capítulos da
história: Clareira antes da 4, Raízes antes da 7, Coração antes da 10).

Inimigos (sempre usam ataque básico; valores sujeitos a balanceamento):

  Inimigo    Vida   Ataque   Defesa   Velocidade   Papel
  ---------- ------ -------- -------- ------------ -----------------------------
  Slime      30     6        2        8            o primeiro (04/12/2026)
  Rato       22     8        1        12           rápido e frágil (08/12/2026)
  Cogumelo   48     7        3        6            lento e resistente (esporos)
  Planta     28     9        1        9            frágil, bate forte (semente)
  Graveto    45     9        5        7            o mais duro antes do Rei

Vida final do mago só atacando (verificado em testes automáticos; X =
derrota):

  Nº   Batalha               Inimigos               Nível 1   Nível 2   Nível 3   Nível 4
  ---- --------------------- ---------------------- --------- --------- --------- ---------
  1    Slime solitário       Slime                  90/100    100/110   110/120   125/130
  2    Rato solitário        Rato                   79/100    96/110    106/120   116/130
  3    Dois slimes           2 Slimes               65/100    75/110    85/120    110/130
  4    Ninho de ratos        2 Ratos + Slime        X         38/110    48/120    63/130
  5    Matilha               3 Ratos                X         26/110    36/120    46/130
  6    Cogumelo e ratos      Cogumelo + 2 Ratos     X         20/110    36/120    46/130
  7    Jardim faminto        3 Plantas              X         X         48/120    58/130
  8    Canteiro              Cogumelo + 2 Plantas   X         X         46/120    56/130
  9    Esporos               2 Cogumelos + Planta   X         X         28/120    38/130
  10   Gravetos vivos        2 Gravetos + Slime     X         X         X         39/130
  11   Guardiões do Bosque   2 Gravetos + Planta    X         X         X         34/130
  12   O Rei Slime           Rei                    (trava até o nível 5)

Em Pomodoros de 25 min: nível 2 ≈ 2, nível 3 ≈ 5, nível 4 ≈ 8, nível 5
≈ 12--13 (cerca de 2 dias de uso normal). Defender e as técnicas da
loja (pagas com o ouro das atividades) podem levar alguém por uma
parede um nível antes. Na derrota, a tela lembra: "Pomodoros e
objetivos sobem seu nível, e o ouro deles compra técnicas na loja".

### Batalha 12: o Rei Slime --- DECIDIDA em 14/12/2026

Rei Slime: vida 220, ataque 16, defesa 4, velocidade 6 (age por último).

-   **Pede nível 5.** Antes disso o início mostra "O Rei não se mexe.
    Você ainda não está pronto (nível 5)" e o botão fica bloqueado. É a
    única batalha com nível mínimo (regra só para chefes de região).
-   **Gera slimes.** A cada 3 turnos dele, no lugar do ataque, solta um
    slime comum (Slime A, B...), com no máximo 2 vivos. O slime novo
    entra na ordem a partir da rodada seguinte. Se o Rei cai, os slimes
    que ele gerou fogem e a luta acaba.
-   **Despertar arcano (uma vez por luta).** Acontece no primeiro destes
    momentos: a vida do mago cai a 30% ou menos (inclusive um golpe que
    o derrubaria), ou a do Rei cai a 35% ou menos. A luta pausa, a coroa
    brilha dentro do Rei, o mago recupera 30% da vida e aprende o Pulso
    Arcano. Números em `AWAKENING` (`balance.ts`).
-   **Pulso Arcano** (primeira magia): 10 de mana, acerta todos os
    inimigos com 3× o Poder mágico e ignora a defesa física (os inimigos
    ainda não têm resistência mágica). Sem recarga. Números em `SPELLS`.
-   **Depois da vitória** o Pulso Arcano fica com o mago em todas as
    batalhas (não é vendido: vem de ter vencido o Rei).

Vida final do mago, atacando o Rei e usando o Pulso Arcano sempre que
pode (verificado em testes automáticos com o motor):

  Nível   Só no Rei   Matando os slimes primeiro
  ------- ----------- ----------------------------
  5       49/140      27/140
  6       82/150      76/150
  7       95/160      76/160
  9       154/180     102/180

No nível 5 o aprendiz é encurralado e desperta pela própria vida baixa
(rodada 8); sem usar a magia, o nível 5 perde. Defender e as técnicas
deixam a luta um pouco mais fácil.

Na tela de vitória, o botão **"Próxima batalha"** leva direto à próxima
ainda não vencida (se o nível permitir), sem voltar ao início.

### Segunda região: a vila enterrada --- TEMA DECIDIDO em 15/12/2026

Entre três caminhos (Forte dos Goblins; pântano ou caverna com variações
dos bichos do Bosque; vila enterrada), o usuário escolheu a vila
enterrada.

-   O mago desce pelo poço da Clareira dos Cogumelos até a vila que o
    Bosque engoliu: ruas de pedra, casas, capela com sino e salão, com
    raízes atravessando o teto. Não há moradores vivos; ninguém lembra
    o nome da vila.
-   Clima melancólico; ambiente escuro, com luz âmbar de lamparinas e
    brilho azulado de fungos.
-   Trechos: O Poço (1--3), As Ruas de Baixo (4--6), A Capela (7--9),
    O Salão (10--11), o chefe "o Dono da Coroa" (12) e o epílogo (o nome
    da vila e de quem era a coroa). Escolhido em 15/12/2026: a vila é
    Candeia, a coroa era de Aldo, senhor de Candeia; o mago a devolve
    e o epílogo termina apontando para quem fez a vila cair (marcas de
    garras nas portas do salão). Textos em docs/PROPOSTA_REGIAO_2.md, seção 10.
-   Os goblins passam para a Região 3 e podem ser quem fez a vila cair.
-   Escada (decidida em 15/12/2026), a mesma do Bosque um degrau acima:
    batalhas 1--3 no nível 5, 4--6 pedem o 6, 7--9 pedem o 7, 10--11
    pedem o 8, e o chefe trava até o nível 9. Custa uns 32 Pomodoros
    depois do Bosque (cerca de 5 dias no ritmo normal).
-   Inimigos (papéis decididos em 15/12/2026; números da simulação
    aprovados no mesmo dia). Cada um ensina uma coisa:

  Inimigo            O que é                                    Papel / o que ensina
  ------------------ ------------------------------------------ ---------------------------------------------
  Raiz Rastejante    raízes que invadiram as casas              o básico da região (a régua)
  Rato do Porão      variação maior e mais escura do Rato       rápido e frágil: escolher alvo
  Sentinela Oca      armadura vazia do guarda, cheia de musgo   defesa física alta, resistência mágica baixa: usar magia
  Fungo-Lanterna     fungo que brilha e solta esporos           cura o aliado mais ferido: prioridade de alvo e Pulso Arcano
  O Dono da Coroa    sombra do último senhor da vila            chefe em duas fases (ver abaixo)

-   Comportamentos novos no motor: a cura do Fungo-Lanterna e, para o
    chefe, a troca de fase e o golpe avisado.
-   **Cura do Fungo-Lanterna --- DECIDIDA e FEITA no motor em
    15/12/2026:**
    -   no 2º, 4º, 6º... turno dele, cura em vez de atacar; nos outros,
        ataca;
    -   se ninguém do grupo estiver ferido, ataca (não perde o turno);
    -   cura quem perdeu a maior parte da vida **em porcentagem** (pode
        ser ele mesmo); quem já caiu não é curado;
    -   cura 25% da vida máxima de quem recebe, sem passar do máximo
        (em `catalog.ts` como `FUNGO_LANTERNA_HEAL`);
    -   na tela: quem cura brilha em azul, as folhas de luz sobem em
        quem foi curado, com o número verde, e o relato diz "Fungo-Lanterna
        cura Rato do Porão (+8)." ou "Fungo-Lanterna se cura (+10).";
    -   na tela, o Fungo-Lanterna usa a animação própria de curar.
-   Arte: a amostra (fundo da vila e Raiz Rastejante) foi **aprovada em
    15/12/2026**; a Raiz já tem as 4 animações. O Rato do Porão foi
    desenhado e aprovado em 15/12/2026. O Fungo-Lanterna foi desenhado
    e aprovado em 15/12/2026. A Sentinela Oca foi desenhada em
    15/12/2026 e refeita no mesmo dia no tamanho do mago, com uma sombra
    saindo da armadura na derrota, e **aprovada em 15/12/2026**.
-   **Batalhas e números --- APROVADOS e FEITOS em 15/12/2026** (a
    simulação e as tabelas estão em `docs/PROPOSTA_REGIAO_2.md`,
    seção 6):
    -   números (vida, ataque, defesa, velocidade, resistência mágica):
        Raiz 80/16/10/9/30; Rato do Porão 45/16/4/15/10; Fungo-Lanterna
        90/14/5/8/30; Sentinela Oca 215/22/50/7/0;
    -   11 batalhas: O Poço (1--3: Raiz; 2× Rato; Raiz e Rato), As Ruas
        de Baixo (4--6, entra o Fungo), A Capela (7--9, entra a
        Sentinela) e O Salão (10--11, duas Sentinelas);
    -   o jogador simulado usa o Pulso Arcano sempre que tem mana. Só com
        o cajado, o mago não vence da batalha 4 em diante: na Região 2 a
        magia é obrigatória;
    -   **na campanha desde 15/12/2026 (etapa 7)**, logo depois do Rei,
        com o nome **"A Vila Sob o Bosque"**, o fundo aprovado da vila em
        todas as batalhas e a história aprovada: 4 capítulos (O Poço, As
        Ruas de Baixo, A Capela, O Salão) e o diário dos níveis 6 a 9 (só
        depois do Rei; no 7, a pista do mestre). **Completa desde
        15/12/2026:** o chefe (batalha 12, a 24 da campanha, pede nível 9),
        o cartão antes dele e o epílogo em duas páginas (Epílogo e Candeia).
-   **Chefe: o Dono da Coroa --- REGRA e NÚMEROS APROVADOS em
    15/12/2026** (o usuário pediu para juntar as três opções; detalhes e
    simulação em `docs/PROPOSTA_REGIAO_2.md`, seção 9):
    -   **fase 1, de armadura** (vida 500, ataque 14, defesa 50,
        velocidade 8, resistência 0): a cada 2 turnos dele, no lugar do
        ataque, chama um Guarda Oco (vida 60, ataque 12, defesa 50,
        velocidade 7, resistência 0; desenho da Sentinela), até 2 vivos;
    -   **troca de fase** com 30% da vida (150): o golpe que passaria
        desse ponto para nele; a armadura cai, sai a sombra (ataque 8,
        defesa 0, velocidade 10, resistência 150), ela para de chamar
        guardas e os guardas vivos desabam;
    -   **golpe avisado** (só na sombra): a cada 3 turnos dela, passa um
        turno erguendo o aro quebrado do elmo (o jogo avisa; a coroa de
        verdade está com o mago) e, no turno seguinte, bate
        com 8× o ataque (no nível 9: 51; 25 defendendo; 13 com a
        Barreira Arcana). O mago sempre tem um turno para reagir. A
        sombra fica sobre a armadura caída e ataca de longe;
    -   no nível 9, o jogador simulado que ignora o aviso termina com
        6/180; o que se defende, com 52/180; com a loja, 82/180. No
        nível 8, todos perdem;
    -   regras em `battle.ts` (`ShiftRule`, `ChargeRule`), números em
        `catalog.ts` (`coroa`, `guarda`); arte em `src/art/v3/crownLord.ts`
        (aprovada em 15/12/2026); a luta é a batalha `vila-12`. A cena
        (`battleScene.ts`) segura o turno até a armadura terminar de cair,
        troca o desenho para a sombra, mostra o aro erguido enquanto o
        golpe forte está armado e faz os guardas desabarem.
-   Loja de magias e ouro do Pomodoro decididos em 15/12/2026 (seções 7
    e 9). Ordem das próximas etapas em `docs/PROPOSTA_REGIAO_2.md`.

## 9. Pomodoro e hub

-   Durante o Pomodoro, o personagem aparece lutando contra inimigos da
    fase atual.
-   Essa luta é apenas demonstrativa.
-   Pomodoro não avança o mapa nem conclui fases.
-   O mapa avança somente após vitória em batalha manual.
-   A animação do hub também não concede progressão.
-   Recompensas de produtividade vêm da conclusão de atividades válidas,
    não de assistir à animação.

### Regras do Pomodoro --- DECIDIDAS em 11/12/2026

-   Durações: 25 min (100 XP + 25 ouro) e 50 min (200 XP + 50 ouro),
    conforme a tabela da seção 6 (valores ainda provisórios). O ouro era
    10/20 até 15/12/2026; subiu para que quem usa só o Pomodoro consiga
    comprar magias.
-   Pode pausar; o tempo pausado não conta. A recompensa vem ao
    completar o tempo de foco. Cancelar não dá recompensa.
-   Janela flutuante (decidida em 18/12/2026): com o Pomodoro rodando,
    "Abrir janela flutuante" abre uma janelinha que fica por cima dos
    outros programas, com o mago treinando, o tempo, a barra, a fase
    (Focando…/Pausado) e Pausar/Continuar; ao terminar, mostra
    "Concluído! +XP" até a pessoa fechar. **Só no computador** (Chrome e
    Edge, que têm a "Document Picture-in-Picture"): no celular o botão não
    aparece --- no iPhone o Safari congela a página ao sair dele, e o
    usuário preferiu não oferecer algo que poderia parar. A janelinha só
    mostra; o tempo continua vindo da hora real.
-   Teto diário: até 8 horas de foco por dia (dia do calendário) dão
    recompensa. Depois disso o Pomodoro funciona, mas sem XP nem ouro.
    Um Pomodoro que ultrapassa o teto rende só a parte que cabe nele
    (proporcional).
-   O tempo é calculado pela hora real (sobrevive a fechar a aba ou
    minimizar). Se o tempo terminar com o app fechado, a recompensa é
    entregue ao reabrir.
-   Animação: versão simples com o mago e o primeiro inimigo da próxima
    batalha trocando golpes em loop (só visual).
-   O ouro é gasto na loja de técnicas (seção 7).
-   Aviso de fim: som e vibração com o app aberto; notificação do
    navegador quando permitida. No celular, com o navegador em segundo
    plano, o aviso pode só aparecer ao voltar ao app (limitação da web).

## 10. Interface

Direções: - Mobile-first. - Navegação horizontal por arrastar. -
Inspiração de experiência e organização em *Clash Royale*, sem copiar
assets ou interface protegidos. - Telas simples e legíveis. - Hub com
personagem/ambiente animados. - Combate deve mostrar claramente ordem
dos turnos, vida, mana, efeitos e ações disponíveis.

### Navegação por abas --- ESCOLHIDA em 17/12/2026

O início juntava tudo numa tela só; o usuário pediu uma navegação para
dividir. Comparadas (A) abas embaixo, (B) menu lateral que abre num botão
e (C) barra lateral fixa; escolhida a **A**. No celular a barra fica presa
embaixo; no computador (900 px ou mais) vira uma coluna na lateral
esquerda. Cinco abas, com ícones em pixel (chapéu e engrenagem
desenhados para isso):

-   **Mago** (abre aqui): o mago na cena, nível, experiência, a próxima
    batalha (atalho) e os atributos. A **engrenagem** no topo abre os
    **Ajustes**: som e música, salvamento (exportar e importar) e as
    ferramentas de teste (só no computador).
-   **Foco**: o Pomodoro. Com ele rodando, a barra some e fica só a volta
    "← Mago".
-   **Objetivos** e **Desejos**: as listas.
-   **Aventura**: a próxima batalha, o Diário e a Loja (os dois abrem por
    cima e voltam para a Aventura).

Batalha, história, cenas, Loja, Diário e Ajustes abrem sem a barra. Nada
mudou nas regras nem no save. Ainda **não** há o arrastar para os lados
entre as abas (citado nas direções acima); fica para depois, se fizer
falta. Arquivos: `src/screens/tabBar.ts`, `hub.ts` (Mago),
`adventure.ts`, `settings.ts` e `questCard.ts`; a troca de telas
passa pela função `show` do `main.ts`.

### Identidade visual --- DECIDIDA em 11/12/2026

-   Estilo: **pixel art** (RPG clássico, estilo 16 bits).
-   A arte é desenhada por código (src/art): nítida em qualquer tela,
    fácil de ajustar e sem arquivos de imagem. Pode ser trocada por arte
    feita à mão no futuro.
-   Mago com traços do usuário: cabelo curto e escuro, sem barba,
    óculos, pele morena; chapéu e manto roxos com detalhes dourados,
    cajado com orbe azul.
-   Inimigos: slime verde e rato cinza.
-   Cenário: Bosque dos Iniciantes à noite (céu estrelado, lua,
    pinheiros e grama), no início, no combate e no foco.
-   Interface: caixas com cantos "de pixel", botões que afundam ao
    tocar, barras segmentadas, ícones em pixel (coração, mana, ouro,
    espada, escudo, tomate, estrela).
-   Fonte de pixel: **Jersey 10** (gratuita, licença OFL), escolhida por
    deixar C, O, 5 e S bem diferentes; textos longos usam a fonte do
    sistema para leitura fácil.
-   Efeitos: golpe com avanço, faísca e piscada branca no impacto,
    número de dano, fumaça ao derrotar inimigo, escudo ao defender,
    estrelas na vitória. Animações quadro a quadro; desligadas para
    quem pede "reduzir movimento" no aparelho.
-   Ícone do app (tela inicial) ainda é o chapéu antigo; pode ser
    refeito em pixel art depois.
-   **Cores da interface: "Madeira e pergaminho" --- ESCOLHIDA em
    17/12/2026**, no lugar do roxo (o usuário achou que o roxo saía do
    estilo da arte). Comparadas lado a lado com o início de verdade: (A)
    madeira e pergaminho, (B) verdes do Bosque à noite, (C) pedra e
    lamparina; escolhida a A. Fundo de casca escura (`#120e0c`), cartões de
    madeira escura (`#2e231c`), botão principal de madeira clara
    (`#80613f`), texto cor de pergaminho (`#e8d9c0`) e dourado de
    lamparina (`#f2c868`). Todas as cores vêm das rampas da arte v3; o
    violeta ficou só na magia arcana (botões de magia e o Despertar). As
    cores estão em variáveis no começo de `src/styles.css` (`--primary`
    substituiu `--violet`); a batalha, as histórias e a carta usam as
    mesmas variáveis. A cor da barra do navegador e do app instalado
    também mudou. O ícone do app ainda é o antigo, roxo.
-   **Texturas da interface --- ESCOLHIDAS em 17/12/2026** (o usuário
    achou o fundo vazio). Comparadas com o início e a batalha de verdade:
    (A) tábuas escuras, (B) pedra da torre e só os cartões; escolhida a B.
    Fundo de **parede de pedra** escura (a mesma da torre do mestre, bem
    apagada), com as bordas da tela escurecidas; **veios de madeira** em
    pixel por cima de cartões, botões, abas, campos e da etiqueta de ouro;
    os painéis e botões da batalha ganharam molduras com veios (mais
    suaves nos botões, para o texto ler fácil). Desenhos em
    `src/art/v3/textures.ts` (só cores da paleta; os veios são traços
    transparentes; tudo emenda sem costura), ligados por
    `src/screens/textures.ts`. As tábuas ficaram de reserva no mesmo
    arquivo, e as molduras lisas continuam em `ui.ts` (prévia `/arte.html`).

### Direção artística v2.1 --- estilo APROVADO em 14/12/2026

Pedido do usuário: identidade visual própria, combate lateral, mago que
evolui por camadas (corpo, cabelo, acessório, manto, capa, chapéu,
cajado, efeitos) e o Bosque dos Iniciantes com slime, rato, cogumelo,
planta carnívora, graveto vivo e o chefe Rei Slime. Trabalho em etapas,
com aprovação a cada uma.

Etapa 1 entregue: paleta de 60 cores, mago nível 1 (parado e golpe de
cajado), slime, rato, cogumelo e um trecho do Bosque de dia. Revisada no
mesmo dia (v2.1) com influência da Gothicvania, por escolha do usuário:
mistura (contraste, sombras roxas, chão laranja, árvores retorcidas,
camadas, mas sem terror), mago mais alto (~3 cabeças, ~40 px) e Bosque
de dia. O usuário aprovou o estilo v2.1 em 14/12/2026.

Etapa 2 entregue (aguardando aprovação): o Aprendiz ganhou caminhada,
defesa (barreira arcana), dano, derrota, preparação e lançamento de
magia e vitória, com expressões no rosto (dor, feliz, nocaute). Ainda
não está no jogo.

Estilo v3 (APROVADO em 14/12/2026; substitui a v2.1): o usuário achou o visual
"fofo/infantil" e pediu algo mais sério, a partir de uma referência.
Decisões: mago com ~5 cabeças (~63 px com o chapéu), Bosque de dia sob a
copa (mata fechada, tons terrosos, manchas de sol), inimigos naturais
sem carinhas, rosto do mago simples (só pele com luz e
sombra, sem olhos, nariz, boca ou óculos), e amostra antes de redesenhar tudo (mago parado, slime e um
trecho do Bosque, em `src/art/v3/`). Depois da aprovação, as 9 animações
do mago foram refeitas nesse estilo (quadro 100×88); a lógica do jogo
não muda. Em 14/12/2026 o Aprendiz (nível 1) ficou definido como: sem chapéu,
cabelo crespo/cacheado volumoso, túnica rústica de pano marrom gasto,
com rasgos e bordas desfiadas (até acima do joelho) e um galho bruto como cajado, sem pedra
nem brilho. Ficaram guardados para os próximos níveis três visuais com as
mesmas animações: túnica lisa com vara reta; trapos com chapéu de pano;
e manto com cajado de cristal. O Aprendiz foi aprovado em 14/12/2026.
Etapa 3 (14/12/2026): os cinco inimigos comuns do Bosque no estilo v3
(Slime, Rato Selvagem, Cogumelo Selvagem, Planta Carnívora Jovem e
Graveto Vivo), cada um com parado, ataque, dano e derrota. Slime, Rato e
Graveto andam até o mago para atacar; Cogumelo e Planta são fixos e atacam à
distância (nuvem de esporos e semente). Falta o Rei Slime.
Etapa 4 (14/12/2026): o Bosque tem 4 trechos de cenário: Trilha da Entrada
(fases 1--3), Beira do Riacho (4--6), Mata Fechada (7--10) e Toca do Rei
Slime (11--12). Cada fase muda só detalhes pequenos; o caminho da luta fica
livre.
Etapa 5, primeira parte (14/12/2026): 10 efeitos no estilo v3 (impacto,
explosão, projétil, escudo, cura, fogo, gelo, raio, veneno e arcano), sem
contorno e só como desenho; não mudam regras do combate.
Etapa 5, segunda parte (14/12/2026): interface de batalha no formato misto
(barrinhas, números e seta dentro da cena; ordem dos turnos, vida e mana,
ações e relato em painéis com cantos de pixel embaixo). A prévia em
/arte.html usa o motor de combate de verdade. Próximo: Etapa 6, levar a
arte v3 e esta interface para o jogo.
Rei Slime (14/12/2026): escolhido o visual "coroa engolida" (slime bem
maior, escuro e denso, com uma coroa velha enferrujada dentro da gosma e
brotos que viram slimes pequenos). Visual aprovado e 5 animações prontas:
parado, esmagada, gerar slime, dano e derrota. As regras do chefe (quantos
slimes ele gera e quando) ainda serão discutidas quando ele entrar no jogo.
Etapa 6, primeira parte (14/12/2026): a tela de batalha do jogo passou a usar
a arte v3 e a interface do formato misto, sem mudar nenhuma regra. Segunda
parte (14/12/2026): o início, o Foco (Pomodoro) e os ícones de todas as telas
também usam a arte v3, e o CSS antigo sem uso saiu. Detalhes,
regras e as diferenças em relação à identidade acima (dia × noite, de
lado × de frente, Flutter × site) estão em **docs/DIRECAO_ARTISTICA.md**.
Demonstração: `npm run dev` e abrir `/arte.html`.

### Som e música --- DECIDIDO em 16/12/2026: chiptune feito no código

-   Os sons são **criados no código**, no estilo chiptune (8 bits), sem
    arquivos de áudio nem pacotes de terceiros: o navegador sintetiza na
    hora (Web Audio). Ondas de pulso, triângulo e ruído.
-   No mesmo dia foi testada uma versão realista, com gravações dos pacotes
    CC0 do Kenney (Impact Sounds e RPG Audio). O usuário comparou e
    **preferiu manter o 8 bits**. Os candidatos realistas foram descartados.
-   Primeira etapa: **sons da batalha**, **ligados no jogo em 16/12/2026**:
    golpe do cajado, lançar magia, mago leva dano, defender, recuperar vida,
    inimigo derrotado, vitória e derrota. Efeitos até 0,5 s; vitória e
    derrota até 1,6 s. Tocam no instante do impacto da animação. Regras em
    `src/audio/battleSounds.ts`: golpe/técnica de ataque → golpe; magia →
    magia (ou cura, se só curou); defender → defesa; técnica de cura → cura;
    inimigo acerta → dano (com defesa antes, se o mago estava defendendo ou
    com a Barreira); inimigo cura aliado → cura; inimigo caiu → queda; o
    Despertar → magia; fim da luta → vitória ou derrota.
-   Botão de som ligado/desligado (ícone de alto-falante em pixel, com X
    quando desligado) no topo do início e da batalha. Guardado numa chave
    própria (`marcos.som`), fora do save e do backup. Começa ligado; ao
    ligar, toca um som curto de confirmação.
-   O aviso de fim do Pomodoro continua com o som próprio de antes e ainda
    não obedece ao botão (a decidir: alarme de foco talvez deva tocar mesmo
    com o som do jogo desligado).
-   Código: dados em `src/audio/sounds.ts`, player em `src/audio/player.ts`
    (volume geral e limitador suave, para sons somados não estourarem sem
    abafar as batidas curtas), preferência em `src/audio/settings.ts`.
    Prévia: `npm run dev` e abrir `/som.html` (não vai para o site
    publicado).
-   **Músicas, no jogo desde 17/12/2026.** **Tema da batalha** (amostra
    aprovada em 17/12/2026): Lá menor,
    132 batidas por minuto, 8 compassos (volta de 14,5 s, em loop sem
    emenda): melodia em pulso, arpejo, baixo em triângulo e bateria de
    ruído. Partituras em `src/audio/music.ts` (texto de 16 passos por
    compasso); o loop fica em `src/audio/player.ts` (`playMusic`,
    `stopMusic`), com volume da música em 0,45 dos efeitos (medido: música
    em −20 dB, efeitos entre −10 e −15 dB). **Tema do início**: Ré menor,
    88 batidas por minuto, 8 compassos (volta de 21,8 s), sem bateria, calmo
    e um pouco melancólico (−18,5 dB). Ouvir as duas em `/som.html`.
-   Onde toca (escolhido em `src/main.ts`): tema do início no início e nos
    menus que saem dele (Objetivos, Desejos, Loja, Diário); tema da batalha
    na luta, que sai com um fade quando entra a vinheta de vitória ou
    derrota; **Foco sem música** (decisão provisória de 17/12/2026, para não
    distrair; pode mudar). Histórias e cenas continuam a música que já
    estava. A música só começa depois do primeiro toque (regra dos
    navegadores), cala quando a aba ou o app sai da frente e volta depois, e
    obedece ao botão de som.
-   **Sons dos botões, no jogo desde 17/12/2026** (pedido do usuário):
    "clique" (dois bipes curtos subindo) em todo botão e caixa de marcar;
    "voltar" (os mesmos bipes, descendo) nos botões "← Início" e "Voltar...".
    Ficam calados os que já têm som próprio: o botão de som e as ações da
    batalha (Atacar, Defender, técnicas e magias, que tocam no impacto).
    Um ouvinte só para o jogo todo, em `src/screens/buttonSounds.ts`.
-   Ainda depois: um aviso melhor para o fim do Pomodoro.
    Ainda não decidido se a música toca durante o Foco (pode distrair).

## 11. Tecnologia e arquitetura

### Tecnologia — DECIDIDA em 04/12/2026

**Site instalável (PWA), jogado no navegador, de forma gratuita.**

-   TypeScript + Vite para interface, telas, Pomodoro, tarefas, hábitos
    e combate.
-   PWA (vite-plugin-pwa): instalável na tela inicial, funciona offline.
-   Phaser (biblioteca gratuita de jogos 2D) apenas se as animações do
    hub/combate pedirem; não é obrigatório no protótipo.
-   Vitest para testes automatizados.
-   Salvamento local no navegador (localStorage), com exportar/importar
    backup.
-   **Nuvem: Supabase grátis --- COMEÇADA em 17/12/2026.** Projeto
    `marcos-rpg` (região São Paulo) numa conta pessoal, separada da
    organização da igreja. Biblioteca `@supabase/supabase-js`, carregada só
    quando a nuvem é usada.
    -   Entrar: nos Ajustes, **e-mail e senha só do jogo** (8+ caracteres),
        com "Criar conta" e "Esqueci a senha". Escolhido em 17/12/2026: o
        plano grátis não deixa pôr código no e-mail (só com servidor de
        e-mail próprio), e só link não serve no iPhone, onde o app instalado
        não divide a sessão com o Safari. Ao criar a conta chega um link de
        confirmação uma vez. O e-mail padrão do Supabase manda poucos por
        hora (~2) e em inglês.
    -   Painel: projeto `qnwcfuvoeogbnkbnecgs`; Site URL = o site
        publicado; Redirect URLs = o site e `http://localhost:5173/**`.
    -   A biblioteca só é baixada por quem já entrou (ou chega por um link
        do e-mail); para os outros, o app não muda de peso.
    -   Dados: tabela `saves` (`supabase/schema.sql`), uma linha por
        pessoa com o save inteiro; trava RLS: cada um só lê e grava o seu;
        limite de 1 MB; a hora da gravação é do servidor.
    -   O save do aparelho continua sendo o principal (funciona sem
        internet). Envio 4 s depois de cada mudança, ao sair do app e
        quando a internet volta; ao abrir e ao voltar ao app, busca o que
        outro aparelho mandou.
    -   Regra de quem ganha (`src/cloud/sync.ts`): só o aparelho mudou →
        envia; só a nuvem mudou → baixa e recarrega (no meio de um Pomodoro,
        espera); os dois mudaram → cartão **"Qual save usar?"** com o resumo
        de cada um, sem nunca sobrescrever calado. Primeira vez num aparelho
        com save vazio → baixa direto.
    -   Só a chave **publicável** fica no código (é pública por natureza);
        a secreta e a senha do banco nunca entram no projeto.
-   Hospedagem gratuita: **GitHub Pages** (escolhido em 11/12/2026;
    **publicado em 16/12/2026**). Exige commits e envio do código ao GitHub.
    **Decidido em 16/12/2026:** repositório **público** (código e
    documentos visíveis); commits com o **e-mail privado do GitHub**
    (noreply), configurado só neste projeto; as **ferramentas de teste**
    (+100 XP, Zerar progresso) só aparecem rodando no computador
    (`npm run dev`), nunca no site publicado. A publicação é automática
    (`.github/workflows/publicar.yml`): a cada envio para a `main`, o
    GitHub confere os tipos, roda os testes, gera o site e publica; se
    algo falhar, o site anterior continua no ar. Endereço:
    <https://marcos2santos445-collab.github.io/marcos-rpg/> (repositório
    `marcos2santos445-collab/marcos-rpg`, formato SHA-1; um primeiro
    repositório criado em SHA-256 por engano foi apagado e refeito).
-   Se um dia for para a Play Store, o mesmo código pode ser empacotado
    com Capacitor.

Histórico: Flutter + Flame era a proposta anterior (não chegou a ser
confirmada). Foi trocada para dispensar Android Studio/Flutter (~25 GB),
rodar também em iPhone e PC, e permitir testes imediatos no navegador.

Limitações conhecidas da web: o navegador pausa abas em segundo plano
(o Pomodoro deve calcular o tempo pela hora real, não por contagem);
notificações são mais limitadas, principalmente no iPhone (exige app
instalado na tela inicial e iOS 16.4+); limpar dados do navegador apaga
o progresso (daí o backup).

### Ferramentas

-   Claude Desktop, aba Code.
-   Node.js (já instalado, v24) e npm.
-   Git.
-   Navegador (Chrome) para testar; celular na mesma rede Wi-Fi.
-   VS Code opcional.

### Arquitetura

``` text
src/
  core/          # parâmetros de balanceamento centralizados
  game/
    combat/
    characters/
    enemies/
    abilities/
    progression/
  productivity/
  screens/
  storage/

public/          # ícones e arquivos estáticos do PWA
  icons/

docs/
  GDD.md
  REGRAS_DE_COMBATE.md
  PROGRESSAO.md
  ROADMAP.md

test/
```

Separar a lógica do jogo da interface e das animações, permitindo testes
automatizados. Projetar para adicionar magias, inimigos, regiões,
efeitos e sistemas sem reescrever a base.

### Critérios de pronto do protótipo 0.1

-   Abre no navegador do celular (Android e iPhone) e pode ser instalado
    na tela inicial.
-   Jogador enfrenta e vence cinco fases.
-   Turnos, ataques e defesa funcionam.
-   XP e atributos atualizam corretamente.
-   Progresso permanece salvo após fechar e reabrir.

## 12. Estado atual do ambiente

Salvamento: fica só no navegador (localStorage). Desde 14/12/2026 o
início tem "Salvamento" com Exportar (baixa um arquivo .json) e Importar
(substitui o progresso atual, com confirmação).

Estado em 04/12/2026: - Usuário utiliza Claude Desktop com a aba Code. -
Node.js v24, npm e Git instalados. Android Studio e Flutter **não são
mais necessários** (decisão pela web). - Projeto web criado nesta pasta;
ver `README.md` para rodar.

## 13. Decisões em aberto

Confirmar ou detalhar antes de implementar: 1. ~~Tecnologia~~ —
resolvido em 04/12/2026: site PWA (ver seção 11). 2. ~~Velocidade~~ --- resolvido: só define
a ordem. 3. Habilidade fundida ocupar um slot. 4. ~~Ações básicas x
deck~~ --- resolvido: ataque e defesa básicos ficam fora do deck. 5.
~~Regeneração de mana~~ --- resolvido: 5% por turno próprio. 6.
~~Restaurar após derrota~~ --- resolvido: volta tudo cheio. 7. Redistribuição
gratuita de atributos no protótipo. 8. ~~Fórmula e periodicidade das
recompensas de hábitos~~ --- decididas em 17/12/2026 (seção 6, "Hábitos e objetivos permanentes"). 9. ~~Compra com ouro~~ --- técnicas de cajado
decididas em 14/12/2026 (seção 7); magias à venda decididas e feitas em 15/12/2026 (seção 7). Com tudo comprado
são 7 habilidades para 6 espaços: por enquanto todas aparecem (15/12/2026);
a tela de montar o deck fica para depois. Em
14/12/2026 ficou decidido que a magia exige nível 5 **e** o Rei Slime
vencido; o Rei só aceita a luta a partir do nível 5 (única exceção à
regra do nível recomendado, só para chefes de região); a magia acorda
no meio da luta contra o Rei. Não há magia no Bosque. Regras e números
do Despertar e do Pulso Arcano decididos em 14/12/2026 (seção 8,
"Batalha 12"); falta a loja de magias. 10. ~~Cinco batalhas do protótipo~~ --- resolvido em 08/12/2026 (ver
seção 8); distribuição das 12 fases resolvida em 15/12/2026 ("A escada do Bosque"). 11.
Multiplicadores de fraqueza/resistência/imunidade. 12. Valores de
atributos e ganhos por nível/ponto. 13. Recompensas de XP e ouro
(Pomodoro decidido em 11/12/2026; objetivos em 14/12/2026; batalhas
sem recompensa desde 15/12/2026; ouro do Pomodoro revisto em 15/12/2026;
todos os valores seguem provisórios). 14.
~~Sistema de objetivos permanentes~~ --- decidido em 14/12/2026 (seção 6). 15. Regras específicas dos efeitos de
status.

## 14. Instruções para o Claude

Atue como parceiro técnico e de game design.

### Forma de trabalho

1.  Trabalhe em etapas pequenas e sequenciais.
2.  Não despeje grandes listas de tarefas de uma só vez.
3.  Explique em linguagem acessível; o usuário está aprendendo
    desenvolvimento e configuração de ambiente.
4.  Para decisões em aberto, apresente opções, recomende uma e aguarde
    confirmação.
5.  Não trate propostas provisórias como definitivas.
6.  Não altere decisões escolhidas sem explicar o motivo e pedir
    autorização.
7.  Mantenha documentação atualizada conforme decisões forem
    confirmadas.
8.  Se encontrar contradições, mostre-as ao usuário em vez de escolher
    silenciosamente.
9.  Priorize um protótipo funcional e testável.
10. Não adicione funcionalidades fora do escopo sem explicar custo e
    benefício.

### Regras técnicas

1.  Separe lógica, interface e animações.
2.  Crie testes automatizados para fórmulas, combate, progressão e
    salvamento.
3.  Evite acoplamento que dificulte adicionar conteúdo.
4.  Centralize parâmetros e fórmulas de balanceamento.
5.  Não espalhe números de balanceamento pelo código.
6.  Use Git desde o início e explique comandos antes de solicitá-los.
7.  Faça alterações pequenas, verificáveis e com checkpoints.
8.  Revise arquivos existentes antes de sobrescrever.
9.  Ao concluir cada etapa, informe o que foi feito, como testar e o
    próximo passo.
10. Nunca afirme que executou ou testou algo que não executou.

### Primeira ação

Verifique o estado do projeto web (rodar `npm test` e `npm run dev`) e
siga o próximo passo do protótipo 0.1.

## 15. Princípio de produto

A produtividade alimenta uma jornada de RPG coerente, e o RPG oferece
motivação e feedback visual para a vida real. A campanha oferece uma
jornada com começo, meio e fim; os objetivos pessoais dão continuidade
ao aplicativo depois dela. O sistema deve respeitar o esforço do
jogador, evitar recompensas exploráveis e permitir que cada pessoa
construa sua própria evolução.
