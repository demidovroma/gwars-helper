import './style.css';
import panelHtml from './panel.html';
import { createEl, getSetting, saveSetting } from '../../common/utils.js';

const STORAGE_KEY = 'walk_bot_highlights';

const DEFAULT_SETTINGS = {
    enabled: true,
    percents: ['70', '80'],
    mapScale: 100
};

function parseBotsFromScripts() {
    const bots = [];
    const scripts = Array.from(document.querySelectorAll('script'));
    const combinedCode = scripts.map(s => s.textContent || '').join('\n');

    const blocks = combinedCode.split(/users\[(\d+)\]\s*=\s*new\s+Array\(\);/);

    for (let i = 1; i < blocks.length; i += 2) {
        const idx = blocks.at(i);
        const body = blocks.at(i + 1) || '';

        if (!/['"]type['"]\]\s*=\s*['"]bot['"]/.test(body)) continue;

        const xMatch = body.match(/['"]x['"]\]\s*=\s*(\d+)/);
        const yMatch = body.match(/['"]y['"]\]\s*=\s*(\d+)/);
        const infoMatch = body.match(/['"]info['"]\]\s*=\s*['"]([^'"]*)['"]/);
        const floatMatch = body.match(/['"]floatinfo['"]\]\s*=\s*['"]([^'"]*)['"]/);

        const info = infoMatch ? infoMatch.at(1) : '';
        const floatInfo = floatMatch ? floatMatch.at(1) : '';

        const pctMatch = floatInfo.match(/(\d+)%/) || info.match(/(\d+)%/);
        const percent = pctMatch ? pctMatch.at(1) : 'unknown';

        bots.push({
            idx,
            x: xMatch ? xMatch.at(1) : null,
            y: yMatch ? yMatch.at(1) : null,
            percent
        });
    }

    return bots;
}

// Масштабирование миникарты и красной точки игрока
function applyMinimapScale(scalePercent) {
    const mapImg = document.querySelector('img[src*="/img/mapsnavy/"]');
    if (!mapImg) return;

    const wrapper = mapImg.parentElement;
    const markerDiv = wrapper?.querySelector('div[style*="position:absolute"]');
    const markerImg = markerDiv?.querySelector('img');

    if (!mapImg.dataset.origW) {
        mapImg.dataset.origW = String(parseInt(mapImg.getAttribute('width') || '198', 10));
        mapImg.dataset.origH = String(parseInt(mapImg.getAttribute('height') || '198', 10));
    }

    const factor = Math.max(50, Number(scalePercent) || 100) / 100;
    const origW = Number(mapImg.dataset.origW);
    const origH = Number(mapImg.dataset.origH);

    mapImg.style.width = `${Math.round(origW * factor)}px`;
    mapImg.style.height = `${Math.round(origH * factor)}px`;

    if (markerDiv) {
        if (!markerDiv.dataset.origTop) {
            markerDiv.dataset.origTop = String(parseFloat(markerDiv.style.top) || 0);
            markerDiv.dataset.origLeft = String(parseFloat(markerDiv.style.left) || 0);
        }
        const origTop = Number(markerDiv.dataset.origTop);
        const origLeft = Number(markerDiv.dataset.origLeft);

        markerDiv.style.top = `${Math.round(origTop * factor)}px`;
        markerDiv.style.left = `${Math.round(origLeft * factor)}px`;

        if (markerImg) {
            const dotSize = Math.max(3, Math.round(3 * factor));
            markerImg.style.width = `${dotSize}px`;
            markerImg.style.height = `${dotSize}px`;
        }
    }
}

export async function initWalk() {
    let settings = await getSetting(STORAGE_KEY, DEFAULT_SETTINGS);
    let isApplying = false;

    function applyHighlight() {
        if (isApplying) return;
        const walkTable = document.getElementById('walk_table');
        if (!walkTable) return;

        isApplying = true;
        try {
            const bots = parseBotsFromScripts();

            const foundPercents = new Set(['60', '70', '80', '90', '100', '110', '120', '130', '150', '180', '190']);
            bots.forEach(b => {
                if (b.percent !== 'unknown') foundPercents.add(b.percent);
            });
            const sortedPercents = Array.from(foundPercents).sort((a, b) => Number(a) - Number(b));

            if (!document.getElementById('gw-walk-panel')) {
                const wrapper = document.createElement('div');
                wrapper.innerHTML = panelHtml.trim();
                const panel = wrapper.firstElementChild;

                panel.querySelector('#gw-walk-enabled').checked = settings.enabled;
                const pctGroup = panel.querySelector('#gw-walk-percents-group');

                sortedPercents.forEach(pct => {
                    const checked = settings.percents.includes(pct) ? 'checked' : '';
                    const label = createEl('label', { className: 'gw-walk-chip' },
                        `<input type="checkbox" value="${pct}" class="gw-walk-pct" ${checked}>${pct}%`
                    );
                    pctGroup.appendChild(label);
                });

                const currentScale = String(settings.mapScale || 100);
                const scaleRadio = panel.querySelector(`input[name="gw-walk-mapscale"][value="${currentScale}"]`) ||
                    panel.querySelector('input[name="gw-walk-mapscale"][value="100"]');
                if (scaleRadio) scaleRadio.checked = true;

                const chatForm = document.getElementById('chatform');
                const rightContentTd = chatForm?.closest('table')?.parentElement;

                if (rightContentTd) {
                    rightContentTd.prepend(panel);
                } else {
                    walkTable.before(panel);
                }

                panel.addEventListener('change', () => {
                    settings = {
                        enabled: panel.querySelector('#gw-walk-enabled').checked,
                        percents: Array.from(panel.querySelectorAll('.gw-walk-pct:checked')).map(cb => cb.value),
                        mapScale: Number(panel.querySelector('input[name="gw-walk-mapscale"]:checked')?.value || 100)
                    };
                    saveSetting(STORAGE_KEY, settings);
                    applyHighlight();
                });
            }

            applyMinimapScale(settings.mapScale || 100);

            walkTable.querySelectorAll('.gw-bot-highlighted').forEach(el => {
                el.classList.remove('gw-bot-highlighted');
            });

            document.querySelectorAll('.gw-float-highlighted').forEach(el => {
                el.classList.remove('gw-float-highlighted');
            });

            const allowedSet = new Set(settings.percents);
            let highlightedCount = 0;

            if (settings.enabled) {
                bots.forEach(bot => {
                    if (!allowedSet.has(bot.percent) || !bot.x || !bot.y) return;

                    const img = walkTable.querySelector(`img[onmouseover*="overat(${bot.x},${bot.y})"]`);
                    const cell = img?.closest('td') || img;

                    if (cell) {
                        cell.classList.add('gw-bot-highlighted');
                        highlightedCount++;
                    }

                    const floatDiv = document.getElementById(`floatlayer${bot.idx}`);
                    if (floatDiv) {
                        floatDiv.classList.add('gw-float-highlighted');
                    }
                });
            }

            const statsEl = document.getElementById('gw-walk-stats');
            if (statsEl) {
                statsEl.textContent = settings.enabled ? `${highlightedCount} из ${bots.length}` : '';
            }
        } finally {
            isApplying = false;
        }
    }

    applyHighlight();

    let timer = null;
    const observer = new MutationObserver(() => {
        if (!chrome?.runtime?.id) {
            observer.disconnect();
            return;
        }
        if (isApplying) return;
        clearTimeout(timer);
        timer = setTimeout(applyHighlight, 100);
    });

    observer.observe(document.body, { childList: true, subtree: true });
}
