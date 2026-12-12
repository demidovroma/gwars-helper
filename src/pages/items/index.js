import './style.css';
import { createEl, getSetting, saveSetting } from '../../common/utils.js';

const LOCKED_ITEMS_KEY = 'items_locked_iuids';

// Извлекаем уникальный ID экземпляра предмета (iuid) или fallback на ID слота
function getItemUniqueKey(tr) {
    const sendLink = tr.querySelector('a[href*="home.senditem.php"]');
    if (sendLink) {
        const m = (sendLink.getAttribute('href') || '').match(/iuid=(\d+)/);
        if (m) return `iuid_${m.at(1)}`;
    }

    const sellLink = tr.querySelector('a[onclick*="show_sell_window"]');
    if (sellLink) {
        const m = (sellLink.getAttribute('onclick') || '').match(/show_sell_window\([^,]+,\s*\d+\s*,\s*'(\d+)'/);
        if (m) return `iuid_${m.at(1)}`;
    }

    const slotMatch = (tr.id || '').match(/item_tr\d+_(\d+)/);
    return slotMatch ? `slot_${slotMatch.at(1)}` : null;
}

// Скрываем/показываем узлы строк "Передать" и "Продать" внутри контейнера предмета
function toggleDangerActions(container, isLocked) {
    const actionLinks = Array.from(container.querySelectorAll('a')).filter(a => {
        const href = a.getAttribute('href') || '';
        const onclick = a.getAttribute('onclick') || '';
        return href.includes('home.senditem.php') || onclick.includes('show_sell_window');
    });

    actionLinks.forEach(link => {
        // 1. Помечаем саму ссылку
        link.classList.toggle('gw-item-locked-action', isLocked);

        // 2. Скрываем буллит "• " перед ссылкой (если он в текстовом узле)
        const prev = link.previousSibling;
        if (prev && prev.nodeType === Node.TEXT_NODE && prev.textContent.includes('•')) {
            if (!prev.datasetOrigText) prev.datasetOrigText = prev.textContent;
            prev.textContent = isLocked ? '' : prev.datasetOrigText;
        }

        // 3. Скрываем хвост строки (например " [ $40,500 (+6345 exp) ]") и <br> после ссылки
        let next = link.nextSibling;
        while (next && next.nodeName !== 'BR') {
            if (next.nodeType === Node.TEXT_NODE) {
                if (!next.datasetOrigText) next.datasetOrigText = next.textContent;
                next.textContent = isLocked ? '' : next.datasetOrigText;
            } else if (next.nodeType === Node.ELEMENT_NODE) {
                next.classList.toggle('gw-item-locked-action', isLocked);
            }
            next = next.nextSibling;
        }

        if (next && next.nodeName === 'BR') {
            next.classList.toggle('gw-item-locked-action', isLocked);
        }
    });
}

export async function initItems() {
    let lockedSet = new Set(await getSetting(LOCKED_ITEMS_KEY, []));
    let isApplying = false;

    function applyLocks() {
        if (isApplying) return;
        const itemRows = Array.from(document.querySelectorAll('tr[id^="item_tr"]'));
        if (!itemRows.length) return;

        isApplying = true;
        try {
            itemRows.forEach(tr => {
                const key = getItemUniqueKey(tr);
                if (!key) return;

                // Ищем контейнер с position:relative во второй ячейке (где лежит звёздочка star_rate)
                const infoTd = tr.querySelector('td[id^="item_td2_"]') || tr.querySelectorAll('td').item(1);
                const relBox = infoTd?.querySelector('div[style*="position:relative"]') || infoTd;
                if (!relBox) return;

                let lockBtn = relBox.querySelector('.gw-item-lock-btn');
                if (!lockBtn) {
                    lockBtn = createEl('span', {
                        className: 'gw-item-lock-btn',
                        title: 'Заблокировать передачу и продажу предмета'
                    });

                    lockBtn.addEventListener('click', (e) => {
                        e.preventDefault();
                        e.stopPropagation();

                        if (lockedSet.has(key)) {
                            lockedSet.delete(key);
                        } else {
                            lockedSet.add(key);
                        }
                        saveSetting(LOCKED_ITEMS_KEY, Array.from(lockedSet));
                        applyLocks();
                    });

                    relBox.appendChild(lockBtn);
                }

                const isLocked = lockedSet.has(key);
                lockBtn.textContent = isLocked ? '🔒' : '🔓';
                lockBtn.classList.toggle('is-locked', isLocked);
                lockBtn.title = isLocked
                    ? 'Предмет заблокирован (нажмите, чтобы разрешить передачу/продажу)'
                    : 'Заблокировать передачу и продажу предмета';

                tr.classList.toggle('gw-item-locked', isLocked);
                toggleDangerActions(relBox, isLocked);
            });
        } finally {
            isApplying = false;
        }
    }

    applyLocks();

    let timer = null;
    const observer = new MutationObserver(() => {
        if (!chrome?.runtime?.id) {
            observer.disconnect();
            return;
        }
        if (isApplying) return;
        clearTimeout(timer);
        timer = setTimeout(applyLocks, 150);
    });

    observer.observe(document.body, { childList: true, subtree: true });
}

export const SETS_STORAGE_KEY = 'gw_cached_sets_html';

function trySaveSets() {
    const setsPanel = document.getElementById('sets');
    if (!setsPanel) return false;

    const listCell = setsPanel.querySelector('td.greengreenbg');
    if (!listCell) return false;

    // Убираем встроенный onclick="return postdo(...)" со ссылок, так как на /me.php функции postdo нет
    const clone = listCell.cloneNode(true);
    clone.querySelectorAll('a[onclick]').forEach(a => a.removeAttribute('onclick'));

    const formattedHtml = `
        <div class="greenbg_div" style="margin-bottom:2px;" align="center">
            <font color="#990000"><b>Комплекты</b></font>
        </div>
        <div class="greenlightbg_div" style="line-height:1.5; padding:2px 4px;">
            ${clone.innerHTML}
        </div>
    `;

    saveSetting(SETS_STORAGE_KEY, formattedHtml);
    return true;
}

export function initItemsSync() {
    if (trySaveSets()) return;

    const observer = new MutationObserver(() => {
        if (trySaveSets()) {
            observer.disconnect();
        }
    });

    observer.observe(document.documentElement, { childList: true, subtree: true });
}
