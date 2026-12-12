import panelHtml from './panel.html';
import { createEl, getSetting, mountHelperPanel, saveSetting } from '../../common/utils.js';

const STORAGE_KEY = 'shop_helper_settings';
const DEFAULT_SETTINGS = {
    hideLocked: false,
    showCalc: true,
    reverseOrder: false
};

export function initScrollTopButton(shopContainer) {
    if (document.getElementById('gw-scroll-top-btn')) return;

    const btn = createEl('button', {
        id: 'gw-scroll-top-btn',
        className: 'gw-scroll-top-btn',
        type: 'button',
        textContent: '▲ Наверх'
    });

    document.body.appendChild(btn);

    const updatePosition = () => {
        if (!shopContainer) {
            btn.style.left = '20px';
            btn.style.right = 'auto';
            return;
        }
        const rect = shopContainer.getBoundingClientRect();
        if (rect.left > 110) {
            btn.style.right = `${window.innerWidth - rect.left + 12}px`;
            btn.style.left = 'auto';
        } else {
            btn.style.left = '15px';
            btn.style.right = 'auto';
        }
    };

    window.addEventListener('scroll', () => {
        if (window.scrollY > 250) {
            btn.style.display = 'block';
            updatePosition();
        } else {
            btn.style.display = 'none';
        }
    }, { passive: true });

    window.addEventListener('resize', updatePosition, { passive: true });
    btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
}

export async function mountShopUI(cards, onToggleCalc) {
    if (!cards.length || document.querySelector('.gw-shop-panel')) return;

    const shopContainer = document.querySelector('td[width="800"]')?.closest('table') ||
        document.querySelector('table[align="center"]');

    const settings = await getSetting(STORAGE_KEY, DEFAULT_SETTINGS);

    const wrapper = document.createElement('div');
    wrapper.innerHTML = panelHtml.trim();
    const panel = wrapper.firstElementChild;

    const searchInput = panel.querySelector('#gw-shop-search');
    const hideLockedCb = panel.querySelector('#gw-shop-hide-locked');
    const calcCb = panel.querySelector('#gw-shop-cost-per-dur');
    const reverseCb = panel.querySelector('#gw-shop-reverse');
    const statsEl = panel.querySelector('#gw-shop-stats');

    hideLockedCb.checked = settings.hideLocked;
    calcCb.checked = settings.showCalc;
    reverseCb.checked = Boolean(settings.reverseOrder);

    mountHelperPanel(panel, shopContainer || cards.at(0).el);

    // Собираем все карточки в общий flex-контейнер для мгновенного разворота списка
    const cardsContainer = createEl('div', {
        className: `gw-shop-cards-container${reverseCb.checked ? ' is-reversed' : ''}`
    });
    cards.at(0).el.before(cardsContainer);

    cards.forEach(item => {
        if (item.el.nextElementSibling?.tagName === 'BR') {
            item.el.nextElementSibling.remove();
        }
        cardsContainer.appendChild(item.el);
    });

    onToggleCalc(calcCb.checked);

    function applyFilter() {
        const query = searchInput.value.trim().toLowerCase();
        const hideLocked = hideLockedCb.checked;
        let shown = 0;

        cards.forEach(item => {
            let visible = true;
            if (query && !item.name.includes(query)) visible = false;
            if (visible && hideLocked && item.locked) visible = false;

            item.el.style.display = visible ? '' : 'none';
            if (visible) shown++;
        });

        statsEl.textContent = `Показано: ${shown} из ${cards.length}`;
    }

    searchInput.addEventListener('input', applyFilter);
    panel.addEventListener('change', (e) => {
        if (e.target === hideLockedCb || e.target === calcCb || e.target === reverseCb) {
            saveSetting(STORAGE_KEY, {
                hideLocked: hideLockedCb.checked,
                showCalc: calcCb.checked,
                reverseOrder: reverseCb.checked
            });
            if (e.target === calcCb) {
                onToggleCalc(calcCb.checked);
            }
            if (e.target === reverseCb) {
                cardsContainer.classList.toggle('is-reversed', reverseCb.checked);
            }
            applyFilter();
        }
    });

    applyFilter();
}

export function insertCalcBoxAfterDurability(card, box) {
    const durLabel = Array.from(card.querySelectorAll('b')).find(b =>
        /Прочность:/i.test(b.textContent || '')
    );
    if (!durLabel) return;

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
