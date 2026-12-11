// Gera um cardápio independente para cada pasta em restaurantes/.
// Uso: node gerar.mjs            (todos)
//      node gerar.mjs <slug>     (só um)
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname, resolve, sep } from 'node:path';

const URL_BASE = 'https://blayks.github.io/cardapio';
const RAIZ = import.meta.dirname;
const RESERVADOS = ['demo', 'venda', 'modelo', 'restaurantes']; // demo/ é a demonstração antiga, que continua no ar
const ler = (...p) => readFileSync(join(RAIZ, ...p), 'utf8');
const modelo = { html: ler('modelo/pagina.html'), css: ler('modelo/estilo.css'), js: ler('modelo/script.js') };

const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const idDe = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const reais = n => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

// Escolhe texto escuro ou branco, o que tiver mais contraste com a cor de fundo.
const textoSobre = hex => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
  const L = .2126 * r + .7152 * g + .0722 * b;
  return 1.05 / (L + .05) >= (L + .05) / .0585 ? '#ffffff' : '#1d1512';
};

const ICONE_ZAP = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15L2 22l5.1-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.200Zm4.500-6.100c-.2-.1-1.500-.7-1.700-.8s-.4-.1-.6.1-.6.8-.8 1-.3.2-.5.100a6.700 6.700 0 0 1-3.300-2.900c-.3-.4.300-.4.700-1.300a.5.5 0 0 0 0-.4l-.8-1.800c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 2.900 2.900 0 0 0-.9 2.200c0 1.300.900 2.500 1.100 2.700s1.900 2.900 4.500 4c1.700.7 2.300.8 3.100.6.500 0 1.500-.6 1.700-1.200s.2-1.100.2-1.200-.3-.2-.5-.300Z"/></svg>';

