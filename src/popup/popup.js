const GITHUB_LATEST_RELEASE_URL = 'https://api.github.com/repos/demidovroma/gwars-helper/releases/latest';
const FALLBACK_DOWNLOAD_URL = 'https://github.com/demidovroma/gwars-helper/releases/latest/download/gwars-helper.zip';

function isNewerVersion(remote, local) {
    const cleanRemote = String(remote).replace(/^v/i, '');
    const cleanLocal = String(local).replace(/^v/i, '');

    const rParts = cleanRemote.split('.').map(Number);
    const lParts = cleanLocal.split('.').map(Number);
    const len = Math.max(rParts.length, lParts.length);

    for (let i = 0; i < len; i++) {
        const r = rParts[i] || 0;
        const l = lParts[i] || 0;
        if (r > l) return true;
        if (r < l) return false;
    }
    return false;
}

document.addEventListener('DOMContentLoaded', async () => {
    const manifest = chrome.runtime.getManifest();
    const currentVersion = manifest.version || '1.0';

    const verEl = document.getElementById('version-label');
    if (verEl) {
        verEl.textContent = `Версия ${currentVersion}`;
    }

    const listEl = document.getElementById('features-list');
    if (listEl && typeof __APP_FEATURES__ !== 'undefined' && Array.isArray(__APP_FEATURES__)) {
        listEl.innerHTML = __APP_FEATURES__
            .map(item => `<li><b>${item.title}:</b><br> ${item.description}</li>`)
            .join('');
    }

    // 3. Проверка обновлений через GitHub Releases API
    try {
        const res = await fetch(GITHUB_LATEST_RELEASE_URL, {
            headers: { Accept: 'application/vnd.github+json' },
            cache: 'no-store'
        });
        if (!res.ok) return;

        const data = await res.json();
        const latestTag = data.tag_name;

        if (latestTag && isNewerVersion(latestTag, currentVersion)) {
            if (chrome?.action?.setBadgeText) {
                chrome.action.setBadgeBackgroundColor({ color: '#cc0000' });
                chrome.action.setBadgeText({ text: '!' });
            }

            const banner = document.getElementById('update-banner');
            const numEl = document.getElementById('new-ver-num');
            const linkEl = document.getElementById('update-link');

            if (banner && numEl && linkEl) {
                numEl.textContent = latestTag.replace(/^v/i, '');
                const zipAsset = Array.isArray(data.assets)
                    ? data.assets.find(a => a.name.endsWith('.zip') && !a.name.includes('source'))
                    : null;
                linkEl.href = zipAsset?.browser_download_url || data.html_url || FALLBACK_DOWNLOAD_URL;
                banner.style.display = 'block';
            }
        } else if (chrome?.action?.setBadgeText) {
            chrome.action.setBadgeText({ text: '' });
        }
    } catch (e) {
        // Тихо игнорируем при отсутствии сети или лимите API
    }
});
