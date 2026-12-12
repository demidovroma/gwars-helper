export function createEl(tag, attrs = {}, html = '') {
    const el = document.createElement(tag);
    Object.assign(el, attrs);
    if (html) el.innerHTML = html;
    return el;
}

export async function saveSetting(key, value) {
    try {
        if (!chrome?.runtime?.id) return;
        await chrome.storage.local.set({ [key]: value });
    } catch (e) {}
}

export async function getSetting(key, defaultValue = null) {
    try {
        if (!chrome?.runtime?.id) return defaultValue;
        const res = await chrome.storage.local.get(key);
        return res[key] !== undefined ? res[key] : defaultValue;
    } catch (e) {
        return defaultValue;
    }
}

export function attachPanelBrand(panel) {
    if (!panel || panel.querySelector('.gw-panel-brand')) return;

    const iconUrl = chrome?.runtime?.id
        ? chrome.runtime.getURL('icons/icon-48.png')
        : 'https://tardem.ru';

    const brandLink = createEl('a', {
        href: 'https://gw-helper.tardem.ru/',
        target: '_blank',
        rel: 'noopener',
        className: 'gw-panel-brand',
        title: 'GW-Helper — перейти на сайт расширения'
    });

    const img = createEl('img', {
        src: iconUrl,
        alt: 'GW-Helper'
    });

    brandLink.appendChild(img);
    panel.prepend(brandLink);
}

// Единая точка вставки верхней панели на всех страницах (после #chatbar)
export function mountHelperPanel(panel, fallbackEl = null) {
    attachPanelBrand(panel);

    const chatbar = document.getElementById('chatbar');
    if (chatbar) {
        chatbar.after(panel);
        return;
    }
    if (fallbackEl) {
        fallbackEl.before(panel);
    }
}
