const GITHUB_LATEST_RELEASE_URL = 'https://api.github.com/repos/demidovroma/gwars-helper/releases/latest';

function isNewerVersion(remote, local) {
    const rParts = String(remote).replace(/^v/i, '').split('.').map(Number);
    const lParts = String(local).replace(/^v/i, '').split('.').map(Number);
    const len = Math.max(rParts.length, lParts.length);

    for (let i = 0; i < len; i++) {
        const r = rParts[i] || 0;
        const l = lParts[i] || 0;
        if (r > l) return true;
        if (r < l) return false;
    }
    return false;
}

async function checkUpdatesBadge() {
    const manifest = chrome.runtime.getManifest();

    try {
        const res = await fetch(GITHUB_LATEST_RELEASE_URL, {
            headers: { Accept: 'application/vnd.github+json' },
            cache: 'no-store'
        });
        if (!res.ok) return;

        const data = await res.json();
        if (data.tag_name && isNewerVersion(data.tag_name, manifest.version)) {
            await chrome.action.setBadgeBackgroundColor({ color: '#cc0000' });
            await chrome.action.setBadgeText({ text: '!' });
        } else {
            await chrome.action.setBadgeText({ text: '' });
        }
    } catch (e) {}
}

chrome.runtime.onInstalled.addListener(checkUpdatesBadge);
chrome.runtime.onStartup.addListener(checkUpdatesBadge);
