import './elements/ImageScroller';

const controls = document.querySelector('search')!;
const query = controls.querySelector('input')!;
const category = controls.querySelector('select')!;
const count = controls.querySelector('[role="status"]')!;
const normalize = (text: string) => text.toLowerCase().replaceAll('’', "'").trim();

const groups = Array.from(document.querySelectorAll<HTMLElement>('.catalogue-group'), section => ({
  section,
  id: section.querySelector('h2')!.id,
  entries: Array.from(section.querySelectorAll('li'), item => ({
    item,
    text: normalize([item.id, item.querySelector('h3')!.textContent, item.querySelector('p')!.textContent].join(' ')),
  })),
}));

function filter() {
  const terms = normalize(query.value).split(/\s+/);
  let total = 0;
  for (const { section, id, entries } of groups) {
    const matches = !category.value || category.value === id;
    for (const { item, text } of entries) {
      item.hidden = !matches || !terms.every(term => text.includes(term));
      if (!item.hidden) total++;
    }
    section.hidden = entries.every(({ item }) => item.hidden);
  }
  count.textContent = total ? `${total} project${total === 1 ? '' : 's'}` : 'No projects match. Try another search or clear the filters.';
}

function update() {
  const url = new URL(location.href);
  url.hash = '';
  for (const [key, value] of [['q', query.value.trim()], ['category', category.value]]) {
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }
  history.replaceState(null, '', url);
  filter();
}

function restore() {
  const params = new URLSearchParams(location.search);
  query.value = params.get('q') || '';
  category.value = params.get('category') || '';
  if (category.selectedIndex === -1) category.selectedIndex = 0;
  filter();
}

query.addEventListener('input', update);
category.addEventListener('change', update);
controls.querySelector('button')!.addEventListener('click', () => {
  query.value = category.value = '';
  update();
  query.focus();
});
window.addEventListener('pageshow', restore);
window.addEventListener('popstate', restore);
restore();
document.querySelector<HTMLElement>('.section-nav')!.hidden = true;
controls.hidden = false;
