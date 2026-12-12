import { createEl } from '../../common/utils.js';
import { insertCalcBoxAfterDurability, mountShopUI } from './common.js';

function getSyndicateCards() {
    const cards = [];
    const seen = new Set();

    document.querySelectorAll('td[colspan="2"].greengreenbg, td[colspan="2"].graybg').forEach(headerTd => {
        const card = headerTd.closest('table');
        if (!card || seen.has(card) || !/Стоимость:/i.test(card.textContent || '')) return;
        seen.add(card);

        cards.push({
            el: card,
            name: (headerTd.textContent || '').trim().toLowerCase(),
            locked: headerTd.classList.contains('graybg')
        });
    });

    return cards;
}

function renderSyndicateCalcs(cards, show) {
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
        const durMatch = text.match(/Прочность:\s*(\d+)/i);
        if (!durMatch) return;
        const maxDur = parseInt(durMatch.at(1), 10);
        if (!maxDur) return;

        const usdMatch = text.match(/Стоимость:\s*\$([\d,]+)/i);
        const ptsMatch = text.match(/([\d,]+)\s*PTS/i);

        const usdPrice = usdMatch ? parseInt(usdMatch.at(1).replace(/,/g, ''), 10) : 0;
        const ptsPrice = ptsMatch ? parseInt(ptsMatch.at(1).replace(/,/g, ''), 10) : 0;
        if (!usdPrice && !ptsPrice) return;

        const totalDur = (maxDur * (maxDur + 1)) / 2;
        const parts = [];

        if (usdPrice) {
            const perUsd = usdPrice / totalDur;
            parts.push(`$${perUsd >= 100 ? Math.round(perUsd).toLocaleString('en-US') : perUsd.toFixed(2)}`);
        }
        if (ptsPrice) {
            const perPts = ptsPrice / totalDur;
            parts.push(`${perPts >= 10 ? Math.round(perPts) : perPts.toFixed(2)} PTS`);
        }

        const box = createEl('div', { className: 'gw-shop-calc-box' }, `
      <div>🛡️ Прочность: <b>${parts.join(' + ')} / ед.</b> (всего ${totalDur} прочн. до 0/0)</div>
    `);

        insertCalcBoxAfterDurability(card, box);
    });
}

export async function initSyndicateShop() {
    const cards = getSyndicateCards();
    await mountShopUI(cards, (show) => renderSyndicateCalcs(cards, show));
}
