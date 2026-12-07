import { applyFilters } from './filter-core.js';

const fixture = await fetch('./concepts.fixture.json').then(response => response.json());
const form = document.querySelector('form');
const list = document.querySelector('[data-concepts]');
const count = document.querySelector('#result-count');

const render = () => {
  const data = new FormData(form);
  const section = data.get('section') ?? 'all';
  const query = data.get('query') ?? '';
  const visible = applyFilters(fixture, { section, query });
  list.replaceChildren(...visible.map(concept => {
    const item = document.createElement('li');
    const title = document.createElement('span');
    const meta = document.createElement('span');
    title.className = 'concept-title';
    title.textContent = concept.concept.en;
    meta.className = 'concept-meta';
    meta.textContent = `${concept.section} · ${concept.demo.status}`;
    item.append(title, meta);
    return item;
  }));
  // Count wording comes from the page (data-count-*), so a translated page needs no script change (D-07).
  const template = visible.length === 1 ? count.dataset.countOne : count.dataset.countOther;
  count.textContent = template.replace('{n}', String(visible.length));
};

form.addEventListener('input', render);
render();
