import calcBoxHtml from './calc-box.html';

export function updateDurabilityBadges(cards, show) {
    const isHighTech = window.location.pathname === '/shopc.php';

    cards.forEach(card => {
        const existingBox = card.querySelector('.gw-shop-calc-box');

        if (!show) {
            if (existingBox) existingBox.style.display = 'none';
            return;
        }

        if (existingBox) {
            existingBox.style.display = 'block';
            return;
        }

        // Жёсткая защита от повторного создания блока в этой карточке
        if (card.dataset.gwCalcDone === '1') return;
        card.dataset.gwCalcDone = '1';

        const text = card.textContent || '';
        const durMatch = text.match(/Прочность:\s*(\d+)/i);
        if (!durMatch) return;
        const maxDur = parseInt(durMatch.at(1), 10);
        if (!maxDur) return;

        const usdMatch = text.match(/Стоимость:\s*\$([\d,]+)/i);
        const eunMatch = text.match(/Стоимость:\s*([\d,]+)\s*EUN/i);

        const price = usdMatch
            ? parseInt(usdMatch.at(1).replace(/,/g, ''), 10)
            : (eunMatch ? parseInt(eunMatch.at(1).replace(/,/g, ''), 10) : 0);

        if (!price) return;

        const wrapper = document.createElement('div');
        wrapper.innerHTML = calcBoxHtml.trim();
        const box = wrapper.firstElementChild;
        if (!box) return;

        const currency = usdMatch ? '$' : '';
        const suffix = usdMatch ? '' : ' EUN';
        const totalDurability = (maxDur * (maxDur + 1)) / 2;
        const costPerDur = price / totalDurability;
        const formattedDurCost = costPerDur >= 100
            ? Math.round(costPerDur).toLocaleString('en-US')
            : costPerDur.toFixed(2);

        box.querySelector('.gw-shop-dur-cost').textContent = `${currency}${formattedDurCost}${suffix} / ед.`;
        box.querySelector('.gw-shop-dur-total').textContent = `(всего ${totalDurability} прочн. до 0/0)`;

        const newRow = box.querySelector('.gw-shop-econ-new');
        const brokenRow = box.querySelector('.gw-shop-econ-broken');

        if (usdMatch && !isHighTech) {
            const newExp = +(price * 0.047).toFixed(1);
            const newReturn = Math.round(price * 0.3);

            box.querySelector('.gw-shop-new-ret').textContent = `$${newReturn.toLocaleString('en-US')}`;
            box.querySelector('.gw-shop-new-exp').textContent = `+${newExp.toLocaleString('en-US')} exp`;

            const brokenExp = +(price * 0.067).toFixed(1);
            const brokenReturn = Math.round(price * 0.1);

            box.querySelector('.gw-shop-brk-ret').textContent = `$${brokenReturn.toLocaleString('en-US')}`;
            box.querySelector('.gw-shop-brk-exp').textContent = `+${brokenExp.toLocaleString('en-US')} exp`;
        } else {
            newRow.style.display = 'none';
            brokenRow.style.display = 'none';
        }

        const durLabel = Array.from(card.querySelectorAll('b')).find(b =>
            /Прочность:/i.test(b.textContent || '')
        );

        if (durLabel) {
            let br = durLabel.nextSibling;
            while (br && br.nodeName !== 'BR') {
                br = br.nextSibling;
            }

            if (br) {
                br.after(box);
            } else {
                durLabel.parentElement.appendChild(box);
            }
        }
    });
}
