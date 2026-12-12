const esbuild = require('esbuild');
const AdmZip = require('adm-zip');
const fs = require('fs');
const path = require('path');

const args = process.argv.slice(2);
const isWatch = args.includes('--watch');

const manifest = JSON.parse(fs.readFileSync('manifest.json', 'utf8'));
const version = manifest.version || '1.0';

const releaseName = `gw-helper-v${version}`;
const OUT_DIR = isWatch
    ? path.join('dist', 'default')
    : path.join('releases', releaseName);

const ENTRY_POINT = 'src/content.js';

fs.rmSync(OUT_DIR, { recursive: true, force: true });
fs.mkdirSync(OUT_DIR, { recursive: true });

// Настраиваем manifest.json
const outManifest = { ...manifest };
outManifest.name = 'GWars Helper';
outManifest.description = 'Безопасное UI-расширение для gwars.io (фильтры, сортировка, горячие клавиши)';

outManifest.content_scripts[0].js = ['content.js'];
outManifest.content_scripts[0].css = ['content.css'];
outManifest.action.default_popup = 'popup.html';

// Копируем все иконки из src/common/icons/app в папку icons/ внутри сборки
const ICONS_SRC_DIR = path.join('src', 'common', 'icons', 'app');
const ICONS_OUT_DIR = path.join(OUT_DIR, 'icons');
const iconSizes = ['16', '24', '32', '48', '64', '96', '128', '256', '512'];
const manifestIcons = {};

if (fs.existsSync(ICONS_SRC_DIR)) {
    fs.mkdirSync(ICONS_OUT_DIR, { recursive: true });
    iconSizes.forEach(size => {
        const fileName = `icon-${size}.png`;
        const srcFile = path.join(ICONS_SRC_DIR, fileName);
        if (fs.existsSync(srcFile)) {
            fs.copyFileSync(srcFile, path.join(ICONS_OUT_DIR, fileName));
            manifestIcons[size] = `icons/${fileName}`;
        }
    });
}

if (Object.keys(manifestIcons).length > 0) {
    outManifest.icons = manifestIcons;
    outManifest.action.default_icon = manifestIcons;
} else {
    delete outManifest.icons;
    console.warn(`⚠️ Иконки не найдены в папке: ${ICONS_SRC_DIR}`);
}

fs.writeFileSync(path.join(OUT_DIR, 'manifest.json'), JSON.stringify(outManifest, null, 2));

// Копируем файлы popup и фоновый скрипт
if (fs.existsSync('src/popup/popup.html')) fs.copyFileSync('src/popup/popup.html', path.join(OUT_DIR, 'popup.html'));
if (fs.existsSync('src/popup/popup.css')) fs.copyFileSync('src/popup/popup.css', path.join(OUT_DIR, 'popup.css'));
if (fs.existsSync('src/background.js')) fs.copyFileSync('src/background.js', path.join(OUT_DIR, 'background.js'));

const buildOptions = {
    entryPoints: [ENTRY_POINT],
    bundle: true,
    minify: !isWatch,
    legalComments: 'none',
    loader: { '.html': 'text' },
    outfile: path.join(OUT_DIR, 'content.js'),
};

// Собираем мета-описания модулей из src/pages/*/meta.js
const pagesDir = path.join('src', 'pages');
const featuresList = [];

if (fs.existsSync(pagesDir)) {
    fs.readdirSync(pagesDir, { withFileTypes: true }).forEach(dirent => {
        if (!dirent.isDirectory()) return;
        const metaPath = path.resolve(pagesDir, dirent.name, 'meta.js');
        if (!fs.existsSync(metaPath)) return;

        delete require.cache[require.resolve(metaPath)];
        const meta = require(metaPath);

        if (meta.title && meta.description) {
            featuresList.push({ title: meta.title, description: meta.description });
        }
    });
}

const popupOptions = {
    entryPoints: ['src/popup/popup.js'],
    bundle: true,
    minify: !isWatch,
    legalComments: 'none',
    define: {
        __APP_FEATURES__: JSON.stringify(featuresList)
    },
    outfile: path.join(OUT_DIR, 'popup.js'),
};

async function run() {
    if (isWatch) {
        const ctxContent = await esbuild.context(buildOptions);
        const ctxPopup = await esbuild.context(popupOptions);
        await ctxContent.watch();
        await ctxPopup.watch();
        console.log(`👀 Watch запущен -> ${OUT_DIR}/`);
        return;
    }

    esbuild.buildSync(buildOptions);
    if (fs.existsSync('src/popup/popup.js')) esbuild.buildSync(popupOptions);

    const zip = new AdmZip();
    zip.addLocalFolder(OUT_DIR);
    const zipPath = path.join('releases', `${releaseName}.zip`);
    zip.writeZip(zipPath);

    console.log(`📦 Релизный архив готов: ${zipPath}`);
    console.log(`✅ Сборка завершена -> ${OUT_DIR}`);
}

run();
