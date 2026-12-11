# Gerador de cardápios digitais

Um modelo, vários restaurantes. Cada pasta em `restaurantes/` vira uma página independente com pedido pelo WhatsApp.
Precisa só do Node 20.11 ou mais novo, sem instalar mais nada.

## Criar um cardápio

1. Copie `restaurantes/sabia-lanches` para `restaurantes/nome-do-cliente` (minúsculas e hífens; vira o endereço da página).
2. Troque as imagens em `fotos/` e o `logo.svg` (também aceita PNG ou JPG). Fotos com cerca de 1000 px de largura; capa com 1600 px.
3. Edite `dados.json` e **apague a linha `"demonstracao": true`**. Ela mostra o aviso de demonstração e esconde a página do Google.
4. Rode `node gerar.mjs nome-do-cliente`. Erros nos dados aparecem com o campo a corrigir.
5. Abra `nome-do-cliente/index.html` para conferir. Depois de enviar ao GitHub, fica em
   `https://blayks.github.io/cardapio/nome-do-cliente/`.

## Publicar no Cloudflare

Cada cardápio é um projeto no Cloudflare Pages:

```
npx wrangler pages project create nome-do-cliente --production-branch main --force   (só na primeira vez)
npx wrangler pages deploy nome-do-cliente --project-name nome-do-cliente --branch main
```

O endereço aparece na criação do projeto. Coloque-o no campo `url` do `dados.json` e gere de novo antes do deploy.

## Campos do dados.json

- `url` (opcional): endereço público da página, usado na prévia do link. Sem ele, vale o endereço do GitHub Pages.
- `whatsapp`: só números, com 55 e DDD.
- `horario`, `endereco`, `visual.logo` e a `descricao` da categoria são opcionais.
- `visual.chamada`: a frase gigante da capa, uma linha por item (1 a 3 linhas, até 14 letras cada).
- `visual.recorte` (opcional): foto do prato com fundo transparente (PNG ou WebP). Sem ela, a `capa` aparece dentro do círculo.
- `visual.produto_capa` (opcional): nome exato do produto que aparece no selo de preço da capa.
- `visual.capa`: também é a imagem que aparece quando o link é compartilhado.
- `visual`: cores em hexadecimal e fontes pelo nome no Google Fonts (o título precisa ter o peso 900).
  A cor do texto sobre cada fundo é escolhida sozinha, pelo contraste.
- `preco`: número com ponto, como `29.9`.
- `destaque: true`: mostra o produto em card grande no topo da categoria.

## Pastas

- `modelo/`: HTML, CSS e JS compartilhados. Mudou aqui, rode `node gerar.mjs` para atualizar todos.
- `restaurantes/`: dados e imagens de cada cliente.
- `<nome>/`: páginas geradas. Não edite à mão.
- `venda/`: página de vendas com prévia ao vivo e Pix, em https://cardapio-pronto.pages.dev. Deploy: `npx wrangler pages deploy venda --project-name cardapio-pronto --branch main`.
- `demo/`: demonstração antiga (Burger do Zé), feita fora deste gerador.
