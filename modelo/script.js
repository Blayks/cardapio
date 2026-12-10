// Marca na barra a categoria que está na tela. Sem JS, a página e os links seguem funcionando.
{
  const trilho = document.querySelector('.trilho');
  const links = [...trilho.querySelectorAll('a')];
  const secoes = links.map(a => document.getElementById(a.hash.slice(1)));
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let atual = -1;
  const marcar = () => {
    let i = secoes.findLastIndex(s => s.getBoundingClientRect().top <= 140);
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) i = secoes.length - 1;
    if (i === atual) return;
    atual = i;
    links.forEach((a, n) => n === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
    const a = links[Math.max(i, 0)];
    trilho.scrollTo({ left: a.offsetLeft - (trilho.clientWidth - a.offsetWidth) / 2, behavior: calmo ? 'auto' : 'smooth' });
  };
  let pedido = 0;
  addEventListener('scroll', () => { cancelAnimationFrame(pedido); pedido = requestAnimationFrame(marcar); }, { passive: true });
  addEventListener('resize', marcar);
  marcar();
}
