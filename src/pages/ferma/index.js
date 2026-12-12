import './style.css';
import panelHtml from './panel.html';
import { getSetting, mountHelperPanel, saveSetting } from '../../common/utils.js';
import { detectFreePlots, isNativeFavorite, isPlantLockedByExp, parsePlantBaseStats, updatePlantCard } from './parser.js';

const ENABLED_KEY = 'ferma_helper_enabled';
const SORT_KEY = 'ferma_sort_mode';
const HIDE_LOCKED_KEY = 'ferma_hide_locked';

export function preparePlantTable(tbl, idx, isRemote = false) {
    tbl.dataset.origIndex = String(idx);
    tbl.dataset.isRemote = isRemote ? '1' : '0';
    tbl.dataset.isLocked = isPlantLockedByExp(tbl) ? '1' : '0';
    tbl.dataset.isFav = isNativeFavorite(tbl) ? '1' : '0';
    const stats = parsePlantBaseStats(tbl);
    if (stats) {
        tbl.dataset.profitHour = String(stats.profitPerHour);
        tbl.dataset.expHour = String(stats.expPerHour);
        tbl.dataset.netProfit = String(stats.netProfit);
    }
}

export function initFerma() {
    let isProcessing = false;

    async function processFermaView() {
        if (isProcessing) return;

        const fermaWindow = document.getElementById('main_ferma_window');
        if (!fermaWindow) return;

        isProcessing = true;
        try {
            let isEnabled = await getSetting(ENABLED_KEY, true);
            let sortMode = await getSetting(SORT_KEY, 'profit');
            let hideLocked = await getSetting(HIDE_LOCKED_KEY, false);
            let plotsCount = detectFreePlots();

            let panel = document.querySelector('.gw-ferma-panel');
            if (!panel) {
                const wrapper = document.createElement('div');
                wrapper.innerHTML = panelHtml.trim();
                panel = wrapper.firstElementChild;

                panel.querySelector('#gw-ferma-enabled').checked = isEnabled;
                const activeRadio = panel.querySelector(`input[name="gw-ferma-sort"][value="${sortMode}"]`);
                if (activeRadio) activeRadio.checked = true;
                panel.querySelector('#gw-ferma-hide-locked').checked = hideLocked;
                panel.querySelector('#gw-ferma-plots').value = String(plotsCount);

                panel.addEventListener('change', (e) => {
                    if (e.target.id === 'gw-ferma-enabled') saveSetting(ENABLED_KEY, e.target.checked);
                    else if (e.target.name === 'gw-ferma-sort') saveSetting(SORT_KEY, e.target.value);
                    else if (e.target.id === 'gw-ferma-hide-locked') saveSetting(HIDE_LOCKED_KEY, e.target.checked);

                    panel._activeRender?.();
                });

                panel.querySelector('#gw-ferma-plots').addEventListener('input', () => {
                    panel.dataset.userEditedPlots = '1';
                    panel._activeRender?.();
                });

                mountHelperPanel(panel, fermaWindow);
            } else if (!panel.dataset.userEditedPlots) {
                panel.querySelector('#gw-ferma-plots').value = String(plotsCount);
            }

            const firstRadio = document.querySelector('input[name="plant_id"]');
            const listContainer = firstRadio?.closest('table')?.parentElement;
            if (!listContainer || listContainer.dataset.gwProcessed === '1') return;

            listContainer.dataset.gwProcessed = '1';
            const mainOuterTable = listContainer.closest('table[width="100%"]') || listContainer.closest('table');

            const existingIds = new Set();
            Array.from(listContainer.querySelectorAll('table')).forEach((tbl, idx) => {
                const radio = tbl.querySelector('input[name="plant_id"]');
                if (!radio) return;
                existingIds.add(radio.value);
                preparePlantTable(tbl, idx, false);
            });

            function renderSortedList() {
                const currentEnabled = panel.querySelector('#gw-ferma-enabled').checked;
                const currentSort = panel.querySelector('input[name="gw-ferma-sort"]:checked')?.value || 'profit';
                const currentHideLocked = panel.querySelector('#gw-ferma-hide-locked').checked;
                const currentPlots = Math.max(1, parseInt(panel.querySelector('#gw-ferma-plots').value, 10) || 1);

                const plantTables = Array.from(listContainer.querySelectorAll('table')).filter(t => t.querySelector('input[name="plant_id"]'));
                plantTables.sort((a, b) => {
                    if (!currentEnabled) return Number(a.dataset.origIndex) - Number(b.dataset.origIndex);

                    const favA = a.dataset.isFav === '1' || isNativeFavorite(a);
                    const favB = b.dataset.isFav === '1' || isNativeFavorite(b);

                    if (favA !== favB) return favA ? -1 : 1;

                    if (currentSort === 'exp') return parseFloat(b.dataset.expHour || '0') - parseFloat(a.dataset.expHour || '0');
                    return parseFloat(b.dataset.profitHour || '0') - parseFloat(a.dataset.profitHour || '0');
                });

                listContainer.innerHTML = '';
                let visibleCount = 0;

                plantTables.forEach(tbl => {
                    const isFav = tbl.dataset.isFav === '1' || isNativeFavorite(tbl);
                    const isRemote = tbl.dataset.isRemote === '1';
                    const isLocked = tbl.dataset.isLocked === '1';
                    const statsLine = tbl.querySelector('.gw-ferma-stats');

                    if (!currentEnabled) {
                        if (isRemote) { tbl.style.display = 'none'; listContainer.appendChild(tbl); return; }
                        tbl.style.display = '';
                        if (statsLine) statsLine.style.display = 'none';
                        if (visibleCount > 0) listContainer.appendChild(document.createElement('br'));
                        listContainer.appendChild(tbl);
                        visibleCount++;
                        return;
                    }

                    // Избранные растения не скрываются фильтром "Скрыть недоступные"
                    if (!isFav && currentHideLocked && isLocked) {
                        tbl.style.display = 'none';
                        listContainer.appendChild(tbl);
                        return;
                    }

                    tbl.style.display = '';
                    if (statsLine) statsLine.style.display = '';
                    updatePlantCard(tbl, currentPlots);
                    if (visibleCount > 0) listContainer.appendChild(document.createElement('br'));
                    listContainer.appendChild(tbl);
                    visibleCount++;
                });
            }

            const api = {
                panel, listContainer, mainOuterTable, existingIds,
                isEnabled: () => panel.querySelector('#gw-ferma-enabled').checked,
                renderSortedList
            };

            panel._activeRender = renderSortedList;
            panel._activeApi = api;

            renderSortedList();
        } finally {
            isProcessing = false;
        }
    }

    processFermaView();
    let timer = null;
    const observer = new MutationObserver(() => {
        if (!chrome?.runtime?.id) {
            observer.disconnect();
            return;
        }
        clearTimeout(timer);
        timer = setTimeout(processFermaView, 150);
    });
    observer.observe(document.body, { childList: true, subtree: true });
}
