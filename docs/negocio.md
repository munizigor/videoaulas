# Quadro de Aulas: negócio

Este documento guarda o porquê: o problema, a tese, as hipóteses, os resultados e as decisões. O que se faz fica no quadro do GitHub Projects, um cartão por tarefa ou decisão. Preenche-se no passo "Problema" do método (`.claude/metodo.md`) e se atualiza a cada descoberta, validação e decisão.

## O problema

Professores que publicam conteúdo curto nas redes sociais (Reels, Stories, TikTok) para atrair e engajar alunos não têm uma ferramenta feita para isso. Hoje o vídeo passa por várias ferramentas: o professor grava num lugar, leva para outro, como o CapCut, e lá monta a escrita na tela, os cortes e as legendas. O resultado é trabalhoso de produzir, cada vídeo sai de um jeito e a didática se perde, porque o editor de vídeo foi pensado para efeito, não para ensinar: não há passo a passo, lacuna, pausa para o aluno pensar nem um padrão visual de quadro.

A evidência por enquanto é a experiência do Navegador, que é professor e produz esse conteúdo (relato de 28/11/2026), e o que se vê no feed: vídeos de professores de concurso com a pessoa em primeiro plano e a questão num cartão, montados em editor. Na produção do próprio quadro apareceram dois obstáculos concretos de "vídeo postável": o arquivo que saía cortado em 3 ou 4 segundos na galeria e no Instagram (resolvido no PR #8) e a falta do formato com o professor em destaque, comum no feed (PR #9).

A causa provável é que as ferramentas de gravação e edição não entendem a estrutura de uma aula. O professor precisa transformar o conteúdo em vídeo à mão, a cada vez.

## Quem ganha

- **O professor** que publica conteúdo curto: grava a aula pronta para postar numa ferramenta só, sem editar depois, e com um padrão visual que se repete e vira marca. `[hipótese: falta escutar outros professores além do Navegador]`
- **O aluno** que assiste: recebe o conteúdo no formato de aula, com o passo a passo, a pausa para responder e o destaque do que importa, em vez de um vídeo editado para efeito. `[hipótese]`

## Resultados que importam

1. **Praticidade para o professor:** tempo do começo da gravação até a postagem de um vídeo curto. Linha de base: medir antes, com o fluxo atual (gravar e editar no CapCut). Meta: `[a definir com o Navegador]`.
2. **Engajamento do aluno:** alcance e interação (comentários, salvamentos, compartilhamentos) dos vídeos feitos no quadro, comparados com os do mesmo professor feitos no fluxo antigo. Linha de base: medir antes, nos últimos vídeos do Navegador. Meta: `[a definir com o Navegador]`.

## Tese e hipóteses

Tese: um quadro que entende a estrutura de uma aula e grava o vídeo pronto para a rede social faz o professor publicar com menos esforço e com mais didática, e isso aparece no engajamento.

- **H1.** O professor consegue gravar e postar um vídeo curto sem passar por editor de vídeo. Teste: o Navegador produz os próximos vídeos só no quadro e anota o que precisou fazer fora dele. Estado: aberta.
- **H2.** Produzir no quadro leva menos tempo do que no fluxo atual. Teste: cronometrar alguns vídeos nos dois fluxos. Estado: aberta.
- **H3.** Os vídeos feitos no quadro engajam pelo menos tanto quanto os editados. Teste: comparar as métricas do Instagram de vídeos parecidos nos dois fluxos. Estado: aberta.
- **H4.** Outros professores querem usar a ferramenta e conseguem sozinhos, incluindo escrever a aula em JSON. Teste: entregar o quadro a dois ou três professores e observar o primeiro vídeo de cada um. Estado: aberta.

## Restrições

- O app roda todo no navegador do professor, sem servidor; nada da aula sai do aparelho (revisável, se um dia houver conta e nuvem).
- Publicação estática no GitHub Pages (revisável).
- A gravação depende do `MediaRecorder` do navegador; o Chrome é a referência (fixa por ora).
- A criação da aula não pode depender de IA: ela ajuda, mas o professor precisa conseguir montar a aula do zero sem ela (fixa, decisão do Navegador).

## Decisões tomadas

- **30/12/2026.** As setas de voltar e avançar passam a ficar ao lado do quadro quando há espaço, ou abaixo dele, e só ficam na base quando não há (cartão 99). Vale em qualquer aparelho, e elas nunca cobrem o quadro.
- **30/12/2026.** O vídeo contínuo passa a valer também no 16:9 (cartão 97), com o cartão da questão à direita e o professor à esquerda. A aula sem formato continua abrindo no 9:16, e o professor troca no botão. Isto revê o limite ao 9:16 do cartão 90.
- **30/12/2026.** O roteiro passa a rolar sozinho, com velocidade, letra e altura ajustáveis, controle pela mão e sem ligação com o "Próximo passo" (cartão 95). Isto revê a decisão de 30/11/2026, que tinha deixado a rolagem de fora por não acompanhar o ritmo: no uso, passar a fala em trechos pelo mesmo botão do quadro atrapalhou mais, e agora dá para parar e arrastar o texto.
- **30/12/2026.** Nos temas claros, a figura feita com as cores do giz troca para as cores do tema, sem o professor refazer o arquivo (cartão 94). Um passo de tabela em texto ficou de fora por enquanto.
- **30/12/2026.** Resultado do estabilizador (cartão 91): confirmado. O Navegador gravou pelo celular, o rosto ficou no círculo durante toda a explicação e ele não notou engasgo.
- **30/12/2026.** No círculo, a câmera passa a acompanhar o rosto, já ligada e com a chave "Estabilizar" para desligar (cartão 91). No primeiro vídeo contínuo do Navegador, o rosto ficava embaixo na imagem, para a questão caber em cima, e o círculo mostrava só a testa. A decisão de 30/11/2026 de não seguir o rosto continua valendo na tela cheia e no retângulo.
- **30/12/2026.** O vídeo de resposta de uma questão passa a poder ser gravado sem parar, com a câmera em movimento e o gabarito no fim (cartão 90). A aula vem pelo JSON ou pelo .zip; montá-la pelos campos de título e texto fica para outro cartão. O código do desenho da passagem fica em arquivo próprio, `continuo.js`.
- **30/12/2026.** A ferramenta "Carimbo" passa a se chamar "Marcar" e a marca escolhida fica ativa até o professor voltar ao traço, para marcar uma tabela inteira em sequência (cartão 88). A câmera do canto ganha o formato em círculo, no canto inferior esquerdo, como nos stories que o Navegador já publica; o retângulo continua sendo o padrão (cartão 89).
- **30/12/2026.** O som do giz e do marcador passa a começar desligado, porque irrita quem grava. Ele tem chave própria no Mais, e o pavio, o estouro e o apagador continuam ligados por padrão (cartão 86).
- **25/12/2026.** Os Reels de questão do @logicatemlogica vão alternar entre o vídeo explicado e o modelo da dinamite, com a resposta nos comentários. Para isso, o quadro-branco ganhou um desenho mais limpo no cartão, e o estouro virou uma explosão que toma o vídeo inteiro, no lugar do pó de giz e das lascas de papel (#83).
- **25/12/2026.** O TNT da contagem passa a ser uma imagem realista, feita no Blender a partir de uma foto de referência do Navegador: bastões vermelhos foscos, duas fitas pretas e fios que se juntam no pavio. O pavio fica em corda clara, para a queima aparecer também no quadro-negro. O gerador está em `arte/dinamite.py`.
- **09/12/2026.** A série das questões de outras matérias passou a se chamar Lógica de Ponta a Ponta, com o formato definido no `aula-muniz` (`redes/ponta-a-ponta.md`): a voz do Navegador sobre um lugar filmado, sem o rosto dele, e a dinamite de 20 segundos que abre o gabarito no vídeo. O número do reel passou a ser a retenção e os envios por DM. O quadro precisa de #79 e #80 para gravar nesse formato.
- **04/12/2026.** O cartão do Reels fica com as três direções do protótipo `prototipos/visual.html` (folha de prova, quadro de giz e placa de alerta), e o professor escolhe a cada publicação. Elas entram como temas, ao lado do quadro-negro e do quadro-branco, e a contagem segue o tema: TNT, cronômetro de fiscal ou números (#53, implementação no #62).
- **04/12/2026.** Grill sobre o quadro como ferramenta de engajamento no Instagram (detalhe em `docs/serie-logica-tem-logica.md`, seção "O grill de 04/12/2026"). O número principal é o de comentários por reel, e o segundo é o alcance de quem não segue. O professor insere a questão por texto, em dois campos, e escolhe o modelo; o JSON vira bastidor. O visual do cartão será próprio, escolhido entre três protótipos. O three.js desenha os objetos da contagem e os desfechos, e o texto continua no canvas 2D. O trabalho sai em três levas: texto direto com modelo; visual novo e vídeo já gravado como fundo; tipos novos de publicação.
- **03/12/2026.** A série Lógica Tem Lógica, no perfil de professor do Navegador, é o primeiro uso do quadro em produção. O story usa a câmera em tela cheia com o quadro num cartão; a contagem é a dinamite encostada no quadro (`prototipos/dinamite.html`); e o reel alterna entre a questão resolvida e a frase da semana, com figuras públicas dos dois lados. As regras e o que falta decidir estão em `docs/serie-logica-tem-logica.md`.
- **28/11/2026.** A IA é ajuda, não dependência: todo caminho de criar e ajustar a aula precisa funcionar também sem IA (descoberta da autoria, `docs/descoberta-autoria.md`).
- **28/11/2026.** O Navegador aprovou o problema, a tese, os dois resultados e as hipóteses H1 a H4. As metas dos resultados ficam para depois da medição da linha de base.
- **28/11/2026.** O projeto adota o método do `my_claude`, pelo modelo de software (PR #10).
- **28/11/2026.** No 9:16 há dois modos de câmera: no canto do quadro, ou em tela cheia com o quadro num cartão (PR #9).
- **28/11/2026.** A gravação remonta o MP4 fragmentado do navegador como MP4 comum antes de salvar, com conversor próprio, sem biblioteca externa (PR #8).
