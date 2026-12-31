import './common/global.css';
import { initFerma }        from './pages/ferma';
import { initGolf }         from './pages/golf';
import { initItems }        from './pages/items';
import { initRealty }       from './pages/realty';
import { initShop }         from './pages/shop';
import { initStatlist }     from './pages/statlist';
import { initSyndicate }    from './pages/syndicate';
import { initThreads }      from './pages/threads';
import { initWalk }         from './pages/walk';
import { initWargroupAttacks} from './pages/wargroup';

const routes = {
    '/ferma.php':                   initFerma,
    '/golf.php':                    initGolf,
    '/info.realty.php?id=2':        initRealty,
    '/items.php':                   initItems,
    '/shop.php':                    initShop,
    '/shopc.php':                   initShop,
    '/sshop.php':                   initShop,
    '/statlist.php':                initStatlist,
    '/syndicate.php':               initSyndicate,
    '/syndicate.log.php':           initSyndicate,
    '/threads.php':                 initThreads,
    '/wargroup.php?war=attacks':    initWargroupAttacks,
};

const currentPath = window.location.pathname;
const currentFullUrl = window.location.pathname + window.location.search;

const matchedHandler = Object.entries(routes).find(([route]) => {
    if (route.includes('?')) {
        return currentFullUrl === route || currentFullUrl.startsWith(`${route}&`);
    }
    return currentPath === route;
})?.[1];

if (matchedHandler) {
    matchedHandler();
} else if (currentPath.startsWith('/walk.')) {
    initWalk();
}
