@.claude/metodo.md

# Quadro de Aulas

<!--
Modelo SOFTWARE do my_claude. A linha de cima importa o método (.claude/metodo.md), que chega
e se atualiza por PR do workflow "Método"; este arquivo guarda só o que é deste projeto.
Os [colchetes] se preenchem quando a informação existir, nunca inventada: o contexto e a ficha
no passo "Problema". Apagar este
comentário quando não houver mais colchetes. Passou de umas 120 linhas, mover o detalhe para
docs/ e deixar só o ponteiro. Nunca criar outro CLAUDE.md (nem pelo /init).
-->

Quadro digital para o professor apresentar uma aula passo a passo, riscar com a caneta e gravar a videoaula com câmera e voz, pronta para o Instagram, o TikTok e o WhatsApp (9:16) ou para o YouTube (16:9). A aula vem de um arquivo JSON, de um .zip com o `aula.json` e a pasta `imagens/`, ou de uma questão inserida em dois campos, o título e o texto, com a escolha do modelo: só o texto, com a contagem e "Resposta nos comentários", ou com alternativas que caem na contagem (`alternativasParaAula`). Resolve o trabalho do professor que publica conteúdo curto e hoje grava num lugar e edita em outro, perdendo tempo e didática. Detalhe em `docs/negocio.md`.

## Ficha do método

As skills (`/demanda`, `/desenvolver`, `/descoberta`, `/processo`) leem daqui o que é deste projeto.

- **Navegador:** munizigor. Faz o merge na `main`, pelo GitHub.
- **Documento de negócio:** `docs/negocio.md`.
- **Resultados que toda funcionalidade serve:** praticidade para o professor (tempo da gravação à postagem) e engajamento do aluno (alcance e interação dos vídeos).
- **Fases do quadro:** [ex.: `fase-0` a `fase-2`; ou "sem fases"].
- **Dados de uso para medir:** ainda não há registro de uso; o app roda todo no navegador, sem servidor.
- **Bateria de testes:** `npm test`, em cerca de 10 minutos; testes novos em `testes/`, com `node:test` e Playwright, usando o app pelo teclado e pelo mouse como o professor usa.
- **Escritas que esperam o ok:** nenhuma por enquanto; o app não tem banco nem serviço externo próprio.
- **Conferências antes do PR:** conferir no navegador os dois formatos (16:9 e 9:16), os quatro temas e os dois modos de câmera; a gravação precisa sair com a duração certa no cabeçalho do MP4.
- **Publicação:** GitHub Pages, a cada push na `main`. O app instalado busca a página nova pela rede ao abrir (`sw.js`).

## Stack

Site estático sem build: um `index.html` com HTML, CSS e JavaScript, o `continuo.js` (desenho da passagem do vídeo contínuo), um `sw.js` (service worker, para instalar como app e abrir sem internet) e o `manifest.webmanifest`. Bibliotecas externas só sob demanda e por CDN: o three.js desenha o cronômetro de fiscal da contagem e o estouro, carrega quando a cena tem dinamite, entra no cache do `sw.js` já na instalação e, sem ele, a contagem e o estouro voltam ao desenho 2D, enquanto o texto do quadro continua no canvas 2D (decisão de 04/12/2026); o MediaPipe carrega quando o recorte de fundo é ligado ou quando a câmera está em círculo (o estabilizador), e o gerador e o leitor de QR code (qrcode-generator e jsQR) carregam quando o professor toca em Mesa. Nos testes, o gerador e o three.js vêm do `node_modules` (dependências de desenvolvimento) e o leitor é simulado. Desvio daqui para frente é decisão do Navegador.

## Comandos

- `npm test`: a bateria inteira, igual à do CI (workflow "Testes"). No computador, antes da primeira vez: `npm install` e `npx playwright install chromium`.
- `python3 -m http.server`: serve a pasta para abrir no navegador (câmera e microfone exigem `localhost` ou https).

## Arquitetura

