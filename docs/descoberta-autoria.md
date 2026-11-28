# Descoberta: como o professor cria a aula

Descoberta da H4 do documento de negócio: outros professores querem usar o quadro e conseguem sozinhos, incluindo criar a aula. Hoje a aula é um arquivo JSON com `meta` e `cenas`, e cada cena tem passos de seis tipos (`item`, `destaque`, `linha`, `card`, `pausa_interativa` e o `resumo` gerado), com cores por nome e lacunas marcadas com `{{ }}`. O app só lê esse arquivo; não há como montar a aula dentro dele.

Estado: **Etapa 1, Empatizar**, aberta em 28/11/2026.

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

### Consolidação

**Fatos.**

- O caminho de hoje tem quatro passos: template, pedido à IA, JSON de volta, ajuste à mão no editor de JSON do site.
- A IA já faz o trabalho pesado de escrever a aula; o professor não monta cenas e passos do zero.
- Para quem não programa, o ajuste à mão é o ponto que trava: um caractere apagado quebra a aula inteira, e a mensagem de erro não diz o que fazer (relato indireto sobre o Rodrigo; falta ouvi-lo).

**Interpretação.**

- A dor não está em criar o conteúdo, e sim em revisar e ajustar o que a IA devolveu: trocar uma palavra, mudar a ordem, tirar um passo, mudar uma cor. O formato JSON transforma um ajuste pequeno num risco de quebrar tudo.
- O professor também depende de ter o template à mão e de saber pedir à IA; para quem não é o Navegador, esse passo ainda é desconhecido.
- O que o Navegador descreve (um editor enxuto, que guia) é um conceito de solução, e entra na Etapa 3 junto com os outros.

**Hipóteses ajustadas.**

- A primeira hipótese de partida (o conteúdo já existe antes) fica em aberto para os outros professores; no caso do Navegador, o conteúdo nasce da conversa com a IA.
- A terceira (o professor aceita que a IA monte o rascunho) tem um caso a favor: é o que o Navegador já faz.
- Nova: o professor que não programa consegue gerar o rascunho com a IA, mas não consegue ajustá-lo sozinho no JSON. `[hipótese, a observar com o Rodrigo]`

**Gate:** o Navegador confirma que as dores refletem a realidade.
