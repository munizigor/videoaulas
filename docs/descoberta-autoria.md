# Descoberta: como o professor cria a aula

Descoberta da H4 do documento de negócio: outros professores querem usar o quadro e conseguem sozinhos, incluindo criar a aula. Hoje a aula é um arquivo JSON com `meta` e `cenas`, e cada cena tem passos de seis tipos (`item`, `destaque`, `linha`, `card`, `pausa_interativa` e o `resumo` gerado), com cores por nome e lacunas marcadas com `{{ }}`. O app só lê esse arquivo; não há como montar a aula dentro dele.

Estado: **Etapa 4, Prototipar**, aberta em 28/11/2026. Etapas 1 a 3 concluídas no mesmo dia.

## Etapa 1: Empatizar

### O que queremos entender

Como o professor sai de "tenho um assunto" para "tenho o vídeo curto postado", hoje, sem o quadro: de onde vem o conteúdo, quanto ele já está escrito antes de gravar, quem escreve, em que ferramenta, quanto tempo leva e onde trava. A pergunta de fundo não é "o professor sabe escrever JSON" (quase certo que não), e sim em que forma o conteúdo dele já existe e qual é o menor caminho dessa forma até o quadro.

### Quem ouvir

Três a cinco professores que publicam ou querem publicar vídeo curto (Reels, Stories, TikTok), de preferência com perfis diferentes:

- um que já publica com frequência e edita no CapCut ou parecido;
- um que quer publicar mas ainda não publica, ou publica pouco;
- um que usa IA (ChatGPT, Claude) para preparar material, e um que não usa.

O próprio Navegador conta como o primeiro entrevistado, mas não como o único: ele escreve o JSON com facilidade e não representa o professor médio.

### Roteiro (30 minutos, de preferência vendo a tela da pessoa)

1. Me conta como foi o último vídeo curto que você postou, do momento em que decidiu o assunto até a postagem.
2. Antes de gravar, o que você já tinha escrito? Me mostra, se tiver (slide, PDF, caderno, roteiro, nada).
3. Onde você prepara o material das suas aulas hoje, e quanto dele você reaproveita nos vídeos curtos?
4. Qual foi a parte mais chata ou demorada desse último vídeo? E a que você mais gosta de fazer?
5. Quando um vídeo seu dá certo, o que ele tem? E quando não dá, o que faltou?
6. Você já usou alguma ferramenta de IA para preparar aula ou vídeo? Como foi?
7. Se alguém montasse o vídeo para você, o que você faria questão de decidir sozinho?

Ao fim, se der: mostrar o quadro com a aula modelo gravando um vídeo (sem explicar como a aula é feita) e anotar a primeira reação e a primeira pergunta.

### O que registrar

Para cada pessoa: perfil (disciplina, onde publica, frequência), as ferramentas e os passos do último vídeo na ordem, o tempo que a pessoa diz levar, as citações literais sobre dor e sobre ganho, e o material que já existia antes de gravar (com foto ou print, se ela deixar). Bruto serve; separamos fato de interpretação na consolidação.

### Hipóteses de partida `[hipótese]`

- O conteúdo de um vídeo curto já existe antes, em outra forma (slide, PDF, questão de prova, roteiro), e o trabalho é transformá-lo, não criá-lo do zero.
- Escrever a aula em estrutura (cenas e passos), mesmo num formulário, é trabalho que o professor não quer fazer.
- O professor aceita que uma IA monte o rascunho da aula a partir do material dele, desde que possa revisar o texto e a ordem.
- O que o professor quer decidir é o conteúdo e a sequência; formato, cor e layout ele aceita prontos.

### Notas das conversas

**Navegador, 28/11/2026 (entrevista 1).** Cria o JSON com IA: passa o template para ela, descreve mais ou menos o que quer, recebe o JSON e ajusta no editor de JSON do próprio site. Tem facilidade porque conhece programação e estrutura de dados. Sobre o sócio, Rodrigo: "para ele é muito confuso editar aquilo", "às vezes pode apagar uma chave sem querer, aí quebra tudo e ele não entende por que quebra". O que acharia bom: "um editor enxuto, que nem o site aqui, mas que consiga guiar o usuário a configurar o conteúdo dele de forma legal".

