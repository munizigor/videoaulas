---
name: seguranca
description: Trata o risco de segurança de um cartão em dois momentos, com o mesmo roteiro. No planejamento, escreve no cartão o que pode dar errado e o que precisa ser provado; antes do PR, confere cada item contra o que foi feito. Use quando o cartão toca dado de pessoa, login, dinheiro, regra de acesso, arquivo enviado, serviço externo ou segredo, quando a /demanda ou o /desenvolver pedirem, ou quando alguém disser "isso é seguro?", "o que pode dar errado aqui?", "revisar a segurança", "tem risco nesse cartão?" ou digitar /seguranca.
---

# /seguranca: o risco no cartão e a conferência antes do PR

> Se o projeto não tiver `.claude/metodo.md` (método instalado como plugin), o contrato está na skill `metodo`.

Revisão feita pelo Piloto, em dois momentos do mesmo cartão. Ela pega o erro comum e o descuido: a regra de acesso que faltou, o dado que aparece para quem não devia, o segredo que foi parar no código, a entrada que ninguém validou. Ela não substitui um teste de invasão feito por alguém de fora, e não é a verificação regular do sistema inteiro, que cada projeto faz do seu jeito (a linha "Segurança" da ficha diz qual).

O roteiro é o mesmo para todo projeto. O que é do projeto (onde mora a regra de acesso, o que nunca vai ao ar, onde ficam os segredos, quais ferramentas de verificação existem) está na linha "Segurança" da "Ficha do método" do `CLAUDE.md`. Se a ficha não tiver a linha, não pare: descubra o que der no repositório, siga a revisão e proponha a linha ao Navegador no fim, neste molde:

```markdown
- **Segurança:** a regra de quem lê e quem grava mora em [onde] e se prova em [quais testes]; nunca vai ao ar [o quê], conferido por [como]; os segredos ficam em [onde]; antes do PR rodam [as verificações]; é público de propósito [o quê]; a verificação regular do sistema inteiro é [qual, ou "não há"].
```

## Quando roda

Roda quando o cartão toca pelo menos um destes: dado de pessoa (nome, contato, documento, o que ela fez no sistema); login, sessão ou papel; dinheiro; regra de quem lê e quem grava; arquivo ou texto que vem de fora e é guardado ou mostrado; serviço externo, webhook ou chave; o que vai ou não vai para o ar. Na dúvida, roda. Ajuste de texto, cor ou espaçamento, e correção que não muda dado nem caminho de acesso, não precisam.

## Modo 1: o risco do cartão (na `/demanda` e no plano do `/desenvolver`)

O objetivo é que o cartão diga o que precisa ser provado antes de alguém escrever código. Leia o cartão inteiro, com os comentários, e o código que ele toca. Num cartão de configuração (ligar um serviço, trocar uma chave, abrir algo na produção) quase não há código novo: leia o código que passa a valer com a mudança e o estado de cada ambiente, e diga o que não deu para ler daqui. Depois responda às seis perguntas.

1. **Quem passa a ver ou a mudar o quê?** Liste cada dado novo ou caminho novo e quem deve ler e gravar. Pense nos papéis do projeto e em quem não tem papel nenhum: o visitante sem login, o usuário de outro cliente, o usuário que perdeu o acesso.
2. **O que vem de fora?** Todo texto, arquivo, parâmetro de endereço ou chamada de serviço que entra. Onde é validado, e onde é mostrado de volta para alguém.
3. **O que acontece se alguém abusar?** Chamar mil vezes, mandar o identificador de outra pessoa, repetir um pagamento, pular um passo do fluxo.
4. **Que segredo ou chave isso usa?** Onde fica, quem lê, e se há risco de aparecer no código, no log ou na resposta.
5. **O que pode ir para o ar sem querer?** Arquivo novo, página gerada, mensagem de erro com detalhe interno.
6. **Se der errado, como se percebe e como se desfaz?** O registro que mostra o abuso e o caminho de volta.

A entrega é a seção "Risco" do cartão, curta, nesta forma:

```markdown
**Risco.**
- <O que pode dar errado, em uma frase, e para quem.> Prova: <o teste ou a conferência que mostra que não acontece>.
- <...>
- A decidir: <risco sem prova possível, ou proteção que falta e o cartão não pede, como pergunta ao Navegador.>
- Conferido, sem risco novo: <as perguntas que não se aplicam e o que o código e os testes já cobrem, em uma linha.>
```

