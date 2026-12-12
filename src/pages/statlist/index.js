import './style.css';
import panelHtml from './panel.html';
import { getSetting, mountHelperPanel, saveSetting } from '../../common/utils.js';

const STORAGE_KEY = 'statlist_filter_settings';
const DEFAULT_SETTINGS = {
    enabled: true,
    sortMode: 'price',
    islands: ['G', 'Z'],
    hideUnavailable: true
};

export function getSectorPriority(tr) {
    const mapLink = tr.querySelector('a[href*="/map.php"]');
    if (!mapLink) return 99;
    const style = (mapLink.getAttribute('style') || '').toLowerCase().replace(/\s+/g, '');
    if (style.includes('#ff0404') || style.includes('font-weight:bold')) return 1;
    if (style.includes('#ed7c02') || style.includes('color:')) return 2;
    return 3;
}

export function getRowIsland(tr) {
    const firstTd = tr.querySelector('td');
    if (!firstTd) return null;
    const m = (firstTd.textContent || '').match(/\[([A-Z])\]/);
    return m ? m.at(1) : null;
}

export function isUnavailableRow(tr) {
    return Boolean(tr.querySelector('s'));
}

export function getPrice(tr) {
    const tds = tr.querySelectorAll('td');
    return tds.length < 3 ? 0 : parseInt(tds.item(2).textContent.replace(/\D/g, ''), 10) || 0;
}

export function getAmount(tr) {
    const tds = tr.querySelectorAll('td');
    return tds.length < 3 ? 0 : parseInt(tds.item(1).textContent.replace(/\D/g, ''), 10) || 0;
}

export async function initStatlist() {
    const tables = Array.from(document.querySelectorAll('table.withborders')).filter(t =>
        Boolean(t.querySelector('a[href*="/map.php"]'))
    );
    if (!tables.length || document.querySelector('.gw-statlist-panel')) return;

    tables.forEach(t => {
        Array.from(t.querySelectorAll('tr')).forEach((tr, i) => {
            tr.dataset.origIndex = String(i);
        });
    });

    let settings = await getSetting(STORAGE_KEY, DEFAULT_SETTINGS);

    const wrapper = document.createElement('div');
    wrapper.innerHTML = panelHtml.trim();
    const panel = wrapper.firstElementChild;

    panel.querySelector('#gw-stat-enabled').checked = settings.enabled;
    const activeRadio = panel.querySelector(`input[name="gw-stat-sort"][value="${settings.sortMode}"]`);
    if (activeRadio) activeRadio.checked = true;
    panel.querySelectorAll('.gw-stat-isl').forEach(cb => {
        cb.checked = settings.islands.includes(cb.value);
    });
    panel.querySelector('#gw-stat-hide-unavail').checked = settings.hideUnavailable;

    // Единая вставка панели сразу после #chatbar (с запасным вариантом перед первой таблицей)
    mountHelperPanel(panel, tables.at(0));

    function applySortAndFilter() {
        const allowedIslands = new Set(settings.islands || []);

        tables.forEach(table => {
            const tbody = table.querySelector('tbody') || table;
            const allRows = Array.from(tbody.querySelectorAll(':scope > tr'));
            const headerText = allRows.slice(0, 2).map(r => r.textContent || '').join(' ');
            const isSellTable = /купить/i.test(headerText);

            const paginationRows = allRows.filter(tr => Boolean(tr.querySelector('td.greenwhitebg[colspan="3"]')));
            const bottomPaginationRow = paginationRows.length > 1 ? paginationRows.at(-1) : null;

            const dataRows = allRows.filter(tr => tr.querySelector('a[href*="/map.php"]'));
            dataRows.sort((a, b) => {
                if (!settings.enabled) return Number(a.dataset.origIndex) - Number(b.dataset.origIndex);

                const pDiff = getSectorPriority(a) - getSectorPriority(b);
                if (pDiff !== 0) return pDiff;

                const priceDiff = isSellTable ? getPrice(b) - getPrice(a) : getPrice(a) - getPrice(b);
                const amtDiff = getAmount(b) - getAmount(a);

                if (settings.sortMode === 'amount') {
                    if (amtDiff !== 0) return amtDiff;
                    if (priceDiff !== 0) return priceDiff;
                } else {
                    if (priceDiff !== 0) return priceDiff;
                    if (amtDiff !== 0) return amtDiff;
                }

                return Number(a.dataset.origIndex) - Number(b.dataset.origIndex);
            });

            let visibleIdx = 0;
            dataRows.forEach(tr => {
                let hideRow = false;

                if (settings.enabled) {
                    if (settings.hideUnavailable && isUnavailableRow(tr)) {
                        hideRow = true;
                    }
                    if (!hideRow) {
                        const island = getRowIsland(tr);
                        if (island && !allowedIslands.has(island)) {
                            hideRow = true;
                        }
                    }
                }

                tr.style.display = hideRow ? 'none' : '';
                if (!hideRow) {
                    const bg = visibleIdx % 2 === 0 ? 'greenlightbg' : 'greengreenbg';
                    tr.querySelectorAll('td').forEach(td => { td.className = bg; });
                    visibleIdx++;
                }
                tbody.appendChild(tr);
            });

            if (bottomPaginationRow) {
                tbody.appendChild(bottomPaginationRow);
            }
        });
    }

    panel.addEventListener('change', () => {
        settings = {
            enabled: panel.querySelector('#gw-stat-enabled').checked,
            sortMode: panel.querySelector('input[name="gw-stat-sort"]:checked')?.value || 'price',
            islands: Array.from(panel.querySelectorAll('.gw-stat-isl:checked')).map(cb => cb.value),
            hideUnavailable: panel.querySelector('#gw-stat-hide-unavail').checked
        };
        saveSetting(STORAGE_KEY, settings);
        applySortAndFilter();
    });

    applySortAndFilter();
}
