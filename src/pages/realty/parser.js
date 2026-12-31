import { getIsland, getLevel, hasFullHp, isPlayerInBattle } from '../syndicate/parser.js';

// Считаем онлайн синдиката по правилам объектов: ЭС (10-42 ур.), Уран (32+ ур.)
export async function fetchSyndicateFilteredOnline(synId, objectType, allowedIslands) {
    const url = `${window.location.origin}/syndicate.php?id=${encodeURIComponent(synId)}`;
    const res = await fetch(url, { credentials: 'same-origin' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const html = new TextDecoder('windows-1251').decode(await res.arrayBuffer());
    const doc = new DOMParser().parseFromString(html, 'text/html');

    const minLvl = objectType === 'es' ? 10 : 32;
    const maxLvl = objectType === 'es' ? 42 : 99;

    let totalByFilter = 0;
    let notInBattleCount = 0;
    let highHpCount = 0;

    doc.querySelectorAll('table.bordersupdown tr').forEach(tr => {
        const level = getLevel(tr);
        if (level === null) return;
        if (level < minLvl || level > maxLvl) return;

        const island = getIsland(tr);
        if (island && allowedIslands.size > 0 && !allowedIslands.has(island)) return;

        totalByFilter++;
        if (!isPlayerInBattle(tr)) notInBattleCount++;
        if (hasFullHp(tr)) highHpCount++;
    });

    let allyText = '';
    const fullText = doc.body?.textContent || '';
    const allyMatch = fullText.match(/Союзный\s+синдикат\s*:?\s*([^\n(]+(?:\(\d+\))?)/i);
    if (allyMatch) {
        allyText = allyMatch.at(1).trim();
    }

    return {
        total: totalByFilter,
        notInBattle: notInBattleCount,
        highHp: highHpCount,
        lvlLabel: objectType === 'es' ? '10–42' : '32+',
        allyText,
        updatedAt: new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })
    };
}