Como escrever cada linha:

- **Uma frase e a evidência.** O risco em uma frase, com `arquivo:linha` entre parênteses quando vier do código. A explicação longa fica na conversa.
- **A prova.** De preferência um teste, que precisa ter falhado uma vez (método, seção "Testes"). Quando só cabe conferência manual (um painel, uma leitura na produção), a prova diz quem confere, onde, e qual consulta ou comando vai colado no PR. Critério de aceite que já é prova não se repete: aponte para ele.
- **Quantas linhas.** Quantas o risco pedir. Não junte dois riscos numa linha nem esconda um para a lista caber. Dividir o cartão só faz sentido quando os riscos são de entregas diferentes.
- **O que falta e o cartão não pede** (um limite de chamadas, por exemplo) entra em "A decidir", com a proposta: aceitar por ora, incluir no cartão ou abrir outro. Cartão com "A decidir" em aberto não está Preparado.
- **Se o cartão já tem uma seção "Risco"**, a nova a substitui, guardando o que continua verdadeiro.
- **Se nada muda**, a seção diz "Sem risco novo", com o porquê em uma linha.

A skill devolve o texto da seção. Quem grava no cartão é quem a chamou: a `/demanda`, ao escrever o item, ou o Piloto, com o ok, quando o cartão já existe.

Se o cartão é risco pela definição da ficha do projeto, vale a regra de risco de lá (o plano que espera o ok, a etiqueta). Sem definição na ficha, trate como risco o que expõe dado de muitas pessoas, mexe com dinheiro ou pode tirar o acesso de todos.

## Modo 2: a conferência antes do PR (no passo 7 do `/desenvolver`)

O objetivo é provar cada linha da seção "Risco" contra o que foi feito, e pegar o que apareceu no caminho.

1. **As provas do cartão.** Para cada linha de "Risco", aponte o teste que a cobre e diga se ele já falhou uma vez (método, seção "Testes"). Regra de acesso se prova pelos dois lados: quem deve ler lê, e quem não deve não lê.
2. **O diff, como um atacante leria.** Rode a revisão de segurança do diff que a sessão tiver (`/security-review`, quando existir) e leia o resultado com juízo: confirme cada achado no código antes de aceitá-lo. Sem essa ferramenta, releia o diff com as seis perguntas do modo 1.
3. **As conferências do projeto.** As que a linha "Segurança" da ficha listar: os verificadores do banco, a lista do que não vai ao ar, a busca por segredo, os termos de uso quando o dado é novo.
4. **O que mudou desde o plano.** Se o código tocou em dado, acesso ou serviço que o cartão não previa, volte ao modo 1 para esse pedaço.

A entrega é a seção "Segurança" do PR:

```markdown
## Segurança
- <Risco do cartão>: <teste ou conferência>, <resultado>.
- Revisão do diff: <ferramenta usada e o que achou, ou "nada">.
- Conferências do projeto: <cada uma e o resultado>.
- Pendente: <o que ficou e o cartão aberto para isso, ou "nada">.
```

## O que bloqueia o PR e o que vira cartão

- **Bloqueia:** alguém lê ou grava o que não devia; segredo no repositório; entrada de fora mostrada sem tratamento; conteúdo que não devia ir para o ar indo; uma linha de "Risco" sem a prova passando.
- **Vira cartão:** endurecimento que o cartão não pedia (limite de chamadas, cabeçalho, registro a mais) e defeito antigo achado no caminho. Abra pela `/demanda` e cite no PR. No modo 1, o mesmo caso é uma linha "A decidir".
- **Não é achado:** o que a ficha declara público de propósito (uma chave feita para ir ao navegador, por exemplo).

## Disciplina

- Achado tem evidência: `arquivo:linha`, a consulta ou o teste. Suspeita sem confirmação é dita como suspeita.
- Nunca copiar o valor de um segredo para o cartão, o PR ou a conversa; cite onde ele está.
- A revisão não mexe em código nem em sistema. Corrigir é do `/desenvolver`, no mesmo cartão quando bloqueia e noutro quando não.
- Testar um abuso (repetir chamadas, usar o identificador de outra pessoa, forçar um erro) é coisa do ambiente de teste, nunca da produção. Uma chamada única e inofensiva que só prova uma recusa, como um pedido sem credencial que deve receber "não autorizado", é conferência, e na produção espera o ok como toda ação fora do repositório.
