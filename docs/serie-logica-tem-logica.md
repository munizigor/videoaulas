# Série Lógica Tem Lógica: proposta para o grill

**Atualização de 09/12/2026.** O formato da série mudou, e a fonte dele passou a ser o repositório `aula-muniz`: a ficha do perfil em `docs/redes/logicatemlogica.md` e as regras da série em `redes/ponta-a-ponta.md`. A série das questões de outras matérias se chama agora Lógica de Ponta a Ponta. O reel tem uns 25 segundos, com a voz do Igor sobre um lugar filmado, sem o rosto dele; o pavio de 20 segundos acende no gancho ("Vou responder essa questão em 20 segundos usando a lógica. Valendo!"), e o estouro abre o gabarito no próprio vídeo. A promessa é a lógica ajudando a responder, e não respondendo sozinha. Seguindo a regra de distribuição por formato do plugin `redes`, o número do reel passou a ser a retenção e os envios por DM, e não os comentários. A frase da semana virou a linha "Lógica no dia a dia", e as regras dela, nesta página, continuam valendo. O que está abaixo fica como histórico das decisões de 03 e 04/12. O quadro precisa de dois ajustes para o formato novo: narrar ao vivo por cima de um vídeo de fundo (#79) e juntar uma voz gravada à parte (#80).

Este documento é a proposta da série de stories e reels do perfil de professor do Igor. Ele serve de base para o grill; o que já foi decidido está na seção própria. O que sobreviver ao grill vira cartão pela `/demanda` e entra em "Decisões tomadas" no `docs/negocio.md`.

## A ideia

A série resolve questões de concurso usando lógica. Ela não é aula de raciocínio lógico nem de constitucional. Ela mostra um jeito de ler a questão que serve em qualquer matéria, e o fio da meada são as palavras que decidem o item: "todo", "qualquer", "nenhum", "algum", "somente", "apenas", "salvo", "exceto", "nem sempre". A banca usa essas palavras em constitucional e em penal do mesmo jeito que em raciocínio lógico, e o aluno quase nunca percebe.

O público tem duas partes. Quem ainda não conhece o perfil chega pelo reel, que o Instagram mostra para fora dos seguidores. Quem já segue vê os stories, e é ali que o curioso vira aluno. O perfil tem o link da Didatum na bio, e é para lá que a série leva, sem pedir a compra em cada vídeo.

## O ritmo

São três questões por semana, e cada questão vira um reel completo. O reel é o formato que o Instagram mostra a quem ainda não segue o perfil, e o story fica com quem já segue (decisão de 03/12/2026, abaixo).

- **Segunda, quarta e sexta, de manhã:** o story da pergunta, só para os seguidores. É um trecho curto da mesma gravação, que para antes de a dinamite acender, com a figurinha de enquete Certo ou Errado.
- **No mesmo dia, à noite:** o reel da questão. A pergunta aparece no quadro, o pavio queima por 8 segundos enquanto o professor pede "responda antes de explodir", e o estouro mostra a resposta. Depois vêm a palavra que decide, a lógica por trás e a pergunta que puxa a próxima questão. O reel é compartilhado no story com a porcentagem da enquete ("X% de vocês erraram, veja por quê").
- **Fim de semana:** a frase da semana, nas semanas ímpares (abaixo).
- **Gravação:** as três questões da semana gravadas de uma vez, num dia fixo. Cada questão é uma aula do quadro com três cenas, e a gravação inteira vira o reel. O reel deve ficar entre 30 e 60 segundos.

A resposta por mensagem fica, no começo, com leitura e resposta à mão. Com 40 seguidores, a conversa pessoal vale mais que a automática. O ManyChat (gatilho de resposta ao story) entra quando ler tudo à mão começar a pesar.

## O que já está decidido (03/12/2026)

**O visual do vídeo.** O vídeo usa o modo câmera em tela cheia, com o quadro num cartão. A aula é escrita para o cartão, com no máximo três ou quatro passos por cena, e a explicação vai na fala. As aulas da semana 1 já seguem esse formato: a pergunta, a palavra que decide e a resposta, em três cenas.

**A contagem.** A contagem é a dinamite encostada no quadro: o pavio corre pela base do cartão, sai pela moldura e chega a uma dinamite em pé do lado de fora, no canto de baixo. No estouro, pó de giz, a tela treme e a resposta aparece. Referência: `prototipos/dinamite.html`, a primeira tela. A ideia inicial era usar a dinamite só em alguns momentos; com o reel por questão, ela passou a ser a assinatura da série e aparece em toda questão (03/12/2026). No quadro, é o passo `dinamite` da aula (#45), com `texto` (a resposta), `cor` e `segundos`: com a câmera em tela cheia, a dinamite fica do lado de fora do cartão e o estouro revela a resposta; nos outros modos, vira uma pausa com contagem.

**A frase da semana.** É o segundo formato da série, e alterna com a questão no reel. Uma frase de alguém conhecido, que fere a lógica, vai no quadro com a fonte. Embaixo vem um fato que a contradiz, e o fecho é "não sou eu, é a lógica". O formato não precisa de questão de prova. As regras são estas:

- o contraexemplo contradiz a frase de forma limpa (para derrubar "todo mundo está frustrado", alguém claramente não frustrado, e não "mais ou menos satisfeito");
- o que cai é a frase do jeito que foi dita, e não a tese da pessoa: o vídeo diz o que ela provavelmente quis dizer (por exemplo, "a maioria está frustrada") e que essa outra frase um contraexemplo não derruba;
- a frase é citada exatamente, com a fonte e a data, e escrita no quadro, sem recortar o vídeo ou a arte de outra pessoa;
- figuras públicas e políticas entram dos dois lados, sempre que alguém ferir a lógica, e nunca de um lado só.

## Um reel por questão (03/12/2026)

A primeira versão da série punha a questão em dois stories, a pergunta de manhã e a resposta à noite. O story só chega a quem já segue, e o perfil tem poucos seguidores, então a série trocou o canal: cada questão vira um reel completo. A ideia de dois reels, um só com a pergunta de manhã e outro com a resposta à noite, foi descartada. Quem não segue o perfil vê um reel só e não volta à noite para o desfecho; quem segue veria dois vídeos quase iguais no perfil; e uma pergunta sem resposta quase ninguém salva nem compartilha. Por isso:

- o suspense fica dentro do próprio reel, com a dinamite no meio como contagem regressiva de 8 segundos;
- o story da manhã continua, só com a pergunta e a enquete, para quem já segue;
- a referência da questão (banca, órgão e ano) vai no título da cena, em azul (`cor_titulo`), e o enunciado termina com interrogação;
- o quadro usa a letra Lexend, e a pergunta cresce até encher o cartão, parando acima do pavio (#48).

Fica em aberto o reel de fim de semana nas semanas pares. Com um reel por questão, a questão de reel do fim de semana perdeu o motivo; a semana 2 pode ter só a frase, ou uma quarta questão.

## Resposta nos comentários (04/12/2026)

O segundo modelo de reel vem do vídeo do professor Rodrigo: a questão no quadro, a dinamite e, no estouro, o quadro diz "Resposta nos comentários 👇" em vez do gabarito. O gabarito vai no comentário fixado, e a pergunta puxa o comentário de quem quer conferir. No quadro, é o mesmo passo `dinamite`, com esse `texto` e a cor `coral`. O estouro toma o vídeo inteiro: uma bola de fogo sai da dinamite, esconde a tela, vira fumaça e se abre sobre a resposta (three.js, #83; até 25/12/2026 eram pó de giz e lascas de papel). Quando a fumaça abre, o cartão mostra só essa frase com a mãozinha: o título da questão sai junto com o enunciado.

Esse modelo é só de Reels. Cada questão é publicada como reel, com a legenda pedindo C ou E nos comentários e o gabarito no comentário fixado, e depois o reel é compartilhado no Story. Não há story separado com a pergunta.

O texto do quadro leva só a banca, o órgão e o ano no título e o enunciado embaixo, sem "Questão 1 de 6". O cabeçalho com a disciplina e a página ("Lógica Tem Lógica · 1/6") fica desligado por padrão; quem quiser marca a opção no balão Aula. O quadro do cartão ficou maior (1000 por 640, em vez de 1200 por 675), para o enunciado ficar legível no celular.

Para gravar uma questão nesse modelo, basta o balão Aula: o título, a questão e o modelo "Contagem e resposta nos comentários" (#52). As seis questões de Certo ou Errado das semanas 1 e 2 estão nesse modelo em `docs/serie-logica-tem-logica/seis-questoes.json`, uma cena por questão, no quadro-branco, e em texto simples em `docs/serie-logica-tem-logica/seis-questoes.md`, com o título, a questão e o comentário fixado de cada uma. Cada cena traz o campo `gabarito`, que o quadro ignora, com o texto do comentário fixado. Cada cena vira um reel: gravar do começo da cena até o fim do estouro.

## Os três estilos do cartão (04/12/2026)

O Navegador ficou com as três direções do protótipo `prototipos/visual.html`. A folha de prova fala com quem já fez prova e traz o cronômetro de fiscal. O quadro de giz é a identidade atual da série, com o TNT. A placa de alerta é a que mais chama no feed e pede enunciados curtos. O professor escolhe o estilo a cada reel, e a planilha da série anota o estilo de cada um para comparar comentários e alcance (#62).

## O grill de 04/12/2026

O Navegador pediu uma revisão do quadro com um objetivo: engajar no Instagram, despertando a curiosidade do público geral e, dentro dele, captando compradores para os projetos. Estas são as decisões.

**O que se mede.** O número principal é o de comentários por reel, e o segundo é o alcance de quem não segue. A medição dura quatro semanas a partir da primeira leva no ar, olhada a cada domingo. Os valores são proposta do Piloto, sem histórico que os sustente: a mediana de comentários dos modelos novos em pelo menos o dobro da mediana da semana 1; pelo menos metade do alcance de cada reel vindo de não seguidores; e pelo menos cinco links enviados por mensagem por semana. O tipo que ficar abaixo da mediana depois de três publicações sai da grade.

**A resposta.** Depende do tipo. Os formatos de pergunta rápida deixam a resposta no comentário fixado. Um formato por semana revela e explica no vídeo, porque é o que a pessoa salva.

**O caminho até a compra.** Cada perfil vende um projeto só; o @logicatemlogica leva à aula aberta da Didatum. Quem comenta a resposta recebe à mão, por mensagem, o gabarito comentado e o link. O cartão não leva assinatura nem convite de compra; a assinatura de rodapé foi adiada.

**Para quem é o modelo.** Para o Navegador e o professor Rodrigo, por enquanto. Nada da marca aparece por padrão. Quando houver visual novo, o molde é o mesmo para os dois, com a cor de destaque de cada um.

**Como o professor insere a questão.** O professor Rodrigo teve grande dificuldade em importar o JSON. A tela de inserir passa a ter dois campos com nome, "Título (banca, órgão, ano)" e "Questão", e a escolha do modelo: "Só o texto" ou "Contagem e resposta nos comentários". É uma questão por vez, porque cada questão é um reel. O JSON continua existindo, como bastidor. Cada tipo novo de publicação entra como opção nessa escolha, alimentado por texto simples; o tipo que não der para escrever em texto corrido não entra. O lote da semana passa a ser entregue em texto pronto para copiar, na página de cada publicação no calendário do Notion, com o ok do Navegador a cada lote.

**O visual.** O cartão do perfil que serviu de exemplo (cartão branco, rótulo, enunciado em negrito, alternativas com letra) é só referência: o visual será próprio. O Piloto monta três direções em `prototipos/`, com a mesma questão e o mesmo vídeo de fundo, e o Navegador escolhe vendo: folha de prova com marca-texto, quadro de giz com mais contraste e placa de alerta.

**A contagem.** O TNT e o cronômetro de fiscal de prova ficam os dois, modelados no three.js para saírem mais bem desenhados. O TNT é a assinatura do Certo ou Errado. O cronômetro vai nos tipos com cara de prova (alternativas, relâmpago e "só X% acertam"). O three.js fica guardado no aparelho depois da primeira abertura, pelo `sw.js`, e o desenho 2D é a reserva. Em 25/12/2026 o Navegador trocou o TNT do three.js por uma imagem com cara de foto, feita no Blender (`arte/dinamite.py`), com o pavio em corda; o cronômetro continua no three.js. O efeito 3D roda só nos segundos da contagem e do desfecho, e o texto do cartão continua no canvas 2D. O Navegador grava num Samsung S23 Ultra e o professor Rodrigo num iPhone recente; não haverá teste de WebKit na bateria, por decisão do Navegador.

**Os tipos de publicação.** Além do Certo ou Errado com o TNT, ficam sete candidatos e um formato sem contagem:

1. Alternativas com eliminação: a contagem derruba duas erradas, e a pessoa comenta a letra.
2. Ache a palavra trocada: um artigo de lei com uma palavra errada, e um holofote varre o texto.
3. Certo ou errado relâmpago: três afirmações em 20 segundos, e a pessoa comenta a sequência.
4. Complete a lacuna: três peças disputam o encaixe.
5. "Só X% acertam": a porcentagem real de acerto do banco da Didatum, com a fonte anotada.
6. Cofre: a resposta fica trancada e só abre no comentário fixado.
7. Duelo de frases: duas afirmações lado a lado, só uma certa.
8. Quadro de referência, sem contagem: o quadro mostra um texto ou uma imagem (o print de uma notícia, por exemplo) e o professor comenta, em cima ou embaixo. Pede um passo `imagem` e um tamanho "metade" para o cartão. Trecho de vídeo de terceiros fica de fora.

A proporção é de duas publicações de prova para uma de lógica do dia a dia por semana.

**Vídeo já gravado.** O professor escolhe um vídeo do aparelho, e ele toca no lugar da câmera. O quadro grava por cima, pelo caminho de gravação que já existe, e os passos avançam no toque, enquanto o vídeo roda.

**O lemo-opuscar.** O repositório `lemomo-ai/lemo-opuscar` monta filmes prontos fora do tempo real e não é uma biblioteca de navegador; os estilos dele têm licença que proíbe uso comercial. Fica só como inspiração de estilo.

**As levas.** (1) Texto direto com modelo. (2) Visual novo e vídeo já gravado como fundo, com o TNT e o cronômetro em three.js. (3) Tipos novos, um por vez, começando pelas alternativas com eliminação e pelo quadro de referência.

## O que saiu do grill (03/12/2026)

- **Enquete, e não quiz.** O story da manhã usa a figurinha de enquete (Certo ou Errado). Ela mostra só as porcentagens e guarda a resposta para a noite.
- **Gravação em lote no domingo.** O lote da semana chega até sexta para revisão. A porcentagem da enquete entra como texto no editor do Instagram na hora de compartilhar o reel no story.
- **Concursos variados**, com pelo menos uma questão da PMDF ou de concurso policial por semana.
- **Um pedido por story.** De manhã, votar na enquete; à noite, a pergunta que puxa a próxima questão. Na sexta, um story a mais com o link da aula aberta da Didatum, "Raciocínio Lógico serve pra quê?" (`didatum.com/aberta/raciocinio-logico/`).
- **O lote é preparado à mão por quatro semanas**, a partir do banco, com a revisão do Navegador. A exportação da plataforma para o quadro só vem se a série pegar.
- **A frase da semana:** os dois trazem candidatas, e o Navegador escolhe. A conferência de lógica (contraexemplo limpo e citação verificável) tira a candidata que não passar. Duas ou três candidatas vêm com o lote, e uma frase mais quente pode tomar o lugar no mesmo dia, com o texto colado no quadro.
- **A primeira frase estreia na semana 1:** a da Mariana Salomão Carrara, em `docs/serie-logica-tem-logica/frase-1-todo-mundo-na-justica.json`. O contraexemplo achado ("sou feliz fazendo o que estou fazendo", do desembargador Laudivon Nogueira, então presidente do TJAC, em notícia do TJAC de 18/03/2025) não nega exatamente "frustrado", e o vídeo faz disso a aula: o contraexemplo precisa negar exatamente a frase. O Censo do Poder Judiciário 2023, do CNJ, entra como contexto (69,1% dos magistrados se dizem felizes na carreira, e 79,7% discordam que a carga de trabalho é adequada). O relatório tem uma versão revisada de 31/01/2024 que não foi conferida; vale abrir antes de gravar.
- **Os números vêm da planilha de métricas** que a API do Instagram já alimenta (aba `ig_conta_diaria`, onde o @logicatemlogica aparece desde 02/12/2026). Até 03/12, a aba `ig_midia` não tinha os stories nem as publicações do @logicatemlogica, e os stories só ficam na API por 24 horas. O resultado da enquete não sai pela API e vem do Navegador.

## As doze primeiras questões

A busca saiu das aulas de constitucional da Aprobatum (2.714 questões, com gabarito e comentário) e do banco de questões de prova da Didatum (6.780 questões, 1.860 com gabarito oficial). A busca acha candidatas, e a escolha final é do Igor. Estas doze foram escolhidas à mão e cobrem quatro semanas.

| Semana | Questão | A palavra | Gabarito | A lógica em uma frase |
|---|---|---|---|---|
| 1 | CEBRASPE, MPOG 2015: o presidente pode se ausentar do país "por qualquer tempo" sem licença | qualquer | Errado | Um "todo" cai com um caso só: mais de 15 dias exige licença (art. 83). |
| 1 | CEBRASPE, TCE-RN 2026: "qualquer cidadão" propõe ação popular, pagando custas só se houver má-fé | qualquer | Certo | Palavra absoluta não é sinônimo de errado; sem contraexemplo, o "todo" fica de pé. |
| 1 | VUNESP, São José dos Campos 2017: o veto "nem sempre" precisa ser motivado | nem sempre | Errado | "Nem sempre" quer dizer "algum não", e não há veto sem motivo (art. 66, § 1º). |
| 2, reel | AOCP, CBM-PA 2022: qual alternativa é a única logicamente coerente ("A resposta certa não é A", "A resposta certa não é E"...) | não | D | Testar cada resposta possível e ver qual não se contradiz. |
| 2 | CEBRASPE, SEBRAE 2024: o presidente pede urgência em projeto "iniciado em qualquer das casas" | qualquer | Errado | A urgência é só nos projetos de iniciativa dele (art. 64, § 1º). |
| 2 | CEBRASPE, SERES-PE 2022: o veto parcial "somente" abrange texto integral de artigo, parágrafo, inciso ou alínea | somente | Certo | O "somente" aqui é o da Constituição (art. 66, § 2º). |
| 2 | FCC, SEAD-PI 2024: a integração "apenas econômica, política e social" da América Latina | apenas | Errado | O "apenas" fecha uma lista que tem mais um item, o cultural (art. 4º). |
| 4, reel | IBFC, PM-RN 2023: quantas proposições simples há em uma frase com "se, e somente se" e "ou não" | se e somente se | 4 | Conectivos não contam, e "não foi à festividade" conta como uma: é "foi à festividade" negada. |
| 3 | CEBRASPE, FINEP 2024: ação popular por qualquer cidadão, "excetuada a defesa do meio ambiente" | excetuada | Errado | A exceção foi inventada: o meio ambiente está no art. 5º, LXXIII. |
| 3 | IDECAN, PM-CE 2023: concurso de pessoas, itens com "salvo quando elementares" e "salvo disposição expressa" | salvo | I, II e III | O "salvo" não deixa o item errado; ele é a exceção que a lei prevê (arts. 29 a 31 do CP). |
| 3 | AOCP, PMDF 2023: a alternativa que tem "somente penas principais" do Código Penal Militar | somente | A | Um item só já tira a alternativa: a perda da função pública é pena acessória. |
| reserva | IBFC, PM-RN 2023: 38 gostam de flexão, 53 de abdominal, 27 das duas; quantos gostam de "somente uma" | somente | 37 | "Somente uma" tira a interseção duas vezes: 38 + 53 menos 2 vezes 27. |

A semana 4 sai do grill e do que a figurinha mostrar nas três primeiras: a questão em que mais gente errou ganha uma prima no mesmo tema.

O reel alterna os formatos a partir da frase: nas semanas ímpares vai a frase da semana (a da Mariana na semana 1) e nas pares, a questão. Por isso a questão de reel da AOCP passou para a semana 2, a das proposições simples para a semana 4, e a do "somente uma" ficou de reserva, para a semana em que a questão mais errada não render um reel.

As três questões da semana 1 já estão no formato do quadro, em `docs/serie-logica-tem-logica/`, uma aula por dia, escritas para o cartão. Cada aula é um reel com três cenas: `pergunta` (a referência no título, a questão e a dinamite de 8 segundos, com o gabarito no estouro), `palavra` (a palavra que decide) e `resposta` (a lógica em uma frase e a pergunta que puxa a próxima). O story da manhã é o começo da cena `pergunta`, até antes de a dinamite acender. As resoluções foram escritas no olhar da lógica, e não copiadas do comentário da aula. Elas foram abertas no quadro, no 9:16 com a câmera em tela cheia, e cabem no cartão.

## O que falta no quadro de aulas

Talvez nada. No modo câmera em tela cheia, com o cartão no meio, a parte de baixo fica livre para a figurinha de enquete do story, e no reel o cartão fica fora da base que a legenda cobre. A primeira gravação vai dizer se isso basta.

## Como gravar e publicar

O lote da semana chega até sexta, com as três aulas, o reel e duas ou três candidatas a frase. O Navegador revisa e escolhe a frase.

**No domingo, a gravação.** Para cada aula:

1. Abrir o quadro no celular e carregar a aula: Aula, Avançado, colar o JSON e aplicar.
2. Escolher o 9:16, ligar a câmera (W) e a câmera em tela cheia (D), e ajustar a altura do cartão pela alça.
3. Ligar o roteiro (O), se quiser a fala junto da lente; ele não entra no vídeo.
4. Gravar o story da manhã: G, avançar até a pergunta e lê-la, G antes de avançar para a dinamite. A base da tela fica livre para a enquete.
5. Voltar ao começo da aula e gravar o reel: G, a pergunta, a dinamite (avançar, pedir "responda antes de explodir" e esperar o estouro), depois `palavra` e `resposta`, G. O reel deve ficar entre 30 e 60 segundos.
6. Salvar os vídeos no aparelho, ou mandar pelo botão Compartilhar vídeo.

Nas semanas ímpares, gravar a frase da semana do mesmo jeito.

**Nos dias de postar** (segunda, quarta e sexta):

1. De manhã, o story da pergunta, com a figurinha de enquete Certo ou Errado na área livre embaixo do cartão.
2. À noite, postar o reel da questão, com a legenda pedindo C ou E nos comentários. Depois, compartilhar o reel no story, com a porcentagem da enquete escrita como texto.
3. Responder à mão os comentários e quem mandar o raciocínio por mensagem.
4. Na sexta, um story a mais com a figurinha de link para a aula aberta.
5. No fim de semana das semanas ímpares, o reel da frase.

**No domingo, a conferência**, nas abas da planilha de métricas e no que foi anotado: o alcance de não seguidores, a retenção e os comentários de cada reel; o alcance e as respostas de cada story; os seguidores novos e os cliques no link da bio na semana; o resultado de cada enquete; e o tempo da gravação.

## Como saberemos que funciona

Com 40 seguidores não há linha de base para comparar, então a medida é de hábito e de resposta, olhada a cada domingo durante quatro semanas:

- quantas pessoas responderam à figurinha em cada pergunta e quantas comentaram C ou E em cada reel;
- quantas pessoas de fora dos seguidores cada reel alcançou;
- quantas mensagens chegaram com o raciocínio;
- quantos seguidores novos vieram na semana do reel;
- quantos cliques o link da bio recebeu;
- se as três questões e o reel saíram toda semana, e quanto tempo levou o dia de gravação.

A última linha serve às hipóteses H1 e H2 do `docs/negocio.md`: o vídeo sai só do quadro e em menos tempo que no fluxo antigo.

## Perguntas para o grill

Todas respondidas em 03/12/2026, na seção "O que saiu do grill".
