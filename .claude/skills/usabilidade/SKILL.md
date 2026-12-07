---
name: usabilidade
description: Revisa se uma tela ou um fluxo está bom de usar, na interface rodando e antes do PR. Lê o código contra diretrizes de interface web, percorre o fluxo como usuário e avalia pelas heurísticas de Nielsen e de Krug, com severidade e evidência em cada achado. Use em funcionalidade nova, fluxo novo ou mudança substancial numa tela que já existe, quando o /desenvolver pedir, ou quando alguém disser "revisar a usabilidade", "está bom de usar?", "auditar a interface" ou digitar /usabilidade.
---

# /usabilidade: a tela está boa de usar?

> Se o projeto não tiver `.claude/metodo.md` (método instalado como plugin), o contrato está na skill `metodo`.

Revisão de especialista, feita pelo Piloto, de uma tela ou de um fluxo. Ela pega o que fere princípio conhecido de UI/UX: rótulo confuso, ação sem retorno, erro que não diz o que fazer, foco de teclado perdido, tela que quebra no celular. Ela não diz se a pessoa real entende o fluxo; isso só sai de sessão com gente usando, e o roteiro para isso está em `references/terceiros/ux-heuristics/references/krug-principles.md`, na seção que começa por "Usability Testing".

O conteúdo de UI/UX não é escrito aqui. Ele está em `references/terceiros/`, copiado de fontes consolidadas, com a origem em `ORIGEM.md`. Esta skill diz quando rodar, em que ordem e como entregar. O que é do projeto (onde a interface roda, o design system, para quem é o produto) está na "Ficha do método" do `CLAUDE.md`.

## Quando roda

- **Pelo `/desenvolver`.** No plano do cartão, o Piloto diz se a revisão se aplica. Aplica-se a funcionalidade nova que a pessoa vê, a fluxo novo e a mudança substancial numa tela ou num fluxo que já existe: a que muda os passos, a ordem, o que a pessoa precisa decidir ou a estrutura da tela. Não se aplica a ajuste de texto, cor ou espaçamento, nem a correção que não muda o caminho da pessoa. Na dúvida, roda.
- **Sozinha.** `/usabilidade <tela ou fluxo>` revisa algo que já existe.

## Antes de começar

1. **Escopo.** Só as telas e os fluxos que o cartão mudou, não o sistema inteiro. Liste-os, cada um com a tarefa que a pessoa tenta cumprir ali.
2. **Para quem.** Tire do documento de negócio quem usa a tela e escreva em uma linha: papel, familiaridade com tecnologia, pressa e aparelho. Todo achado se defende do ponto de vista dessa pessoa. Além dela, olhe sempre como quem entra pela primeira vez, sem contexto e sem ter lido o código.
3. **Onde roda.** A linha "Usabilidade" da ficha diz se é o ambiente local ou a prévia. Se a ficha não tiver a linha, pergunte ao Navegador onde a interface roda e proponha acrescentá-la. No ambiente local, a revisão roda antes do PR; se só houver prévia, roda logo depois do push, com o PR ainda em rascunho. A revisão precisa de um navegador de verdade (o Playwright ou o que o projeto usar). Prove o instrumento antes: um print e uma leitura do console. Sem navegador, pare e diga; ler o código não substitui usar.
4. **Regras do projeto.** O design system e a marca que a ficha aponta valem sobre a recomendação genérica. O que só contraria a fonte de fora, e segue o design system, não é achado. Se a regra do design system parecer o problema, isso vira pergunta ao Navegador, não correção.

## As três passadas

### 1. O código contra as diretrizes

Leia `references/terceiros/web-interface-guidelines/command.md` e confira os arquivos de interface que o cartão mudou. Pule o que não é da stack do projeto (as regras de React, de hidratação e de classes utilitárias, quando o projeto não as usa) e, da seção "Content & Copy", só as duas convenções do inglês ("Title Case" e `&` no lugar de "and"); o resto dela vale em qualquer língua, e a redação segue o guia do projeto. Cada achado sai com `arquivo:linha`.

### 2. O percurso como usuário

Para cada fluxo, a partir da entrada real, não do meio:

- cumpra a tarefa digitando e clicando de verdade, com dado plausível;
- erre de propósito uma vez (campo vazio, valor inválido, clique no lugar errado) e veja se dá para entender o erro e voltar;
- repita na largura de celular (375 px) e só com o teclado;
- provoque os estados que a tela tem: vazio, carregando, erro, conteúdo longo;
- tire print antes e depois de cada ação principal e leia o console e as respostas da rede ao fim de cada fluxo.

Cada hesitação sua é um achado: se foi preciso parar para descobrir onde clicar, a pessoa também vai parar. Ação que apaga, envia mensagem a alguém ou escreve fora do repositório segue a trava do método e espera o ok.

Se o projeto já tiver o axe-core, rode-o em cada tela percorrida. Se não tiver, confira à mão contraste, foco visível e rótulos por `references/terceiros/ux-heuristics/references/wcag-checklist.md`; não instale nada por conta desta skill.

### 3. As heurísticas

Com as telas percorridas na mão, avalie por `references/terceiros/ux-heuristics/ux-heuristics.md`: as leis de Krug, as dez heurísticas de Nielsen e a tabela "Quick Diagnostic". Na pasta `references/terceiros/ux-heuristics/references/` estão o detalhe de cada heurística (`nielsen-heuristics.md`), o que fazer quando duas heurísticas puxam para lados opostos (`heuristic-conflicts.md`) e, para fluxo que envolve dinheiro, cancelamento ou consentimento, `dark-patterns.md`. Não calcule a nota de 0 a 10 que o texto propõe: aqui vale a severidade de cada achado.

## Severidade e o que fazer com cada achado

A escala é a de Nielsen, pesando frequência, impacto e persistência.

| Severidade | O que é | O que acontece |
|---|---|---|
| 4 | Impede a pessoa de concluir a tarefa | Bloqueia o PR: corrige-se na mesma branch |
| 3 | A tarefa falha ou quase falha para muita gente | Bloqueia o PR: corrige-se na mesma branch |
| 2 | Atrasa ou irrita | Vira cartão, pela `/demanda` |
| 1 | Cosmético | Fica listado no PR |
| 0 | Questão de gosto | Sai da lista |

Erro no console ou resposta 5xx durante o percurso bloqueia o PR, qualquer que seja a tela. Violação que o axe-core classifica como crítica ou séria conta como severidade 3.

## A poda, antes de entregar

Releia a lista e tire o achado genérico (o que valeria para qualquer sistema, sem nada desta tela) e o repetido (mesma causa de outro). Cada achado que fica tem: onde (tela e largura), como reproduzir, o que se viu, o que se esperava, a evidência (print ou `arquivo:linha`), a regra ou heurística ferida e a menor correção possível, concreta. "Considerar melhorar" não é correção. Achado sem evidência sai.

Depois de corrigir os de severidade 3 e 4, refaça só o trecho do percurso que a correção tocou e confirme com print novo.

## O que sai

Uma seção "Usabilidade" na descrição do PR ou, rodando sozinha, a resposta na conversa. Sem arquivo de relatório, e os prints não entram no repositório.

- para quem a tela foi avaliada, os fluxos percorridos e onde (local ou prévia, larguras);
- o que bloqueava e como foi corrigido;
- os cartões abertos para a severidade 2, com #n;
- a lista da severidade 1;
- o que não deu para conferir, e por quê.

Sem achado de severidade 2 ou mais, diga isso numa linha.
