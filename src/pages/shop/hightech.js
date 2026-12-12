import { createEl } from '../../common/utils.js';
import { insertCalcBoxAfterDurability, mountShopUI } from './common.js';

function getHighTechCards() {
    const cards = [];
    const seen = new Set();

    document.querySelectorAll('td[colspan="2"]').forEach(headerTd => {
        const card = headerTd.closest('table');
        if (!card || seen.has(card) || !/Стоимость:/i.test(card.textContent || '')) return;
        seen.add(card);

        cards.push({
            el: card,
            name: (headerTd.textContent || '').trim().toLowerCase(),
            locked: headerTd.classList.contains('graybg') || Boolean(card.querySelector('td.graylightbg'))
        });
    });

    return cards;
}

function renderHighTechCalcs(cards, show) {
    cards.forEach(({ el: card }) => {
        const existing = card.querySelector('.gw-shop-calc-box');
        if (!show) {
            if (existing) existing.style.display = 'none';
            return;
        }
        if (existing) {
            existing.style.display = 'block';
            return;
        }
        if (card.dataset.gwCalcDone === '1') return;
        card.dataset.gwCalcDone = '1';

        const text = card.textContent || '';
        const eunMatch = text.match(/Стоимость:\s*([\d,]+)\s*EUN/i);
        const durMatch = text.match(/Прочность:\s*(\d+)/i);
        if (!eunMatch || !durMatch) return;

        const price = parseInt(eunMatch.at(1).replace(/,/g, ''), 10);
        const maxDur = parseInt(durMatch.at(1), 10);
        if (!price || !maxDur) return;

        const totalDur = (maxDur * (maxDur + 1)) / 2;
        const perEun = price / totalDur;
        const fmtEun = perEun >= 10 ? Math.round(perEun) : perEun.toFixed(2);

        const box = createEl('div', { className: 'gw-shop-calc-box' }, `
      <div>🛡️ Прочность: <b>${fmtEun} EUN / ед.</b> (всего ${totalDur} прочн. до 0/0)</div>
    `);

        insertCalcBoxAfterDurability(card, box);
    });
}

export async function initHighTechShop() {
    const cards = getHighTechCards();
    await mountShopUI(cards, (show) => renderHighTechCalcs(cards, show));
}
