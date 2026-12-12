export function getThreadId(tr) {
    const href = tr.querySelector('a[href*="/messages.php?fid="]')?.getAttribute('href') || '';
    const m = href.match(/tid=(\d+)/);
    return m ? m.at(1) : null;
}

export function parseThreadRow(tr) {
    const link = tr.querySelector('a[href*="/messages.php?fid="]');
    if (!link) return null;

    const isPinned = link.querySelector('font.redfont b')?.textContent.trim() === '@';
    if (isPinned) return { isPinned: true };

    const title = link.textContent.trim();
    const islMatch = title.match(/\[([GZOP])\]/i);
    const island = islMatch ? islMatch.at(1).toUpperCase() : 'NONE';

    const rowTypes = [];
    if (/куплю|покупка|скуплю/i.test(title)) rowTypes.push('buy');
    if (/продам|продажа/i.test(title)) rowTypes.push('sell');
    if (rowTypes.length === 0) rowTypes.push('other');

    return { isPinned: false, island, rowTypes };
}