function validar(d, pasta) {
  const erros = [];
  const texto = (v, campo) => { if (typeof v !== 'string' || !v.trim()) erros.push(`"${campo}" precisa ser um texto preenchido`); };
  const arquivo = (v, campo) => {
    if (typeof v !== 'string' || !v) return erros.push(`"${campo}" precisa ser o caminho de uma imagem`);
    if (!resolve(pasta, v).startsWith(resolve(pasta) + sep) || !existsSync(join(pasta, v))) erros.push(`"${campo}": imagem não encontrada (${v})`);
  };
  const cor = (v, campo) => { if (!/^#[0-9a-f]{6}$/i.test(v ?? '')) erros.push(`"${campo}" precisa ser uma cor como #E23A24`); };
  texto(d.nome, 'nome'); texto(d.descricao, 'descricao');
  if (!/^55\d{10,11}$/.test(d.whatsapp ?? '')) erros.push('"whatsapp" precisa ter só números, com 55 e DDD (ex.: 5541999998888)');
  if (d.url !== undefined && !/^https:\/\/[a-z0-9.-]+\/([\w-]+\/)*$/.test(d.url)) erros.push('"url" precisa ser o endereço completo, com https e barra no fim (ex.: https://nome.pages.dev/)');
  const v = d.visual ?? {};
  if (v.logo) arquivo(v.logo, 'visual.logo');
  arquivo(v.capa, 'visual.capa');
  if (v.recorte) arquivo(v.recorte, 'visual.recorte');
  if (!Array.isArray(v.chamada) || !v.chamada.length || v.chamada.length > 3 || v.chamada.some(l => typeof l !== 'string' || !l.trim() || l.length > 14)) erros.push('"visual.chamada" precisa ser uma lista de 1 a 3 linhas com até 14 letras cada (ex.: ["Vem com", "fome."])');
  if (v.produto_capa && !d.categorias?.some?.(c => c.produtos?.some?.(p => p.nome === v.produto_capa))) erros.push(`"visual.produto_capa": não há produto com o nome "${v.produto_capa}"`);
  cor(v.cor_principal, 'visual.cor_principal'); cor(v.cor_toldo, 'visual.cor_toldo');
  for (const f of ['fonte_titulo', 'fonte_texto']) if (!/^[A-Za-z0-9 ]+$/.test(v[f] ?? '')) erros.push(`"visual.${f}" precisa ser o nome de uma fonte do Google Fonts`);
  if (!Array.isArray(d.categorias) || !d.categorias.length) erros.push('"categorias" precisa ter ao menos uma categoria');
  else {
    const ids = new Set();
    d.categorias.forEach((c, i) => {
      const onde = `categorias[${i}]`;
      texto(c.nome, `${onde}.nome`); cor(c.cor, `${onde}.cor`);
      const id = idDe(String(c.nome ?? ''));
      if (ids.has(id)) erros.push(`categoria repetida: ${c.nome}`);
      ids.add(id);
      if (!Array.isArray(c.produtos) || !c.produtos.length) return erros.push(`${onde} (${c.nome}) não tem produtos`);
      c.produtos.forEach((p, j) => {
        const op = `${onde}.produtos[${j}]`;
        texto(p.nome, `${op}.nome`); texto(p.descricao, `${op}.descricao`); arquivo(p.imagem, `${op}.imagem`);
        if (typeof p.preco !== 'number' || !(p.preco > 0)) erros.push(`"${op}.preco" precisa ser um número maior que zero (ex.: 29.9)`);
      });
    });
  }
  return erros;
}

function gerar(slug) {
  const pasta = join(RAIZ, 'restaurantes', slug);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || RESERVADOS.includes(slug)) throw new Error('nome de pasta inválido: use minúsculas, números e hífens (e não use ' + RESERVADOS.join(', ') + ')');
  if (!existsSync(join(pasta, 'dados.json'))) throw new Error('falta o arquivo dados.json');
  const d = JSON.parse(readFileSync(join(pasta, 'dados.json'), 'utf8').replace(/^\uFEFF/, ''));
  const erros = validar(d, pasta);
  if (erros.length) throw new Error('\n  - ' + erros.join('\n  - '));

  const v = d.visual, demo = d.demonstracao === true;
  const zap = msg => esc(`https://wa.me/${d.whatsapp}?text=${encodeURIComponent(msg + (demo ? '\n\n(Teste feito no cardápio de demonstração)' : ''))}`);
  const src = p => esc(p.split(/[\\/]/).map(encodeURIComponent).join('/'));
  const categorias = d.categorias.map(c => ({ ...c, id: idDe(c.nome), vars: `--cor:${c.cor};--texto:${textoSobre(c.cor)}` }));

  const zapProduto = p => zap(`Olá, ${d.nome}! Vi o cardápio digital e quero pedir:\n\n*${p.nome}* (${reais(p.preco).replace(/\u00a0/g, ' ')})`);
  const card = (p, classe) => `
    <article class="produto${classe}">
      <div class="foto"><img src="${src(p.imagem)}" alt="${esc(p.nome)}" loading="lazy"></div>
      <div class="dados">
        <h3>${esc(p.nome)}</h3>
        <p>${esc(p.descricao)}</p>
        <div class="compra"><span class="preco">${reais(p.preco)}</span>
        <a class="zap" href="${zapProduto(p)}" target="_blank" rel="noopener" aria-label="Pedir ${esc(p.nome)} pelo WhatsApp">${ICONE_ZAP}Pedir</a></div>
      </div>
    </article>`;

  // Distribui os cards para nenhuma linha terminar com buraco: 3 por linha, e as sobras em pares.
  const cards = produtos => {
    const normais = produtos.filter(p => !p.destaque), n = normais.length;
    const meias = n % 3 === 1 ? Math.min(4, n) : n % 3;
    return produtos.filter(p => p.destaque).map(p => card(p, ' destaque')).join('') +
      normais.map((p, i) => card(p, n === 1 ? ' destaque' : (i >= n - meias ? ' meia' : '') + (n % 2 && i === n - 1 ? ' impar' : ''))).join('');
  };

  const doSelo = d.categorias.flatMap(c => c.produtos).find(p => p.nome === v.produto_capa);
  const estrela = Array.from({ length: 36 }, (_, i) => { const r = i % 2 ? 43 : 50, a = i * Math.PI / 18; return `${(50 + r * Math.cos(a)).toFixed(1)},${(50 + r * Math.sin(a)).toFixed(1)}`; }).join(' ');

  const infos = [d.horario, d.endereco].filter(Boolean).map(t => `<li>${esc(t)}</li>`).join('');
  const url = d.url ?? `${URL_BASE}/${slug}/`;
  const campos = {
    titulo: esc(`${d.nome} | Cardápio digital`), nome: esc(d.nome), descricao: esc(d.descricao), url, urlCapa: url + src(v.capa),
    corPrincipal: v.cor_principal,
    chamada: v.chamada.map(l => `<span>${esc(l)}</span>`).join(' '),
    prato: v.recorte ? `<div class="disco"></div><img src="${src(v.recorte)}" alt="${esc(v.capa_alt ?? '')}" fetchpriority="high">`
      : `<div class="disco"><img src="${src(v.capa)}" alt="${esc(v.capa_alt ?? '')}" fetchpriority="high"></div>`,
    selo: doSelo ? `<a class="selo" href="${zapProduto(doSelo)}" target="_blank" rel="noopener" aria-label="Pedir ${esc(doSelo.nome)} por ${reais(doSelo.preco)} pelo WhatsApp"><svg viewBox="0 0 100 100" aria-hidden="true"><polygon points="${estrela}"/></svg><span>${esc(doSelo.nome)}</span><strong>${reais(doSelo.preco)}</strong></a>` : '',
    robots: demo ? '<meta name="robots" content="noindex">' : '',
    favicon: v.logo ? `<link rel="icon" href="${src(v.logo)}">` : '',
    logo: v.logo ? `<div class="logo"><img src="${src(v.logo)}" alt="Logo ${esc(d.nome)}"></div>` : '',
    urlFontes: esc(`https://fonts.googleapis.com/css2?family=${v.fonte_titulo.replace(/ /g, '+')}:wght@900&family=${v.fonte_texto.replace(/ /g, '+')}:wght@400;600;700;800&display=swap`),
    variaveis: `--letras:${Math.max(...v.chamada.map(l => l.length))};--principal:${v.cor_principal};--principal-texto:${textoSobre(v.cor_principal)};--toldo:${v.cor_toldo};--fonte-titulo:"${v.fonte_titulo}";--fonte-texto:"${v.fonte_texto}"`,
    css: modelo.css, js: modelo.js, iconeZap: ICONE_ZAP,
    infos: infos && `<ul class="infos">${infos}</ul>`,
    zapGeral: zap(`Olá, ${d.nome}! Vi o cardápio digital e quero fazer um pedido.`),
    avisoDemo: demo ? '<p class="demo">Demonstração: restaurante, produtos e preços fictícios.</p>' : '',
    rodapeDemo: demo ? '<p class="nota">Este é um cardápio de demonstração. O restaurante não existe, os dados são fictícios e as fotos são ilustrativas (Unsplash).</p>' : '',
    navegacao: categorias.map(c => `<a href="#${c.id}" style="${c.vars}">${esc(c.nome)}</a>`).join(''),
    secoes: categorias.map(c => `<section class="categoria" id="${c.id}" style="${c.vars}"><div class="miolo">
  <h2>${esc(c.nome)}</h2>${c.descricao ? `<p>${esc(c.descricao)}</p>` : ''}
  <div class="produtos">${cards(c.produtos)}
  </div></div></section>`).join('\n'),
  };
  const html = modelo.html.replace(/\{\{(\w+)\}\}/g, (_, k) => {
    if (!(k in campos)) throw new Error(`campo desconhecido no modelo: ${k}`);
    return campos[k];
  });

  const saida = join(RAIZ, slug);
  mkdirSync(saida, { recursive: true });
  writeFileSync(join(saida, 'index.html'), html);
  const imagens = new Set([v.logo, v.capa, v.recorte, ...d.categorias.flatMap(c => c.produtos.map(p => p.imagem))].filter(Boolean));
  for (const img of imagens) { mkdirSync(dirname(join(saida, img)), { recursive: true }); copyFileSync(join(pasta, img), join(saida, img)); }
  console.log(`ok  ${slug}: ${categorias.length} categorias, ${d.categorias.flatMap(c => c.produtos).length} produtos -> ${url}`);
}

const pedidos = process.argv.slice(2);
const slugs = pedidos.length ? pedidos : readdirSync(join(RAIZ, 'restaurantes'), { withFileTypes: true }).filter(e => e.isDirectory()).map(e => e.name);
for (const slug of slugs) {
  try { gerar(slug); } catch (e) { console.error(`ERRO  ${slug}: ${e.message}`); process.exitCode = 1; }
}
