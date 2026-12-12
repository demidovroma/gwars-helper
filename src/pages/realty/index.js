import './style.css';
import panelHtml from './panel.html';
import { getSetting, mountHelperPanel, saveSetting } from '../../common/utils.js';

const STORAGE_KEY = 'realty_filter_settings';
const DEFAULT_SETTINGS = {
    enabled: true,
    types: ['uran', 'es'],
    islands: ['G', 'Z', 'S'],
    onlyNeutral: false
};

export async function initRealty() {
    const realtyTable = Array.from(document.querySelectorAll('table.withborders')).find(t =>
        Boolean(t.querySelector('a[href*="/object.php?id="]'))
    );
    if (!realtyTable || document.querySelector('.gw-realty-panel')) return;

    let settings = await getSetting(STORAGE_KEY, DEFAULT_SETTINGS);

    const wrapper = document.createElement('div');
    wrapper.innerHTML = panelHtml.trim();
    const panel = wrapper.firstElementChild;

    panel.querySelector('#gw-realty-enabled').checked = settings.enabled;
    panel.querySelectorAll('.gw-realty-type').forEach(cb => {
        cb.checked = settings.types.includes(cb.value);
    });
    panel.querySelectorAll('.gw-realty-isl').forEach(cb => {
        cb.checked = settings.islands.includes(cb.value);
    });
    panel.querySelector('#gw-realty-only-neutral').checked = Boolean(settings.onlyNeutral);

    mountHelperPanel(panel, realtyTable);
    const statsEl = panel.querySelector('#gw-realty-stats');

    const rows = Array.from(realtyTable.querySelectorAll('tr')).slice(1);

    const parsedRows = rows.map(tr => {
        const text = tr.textContent || '';
        const isUran = /Урановый\s+рудник/i.test(text);
        const isEs = /Электростанция/i.test(text);
        const type = isUran ? 'uran' : (isEs ? 'es' : 'other');

        const islMatch = text.match(/\[([A-Z])\]/);
        const island = islMatch ? islMatch.at(1) : 'OTHER';

        const synLink = tr.querySelector('a[href*="syndicate.php?id="]');
        const isNeutral = !synLink && (isUran || isEs);

        if (isNeutral) {
            tr.classList.add('gw-realty-neutral');
        }

        return { tr, type, island, isNeutral, synLink };
    });

    function applyFilter() {
        const allowedTypes = new Set(settings.types);
        const allowedIslands = new Set(settings.islands);
        let total = 0;
        let shown = 0;

        parsedRows.forEach(item => {
            if (item.type === 'other') {
                item.tr.style.display = settings.enabled ? 'none' : '';
                return;
            }
            total++;

            if (!settings.enabled) {
                item.tr.style.display = '';
                shown++;
                return;
            }

            let visible = allowedTypes.has(item.type) && allowedIslands.has(item.island);
            if (visible && settings.onlyNeutral && !item.isNeutral) {
                visible = false;
            }

            item.tr.style.display = visible ? '' : 'none';
            if (visible) shown++;
        });

        statsEl.textContent = settings.enabled ? `Показано: ${shown} из ${total}` : '';
    }

    panel.addEventListener('change', () => {
        settings = {
            enabled: panel.querySelector('#gw-realty-enabled').checked,
            types: Array.from(panel.querySelectorAll('.gw-realty-type:checked')).map(cb => cb.value),
            islands: Array.from(panel.querySelectorAll('.gw-realty-isl:checked')).map(cb => cb.value),
            onlyNeutral: panel.querySelector('#gw-realty-only-neutral').checked
        };
        saveSetting(STORAGE_KEY, settings);
        applyFilter();
    });

    applyFilter();
}
