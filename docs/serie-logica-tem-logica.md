# Série Lógica Tem Lógica: proposta para o grill

Este documento é a proposta da série de stories e reels do perfil de professor do Igor. Ele serve de base para o grill; o que já foi decidido está na seção própria. O que sobreviver ao grill vira cartão pela `/demanda` e entra em "Decisões tomadas" no `docs/negocio.md`.

## A ideia

A série resolve questões de concurso usando lógica. Ela não é aula de raciocínio lógico nem de constitucional. Ela mostra um jeito de ler a questão que serve em qualquer matéria, e o fio da meada são as palavras que decidem o item: "todo", "qualquer", "nenhum", "algum", "somente", "apenas", "salvo", "exceto", "nem sempre". A banca usa essas palavras em constitucional e em penal do mesmo jeito que em raciocínio lógico, e o aluno quase nunca percebe.

O público tem duas partes. Quem ainda não conhece o perfil chega pelo reel, que o Instagram mostra para fora dos seguidores. Quem já segue vê os stories, e é ali que o curioso vira aluno. O perfil tem o link da Didatum na bio, e é para lá que a série leva, sem pedir a compra em cada vídeo.

## O ritmo

São três questões por semana em stories e um reel por semana. Cada questão vira dois stories.

- **Segunda, quarta e sexta, de manhã:** o story da pergunta. A questão no quadro, com a figurinha de quiz do Instagram (Certo ou Errado, ou as alternativas) e um convite para quem quiser explicar o raciocínio por mensagem.
- **No mesmo dia, à noite:** o story da resposta. Quantos acertaram na figurinha, a palavra que decidia e a lógica por trás, e no fim uma pergunta que puxa a próxima questão.
- **Fim de semana:** o reel, alternando entre os dois formatos (abaixo). Numa semana, a questão em que mais gente errou, ou uma de lógica pura que funcione sem contexto, resolvida em 30 a 45 segundos, com o enunciado na tela desde o primeiro segundo e sem vinheta. Na outra, a frase da semana.
- **Gravação:** as três questões da semana gravadas de uma vez, num dia fixo. Cada questão é uma aula do quadro com duas cenas, a pergunta e a resposta, e cada cena vira um story. O Instagram corta o story em trechos de 60 segundos, então cada cena deve caber nisso.

A resposta por mensagem fica, no começo, com leitura e resposta à mão. Com 40 seguidores, a conversa pessoal vale mais que a automática. O ManyChat (gatilho de resposta ao story) entra quando ler tudo à mão começar a pesar.

## O que já está decidido (03/12/2026)

**O visual do story.** O story usa o modo câmera em tela cheia, com o quadro num cartão. A aula é escrita para o cartão, com no máximo três ou quatro passos por cena, e a explicação vai na fala. As aulas da semana 1 já seguem esse formato: a pergunta, a palavra que decide e a resposta, em três cenas.