O app mora no `index.html`, dividido em seções numeradas no código; só o desenho da passagem do vídeo contínuo fica em `continuo.js`. A aula (JSON com `meta` e `cenas`; a questão inserida vira uma aula de uma cena em `questaoParaAula`, e o texto colado em `textoParaAula`) passa pelo layout automático, que mede o texto e encaixa os blocos na área do quadro. A aula em .zip (cartão 74) é lida no próprio navegador, sem biblioteca (`lerZip` e `carregarZip`): só entram o `aula.json` e as imagens PNG, JPEG ou WebP da pasta `imagens/` que algum passo pede, com limite de tamanho, e o tipo é conferido pelos primeiros bytes. O passo `imagem` (`arquivo` e `alt`) desenha a figura centrada no fluxo (`bImagem`); sem a figura, como num JSON solto, fica uma moldura tracejada com o texto alternativo. Nos temas claros, a figura de fundo transparente feita com as cores do giz é desenhada com as cores do tema (`Imagens.paraTema`, cartão 94). Antes de decodificar, o quadro lê as medidas no cabeçalho da imagem e recusa a que passa de 40 milhões de pixels (`medidasDaImagem`). As figuras ficam em `Imagens` e no IndexedDB do aparelho (banco `quadro-aulas`), para a aula voltar inteira ao recarregar. Elas pertencem à aula pela marca `meta.pacote`, que o .zip grava na aula: editar o JSON com a mesma marca mantém as figuras, e qualquer outra aula começa sem elas. As figuras vão à mesa em pedaços pelo canal de dados, com a fila curta para o aviso de passo não esperar (cartão 77). O palco tem seis canvas empilhados: fundo, conteúdo, rabiscos, câmera, transição e efeitos. A gravação compõe esses canvas num canvas de 1080x1920 ou 1920x1080, junta o microfone e os sons do quadro e grava com o `MediaRecorder`. Ao parar, `Mp4Fix` remonta o MP4 fragmentado como MP4 comum e a prévia (`Previa`, modal `#mPrev`) abre com o vídeo: nada é baixado sozinho, o professor salva, compartilha ou grava de novo, e sair sem salvar pede um segundo toque. No 9:16 há dois modos: câmera no canto do quadro, ou câmera em tela cheia com o quadro num cartão (`emCartao`). No canto, a câmera é um retângulo embaixo à direita (padrão) ou um círculo embaixo à esquerda (`camForma`, cartão 89), e o layout desvia o texto pelo lado dela; a mesa recebe o formato e o tamanho, para o texto ficar no mesmo lugar. No círculo, o recorte acompanha o rosto (`Rosto`, cartão 91, chave "Estabilizar", ligada por padrão): só anda quando o rosto sai da folga e não muda o zoom durante a gravação; a tela cheia e o retângulo ficam parados. A aula com `meta.video: "continuo"` (cartão 90; no 16:9 desde o cartão 97, com o cartão à direita, em lugar fixo, e o professor à esquerda) diz em cada cena como a câmera aparece (`camera`: `tela`, `cartao` ou `quadro`, este sempre com o círculo), e o passo `gabarito` (`resposta`: `certo` ou `errado`) acende a resposta num toque. A cena troca de uma vez e a camada `#cCont` desenha a passagem com `continuo.js`, o mesmo desenho que a gravação usa; exemplo em `docs/exemplo-continuo.json`. O botão de partida (`acts.partida`) arma o vídeo do Instagram de uma vez (9:16, câmera ligada e o cartão), e a gravação sempre parte do início da cena (`voltarAoInicio`): o passo 0, ou o `inicio` que a cena guarda, como a questão inserida, que começa à vista com o pavio apagado. No lugar da câmera pode entrar uma foto ou um vídeo do aparelho (`Cam.usarMidia`). O vídeo (`Cam.usarVideo`) tem o som passado pelo AudioContext do quadro, e o professor escolhe o som da gravação (`Cam.somGrav`, #79): o som do vídeo, a voz dele pelo microfone (o vídeo toca só na tela) ou os dois. O vídeo recomeça quando a gravação começa e encerra a gravação quando acaba. A foto (`Cam.usarFoto`) vira um canvas com as medidas de um vídeo, e a gravação usa o microfone e vai até o professor parar. Há quatro temas (`THEMES`): quadro-negro, quadro-branco, folha de prova e placa de alerta; cada um define, no cartão, o objeto da contagem (TNT, cronômetro de fiscal ou números), o grifo do trecho `{{ }}` e o desfecho, com a cor de destaque do professor (`destaque`). No cartão, o quadro-branco tem desenho próprio (`cartaoBranco`): fundo liso, a prova numa etiqueta, a questão sozinha em negrito e sem o ponto e, no estouro, o cartão inteiro azul (cartão 83). O TNT e a corda do pavio são imagens feitas no Blender (`arte/`, com o gerador `arte/dinamite.py`; decisão de 25/12/2026), guardadas pelo `sw.js`; sem elas, vale o desenho 2D (`Din.bastao`). O estouro é uma bola de fogo que esconde o vídeo inteiro e vira fumaça: um sombreador do three.js (`FOGO_FS`), com faíscas e estilhaços, e bolas de fogo em 2D sem ele. Em volta do quadro (cartão 69): no topo, o balão da aula só cuida da questão e o balão Aparência (`#pApar`) junta os quatro temas pelo nome, a cor de destaque e o cabeçalho; a caneta mostra o nome de cada ferramenta e Limpar pede um segundo toque; o Mais separa as ações das chaves de ligar e desligar; os avisos (`#toast`) ficam no vão da base no computador e sobre o topo no celular, fora do quadro. Os botões ◀ e ▶ saem da base quando sobra espaço em volta do quadro (cartão 99, `lugarDasSetas`): vão para os lados dele, ou para baixo, sem nunca cobri-lo. Quem nunca inseriu uma aula abre no quadro vazio com o convite (`#convite`, HTML por cima do palco, fora da gravação). O roteiro (`Roteiro`, cartões 35 e 95) junta as falas da aula (`fala` da cena e do passo) num texto corrido, que sobe sozinho numa janela HTML no alto da tela; ele não depende dos passos, o toque roda e para, arrastar muda a posição, e gravar o leva à fala da cena. A janela encolhe o quadro só na tela: `fit` mantém os canvas com os pixels que teriam sem ela, para o vídeo não mudar. Um segundo aparelho pode servir de mesa digitalizadora (`Mesa`): o mesmo site aberto pelo link do QR code (`#mesa=`), ligado ao quadro por WebRTC direto na rede local, sem servidor; o quadro manda a aula e o passo, a mesa manda os traços.

## Convenções do projeto

- Nomes de variáveis, funções e comentários em português.
- O app não depende de servidor: tudo roda no navegador do professor, e nada da aula sai do aparelho.
- O que a gravação mostra é só o quadro, a câmera e o som; o topo (aula, formato, tema), a coluna da caneta e a base (navegação, Câmera, Gravar) nunca entram no vídeo.

## O que nunca fazer

- Não gravar o MP4 do `MediaRecorder` sem passar pelo `Mp4Fix`: o arquivo fragmentado tem duração zero no cabeçalho, e a galeria do celular, o Instagram e o WhatsApp cortam o vídeo em 3 ou 4 segundos.

## Lições aprendidas

- O MediaRecorder do Chrome grava MP4 fragmentado. O vídeo toca inteiro no player, mas quem lê só o cabeçalho (o índice de mídia do Android) acha duração zero. Conferir com `ffprobe` e olhar o `mvhd`, não só tocar o arquivo.
- A tela e a gravação compõem as camadas por caminhos diferentes (CSS na tela, `Rec.frame` no vídeo). Um defeito pode aparecer só em um dos dois: testar os dois (`corDaTela` e o quadro do vídeo nos testes).
