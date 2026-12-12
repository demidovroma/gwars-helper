import calcBoxHtml from './calc-box.html';
import { insertCalcBoxAfterDurability, mountShopUI } from './common.js';

function getGosCards() {
    const cards = [];
    const seen = new Set();

    document.querySelectorAll('td[colspan="2"] > a[href*="/item.php?item_id="]').forEach(link => {
        const headerTd = link.parentElement;
        const card = headerTd?.closest('table');
        if (!card || seen.has(card)) return;
        seen.add(card);

        cards.push({
            el: card,
            name: (link.textContent || '').trim().toLowerCase(),
            locked: headerTd.classList.contains('graybg')
        });
    });

    return cards;
}

function renderGosCalcs(cards, show) {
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
        const priceMatch = text.match(/Стоимость:\s*\$([\d,]+)/i);
        const durMatch = text.match(/Прочность:\s*(\d+)/i);
        if (!priceMatch || !durMatch) return;

        const price = parseInt(priceMatch.at(1).replace(/,/g, ''), 10);
        const maxDur = parseInt(durMatch.at(1), 10);
        if (!price || !maxDur) return;

        const totalDur = (maxDur * (maxDur + 1)) / 2;
        const costPerDur = price / totalDur;
        const fmtDur = costPerDur >= 100 ? Math.round(costPerDur).toLocaleString('en-US') : costPerDur.toFixed(2);

        const newExp = +(price * 0.047).toFixed(1);
        const newRet = Math.round(price * 0.3);
        const brkExp = +(price * 0.067).toFixed(1);
        const brkRet = Math.round(price * 0.1);

        const wrapper = document.createElement('div');
        wrapper.innerHTML = calcBoxHtml.trim();
        const box = wrapper.firstElementChild;

        box.querySelector('.gw-shop-dur-cost').textContent = `$${fmtDur} / ед.`;
        box.querySelector('.gw-shop-dur-total').textContent = `(всего ${totalDur} прочн. до 0/0)`;
        box.querySelector('.gw-shop-new-ret').textContent = `$${newRet.toLocaleString('en-US')}`;
        box.querySelector('.gw-shop-new-exp').textContent = `+${newExp.toLocaleString('en-US')} exp`;
        box.querySelector('.gw-shop-brk-ret').textContent = `$${brkRet.toLocaleString('en-US')}`;
        box.querySelector('.gw-shop-brk-exp').textContent = `+${brkExp.toLocaleString('en-US')} exp`;

        insertCalcBoxAfterDurability(card, box);
    });
}

export async function initGosShop() {
    const cards = getGosCards();
    await mountShopUI(cards, (show) => renderGosCalcs(cards, show));
}