**A contagem.** A contagem é a dinamite encostada no quadro: o pavio corre pela base do cartão, sai pela moldura e chega a uma dinamite em pé do lado de fora, no canto de baixo. No estouro, pó de giz, a tela treme e a resposta aparece. O pavio queima em cerca de 5 segundos, e a figurinha de quiz fica à esquerda. Referência: `prototipos/dinamite.html`, a primeira tela. A dinamite deve aparecer em momentos da série, e não em todo vídeo, para o impacto não se gastar. No quadro, é o passo `dinamite` da aula (#45), com `texto` (a resposta), `cor` e `segundos`: com a câmera em tela cheia, a dinamite fica do lado de fora do cartão e o estouro revela a resposta; nos outros modos, vira uma pausa com contagem.

**A frase da semana.** É o segundo formato da série, e alterna com a questão no reel. Uma frase de alguém conhecido, que fere a lógica, vai no quadro com a fonte. Embaixo vem um fato que a contradiz, e o fecho é "não sou eu, é a lógica". O formato não precisa de questão de prova. As regras são estas:

- o contraexemplo contradiz a frase de forma limpa (para derrubar "todo mundo está frustrado", alguém claramente não frustrado, e não "mais ou menos satisfeito");
- o que cai é a frase do jeito que foi dita, e não a tese da pessoa: o vídeo diz o que ela provavelmente quis dizer (por exemplo, "a maioria está frustrada") e que essa outra frase um contraexemplo não derruba;
- a frase é citada exatamente, com a fonte e a data, e escrita no quadro, sem recortar o vídeo ou a arte de outra pessoa;
- figuras públicas e políticas entram dos dois lados, sempre que alguém ferir a lógica, e nunca de um lado só.

## O que saiu do grill (03/12/2026)

- **Enquete, e não quiz.** O story da manhã usa a figurinha de enquete (Certo ou Errado). Ela mostra só as porcentagens e guarda a resposta para a noite.
- **A dinamite fica no story da noite e no reel.** O story da noite abre com a questão e o pavio queimando, e a explosão revela o gabarito. A explicação vem depois.
- **Gravação em lote no domingo.** O lote da semana chega até sexta para revisão. A porcentagem da enquete entra como texto no editor do Instagram na hora de postar o story da noite.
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

As três questões da semana 1 já estão no formato do quadro, em `docs/serie-logica-tem-logica/`, uma aula por dia, escritas para o cartão. A cena `pergunta` é o story da manhã. O story da noite são as outras três: `estouro` (a questão de novo, com o pavio, e o gabarito no estouro), `palavra` (a palavra que decide) e `resposta` (a lógica em uma frase e a pergunta que puxa a próxima). As resoluções foram escritas no olhar da lógica, e não copiadas do comentário da aula. Elas foram abertas no quadro, no 9:16 com a câmera em tela cheia, e cabem no cartão.

## O que falta no quadro de aulas

Talvez nada. O story da pergunta precisa de um espaço vazio para a figurinha de quiz, e o quadro já deixa a pausa interativa e a área livre no pé da tela. A figurinha pode ir por cima da pausa, que serve só para quem assiste sem a figurinha. No modo câmera em tela cheia, com o cartão no alto, a parte de baixo fica livre para ela. A primeira gravação vai dizer se isso basta. Se a figurinha cobrir texto, o cartão é uma "zona da figurinha" no 9:16.

O aviso de que a pausa interativa fica na faixa coberta vale para o reel, onde a legenda e os comentários cobrem a base. No story, a base é livre.

## Como gravar e publicar

O lote da semana chega até sexta, com as três aulas, o reel e duas ou três candidatas a frase. O Navegador revisa e escolhe a frase.

**No domingo, a gravação.** Para cada aula:

1. Abrir o quadro no celular e carregar a aula: Aula, Avançado, colar o JSON e aplicar.
2. Escolher o 9:16, ligar a câmera (W) e a câmera em tela cheia (D), e ajustar a altura do cartão pela alça.
3. Ligar o roteiro (O), se quiser a fala junto da lente; ele não entra no vídeo.
4. Gravar o story da manhã: G, a cena `pergunta` passo a passo, G. A base da tela fica livre para a enquete.
5. Gravar o story da noite: G, a cena `estouro` (avançar até acender o pavio e esperar o estouro), depois `palavra` e `resposta`, G. Cada vídeo cabe em 60 segundos, onde o Instagram corta; se passar, gravar `estouro` sozinho e `palavra` com `resposta` em outro.
6. Salvar os vídeos no aparelho, ou mandar pelo botão Compartilhar vídeo.

Depois, gravar o reel da semana do mesmo jeito.

**Nos dias de postar** (segunda, quarta e sexta):

1. De manhã, o story da pergunta, com a figurinha de enquete Certo ou Errado na área livre embaixo do cartão.
2. À noite, ver a porcentagem da enquete, escrevê-la como texto na edição do Instagram e postar o story da noite.
3. Responder à mão quem mandar o raciocínio por mensagem.
4. Na sexta, um story a mais com a figurinha de link para a aula aberta.
5. No fim de semana, o reel.

**No domingo, a conferência**, nas abas da planilha de métricas e no que foi anotado: o alcance, os toques para sair e as respostas de cada story; os seguidores novos e os cliques no link da bio na semana; o resultado de cada enquete; e o tempo da gravação.

## Como saberemos que funciona

Com 40 seguidores não há linha de base para comparar, então a medida é de hábito e de resposta, olhada a cada domingo durante quatro semanas:

- quantas pessoas responderam à figurinha em cada pergunta;
- quantas mensagens chegaram com o raciocínio;
- quantos seguidores novos vieram na semana do reel;
- quantos cliques o link da bio recebeu;
- se as três questões e o reel saíram toda semana, e quanto tempo levou o dia de gravação.

A última linha serve às hipóteses H1 e H2 do `docs/negocio.md`: o vídeo sai só do quadro e em menos tempo que no fluxo antigo.

## Perguntas para o grill

Todas respondidas em 03/12/2026, na seção "O que saiu do grill".
