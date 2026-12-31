import { createEl } from '../../common/utils.js';
import { fetchSyndicateFilteredOnline } from './parser.js';

export function prependRealtyHeaders(headerRow) {
    if (!headerRow || !headerRow.firstElementChild) return;

    const makeTh = (title) => {
        const th = headerRow.firstElementChild.cloneNode(false);
        th.innerHTML = `<b>${title}</b>`;
        th.align = 'center';
        return th;
    };

    // Итоговый порядок: Онлайн | Атака
    headerRow.insertBefore(makeTh('Онлайн'), headerRow.firstElementChild);
    headerRow.insertBefore(makeTh('Атака'), headerRow.firstElementChild);
}

export function renderOnlineCellStats(cell, savedOnline, cacheKey) {
    const infoBox = cell.querySelector('.gw-realty-onln-stats');
    if (!infoBox) return;

    const data = savedOnline[cacheKey];
    if (!data) {
        infoBox.innerHTML = '';
        return;
    }

    const allyLine = data.allyText ? `<div>🤝 ${data.allyText}</div>` : '';
    infoBox.innerHTML = `
        <div title="Уровни ${data.lvlLabel} (обновлено в ${data.updatedAt})">
            👥 Всего: <b>${data.total}</b><br>
            🛡 Не в бою: <b>${data.notInBattle}</b><br>
            ❤️ ХП≥80%: <b>${data.highHp}</b>
        </div>
        ${allyLine}
    `;
}

export function prependRealtyRowCells({ tr, objId, type }) {
    const baseTd = tr.firstElementChild;
    const tdOnline = baseTd.cloneNode(false);
    const tdAttack = baseTd.cloneNode(false);

    tdOnline.classList.add('gw-realty-onln-cell');
    tdOnline.align = 'center';
    tdOnline.style.verticalAlign = 'middle';

    tdAttack.align = 'center';

    const isTargetObject = type === 'uran' || type === 'es';

    if (objId && isTargetObject) {
        const atkLink = createEl('a', {
            href: `https://gwars.io{objId}&attack=1`,
            target: '_blank',
            rel: 'noopener',
            className: 'gw-realty-atk-link',
            textContent: '⚔️ Атака',
            title: 'Открыть страницу нападения на объект'
        });
        tdAttack.appendChild(atkLink);
    }

    // Итоговый порядок в строке: Онлайн | Атака
    tr.insertBefore(tdAttack, baseTd);
    tr.insertBefore(tdOnline, baseTd);

    return tdOnline;
}

export function syncOnlineGroupCells(allItems, { savedOnline, getSettings, onSaveOnline }) {
    allItems.forEach(item => {
        const td = item.tdOnline;
        td.style.display = '';
        td.removeAttribute('rowspan');
        td.innerHTML = '';
        delete td.dataset.cacheKey;
    });

    const visibleItems = allItems.filter(item => item.tr.style.display !== 'none');

    let i = 0;
    while (i < visibleItems.length) {
        const current = visibleItems.at(i);
        const isTarget = current.type === 'uran' || current.type === 'es';

        if (!isTarget || current.synId <= 0) {
            i++;
            continue;
        }

        let spanCount = 1;
        while (
            (i + spanCount) < visibleItems.length &&
            visibleItems.at(i + spanCount).synId === current.synId &&
            visibleItems.at(i + spanCount).type === current.type
            ) {
            spanCount++;
        }

        const masterTd = current.tdOnline;
        if (spanCount > 1) {
            masterTd.setAttribute('rowspan', String(spanCount));
            for (let k = 1; k < spanCount; k++) {
                visibleItems.at(i + k).tdOnline.style.display = 'none';
            }
        }

        const cacheKey = `${current.synId}_${current.type}`;
        const lvlHint = current.type === 'es' ? '10–42 ур.' : '32+ ур.';

        const btn = createEl('button', {
            type: 'button',
            className: 'gw-realty-onln-btn',
            textContent: '🔄 Онлайн',
            title: `Посчитать онлайн синдиката #${current.synId} (${lvlHint})`
        });

        const statsDiv = createEl('div', { className: 'gw-realty-onln-stats' });

        btn.addEventListener('click', async () => {
            btn.disabled = true;
            btn.textContent = '⏳...';
            try {
                const currentSettings = getSettings();
                const allowedIslands = new Set(currentSettings.islands || []);
                const fresh = await fetchSyndicateFilteredOnline(current.synId, current.type, allowedIslands);

                savedOnline[cacheKey] = fresh;
                await onSaveOnline(savedOnline);

                document.querySelectorAll(`.gw-realty-onln-cell[data-cache-key="${cacheKey}"]`).forEach(cell => {
                    renderOnlineCellStats(cell, savedOnline, cacheKey);
                });
            } catch (e) {
                statsDiv.textContent = '❌ Ошибка';
            } finally {
                btn.disabled = false;
                btn.textContent = '🔄 Онлайн';
            }
        });

        masterTd.dataset.cacheKey = cacheKey;
        masterTd.append(btn, statsDiv);
        renderOnlineCellStats(masterTd, savedOnline, cacheKey);

        i += spanCount;
    }
}
