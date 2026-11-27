// Deal Beacon's front end: renders the deal board, wires up search, the
// category / store / discount filters, sorting and the compare tray, and
// keeps the result count honest. No network requests: all data is local.

import { deals, discountPercent, money, checkedLabel, CATEGORIES, STORES } from './deals.js';
import { toggleCompare, renderCompareTray, escapeHtml } from './compare.js';

const board = document.getElementById('board');
const countLine = document.getElementById('count-line');
const searchBox = document.getElementById('search');
const categorySelect = document.getElementById('filter-category');
const storeSelect = document.getElementById('filter-store');
const discountSelect = document.getElementById('filter-discount');
const signalSelect = document.getElementById('filter-signal');
const sortSelect = document.getElementById('sort');
const tray = document.getElementById('compare-tray');
const topList = document.getElementById('top-deals');

const SIGNAL_LABEL = {
  'new-low': 'New low',
  strong: 'Strong price',
  routine: 'Routine sale',
};

const SIGNAL_CLASS = {
  'new-low': 'signal-new',
  strong: 'signal-strong',
  routine: 'signal-routine',
};

function fillOptions(select, values) {
  for (const value of values) {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = value;
    select.appendChild(option);
  }
}

fillOptions(categorySelect, CATEGORIES);
fillOptions(storeSelect, STORES);

function currentFilters() {
  return {
    query: searchBox.value.trim().toLowerCase(),
    category: categorySelect.value,
    store: storeSelect.value,
    minDiscount: Number(discountSelect.value),
    signal: signalSelect.value,
    sort: sortSelect.value,
  };
}

function applyFilters(list, f) {
  let out = list.filter((d) => {
    if (f.category !== 'all' && d.category !== f.category) return false;
    if (f.store !== 'all' && d.store !== f.store) return false;
    if (f.signal !== 'all' && d.signal !== f.signal) return false;
    if (discountPercent(d) < f.minDiscount) return false;
    if (f.query) {
      const hay = (d.title + ' ' + d.store + ' ' + d.category).toLowerCase();
      if (!hay.includes(f.query)) return false;
    }
    return true;
  });
  const byDiscount = (a, b) => discountPercent(b) - discountPercent(a);
  const byPrice = (a, b) => a.price - b.price;
  const bySaving = (a, b) => b.was - b.price - (a.was - a.price);
  if (f.sort === 'discount') out.sort(byDiscount);
  else if (f.sort === 'price-low') out.sort(byPrice);
  else if (f.sort === 'price-high') out.sort((a, b) => b.price - a.price);
  else if (f.sort === 'saving') out.sort(bySaving);
  else if (f.sort === 'new-low-first') {
    const rank = { 'new-low': 0, strong: 1, routine: 2 };
    out.sort((a, b) => rank[a.signal] - rank[b.signal] || byDiscount(a, b));
  }
  return out;
}

function dealCard(d) {
  const pct = discountPercent(d);
  const article = document.createElement('article');
  article.className = 'deal';
  article.dataset.id = d.id;
  article.innerHTML =
    '<p class="deal-top"><span class="category">' + escapeHtml(d.category) + '</span>' +
    '<span class="signal ' + SIGNAL_CLASS[d.signal] + '">' + SIGNAL_LABEL[d.signal] + '</span></p>' +
    '<h3>' + escapeHtml(d.title) + '</h3>' +
    '<p class="store">at <strong>' + escapeHtml(d.store) + '</strong></p>' +
    '<p class="prices"><span class="price">' + money(d.price) + '</span> ' +
    '<s class="was">' + money(d.was) + '</s> ' +
    '<span class="off">−' + pct + '%</span></p>' +
    '<p class="save">You save ' + money(d.was - d.price) + '</p>' +
    '<p class="why">' + escapeHtml(d.why) + '</p>' +
    '<p class="meta">Checked ' + checkedLabel(d.checked) + '<br>Source: ' + escapeHtml(d.source) + '</p>' +
    '<p class="actions"><a class="go" href="' + d.url + '" target="_blank" rel="noopener">View deal at ' + escapeHtml(d.store) + ' ↗</a></p>' +
    '<p class="actions"><button type="button" class="compare-btn" data-compare="' + d.id + '">Compare</button></p>';
  return article;
}

function renderTopDeals() {
  const best = [...deals].sort((a, b) => discountPercent(b) - discountPercent(a)).slice(0, 3);
  topList.innerHTML = best
    .map((d, i) => {
      const pct = discountPercent(d);
      return (
        '<li><span class="rank">#' + (i + 1) + '</span> <strong>' + escapeHtml(d.title) + '</strong> — ' +
        money(d.price) + ' at ' + escapeHtml(d.store) + ' <b>−' + pct + '%</b></li>'
      );
    })
    .join('');
}

function render() {
  const f = currentFilters();
  const shown = applyFilters(deals, f);
  board.replaceChildren(...shown.map(dealCard));
  const newLows = deals.filter((d) => d.signal === 'new-low').length;
  countLine.textContent =
    'Showing ' + shown.length + ' of ' + deals.length + ' deals · ' +
    newLows + ' new lows · ' + STORES.length + ' stores · prices checked 27 Nov 2026';
  if (shown.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'empty';
    empty.textContent = 'No deals match those filters. Loosen the discount or clear the search.';
    board.appendChild(empty);
  }
  renderCompareTray(tray);
  updateCompareButtons();
}

function updateCompareButtons() {
  for (const btn of document.querySelectorAll('[data-compare]')) {
    const active = Boolean(tray.querySelector('[data-remove="' + btn.dataset.compare + '"]'));
    btn.textContent = active ? '✓ In compare' : 'Compare';
    btn.classList.toggle('active', active);
  }
}

board.addEventListener('click', (event) => {
  const btn = event.target.closest('[data-compare]');
  if (!btn) return;
  toggleCompare(btn.dataset.compare);
  renderCompareTray(tray);
  updateCompareButtons();
});

tray.addEventListener('click', (event) => {
  if (event.target.id === 'compare-clear') {
    for (const id of [...document.querySelectorAll('[data-remove]')].map((b) => b.dataset.remove)) {
      toggleCompare(id);
    }
    render();
    return;
  }
  const remove = event.target.closest('[data-remove]');
  if (remove) {
    toggleCompare(remove.dataset.remove);
    renderCompareTray(tray);
    updateCompareButtons();
  }
});

for (const control of [searchBox, categorySelect, storeSelect, discountSelect, signalSelect, sortSelect]) {
  control.addEventListener('input', render);
}

document.getElementById('reset-filters').addEventListener('click', () => {
  searchBox.value = '';
  categorySelect.value = 'all';
  storeSelect.value = 'all';
  discountSelect.value = '0';
  signalSelect.value = 'all';
  sortSelect.value = 'new-low-first';
  render();
});

renderTopDeals();
render();