**Rodrigo, sócio, sessão conduzida pelo Navegador (entrevista 2, relato do Navegador em 28/11/2026).** Entendeu o caminho da IA, e ela devolveu uma aula boa a partir do conteúdo que ele tinha. Queria fazer pequenos ajustes: mudar a cor, mudar um texto, esconder um passo, trocar um texto por outro. Ao abrir o arquivo, se perdeu: levou muito tempo para entender a estrutura de dados e pediu ajuda ao Navegador nas coisas mais simples, como editar um texto ou pôr uma cor diferente.

### Consolidação

**Fatos.**

- O caminho de hoje tem quatro passos: template, pedido à IA, JSON de volta, ajuste à mão no editor de JSON do site.
- A IA já faz o trabalho pesado de escrever a aula; o professor não monta cenas e passos do zero.
- Para quem não programa, o ajuste à mão é o ponto que trava: um caractere apagado quebra a aula inteira, e a mensagem de erro não diz o que fazer. Na sessão com o Rodrigo, ele gerou a aula com a IA sem dificuldade, mas precisou de ajuda para editar um texto, trocar uma cor e esconder um passo.

**Interpretação.**

- A dor não está em criar o conteúdo, e sim em revisar e ajustar o que a IA devolveu: trocar uma palavra, mudar a ordem, tirar um passo, mudar uma cor. O formato JSON transforma um ajuste pequeno num risco de quebrar tudo.
- Pedir a aula à IA não foi obstáculo para o Rodrigo; o template ainda precisou vir do Navegador.
- O que o Navegador descreve (um editor enxuto, que guia) é um conceito de solução, e entra na Etapa 3 junto com os outros.

**Hipóteses ajustadas.**

- A primeira hipótese de partida (o conteúdo já existe antes) fica em aberto para os outros professores; no caso do Navegador, o conteúdo nasce da conversa com a IA.
- A terceira (o professor aceita que a IA monte o rascunho) tem um caso a favor: é o que o Navegador já faz.
- Nova: o professor que não programa consegue gerar o rascunho com a IA, mas não consegue ajustá-lo sozinho no JSON. Um caso observado (Rodrigo); falta um professor de fora da empresa.

**Gate:** aprovado pelo Navegador em 28/11/2026 ("a situação dele bate").

## Etapa 2: Definir

### Ponto de vista

**O professor que não programa** precisa **montar a aula e fazer os retoques que quiser (um texto, uma cor, um passo a menos), sozinho e sem medo de estragar, começando do zero ou de um rascunho, feito por IA ou não,** porque **o que o trava hoje não é o conteúdo, e sim a estrutura de dados, que ele precisa entender inteira para mexer em qualquer detalhe.**

Princípio do Navegador, 28/11/2026: a IA ajuda muito, mas a plataforma não depende dela. Quem quiser montar a aula do zero, sem IA, precisa conseguir.

### Persona `[baseada em dois casos: Rodrigo, observado, e o relato do Navegador]`

**Professor de concurso que publica nas redes.** Domina o conteúdo e sabe o que quer mostrar. Pode usar IA para o rascunho ou não. Não programa: chaves, aspas e vírgulas não significam nada para ele, e um erro sem explicação o faz desistir ou pedir ajuda. O que ele quer decidir é o texto, a ordem, a ênfase (cor e destaque) e o que entra ou não no vídeo. Formato e layout ele aceita prontos.

### Como poderíamos

Como poderíamos fazer o professor montar e ajustar a aula até a gravação, do zero ou a partir de um rascunho, sem nunca precisar ver ou entender a estrutura de dados por trás dela?

**Gate:** aprovado pelo Navegador em 28/11/2026, com o ajuste de que a IA é ajuda e não dependência.

## Etapa 3: Idear

Conceitos propostos pelo Piloto, uma frase cada, sem julgamento nesta lista:

