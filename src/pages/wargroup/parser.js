export function parseSynList(str) {
    return (str || '')
        .split(/[,;\s]+/)
        .map(s => s.replace(/^#/, '').trim())
        .filter(s => /^\d+$/.test(s));
}

export function getAllSynds(tr) {
    const tds = Array.from(tr.children).filter(el => el.tagName === 'TD');
    const limits = tds[2];
    if (!limits) return [];

    const ids = [];
    limits.querySelectorAll('a[href*="syndicate.php?id="]').forEach(a => {
        const m = a.getAttribute('href').match(/syndicate\.php\?id=(\d+)/);
        if (m) ids.push(m[1]);
    });
    return ids;
}

function getAttackRowText(tr) {
    const tds = Array.from(tr.children).filter(el => el.tagName === 'TD');
    const desc = tds[1] ? tds[1].textContent : '';
    const limits = tds[2] ? tds[2].textContent : '';
    return { desc, limits };
}

export function getAttackTypes(tr) {
    const { desc, limits } = getAttackRowText(tr);
    const types = [];

    if (/уранового\s+рудника/i.test(desc)) types.push('uranium');
    if (/электростанции/i.test(desc)) types.push('power');
    if (/контроль\s+портов/i.test(desc)) types.push('port');
    if (/контроль\s+баров/i.test(desc)) types.push('bars');

    if (/\bvs\s+все\b/i.test(limits) || /\bвсе\s+vs\b/i.test(limits)) {
        types.push('neutral');
    }

    if (/на\s+бункер/i.test(desc)) types.push('bunker');

    const isKnownObject =
        /уранового\s+рудника/i.test(desc) ||
        /электростанции/i.test(desc) ||
        /контроль\s+портов/i.test(desc) ||
        /контроль\s+баров/i.test(desc);

    if (!isKnownObject && /Захват/i.test(desc) && /\[[^\]]*,[^\]]*\]/.test(desc)) {
        types.push('estate');
    }

    return types;
}

export function shouldShowAttackRow(tr, settings) {
    const types = getAttackTypes(tr);
    const matched = types.some(t => settings['show_' + t]);
    if (!matched) return false;

    const wanted = new Set(parseSynList(settings.synList));

    if (wanted.size > 0) {
        const synds = getAllSynds(tr);
        if (!synds.some(n => wanted.has(n))) return false;
    }

    return true;
}

export function getAttackIsland(tr) {
    const mapLink = tr.querySelector('a[href*="/map.php"]');
    if (mapLink) {
        const m = (mapLink.textContent || '').match(/\[([A-Z])\]/);
        if (m) return m.at(1);
    }
    const m = (tr.textContent || '').match(/\[([GZSOP])\]/);
    return m ? m.at(1) : null;
}
