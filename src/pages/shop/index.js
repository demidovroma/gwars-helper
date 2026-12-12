import './style.css';
import { initScrollTopButton } from './common.js';
import { initGosShop } from './gos.js';
import { initSyndicateShop } from './syndicate.js';
import { initHighTechShop } from './hightech.js';

export async function initShop() {
    const shopContainer = document.querySelector('td[width="800"]')?.closest('table') ||
        document.querySelector('table[align="center"]');

    initScrollTopButton(shopContainer);

    const path = window.location.pathname;
    if (path === '/shop.php') {
        await initGosShop();
    } else if (path === '/sshop.php') {
        await initSyndicateShop();
    } else if (path === '/shopc.php') {
        await initHighTechShop();
    }
}
