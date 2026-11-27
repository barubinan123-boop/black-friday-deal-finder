// Compare tray: lets a shopper pin up to three deals side by side and see the
// best price for the same kind of product at a glance. State lives in one
// Set of deal ids; the tray renders itself from that set.

import { deals, discountPercent, money } from './deals.js';

const MAX_COMPARE = 3;

export const compareIds = new Set();

export function toggleCompare(id) {
  if (compareIds.has(id)) {
    compareIds.delete(id);
  } else if (compareIds.size < MAX_COMPARE) {
    compareIds.add(id);
  }
  return compareIds.has(id);
}

export function compareCount() {
  return compareIds.size;
}

export function renderCompareTray(tray) {
  const picked = deals.filter((d) => compareIds.has(d.id));
  if (picked.length === 0) {
    tray.classList.remove('open');
    tray.innerHTML = '';
    return;
  }
  const best = Math.min(...picked.map((d) => d.price));
  const rows = picked
    .map((d) => {
      const pct = discountPercent(d);
      const crown = d.price === best ? ' <span class="best-tag">cheapest here</span>' : '';
      return (
        '<article class="compare-card">' +
        '<h3>' + escapeHtml(d.title) + '</h3>' +
        '<p class="compare-store">' + escapeHtml(d.store) + ' · ' + escapeHtml(d.category) + '</p>' +
        '<p class="compare-price">' + money(d.price) + ' <s>' + money(d.was) + '</s> <b>−' + pct + '%</b>' + crown + '</p>' +
        '<p class="compare-save">You save ' + money(d.was - d.price) + '</p>' +
        '<p><a href="' + d.url + '" target="_blank" rel="noopener">View at ' + escapeHtml(d.store) + ' ↗</a></p>' +
        '<button type="button" data-remove="' + d.id + '">Remove</button>' +
        '</article>'
      );
    })
    .join('');
  tray.classList.add('open');
  tray.innerHTML =
    '<div class="compare-head"><h2>Compare (' + picked.length + '/' + MAX_COMPARE + ')</h2>' +
    '<button type="button" id="compare-clear">Clear all</button></div>' +
    '<div class="compare-grid">' + rows + '</div>';
}

export function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