1. **Editor guiado (conservador).** Uma tela no estilo do site com a lista de cenas e, dentro de cada uma, os passos como cartões com campos de texto, tipo e cor; o arquivo por trás é gerado sozinho.
2. **Editar no próprio quadro.** Tocar num texto do quadro para mudá-lo, numa bolinha de cor para trocar a cor, num olho para esconder o passo, e arrastar para mudar a ordem; o que se vê é o que vai para o vídeo.
3. **Roteiro em texto simples.** O professor escreve a aula como escreveria um roteiro, com marcas fáceis (uma linha com `#` abre cena, `-` é item, `!` é destaque, `?` é pausa), e o app transforma; um erro de marca vira texto comum, nunca quebra.
4. **Modelos por tipo de vídeo.** "Questão comentada", "certo ou errado", "pegadinha", "conceito em 3 passos": o professor escolhe o modelo e só preenche os campos dele (enunciado, alternativas, gabarito, explicação).
5. **Colar o material e o app estrutura.** O professor cola o texto de uma questão, slide ou PDF, e o app separa sozinho, por regras e sem IA, enunciado, alternativas e gabarito em passos, para depois ajustar.
6. **Ajuste por pedido em português (radical).** Uma caixa onde o professor escreve "deixa o segundo item em verde e tira a pausa", e uma IA aplica a mudança na aula, mostrando o antes e o depois; opcional, para quem quiser.
7. **Sem tecnologia nova.** Manter o JSON, mas com um guia de uma página, aulas prontas para copiar e uma mensagem de erro em português que aponta a linha e diz o que consertar.
8. **Planilha.** Cada linha é um passo (cena, tipo, texto, cor), editada no Google Planilhas ou no Excel, e o app importa.

**Gate:** o Navegador escolheu os conceitos 2 e 4 em 28/11/2026. O 4 resolve começar do zero sem IA e combina com o vídeo curto do feed; o 2 resolve os retoques em que o Rodrigo travou, sem sair do quadro. O 1 (editor guiado) ficou de fora por obrigar o professor a pensar em cenas e passos, a estrutura que queremos esconder; os demais, por exigir IA (6), manter a estrutura à vista (3, 7, 8) ou depender de regras frágeis de leitura (5).

## Etapa 4: Prototipar

### O que cada protótipo testa

- **Modelos (conceito 4).** Um professor que não programa monta sozinho, sem IA, a aula de um vídeo curto em até 10 minutos, só escolhendo um modelo e preenchendo os campos dele.
- **Edição no quadro (conceito 2).** Diante de uma aula pronta, o professor faz sozinho, em até 5 minutos e sem pedir ajuda, os retoques que travaram o Rodrigo: trocar um texto, trocar uma cor, esconder um passo e mudar a ordem.

### Forma proposta

Uma página HTML só, descartável, fora do app (`prototipos/autoria.html`), no visual do quadro: primeiro a escolha do modelo e os campos, depois o quadro com a aula montada, onde se toca para editar. Não grava vídeo nem salva nada; existe só para observar o professor usando. Tempo limitado: uma sessão de trabalho do Piloto. Forma, tempo e os três modelos (certo ou errado, múltipla escolha, conceito em três passos) aprovados pelo Navegador em 28/11/2026.

Protótipo pronto em 28/11/2026. Depois do merge, abre em `<endereço do site>/prototipos/autoria.html`, inclusive no celular.

### Roteiro de teste

Com cada professor, de preferência no celular dele, sem explicar como a página funciona. Diga só que é um protótipo e que você vai observar, não ajudar. Anote o tempo de cada tarefa, onde ele parou, o que disse em voz alta e o que esperava que acontecesse.

1. **Montar do zero (modelo).** "Monte a aula de um vídeo curto sobre um assunto seu, do jeito que você postaria." Sem IA e sem o botão de exemplo. Pare de contar quando ele chegar ao quadro satisfeito. Hipótese: até 10 minutos, sem ajuda.
2. **Retoques (edição no quadro).** Com a aula do exemplo da múltipla escolha aberta no quadro, peça uma tarefa de cada vez:
   - "Mude o enunciado para outro texto."
   - "Deixe a alternativa certa em verde."
   - "Tire a alternativa E do vídeo, sem apagar."
   - "Coloque a alternativa C antes da B."
   Hipótese: as quatro em até 5 minutos, sem ajuda.
3. **Perguntas ao fim.** O que foi mais fácil? O que foi mais confuso? Faltou algum modelo para os vídeos que você faz? Usaria isso no lugar do que faz hoje?

O que observar: se ele descobre sozinho que dá para tocar no texto do quadro (essa é a maior aposta do conceito 2); se os nomes dos campos fazem sentido sem explicação; se ele sente falta de algo que o modelo não deixa fazer.

**Gate:** protótipo pronto e roteiro de teste. [Aguardando o Navegador.]
