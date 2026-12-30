// Keep the first and last lessons visible, even when crossing unit boundaries.
function coursePager(items, current, label) {
  const total = items.length;
  const title = (n) => (label + ' ' + n + ' · ' + items[n - 1].title)
    .replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
  function arrow(delta, text) {
    const n = current + delta;
    const prev = delta < 0;
    const caption = prev ? '← <span>Previous</span>' : '<span>Next</span> →';
    if (n < 1 || n > total) return `<span class="pager-arrow" aria-hidden="true">${caption}</span>`;
    return `<a class="pager-arrow" href="#${n}" rel="${prev ? 'prev' : 'next'}"
      aria-label="${text} · ${title(n)}" title="${title(n)}">${caption}</a>`;
  }

  const links = [];
  const start = current <= 4 ? 1 : current >= total - 3 ? total - 4 : current - 1;
  const end = current <= 4 ? 5 : current >= total - 3 ? total : current + 1;
  for (let n = 1; n <= total; n++) {
    if (total > 7 && n !== 1 && n !== total && (n < start || n > end)) {
      if (n === 2 || n === total - 1) links.push('<span aria-hidden="true">…</span>');
      continue;
    }
    links.push(`<a href="#${n}" title="${title(n)}" aria-label="${title(n)}"
      ${n === current ? 'class="here" aria-current="page"' : ''}>${String(n).padStart(2, '0')}</a>`);
  }
  return `<nav class="setnav" aria-label="${label} ${current} of ${total}">
    ${arrow(-1, 'Previous')}${links.join('')}${arrow(1, 'Next')}</nav>`;
}
