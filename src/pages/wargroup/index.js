import './style.css';
import panelHtml from './panel.html';
import { createEl, getSetting, mountHelperPanel, saveSetting } from '../../common/utils.js';
import { getAllSynds, getAttackIsland, shouldShowAttackRow } from './parser.js';

const STORAGE_KEY = 'wargroup_attacks_settings';

const DEFAULT_SETTINGS = {
    attacksEnabled: false,
    show_uranium: true,
    show_power: true,
    show_port: false,
    show_neutral: true,
    show_estate: false,
    show_bunker: false,
    show_bars: false,
    islands: ['G', 'Z'],
    synList: '',
    onlyWaves: false
};

export async function initWargroupAttacks() {
    const firstTable = document.querySelector('table.withborders');
    if (!firstTable || document.querySelector('.gw-wargroup-panel')) return;

    let settings = await getSetting(STORAGE_KEY, DEFAULT_SETTINGS);
    let isApplying = false;

    const wrapper = document.createElement('div');
    wrapper.innerHTML = panelHtml.trim();
    const panel = wrapper.firstElementChild;

    const savedIslands = Array.isArray(settings.islands) ? settings.islands : ['G', 'Z'];

    panel.querySelector('#gw-atk-enabled').checked = settings.attacksEnabled;
    panel.querySelector('#gw-atk-synds').value = settings.synList || '';
    panel.querySelector('#gw-atk-only-waves').checked = Boolean(settings.onlyWaves);
    panel.querySelectorAll('.gw-atk-type').forEach(cb => {
        cb.checked = Boolean(settings[cb.dataset.key]);
    });
    panel.querySelectorAll('.gw-atk-isl').forEach(cb => {
        cb.checked = savedIslands.includes(cb.value);
    });

    mountHelperPanel(panel, firstTable);
    const statsEl = panel.querySelector('#gw-atk-stats');

    function applyFilter() {
        if (isApplying) return;
        isApplying = true;

        try {
            const attackRows = [];
            document.querySelectorAll('table.withborders tr').forEach(tr => {
                if (!tr.querySelector('span[id^="timer"]')) return;
                if (tr.closest('table') !== tr.closest('table.withborders')) return;
                if (!/\bvs\b/i.test(tr.textContent || '')) return;
                attackRows.push(tr);
            });

            const synCounts = new Map();
            attackRows.forEach(tr => {
                const uniqueSyndsInRow = new Set(getAllSynds(tr));
                uniqueSyndsInRow.forEach(id => {
                    synCounts.set(id, (synCounts.get(id) || 0) + 1);
                });
            });

            const allowedIslands = new Set(settings.islands || ['G', 'Z']);
            let totalAttacks = attackRows.length;
            let shownAttacks = 0;

            attackRows.forEach(tr => {
                tr.querySelectorAll('.gw-wave-badge').forEach(b => b.remove());

                let maxWaveForRow = 0;
                const tds = Array.from(tr.children).filter(el => el.tagName === 'TD');
                const limitsTd = tds.at(2);
                if (limitsTd) {
                    const seenInCell = new Set();
                    limitsTd.querySelectorAll('a[href*="syndicate.php?id="]').forEach(a => {
                        const m = a.getAttribute('href').match(/syndicate\.php\?id=(\d+)/);
                        if (!m) return;
                        const id = m.at(1);
                        const cnt = synCounts.get(id) || 0;
                        if (cnt > maxWaveForRow) maxWaveForRow = cnt;

                        if (cnt >= 2 && !seenInCell.has(id)) {
                            seenInCell.add(id);
                            const badge = createEl('span', {
                                className: 'gw-wave-badge',
                                textContent: `🔥${cnt}`,
                                title: `Волна: у синдиката #${id} сейчас ${cnt} активных боёв одновременно`
                            });
                            a.after(badge);
                        }
                    });
                }

                if (!settings.attacksEnabled) {
                    tr.style.display = '';
                    shownAttacks++;
                    return;
                }

                let shouldShow = shouldShowAttackRow(tr, settings);

                if (shouldShow) {
                    const island = getAttackIsland(tr);
                    if (island && !allowedIslands.has(island)) {
                        shouldShow = false;
                    }
                }

                if (shouldShow && settings.onlyWaves && maxWaveForRow < 2) {
                    shouldShow = false;
                }

                tr.style.display = shouldShow ? '' : 'none';
                if (shouldShow) shownAttacks++;
            });

            statsEl.textContent = settings.attacksEnabled ? `Показано: ${shownAttacks} из ${totalAttacks}` : '';
        } finally {
            isApplying = false;
        }
    }

    const handleUpdate = () => {
        const updated = {
            attacksEnabled: panel.querySelector('#gw-atk-enabled').checked,
            synList: panel.querySelector('#gw-atk-synds').value,
            onlyWaves: panel.querySelector('#gw-atk-only-waves').checked,
            islands: Array.from(panel.querySelectorAll('.gw-atk-isl:checked')).map(cb => cb.value)
        };

        panel.querySelectorAll('.gw-atk-type').forEach(cb => {
            updated[cb.dataset.key] = cb.checked;
        });

        settings = updated;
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
