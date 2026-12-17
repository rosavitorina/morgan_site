# Morgan Tattoo: instruções para agentes

Fonte única de regras para qualquer IA neste repositório (o `CLAUDE.md` só importa este arquivo e o `CLAUDE.local.md`, que
fica fora do git). Responda e escreva commits e PRs em **português do Brasil**, simples: a dona do site costuma ler pelo
celular.

Site estático da Morgan Tattoo, no ar em https://morgantattoo.com.br (Cloudflare Workers, deploy automático a cada push
na `main`). **O repositório é público:** nada privado entra aqui (nome real, telefone, e-mail, dados de clientes).

## Mapa

| Caminho | O que é |
|---|---|
| `index.html` | O site inteiro (HTML, CSS e JS) |
| `data/items.js` | Conteúdo publicado (`window.SITE_ITEMS`): flashes e portfólio. O botão "Salvar no site" do painel grava aqui |
| `assets/` | Imagens, fontes e `js/tailwind.js` (tudo local, sem CDN) |
| `contador/` | Worker do Cloudflare + D1 do contador de corações (`LEIA-ME.md`) |
| `test/site.test.mjs` | Testes (Playwright + `node --test`) |

## Comandos

```bash
node --test test/*.test.mjs   # no PC usa o Playwright de ../ui-kit/node_modules
```

O GitHub Actions (`.github/workflows/testes.yml`) roda os mesmos testes em todo push e PR.

## Como trabalhar

1. Trabalhe numa branch (worktree em `../morgan-wt/<nome>`) e abra o PR no formato do template.
2. **Publicar = merge na `main`.** A dona autorizou "sempre merge" depois de testar (04/12/2026). Espere o check do GitHub
   ficar verde, junte e confira o site no ar.
3. Mudou o conteúdo (flash, preço, foto)? Os testes conferem campos, imagens e links.

## Nunca

- Nunca reativar o painel "Gerenciar conteúdo" fora do PC (`IS_LOCAL`): nada de `?admin` nem parâmetro na URL. O teste
  `o painel ... não aparece no endereço público` confere.
- Nunca criar formulário público para depoimentos: só a dona cadastra, pelo painel, com autorização do cliente.
- Nunca pôr no site telefone, e-mail pessoal ou dado de cliente (o teste "nada privado" pega os casos comuns).
- Nunca carregar recurso de fora sem necessidade: fontes e scripts ficam no próprio site; a CSP só libera o Spotify.
- Nunca enviar nem guardar a foto do Provador: tudo roda no navegador.
- Nunca `git push --force` na `main` nem `--no-verify`.
- Arquivos que não são do site entram em `.assetsignore`.

## Estilo

- Siga o que já existe no `index.html` (estilos novos nos blocos `<style id="...">` existentes).
- Comentários só para o "porquê", em português.
