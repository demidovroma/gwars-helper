export function getLevel(tr) {
    const cells = tr.querySelectorAll('td');
    if (cells.length < 3) return null;

    for (const td of cells) {
        const m = td.textContent.trim().match(/^\[(\d+)\]\[(\d+)\]$/);
        if (m) return parseInt(m.at(1), 10);
    }
    return null;
}

export function getIsland(tr) {
    for (const td of tr.querySelectorAll('td')) {
        const m = td.textContent.trim().match(/^\[([GZOP])\]$/);
        if (m) return m.at(1);
    }
    return null;
}

export function hasFullHp(tr) {
    for (const td of tr.querySelectorAll('td')) {
        const m = td.textContent.trim().match(/^(\d+)\s*\/\s*(\d+)$/);
        if (m) {
            const cur = parseInt(m.at(1), 10);
            const max = parseInt(m.at(2), 10);
            return max > 0 && (cur / max) >= 0.8;
        }
    }
    return true;
}

export function isPlayerInBattle(tr) {
    if (tr.querySelector('a[href*="warlog.php"]')) return true;

    const tds = tr.querySelectorAll('td');
    const lastTd = tds.item(tds.length - 1);
    const statusImg = lastTd?.querySelector('img');
    if (statusImg) {
        const fileName = (statusImg.getAttribute('src') || '').split('/').pop().toLowerCase();
        if (fileName && fileName !== 'gon.gif') {
            return true;
        }
    }
    return false;
}
