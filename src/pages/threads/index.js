import './style.css';
import panelHtml from './panel.html';
import { getSetting, mountHelperPanel, saveSetting } from '../../common/utils.js';
import { parseThreadRow } from './parser.js';

const STORAGE_KEY = 'threads_filter_settings';
const DEFAULT_SETTINGS = {
    enabled: true,
    islands: ['G', 'Z', 'O', 'P', 'NONE'],
    types: ['buy', 'sell', 'other']
};

export async function initThreads() {
    const firstThreadLink = document.querySelector('a[href*="/messages.php?fid="]');
    const threadsTable = firstThreadLink?.closest('table');
    if (!threadsTable) return;

    const tbody = threadsTable.querySelector('tbody') || threadsTable;
    let settings = await getSetting(STORAGE_KEY, DEFAULT_SETTINGS);

    const wrapper = document.createElement('div');
    wrapper.innerHTML = panelHtml.trim();
    const panel = wrapper.firstElementChild;

    panel.querySelector('#gw-th-enabled').checked = settings.enabled;
    panel.querySelectorAll('.gw-th-isl').forEach(cb => { cb.checked = settings.islands.includes(cb.value); });
    panel.querySelectorAll('.gw-th-type').forEach(cb => { cb.checked = settings.types.includes(cb.value); });

    mountHelperPanel(panel, threadsTable);

    const statsEl = panel.querySelector('#gw-th-stats');

    function applyFilter() {
        const allowedIslands = new Set(settings.islands);
        const allowedTypes = new Set(settings.types);
        let total = 0;
        let shown = 0;
        let visibleIdx = 0;

        tbody.querySelectorAll('tr').forEach(tr => {
            const info = parseThreadRow(tr);
            if (!info) return;
            if (info.isPinned) {
                tr.style.display = '';
                return;
            }

            total++;
            const isVisible = !settings.enabled || (allowedIslands.has(info.island) && info.rowTypes.some(t => allowedTypes.has(t)));
            tr.style.display = isVisible ? '' : 'none';

            if (isVisible) {
                shown++;
                tr.className = visibleIdx % 2 === 0 ? 'greengraybg' : 'greengreenbg';
                visibleIdx++;
            }
        });

        statsEl.textContent = settings.enabled ? `Показано: ${shown} из ${total}` : '';
    }

    panel.addEventListener('change', () => {
        settings = {
            enabled: panel.querySelector('#gw-th-enabled').checked,
            islands: Array.from(panel.querySelectorAll('.gw-th-isl:checked')).map(cb => cb.value),
            types: Array.from(panel.querySelectorAll('.gw-th-type:checked')).map(cb => cb.value)
        };
        saveSetting(STORAGE_KEY, settings);
        applyFilter();
    });

    applyFilter();
}
