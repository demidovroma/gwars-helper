import cardStatsHtml from './card-stats.html';

export function detectFreePlots() {
    let count = 0;
    document.querySelectorAll('a[href*="ferma.php"]').forEach(a => {
        const href = a.getAttribute('href') || '';
        if (!/[?&]x=\d+/i.test(href)) return;

        const imgs = Array.from(a.querySelectorAll('img'));
        const isFreeGround = imgs.some(img =>
            /\/ferma_hd\/ground\d+\.png/i.test(img.getAttribute('src') || '')
        );
        if (isFreeGround) count++;
    });
    return Math.max(count, 1);
}
export function isPlantLockedByExp(table) {
    return /Не хватает\s+[\d.,]+\s*ед\.\s*опыта/i.test(table.textContent || '');
}

export function isNativeFavorite(table) {
    return Boolean(table.querySelector('img[src*="fav-grn.png"]'));
}

export function parsePlantBaseStats(table) {
    const text = table.textContent || '';
    const costMatch = text.match(/,\s*\$([\d,]+)/);
    const cost = costMatch ? parseInt(costMatch.at(1).replace(/,/g, ''), 10) : 0;

    const timeMatch = text.match(/Время созревания:\s*(\d+)\s*минут/i);
    const minutes = timeMatch ? parseInt(timeMatch.at(1), 10) : 0;

    const rewardMatch = text.match(/Премия за урожай:\s*\$([\d,]+),\s*\+([\d.]+)\s*опыта/i);
    const reward = rewardMatch ? parseInt(rewardMatch.at(1).replace(/,/g, ''), 10) : 0;
    const exp = rewardMatch ? parseFloat(rewardMatch.at(2)) : 0;

    if (!minutes || !reward) return null;

    const netProfit = reward - cost;
    return {
        netProfit,
        profitPerHour: (netProfit / minutes) * 60,
        expPerHour: (exp / minutes) * 60
    };
}

export function updatePlantCard(table, plotsCount) {
    const baseProfitHour = parseFloat(table.dataset.profitHour || '0');
    const baseExpHour = parseFloat(table.dataset.expHour || '0');
    const baseNetProfit = parseFloat(table.dataset.netProfit || '0');
    if (!baseProfitHour && !baseExpHour) return;

    const infoTd = table.querySelectorAll('td').item(1);
    if (!infoTd) return;

    let line = infoTd.querySelector('.gw-ferma-stats');
    if (!line) {
        const wrapper = document.createElement('div');
        wrapper.innerHTML = cardStatsHtml.trim();
        line = wrapper.firstElementChild;
        infoTd.appendChild(line);
    }

    const totalProfitHour = baseProfitHour * plotsCount;
    const totalNetProfit = baseNetProfit * plotsCount;
    const totalExpHour = baseExpHour * plotsCount;
    const sign = totalNetProfit >= 0 ? '+' : '';

    const badgeEl = line.querySelector('.gw-ferma-plots-badge');
    if (plotsCount > 1) {
        badgeEl.textContent = `[×${plotsCount}]`;
        badgeEl.style.display = '';
    } else {
        badgeEl.style.display = 'none';
    }

    const profitEl = line.querySelector('.gw-ferma-profit');
    profitEl.textContent = `${sign}$${totalProfitHour.toFixed(1)}/ч`;
    profitEl.className = `gw-ferma-profit ${totalNetProfit >= 0 ? 'gw-ferma-profit-pos' : 'gw-ferma-profit-neg'}`;

    line.querySelector('.gw-ferma-net').textContent = `(${sign}$${Math.round(totalNetProfit)} за цикл)`;
    line.querySelector('.gw-ferma-exp').textContent = `+${totalExpHour.toFixed(4)} опыта/ч`;
}
