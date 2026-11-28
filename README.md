# techonplay.com.br

Versão em português do TechOnPlay, feita em Astro e publicada no GitHub Pages.
Migrada do WordPress em setembro de 2026 (mesmas URLs dos artigos: `/slug/`).

## Comandos

```bash
npm install
npm run dev       # servidor local em http://localhost:4321
npm run build     # gera a pasta dist/
npm run migrate   # baixa posts, páginas e mídia do WordPress (techonplay.com.br)
npm run image -- --name meu-post --prompt "..."   # gera capa via OpenRouter
```

## Estrutura

- `src/content/blog/`: artigos em Markdown (uma imagem de capa por artigo em `images/`).
- `src/pages/`: home, blog, 404 e páginas fixas (`sobre-nos`, `contate-nos`, `anuncie`, políticas).
- `migration/`: JSON bruto do WordPress e páginas exportadas.
- `.env` (não vai para o Git): `OPENROUTER_API_KEY` para gerar imagens.

## Deploy

O workflow `.github/workflows/deploy.yml` publica no GitHub Pages a cada push na
branch `main`. Em Settings → Pages, a fonte deve ser **GitHub Actions**.
O arquivo `public/CNAME` aponta para `techonplay.com.br`.

### Votação dos jogos educativos

O formulário do GitHub Pages usa a API em `game-vote/`, hospedada no Cloudflare
Workers. O banco D1 guarda um voto por identificador aleatório de navegador.

1. Na pasta `game-vote/`, rode `npx wrangler deploy` com acesso à conta Cloudflare
   do site. Na primeira publicação, o Wrangler provisiona o banco D1 e grava
   seu identificador em `wrangler.jsonc`. Preserve esse identificador para
   reutilizar o mesmo banco nos próximos deploys.
2. Rode `npx wrangler d1 migrations apply techonplay-game-votes --remote`.
3. Nas variáveis do GitHub Actions, defina `PUBLIC_GAME_VOTE_API_URL` com a URL
   HTTPS do Worker terminada em `/votes`. Execute o workflow **Deploy to GitHub Pages**.

Para testar localmente, use `--local` em vez de `--remote` na migração. Rode
`npx wrangler dev --var DEV_ORIGIN:http://localhost:4321` na pasta do Worker e
configure `PUBLIC_GAME_VOTE_API_URL=http://localhost:8787/votes` no `.env` do Astro.
