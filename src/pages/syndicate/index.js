import './style.css';
import panelHtml from './panel.html';
import { getSetting, mountHelperPanel, saveSetting } from '../../common/utils.js';
import { getLevel, getIsland, hasFullHp, isPlayerInBattle } from './parser.js';

const STORAGE_KEY = 'syndicate_filter_settings';

const DEFAULT_SETTINGS = {
    enabled: true,
    min: 30,
    max: 40,
    islands: ['G', 'Z', 'O', 'P'],
    fullHp: false,
    notInBattle: false
};

export async function initSyndicate() {
    const isLogPage = window.location.pathname === '/syndicate.log.php' ||
        new URLSearchParams(window.location.search).get('page') === 'log';

    const firstTable = document.querySelector('table.bordersupdown') || document.querySelector('form');
    if (!firstTable && !isLogPage) return;

    let settings = await getSetting(STORAGE_KEY, DEFAULT_SETTINGS);
    let isApplying = false;

    const wrapper = document.createElement('div');
    wrapper.innerHTML = panelHtml.trim();
    const panel = wrapper.firstElementChild;

    if (isLogPage) {
        panel.innerHTML = '';
        mountHelperPanel(panel, firstTable);
        return;
    }

    panel.querySelector('#gw-syn-enabled').checked = settings.enabled;
    panel.querySelector('#gw-syn-min').value = String(settings.min);
    panel.querySelector('#gw-syn-max').value = String(settings.max);
    panel.querySelectorAll('.gw-isl-cb').forEach(cb => {
        cb.checked = settings.islands.includes(cb.value);
    });
    panel.querySelector('#gw-syn-full-hp').checked = Boolean(settings.fullHp);
    panel.querySelector('#gw-syn-not-in-battle').checked = Boolean(settings.notInBattle);

    mountHelperPanel(panel, firstTable);

    const statsEl = panel.querySelector('#gw-syn-stats');

    function updateOnlineCounters() {
        document.querySelectorAll('table.bordersupdown').forEach(table => {
            const header = Array.from(table.querySelectorAll('tr')).find(tr => {
                const td = tr.querySelector('td[colspan]');
                return td && /онлайн/i.test(td.textContent);
            });
            if (!header) return;

            const td = header.querySelector('td[colspan]');
            let total = 0;
            let visible = 0;

            table.querySelectorAll('tr').forEach(tr => {
                if (getLevel(tr) === null) return;
                total++;
                if (tr.style.display !== 'none') visible++;
            });

            td.querySelector('.gwfilter-counter')?.remove();
            if (visible === total) return;

            const span = document.createElement('span');
            span.className = 'gwfilter-counter';
            span.textContent = `Фильтр онлайн: ${visible}`;
            td.appendChild(span);
        });
    }

    function applyFilter() {
        if (isApplying) return;
        isApplying = true;

        try {
            const allowedIslands = new Set(settings.islands || []);
            let totalPlayers = 0;
            let shownPlayers = 0;

            document.querySelectorAll('table.bordersupdown tr').forEach(tr => {
                const level = getLevel(tr);
                if (level === null) return;

                totalPlayers++;

                if (!settings.enabled) {
                    tr.style.display = '';
                    shownPlayers++;
                    return;
                }

                let shouldHide = level < settings.min || level > settings.max;

                if (!shouldHide) {
                    const island = getIsland(tr);
                    if (island && !allowedIslands.has(island)) {
                        shouldHide = true;
                    }
                }

                if (!shouldHide && settings.fullHp && !hasFullHp(tr)) {
                    shouldHide = true;
                }

                if (!shouldHide && settings.notInBattle && isPlayerInBattle(tr)) {
                    shouldHide = true;
                }

                tr.style.display = shouldHide ? 'none' : '';
                if (!shouldHide) shownPlayers++;
            });

            statsEl.textContent = settings.enabled ? `Показано: ${shownPlayers} из ${totalPlayers}` : '';
            updateOnlineCounters();
        } finally {
            isApplying = false;
        }
    }

    const handleUpdate = () => {
        settings = {
            enabled: panel.querySelector('#gw-syn-enabled').checked,
            min: Number(panel.querySelector('#gw-syn-min').value) || 0,
            max: Number(panel.querySelector('#gw-syn-max').value) || 99,
            islands: Array.from(panel.querySelectorAll('.gw-isl-cb:checked')).map(cb => cb.value),
            fullHp: panel.querySelector('#gw-syn-full-hp').checked,
            notInBattle: panel.querySelector('#gw-syn-not-in-battle').checked
        };
        saveSetting(STORAGE_KEY, settings);
        applyFilter();
    };

    panel.addEventListener('input', handleUpdate);
    panel.addEventListener('change', handleUpdate);

    applyFilter();

    let timer = null;
    const observer = new MutationObserver(() => {
        if (!chrome?.runtime?.id) {
            observer.disconnect();
            return;
        }
        if (isApplying) return;
        clearTimeout(timer);
        timer = setTimeout(applyFilter, 200);
    });

    observer.observe(document.body, { childList: true, subtree: true });
}