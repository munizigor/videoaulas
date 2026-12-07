# Cópias de terceiros

O que está nas subpastas daqui não foi escrito aqui. São cópias de material de outros autores, sob licença MIT, guardadas como vieram para que a skill `usabilidade` use o texto que outros já testaram. A licença de cada fonte está no `LICENSE` da pasta dela. A regra "sem travessão" do método não vale para as subpastas; vale para este arquivo.

| Pasta | Origem | Commit | Copiado em |
|---|---|---|---|
| `web-interface-guidelines` | https://github.com/vercel-labs/web-interface-guidelines (`command.md` e `LICENSE`), o mesmo arquivo que a skill `vercel-labs/agent-skills@web-design-guidelines` distribui | 434b7f91364665f2f733b310ec54809bf8f37937 | 05/12/2026 |
| `ux-heuristics` | https://github.com/wondelai/skills (pasta `ux-heuristics` e `LICENSE` da raiz) | 436074a61568d7805e94607bdedec4a73784a6da | 05/12/2026 |

## O que mudou em relação à origem

- `ux-heuristics/ux-heuristics.md` é o `SKILL.md` da origem com outro nome, para não ser lido como uma skill à parte. O texto é o mesmo, menos o parâmetro de afiliado (`?tag=...`) em dois links da Amazon, na seção "Further Reading".
- Nada mais foi alterado.

## Ideias aproveitadas sem cópia

O percurso como usuário da skill `usabilidade` (prova de que houve interação, olhar de quem entra pela primeira vez, console limpo como condição, descarte do achado genérico) vem da skill `ux-audit`, de https://github.com/jezweb/claude-skills (MIT). O texto de lá não foi copiado: é longo demais para rodar a cada funcionalidade.

## Como atualizar

1. Baixe a versão nova de cada fonte e substitua os arquivos da pasta, refazendo as duas mudanças descritas acima.
2. Leia o que mudou antes de aceitar: este texto vira instrução para o Claude em todos os projetos.
3. Atualize o commit e a data na tabela e refaça o registro, de dentro desta pasta: `find . -type f ! -name SHA256SUMS ! -name ORIGEM.md | LC_ALL=C sort | xargs sha256sum > SHA256SUMS`.
4. Rode `bash testes/rodar.sh`.
