import './style.css';

export function initGolf() {
    const clubLinks = Array.from(document.querySelectorAll('a[href*="golf.php?golfclub="]'));
    if (!clubLinks.length) return;

    const clubsMap = new Map();

    clubLinks.forEach(link => {
        const match = link.getAttribute('href').match(/golfclub=(\d+)/);
        if (!match) return;

        const num = match.at(1);
        clubsMap.set(num, link);

        if (!link.dataset.hotkeyAdded) {
            link.dataset.hotkeyAdded = '1';
            const badge = document.createElement('span');
            badge.className = 'gw-golf-hotkey';
            badge.textContent = `[${num}]`;
            link.before(badge);
        }
    });

    // Защита от дублирования обработчика при повторной инициализации
    if (document.body.dataset.gwGolfBound === '1') return;
    document.body.dataset.gwGolfBound = '1';

    document.addEventListener('keydown', (e) => {
        const activeTag = document.activeElement?.tagName;
        if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || document.activeElement?.isContentEditable) {
            return;
        }

        if (e.ctrlKey || e.altKey || e.metaKey || e.repeat) return;

        const targetLink = clubsMap.get(e.key);
        if (targetLink && document.body.contains(targetLink)) {
            e.preventDefault();
            targetLink.click();
        }
    });
}
