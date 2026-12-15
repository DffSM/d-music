/* === YTM_THEMED_RELOAD_MODAL_START === */
;(function () {
    if (window.__ytmThemedReloadInstalled) return;
    window.__ytmThemedReloadInstalled = true;

    // Hilangkan dialog putih bawaan Chromium ("Leave site?" / "Reload site?") di seluruh navigasi & akun
    try {
        const origPreventDefault = Event.prototype.preventDefault;
        Event.prototype.preventDefault = function () {
            if (this && this.type === 'beforeunload') {
                return;
            }
            return origPreventDefault.apply(this, arguments);
        };
    } catch (_) {}

    try {
        if (typeof BeforeUnloadEvent !== 'undefined') {
            Object.defineProperty(BeforeUnloadEvent.prototype, 'returnValue', {
                configurable: true,
                get: function () { return ''; },
                set: function () {}
            });
        }
    } catch (_) {}

    window.addEventListener('beforeunload', function (e) {
        try { e.stopImmediatePropagation(); } catch (_) {}
    }, true);

    window.__ytmExecuteCleanReload = function () {
        try { window.onbeforeunload = null; } catch (_) {}
        window.location.reload();
    };

    function showYtmDarkDialog(opts) {
        const existing = document.getElementById('ytm-reload-modal-overlay');
        if (existing) existing.remove();

        const overlay = document.createElement('div');
        overlay.id = 'ytm-reload-modal-overlay';
        Object.assign(overlay.style, {
            position: 'fixed',
            inset: '0',
            zIndex: '2147483646',
            background: 'rgba(7, 8, 12, 0.74)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: '"Segoe UI", sans-serif',
            opacity: '0',
            transition: 'opacity 0.18s ease'
        });

        const card = document.createElement('div');
        Object.assign(card.style, {
            width: '348px',
            maxWidth: 'calc(100vw - 32px)',
            background: '#121318',
            border: '1px solid rgba(255, 255, 255, 0.12)',
            borderRadius: '14px',
            padding: '20px',
            color: '#f4f4f5',
            boxShadow: '0 24px 60px rgba(0, 0, 0, 0.78)',
            transform: 'scale(0.95)',
            transition: 'transform 0.18s cubic-bezier(0.22, 1, 0.36, 1)'
        });

        const headerRow = document.createElement('div');
        Object.assign(headerRow.style, {
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            marginBottom: '10px'
        });

        const badge = document.createElement('div');
        Object.assign(badge.style, {
            width: '32px',
            height: '32px',
            borderRadius: '9px',
            background: 'rgba(255, 42, 109, 0.14)',
            border: '1px solid rgba(255, 42, 109, 0.35)',
            color: '#ff2a6d',
            display: 'grid',
            placeItems: 'center',
            fontSize: '15px',
            fontWeight: '700',
            flexShrink: '0'
        });
        badge.textContent = opts.icon || '↻';

        const titleEl = document.createElement('div');
        Object.assign(titleEl.style, {
            fontSize: '15px',
            fontWeight: '700',
            color: '#ffffff'
        });
        titleEl.textContent = opts.title || 'D-Music';

        headerRow.appendChild(badge);
        headerRow.appendChild(titleEl);

        const descEl = document.createElement('div');
        Object.assign(descEl.style, {
            fontSize: '12.5px',
            lineHeight: '1.5',
            color: '#a1a1aa',
            marginBottom: '18px'
        });
        descEl.textContent = opts.message || '';

        const btnRow = document.createElement('div');
        Object.assign(btnRow.style, {
            display: 'flex',
            justifyContent: 'flex-end',
            gap: '8px'
        });

        const closeModal = () => {
            document.removeEventListener('keydown', onKey);
            overlay.style.opacity = '0';
            card.style.transform = 'scale(0.95)';
            setTimeout(() => overlay.remove(), 160);
        };

        const cancelBtn = document.createElement('button');
        cancelBtn.type = 'button';
        cancelBtn.textContent = opts.cancelText || 'Cancel';
        Object.assign(cancelBtn.style, {
            padding: '7px 14px',
            borderRadius: '8px',
            border: '1px solid rgba(255, 255, 255, 0.12)',
            background: 'rgba(255, 255, 255, 0.06)',
            color: '#d4d4d8',
            fontSize: '12.5px',
            fontWeight: '600',
            cursor: 'pointer'
        });
        cancelBtn.onmouseenter = () => { cancelBtn.style.background = 'rgba(255, 255, 255, 0.12)'; };
        cancelBtn.onmouseleave = () => { cancelBtn.style.background = 'rgba(255, 255, 255, 0.06)'; };
        cancelBtn.onclick = closeModal;

        const confirmBtn = document.createElement('button');
        confirmBtn.type = 'button';
        confirmBtn.textContent = opts.confirmText || 'Continue';
        Object.assign(confirmBtn.style, {
            padding: '7px 16px',
            borderRadius: '8px',
            border: 'none',
            background: '#ff2a6d',
            color: '#ffffff',
            fontSize: '12.5px',
            fontWeight: '600',
            cursor: 'pointer',
            boxShadow: '0 4px 14px rgba(255, 42, 109, 0.35)'
        });
        confirmBtn.onmouseenter = () => { confirmBtn.style.background = '#ff437e'; };
        confirmBtn.onmouseleave = () => { confirmBtn.style.background = '#ff2a6d'; };
        confirmBtn.onclick = () => {
            confirmBtn.disabled = true;
            closeModal();
            if (typeof opts.onConfirm === 'function') opts.onConfirm();
        };

        const onKey = (e) => {
            if (e.key === 'Escape') { e.preventDefault(); closeModal(); }
            if (e.key === 'Enter') { e.preventDefault(); confirmBtn.click(); }
        };
        document.addEventListener('keydown', onKey);

        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) closeModal();
        });

        btnRow.appendChild(cancelBtn);
        btnRow.appendChild(confirmBtn);
        card.appendChild(headerRow);
        card.appendChild(descEl);
        card.appendChild(btnRow);
        overlay.appendChild(card);
        document.body.appendChild(overlay);

        requestAnimationFrame(() => {
            overlay.style.opacity = '1';
            card.style.transform = 'scale(1)';
            confirmBtn.focus();
        });
    }

    window.__ytmPromptPluginReload = function (pluginName, enabled) {
        const stateText = typeof enabled === 'boolean' ? (enabled ? 'enabled' : 'disabled') : 'updated';
        showYtmDarkDialog({
            icon: '↻',
            title: 'Reload D-Music?',
            message: pluginName
                ? pluginName + ' has been ' + stateText + '. Reload now to apply the changes?'
                : 'Your plugin changes have been saved. Reload now to apply them?',
            cancelText: 'Later',
            confirmText: 'Reload Now',
            onConfirm: () => window.__ytmExecuteCleanReload()
        });
    };

    // Tampilkan konfirmasi bertema D-Music saat pengguna memilih Logout / Switch Account
    let bypassAccountPrompt = false;
    document.addEventListener('click', function (e) {
        if (bypassAccountPrompt) return;
        const item = e.target && e.target.closest
            ? e.target.closest('ytd-compact-link-renderer, tp-yt-paper-item, a[href*="logout"], a[href*="AccountChooser"]')
            : null;
        if (!item) return;

        const inAccountMenu = Boolean(item.closest('ytd-multi-page-menu-renderer, tp-yt-iron-dropdown'));
        if (!inAccountMenu) return;

        const href = (item.getAttribute('href') || (item.querySelector('a') && item.querySelector('a').href) || '').toLowerCase();
        const label = (item.textContent || '').trim().toLowerCase();

        const isLogout = href.includes('logout') || /\b(logout|sign out|keluar)\b/.test(label);
        const isSwitch = href.includes('accountchooser') || /\b(switch account|ganti akun)\b/.test(label);

        if (!isLogout && !isSwitch) return;

        e.preventDefault();
        e.stopImmediatePropagation();

        showYtmDarkDialog({
            icon: '⇄',
            title: isLogout ? 'Sign Out of D-Music?' : 'Switch Account?',
            message: isLogout
                ? 'You will be signed out from your YouTube Music account in D-Music.'
                : 'Open Google account switcher to change your active D-Music account?',
            cancelText: 'Cancel',
            confirmText: isLogout ? 'Sign Out' : 'Switch Account',
            onConfirm: () => {
                bypassAccountPrompt = true;
                setTimeout(() => { bypassAccountPrompt = false; }, 1500);
                const clickable = item.querySelector('a, tp-yt-paper-item') || item;
                clickable.click();
            }
        });
    }, true);
})();
/* === YTM_THEMED_RELOAD_MODAL_END === */

/* === YTM_PERSISTENT_PLUGIN_STATE_START === */
;(function () {
    const CFG_CACHE_KEY = 'ytm_studio_config_cache_v1';
    const DEFAULT_ENABLED = ['AdBlocker-Pro.js', 'Anti-AutoPause.js', 'Album-Motion-FX.js', 'Played-History.js'];

    window.__ytmReadCachedStudioCfg = function () {
        if (window.__ytmStudioCfg && typeof window.__ytmStudioCfg === 'object') {
            return window.__ytmStudioCfg;
        }
        try {
            const raw = window.localStorage.getItem(CFG_CACHE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed && typeof parsed === 'object') return parsed;
            }
        } catch (_) {}
        return null;
    };

    window.__ytmWriteCachedStudioCfg = function (cfg) {
        if (!cfg || typeof cfg !== 'object') return;
        window.__ytmStudioCfg = cfg;
        try {
            window.localStorage.setItem(CFG_CACHE_KEY, JSON.stringify(cfg));
            if (Array.isArray(cfg.enabledPlugins)) {
                window.localStorage.setItem(
                    'ytm_plugin_album_motion_fx',
                    cfg.enabledPlugins.includes('Album-Motion-FX.js') ? '1' : '0'
                );
            }
            if (typeof cfg.albumMotionPreset === 'string' && cfg.albumMotionPreset) {
                window.localStorage.setItem('ytm_plugin_album_motion_preset', cfg.albumMotionPreset);
            }
        } catch (_) {}
    };

    window.__ytmIsPluginEnabled = function (pluginFilename) {
        const cfg = window.__ytmReadCachedStudioCfg();
        if (cfg && Array.isArray(cfg.enabledPlugins)) {
            return cfg.enabledPlugins.includes(pluginFilename);
        }
        return DEFAULT_ENABLED.includes(pluginFilename);
    };
})();
/* === YTM_PERSISTENT_PLUGIN_STATE_END === */

/* === YTM_POPUP_ZOOM_FIX_START === */
// Fix YouTube Music dropdown & dialog positioning under non-default UI Scale (html zoom)
;(function () {
    if (window.top !== window.self) return;
    if (window.__ytmPopupZoomFixInstalled) return;
    window.__ytmPopupZoomFixInstalled = true;

    const OVERLAY_TAGS = new Set(['tp-yt-iron-dropdown', 'tp-yt-paper-dialog']);
    const POS_PROPS = ['left', 'top', 'right', 'bottom', 'maxWidth', 'maxHeight'];

    function getHtmlZoom() {
        try {
            const z = parseFloat(getComputedStyle(document.documentElement).zoom);
            if (Number.isFinite(z) && z > 0.05) return z;
        } catch (_) {}
        return 1;
    }

    function compensateOverlay(el) {
        if (!el || el.nodeType !== 1) return;
        const tag = el.tagName ? el.tagName.toLowerCase() : '';
        if (!OVERLAY_TAGS.has(tag)) return;

        const z = getHtmlZoom();
        if (Math.abs(z - 1) <= 0.005) {
            for (let i = 0; i < POS_PROPS.length; i++) {
                delete el.dataset['ytmZoomComp_' + POS_PROPS[i]];
            }
            return;
        }

        for (let i = 0; i < POS_PROPS.length; i++) {
            const prop = POS_PROPS[i];
            const raw = el.style[prop];
            const key = 'ytmZoomComp_' + prop;
            if (!raw || !raw.endsWith('px')) {
                delete el.dataset[key];
                continue;
            }
            if (el.dataset[key] === raw) continue;
            const num = parseFloat(raw);
            if (!Number.isFinite(num)) continue;
            const adjusted = (num / z).toFixed(2) + 'px';
            el.dataset[key] = adjusted;
            el.style[prop] = adjusted;
        }
    }

    function refitOpenOverlays() {
        document.querySelectorAll('tp-yt-iron-dropdown[opened], tp-yt-paper-dialog[opened]').forEach((el) => {
            if (typeof el.refit === 'function') {
                try { el.refit(); } catch (_) {}
            }
            compensateOverlay(el);
        });
    }

    const observer = new MutationObserver((mutations) => {
        for (let i = 0; i < mutations.length; i++) {
            const m = mutations[i];
            const target = m.target;
            if (!target || target.nodeType !== 1) continue;

            if (target === document.documentElement && m.attributeName === 'style') {
                refitOpenOverlays();
                continue;
            }

            const tag = target.tagName ? target.tagName.toLowerCase() : '';
            if (OVERLAY_TAGS.has(tag)) {
                compensateOverlay(target);
                if (m.attributeName === 'opened') {
                    requestAnimationFrame(() => compensateOverlay(target));
                }
            }
        }
    });

    const startObserver = () => {
        const root = document.documentElement || document.body;
        if (!root) return;
        observer.observe(root, {
            attributes: true,
            attributeFilter: ['style', 'opened'],
            subtree: true
        });
    };

    if (document.documentElement) {
        startObserver();
    } else {
        window.addEventListener('DOMContentLoaded', startObserver, { once: true });
    }
})();

/* === YTM_POPUP_ZOOM_FIX_END === */



/* === YTM_ROOT_ADBLOCK_START === */
;(function () {
    if (window.__ytmRootAdblockInstalled) return;
    window.__ytmRootAdblockInstalled = true;

    function isAdblockEnabled() {
        if (typeof window.__ytmIsPluginEnabled === 'function') {
            return window.__ytmIsPluginEnabled('AdBlocker-Pro.js');
        }
        try {
            const raw = window.localStorage.getItem('ytm_studio_config_cache_v1');
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed && Array.isArray(parsed.enabledPlugins)) {
                    return parsed.enabledPlugins.includes('AdBlocker-Pro.js');
                }
            }
        } catch (_) {}
        return true;
    }

    const AD_OBJECT_KEYS = [
        'adPlacements',
        'playerAds',
        'adSlots',
        'adBreakHeartbeatParams'
    ];

    const AD_RENDERER_KEYS = [
        'adSlotRenderer',
        'promotedSparklesWebRenderer',
        'promotedVideoRenderer',
        'bannerPromoRenderer',
        'statementBannerRenderer',
        'mealbarPromoRenderer',
        'ytmusicMealbarPromoRenderer',
        'ytmusicStatementBannerRenderer',
        'inFeedAdLayoutRenderer'
    ];

    const AD_URL_PATTERNS = [
        'doubleclick.net',
        'googlesyndication.com',
        'googleadservices.com',
        '/pagead/',
        '/api/stats/ads',
        '/ptracking',
        '/pcs/activeview'
    ];

    function isAdUrl(url) {
        if (!url) return false;
        const u = String(url);
        for (let i = 0; i < AD_URL_PATTERNS.length; i++) {
            if (u.includes(AD_URL_PATTERNS[i])) return true;
        }
        return false;
    }

    function hasAdRendererKey(item) {
        if (!item || typeof item !== 'object') return false;
        for (let i = 0; i < AD_RENDERER_KEYS.length; i++) {
            if (Object.prototype.hasOwnProperty.call(item, AD_RENDERER_KEYS[i])) {
                return true;
            }
        }
        return false;
    }

    function pruneAdsDeep(node, seen) {
        if (!node || typeof node !== 'object') return node;
        if (seen.has(node)) return node;
        seen.add(node);

        if (Array.isArray(node)) {
            for (let i = node.length - 1; i >= 0; i--) {
                const entry = node[i];
                if (hasAdRendererKey(entry)) {
                    node.splice(i, 1);
                } else if (entry && typeof entry === 'object') {
                    pruneAdsDeep(entry, seen);
                }
            }
            return node;
        }

        for (let i = 0; i < AD_OBJECT_KEYS.length; i++) {
            const k = AD_OBJECT_KEYS[i];
            if (Object.prototype.hasOwnProperty.call(node, k)) {
                delete node[k];
            }
        }

        const keys = Object.keys(node);
        for (let i = 0; i < keys.length; i++) {
            const val = node[keys[i]];
            if (val && typeof val === 'object') {
                pruneAdsDeep(val, seen);
            }
        }
        return node;
    }

    // 1. Intercept JSON.parse hanya saat AdBlocker aktif
    const origJsonParse = JSON.parse;
    JSON.parse = function (text, reviver) {
        const result = origJsonParse.apply(this, arguments);
        if (
            isAdblockEnabled() &&
            typeof text === 'string' &&
            (
                text.includes('adPlacements') ||
                text.includes('playerAds') ||
                text.includes('adSlots') ||
                text.includes('PromoRenderer') ||
                text.includes('adSlotRenderer')
            )
        ) {
            try {
                pruneAdsDeep(result, new WeakSet());
            } catch (_) {}
        }
        return result;
    };

    // 2. Intercept window.fetch hanya saat AdBlocker aktif
    const origFetch = window.fetch;
    if (typeof origFetch === 'function') {
        window.fetch = async function (input, init) {
            if (!isAdblockEnabled()) {
                return origFetch.apply(this, arguments);
            }
            const url = typeof input === 'string' ? input : (input && input.url) || '';
            if (isAdUrl(url)) {
                return new Response('', { status: 204, statusText: 'No Content' });
            }

            const response = await origFetch.apply(this, arguments);
            if (
                url.includes('/youtubei/v1/player') ||
                url.includes('/youtubei/v1/next') ||
                url.includes('/youtubei/v1/browse') ||
                url.includes('/youtubei/v1/get_watch')
            ) {
                try {
                    const cloned = response.clone();
                    const rawText = await cloned.text();
                    const parsed = JSON.parse(rawText);
                    const headers = new Headers(response.headers);
                    headers.delete('content-length');
                    return new Response(JSON.stringify(parsed), {
                        status: response.status,
                        statusText: response.statusText,
                        headers
                    });
                } catch (_) {
                    return response;
                }
            }
            return response;
        };
    }

    // 3. Intercept XMLHttpRequest hanya saat AdBlocker aktif
    const origXhrOpen = XMLHttpRequest.prototype.open;
    const origXhrSend = XMLHttpRequest.prototype.send;
    XMLHttpRequest.prototype.open = function (method, url) {
        this.__ytmReqUrl = String(url || '');
        return origXhrOpen.apply(this, arguments);
    };
    XMLHttpRequest.prototype.send = function (body) {
        if (isAdblockEnabled() && isAdUrl(this.__ytmReqUrl)) {
            Object.defineProperty(this, 'readyState', { value: 4 });
            Object.defineProperty(this, 'status', { value: 204 });
            Object.defineProperty(this, 'responseText', { value: '' });
            setTimeout(() => {
                if (typeof this.onreadystatechange === 'function') this.onreadystatechange();
                if (typeof this.onload === 'function') this.onload();
            }, 0);
            return;
        }
        return origXhrSend.apply(this, arguments);
    };

    // 4. Sinkronkan CSS penyembunyi banner iklan sesuai status AdBlocker
    function syncAdblockStyles() {
        const existing = document.getElementById('ytm-root-adblock-css');
        if (!isAdblockEnabled()) {
            if (existing) existing.remove();
            return;
        }
        if (existing) return;
        const style = document.createElement('style');
        style.id = 'ytm-root-adblock-css';
        style.appendChild(document.createTextNode([
            'ytmusic-mealbar-promo-renderer,',
            'ytmusic-statement-banner-renderer,',
            'ytmusic-full-width-promo-renderer,',
            'ytd-ad-slot-renderer,',
            '.ytp-ad-module,',
            '.ytp-ad-overlay-container,',
            '.ytp-ad-player-overlay,',
            '.ytp-ad-image-overlay,',
            '#player-ads {',
            '  display: none !important;',
            '  visibility: hidden !important;',
            '}'
        ].join('\n')));
        (document.head || document.documentElement).appendChild(style);
    }

    if (document.documentElement) {
        syncAdblockStyles();
    } else {
        window.addEventListener('DOMContentLoaded', syncAdblockStyles, { once: true });
    }
    setInterval(syncAdblockStyles, 1500);
})();
/* === YTM_ROOT_ADBLOCK_END === */

(function () {
    if (window.__ytmStudioBridgeInitialized) return;
    window.__ytmStudioBridgeInitialized = true;

    function getTauriInvoke() {
        return window.__TAURI__ && window.__TAURI__.core && window.__TAURI__.core.invoke
            ? window.__TAURI__.core.invoke
            : null;
    }

    function getTauriWin() {
        return window.__TAURI__ && window.__TAURI__.window && window.__TAURI__.window.getCurrentWindow
            ? window.__TAURI__.window.getCurrentWindow()
            : null;
    }

    async function waitForTauri(timeoutMs) {
        const start = Date.now();
        while (!getTauriInvoke() && Date.now() - start < timeoutMs) {
            await new Promise(r => setTimeout(r, 50));
        }
        return getTauriInvoke();
    }

    const defaultCfg = {
        activeTheme: 'dynamic-album',
        glassOpacity: 0.96,
        acrylicBlur: false,
        zoomFactor: 1.0,
        albumMotionPreset: 'flip3d',
        layout: {
            hideUpgrade: true,
            hideSidebar: false,
            hideVideo: false,
            hideCast: false,
            floatingPlayer: false
        },
        enabledPlugins: ['AdBlocker-Pro.js', 'Anti-AutoPause.js', 'Album-Motion-FX.js', 'Played-History.js']
    };

    function cleanTrackMeta(rawArtist, rawTrack) {
        if (rawArtist && typeof rawArtist === 'object') {
            const obj = rawArtist;
            rawTrack = obj.track || obj.title || obj.name || '';
            rawArtist = obj.artist || obj.author || '';
        }
        const track = String(rawTrack || '')
            .replace(/\s*[\(\[]\s*(official|lyrics|lirik|audio|video|mv|visualizer|live|remaster|explicit).*?[\)\]]/gi, '')
            .trim();
        const artist = String(rawArtist || '').split('•')[0].split('&')[0].split(',')[0].trim();
        return { track, artist };
    }

    function getActiveSongMetaFromDOM() {
        const titleEl = document.querySelector('ytmusic-player-bar .title.ytmusic-player-bar');
        const bylineEl = document.querySelector('ytmusic-player-bar .byline.ytmusic-player-bar');
        const rawTrack = titleEl ? (titleEl.textContent || '').trim() : '';
        let rawArtist = '';
        if (bylineEl) {
            const firstLink = bylineEl.querySelector('a');
            rawArtist = firstLink ? (firstLink.textContent || '').trim() : (bylineEl.textContent || '').split('•')[0].trim();
        }
        return cleanTrackMeta(rawArtist, rawTrack);
    }

    function requestLyricsViaTauriEvent(artist, track) {
        return new Promise((resolve) => {
            const ev = window.__TAURI__ && window.__TAURI__.event;
            if (!ev || !ev.emit || !ev.listen) {
                resolve(null);
                return;
            }
            const reqId = 'lrc_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
            let settled = false;
            let unlistenFn = null;

            const timer = setTimeout(() => {
                if (!settled) {
                    settled = true;
                    if (unlistenFn) unlistenFn();
                    resolve(null);
                }
            }, 6000);

            ev.listen('ytm-res-lyrics', (event) => {
                const data = event && event.payload;
                if (!settled && data && data.reqId === reqId) {
                    settled = true;
                    clearTimeout(timer);
                    if (unlistenFn) unlistenFn();
                    resolve(data.lyrics || null);
                }
            }).then((unlisten) => {
                unlistenFn = unlisten;
                ev.emit('ytm-req-lyrics', { reqId, artist, track });
            }).catch(() => {
                if (!settled) {
                    settled = true;
                    clearTimeout(timer);
                    resolve(null);
                }
            });
        });
    }

    function deepQueryAll(root, selector, out) {
        const acc = out || [];
        if (!root) return acc;
        try {
            if (root.querySelectorAll) {
                root.querySelectorAll(selector).forEach(el => acc.push(el));
            }
            const all = root.querySelectorAll ? root.querySelectorAll('*') : [];
            all.forEach(el => {
                if (el.shadowRoot) deepQueryAll(el.shadowRoot, selector, acc);
            });
        } catch {}
        return acc;
    }

    function extractLyricsFromDom() {
        const playerPage = document.querySelector('ytmusic-player-page');
        if (!playerPage) return null;

        const timedLines = deepQueryAll(playerPage, 'ytmusic-timed-lyrics-line-renderer, ytmusic-timed-lyrics-renderer .lyrics-line');
        if (timedLines.length > 0) {
            const lines = [];
            timedLines.forEach(node => {
                const txt = (node.innerText || node.textContent || '').trim();
                if (txt && !txt.toLowerCase().startsWith('sumber:') && !txt.toLowerCase().startsWith('source:')) {
                    lines.push(txt);
                }
            });
            const joined = lines.join('\n').trim();
            if (joined.length > 20) return joined;
        }

        const descNodes = deepQueryAll(playerPage, 'ytmusic-description-shelf-renderer #description, ytmusic-description-shelf-renderer yt-formatted-string.description');
        for (const node of descNodes) {
            const text = (node.innerText || node.textContent || '').trim();
            const lower = text.toLowerCase();
            if (
                text.length > 20 &&
                !lower.includes('lyrics not available') &&
                !lower.includes('lirik tidak tersedia') &&
                !lower.includes('tidak ada lirik')
            ) {
                return text;
            }
        }
        return null;
    }

    async function scrapeYouTubeMusicNativeLyrics() {
        try {
            const playerPage = document.querySelector('ytmusic-player-page');
            if (!playerPage) return null;

            const toggleBtn = document.querySelector('ytmusic-player-bar .toggle-player-page-button, ytmusic-player-bar tp-yt-paper-icon-button.toggle-player-page-button');
            const wasPlayerOpen = playerPage.hasAttribute('player-page-open');

            if (!wasPlayerOpen && toggleBtn) {
                toggleBtn.click();
                await new Promise(r => setTimeout(r, 500));
            }

            let lyricsTab = null;
            let allTabs = [];
            for (let attempt = 0; attempt < 15; attempt++) {
                allTabs = deepQueryAll(playerPage, 'tp-yt-paper-tab');
                lyricsTab = allTabs.find(t => {
                    const label = (t.innerText || t.textContent || '').trim().toLowerCase();
                    return label === 'lirik' || label === 'lyrics';
                }) || allTabs[1] || null;

                if (
                    lyricsTab &&
                    !lyricsTab.hasAttribute('disabled') &&
                    lyricsTab.getAttribute('aria-disabled') !== 'true'
                ) {
                    break;
                }
                await new Promise(r => setTimeout(r, 200));
            }

            if (!lyricsTab || lyricsTab.hasAttribute('disabled') || lyricsTab.getAttribute('aria-disabled') === 'true') {
                if (!wasPlayerOpen && toggleBtn) toggleBtn.click();
                return null;
            }

            const prevSelectedTab = allTabs.find(t => t.classList.contains('iron-selected') || t.getAttribute('aria-selected') === 'true');
            const wasLyricsSelected = prevSelectedTab === lyricsTab;

            if (!wasLyricsSelected) {
                lyricsTab.click();
            }

            let foundLyrics = null;
            for (let i = 0; i < 18; i++) {
                await new Promise(r => setTimeout(r, 200));
                foundLyrics = extractLyricsFromDom();
                if (foundLyrics) break;
            }

            if (!wasLyricsSelected && prevSelectedTab) {
                prevSelectedTab.click();
            }
            if (!wasPlayerOpen && toggleBtn) {
                setTimeout(() => toggleBtn.click(), 120);
            }

            return foundLyrics;
        } catch {}
        return null;
    }

    
    function parseLrcLines(rawText) {
        const lines = String(rawText || '').split(/\r?\n/);
        const parsed = [];
        const timeRegex = /\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]/g;
        for (const line of lines) {
            const matches = [...line.matchAll(timeRegex)];
            const cleanText = line.replace(timeRegex, '').trim();
            if (!cleanText || cleanText.startsWith('by ') || cleanText.startsWith('ti:') || cleanText.startsWith('ar:')) continue;
            if (matches.length > 0) {
                for (const m of matches) {
                    const mins = parseInt(m[1], 10) || 0;
                    const secs = parseInt(m[2], 10) || 0;
                    const msRaw = m[3] || '0';
                    const ms = parseInt(msRaw.padEnd(3, '0').slice(0, 3), 10) || 0;
                    parsed.push({ time: mins * 60 + secs + ms / 1000, text: cleanText });
                }
            } else {
                parsed.push({ time: null, text: cleanText });
            }
        }
        parsed.sort((a, b) => (a.time ?? 999999) - (b.time ?? 999999));
        return parsed;
    }

    function findNotFoundContainerDeep() {
        const candidates = deepQueryAll(document, 'div, p, span, h1, h2, h3');
        for (const elNode of candidates) {
            if (elNode.children && elNode.children.length > 0) continue;
            const txt = (elNode.textContent || '').trim();
            if (txt.includes('Lyrics not found for this track')) {
                return elNode.parentElement || elNode;
            }
        }
        return null;
    }

    function getOrCreateFloatingLyricsBox() {
        let box = document.getElementById('ytm-fallback-synced-lyrics-box');
        if (!box) {
            box = document.createElement('div');
            box.id = 'ytm-fallback-synced-lyrics-box';
            Object.assign(box.style, {
                position: 'fixed',
                top: '72px',
                right: '32px',
                width: '48vw',
                maxWidth: '680px',
                height: 'calc(100vh - 180px)',
                overflowY: 'auto',
                padding: '20px 28px',
                zIndex: '999990',
                background: 'rgba(12, 14, 20, 0.78)',
                backdropFilter: 'blur(18px)',
                borderRadius: '16px',
                border: '1px solid rgba(255,255,255,0.1)',
                textAlign: 'left',
                boxSizing: 'border-box',
                display: 'none'
            });
            document.body.appendChild(box);
        }
        return box;
    }

    function isFullScreenLyricsVisible() {
        const notFoundEl = findNotFoundContainerDeep();
        if (notFoundEl) {
            const rect = notFoundEl.getBoundingClientRect();
            if (rect.width > 0 && rect.height > 0) return true;
        }
        const allFixed = [...document.querySelectorAll('div, section')];
        for (const node of allFixed) {
            const cs = getComputedStyle(node);
            const r = node.getBoundingClientRect();
            if (
                cs.position === 'fixed' &&
                r.width > window.innerWidth * 0.7 &&
                r.height > window.innerHeight * 0.7 &&
                parseInt(cs.zIndex || '0', 10) >= 100
            ) {
                return true;
            }
        }
        return false;
    }

    let lastHydratedTrackKey = '';
    let isHydratingLyrics = false;

    async function tryHydrateMissingLyricsOverlay(force) {
        const overlayOpen = isFullScreenLyricsVisible();
        const notFoundContainer = findNotFoundContainerDeep();
        const floatBox = getOrCreateFloatingLyricsBox();

        if (!overlayOpen && !notFoundContainer) {
            floatBox.style.display = 'none';
            return;
        }

        const meta = getActiveSongMetaFromDOM();
        if (!meta.track) return;
        const trackKey = meta.track + '||' + meta.artist;
        if (!force && lastHydratedTrackKey === trackKey && floatBox.dataset.loadedKey === trackKey) {
            if (!notFoundContainer) floatBox.style.display = 'block';
            return;
        }

        if (isHydratingLyrics) return;
        isHydratingLyrics = true;

        const target = notFoundContainer || floatBox;
        if (!notFoundContainer) {
            floatBox.style.display = 'block';
        }
        target.innerHTML = '<div style="color:rgba(255,255,255,0.7);font-size:16px;padding:12px;">Memuat lirik untuk ' + meta.track + '...</div>';

        const rawLyrics = await studioAPI.fetchLyrics(meta.artist, meta.track);
        lastHydratedTrackKey = trackKey;

        const activeTarget = findNotFoundContainerDeep() || (!notFoundContainer ? floatBox : notFoundContainer);
        if (!rawLyrics) {
            activeTarget.innerHTML = '<div style="color:rgba(255,255,255,0.65);font-size:18px;padding:12px;">Lirik tidak ditemukan untuk lagu ini.</div>';
            isHydratingLyrics = false;
            return;
        }

        const parsedLines = parseLrcLines(rawLyrics);
        activeTarget.innerHTML = '';
        activeTarget.style.maxHeight = notFoundContainer ? '65vh' : 'calc(100vh - 180px)';
        activeTarget.style.overflowY = 'auto';
        activeTarget.style.textAlign = 'left';
        activeTarget.style.padding = '12px 24px';
        floatBox.dataset.loadedKey = trackKey;

        const rowEls = parsedLines.map((item) => {
            const row = document.createElement('div');
            row.textContent = item.text;
            row.style.padding = '7px 0';
            row.style.fontSize = '21px';
            row.style.lineHeight = '1.45';
            row.style.fontWeight = '600';
            row.style.color = 'rgba(255,255,255,0.48)';
            row.style.transition = 'color 0.2s ease, transform 0.2s ease';
            activeTarget.appendChild(row);
            return { el: row, time: item.time };
        });

        if (window.__ytmLyricsSyncTimer) clearInterval(window.__ytmLyricsSyncTimer);
        window.__ytmLyricsSyncTimer = setInterval(() => {
            if (!isFullScreenLyricsVisible() && !document.getElementById('ytm-fallback-synced-lyrics-box')?.style.display === 'block') { }
            const video = document.querySelector('video');
            if (!video) return;
            const cur = video.currentTime || 0;
            let activeIdx = -1;
            for (let i = 0; i < rowEls.length; i++) {
                if (rowEls[i].time !== null && rowEls[i].time <= cur + 0.15) {
                    activeIdx = i;
                }
            }
            if (activeIdx === -1) return;
            rowEls.forEach((r, idx) => {
                if (idx === activeIdx) {
                    r.el.style.color = '#ffffff';
                    r.el.style.transform = 'scale(1.02)';
                    r.el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                } else {
                    r.el.style.color = 'rgba(255,255,255,0.42)';
                    r.el.style.transform = 'scale(1)';
                }
            });
        }, 250);

        isHydratingLyrics = false;
    }

    setInterval(() => {
        tryHydrateMissingLyricsOverlay(false);
    }, 800);

    const studioAPI = {
        getState: async () => {
            const inv = await waitForTauri(3500);
            let res = null;
            if (inv) {
                try {
                    res = await inv('get_state');
                } catch (_) {}
            }

            const cached = window.__ytmReadCachedStudioCfg();
            const rawCfg = (res && res.config && typeof res.config === 'object')
                ? res.config
                : (cached || JSON.parse(JSON.stringify(defaultCfg)));

            const mergedCfg = Object.assign({}, defaultCfg, rawCfg);
            mergedCfg.layout = Object.assign({}, defaultCfg.layout, rawCfg.layout || {});
            if (!Array.isArray(mergedCfg.enabledPlugins)) {
                mergedCfg.enabledPlugins = defaultCfg.enabledPlugins.slice();
            }

            // Migrasi otomatis satu kali dari localStorage lama ke config.json permanen
            let needsPersist = false;
            if (typeof rawCfg.albumMotionPreset !== 'string' || !rawCfg.albumMotionPreset) {
                let legacyPreset = 'flip3d';
                let legacyMotionFlag = null;
                try {
                    legacyPreset = window.localStorage.getItem('ytm_plugin_album_motion_preset') || 'flip3d';
                    legacyMotionFlag = window.localStorage.getItem('ytm_plugin_album_motion_fx');
                } catch (_) {}
                mergedCfg.albumMotionPreset = legacyPreset;
                if (legacyMotionFlag !== '0' && !mergedCfg.enabledPlugins.includes('Album-Motion-FX.js')) {
                    mergedCfg.enabledPlugins.push('Album-Motion-FX.js');
                }
                needsPersist = true;
            }

            const corePlugins = ['AdBlocker-Pro.js', 'Anti-AutoPause.js', 'Album-Motion-FX.js', 'Played-History.js'];
            const diskPlugins = (res && Array.isArray(res.plugins)) ? res.plugins : [];
            const allPlugins = Array.from(new Set(corePlugins.concat(diskPlugins)));

            window.__ytmWriteCachedStudioCfg(mergedCfg);

            if (needsPersist && inv) {
                try {
                    await inv('save_config', { config: mergedCfg });
                } catch (_) {}
            }

            return {
                config: mergedCfg,
                plugins: allPlugins,
                themes: (res && Array.isArray(res.themes)) ? res.themes : []
            };
        },
        saveConfig: async (cfg) => {
            window.__ytmWriteCachedStudioCfg(cfg);
            const inv = getTauriInvoke() || (await waitForTauri(3000));
            if (inv) {
                try {
                    await inv('save_config', { config: cfg });
                } catch (err) {
                    console.error('[YTM saveConfig]', err);
                }
            }
        },
        getHistory: async () => {
            const inv = getTauriInvoke() || (await waitForTauri(2500));
            if (inv) {
                try {
                    const list = await inv('get_history');
                    if (Array.isArray(list)) return list;
                } catch (_) {}
            }
            try {
                const raw = window.localStorage.getItem('ytm_played_history_v1');
                const parsed = raw ? JSON.parse(raw) : [];
                return Array.isArray(parsed) ? parsed : [];
            } catch (_) {
                return [];
            }
        },
        saveHistory: async (list) => {
            try {
                window.localStorage.setItem('ytm_played_history_v1', JSON.stringify(list));
            } catch (_) {}
            const inv = getTauriInvoke() || (await waitForTauri(2500));
            if (inv) {
                try {
                    await inv('save_history', { history: list });
                } catch (_) {}
            }
        },
        openFolder: (folderType) => {
            const inv = getTauriInvoke();
            if (inv) inv('open_folder', { folderType }).catch(() => {});
        },
        setWindowGlass: (opts) => {
            const inv = getTauriInvoke();
            if (inv) inv('set_window_glass', { glassOpacity: opts.glassOpacity }).catch(() => {});
        },
        updateTitlebar: () => {},
        setFullScreen: (flag) => {
            const w = getTauriWin();
            if (w && w.setFullscreen) w.setFullscreen(!!flag).catch(() => {});
        },
        sendPlaybackState: () => {},
        reloadApp: () => {
            if (typeof window.__ytmExecuteCleanReload === 'function') {
                window.__ytmExecuteCleanReload();
            } else {
                location.reload();
            }
        },
        fetchLyrics: async (rawArtist, rawTrack) => {
            let { track, artist } = cleanTrackMeta(rawArtist, rawTrack);
            if (!track) {
                const domMeta = getActiveSongMetaFromDOM();
                track = domMeta.track;
                if (!artist) artist = domMeta.artist;
            }
            if (!track) return null;

            const eventRes = await requestLyricsViaTauriEvent(artist, track);
            if (eventRes) return eventRes;

            const inv = await waitForTauri(1000);
            if (inv) {
                try {
                    const rustRes = await inv('fetch_lyrics', { artist, track });
                    if (rustRes) return rustRes;
                } catch {}
            }

            return await scrapeYouTubeMusicNativeLyrics();
        }
    };

    window.ytmStudio = studioAPI;

    function el(tag, styles, props, children) {
        const node = document.createElement(tag);
        if (styles) Object.assign(node.style, styles);
        if (props) Object.assign(node, props);
        if (children) children.forEach(c => node.appendChild(typeof c === 'string' ? document.createTextNode(c) : c));
        return node;
    }

    function makeSvg(paths, size) {
        const s = size || 20;
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('width', String(s));
        svg.setAttribute('height', String(s));
        svg.setAttribute('fill', 'none');
        svg.setAttribute('stroke', 'currentColor');
        svg.setAttribute('stroke-width', '1.8');
        svg.setAttribute('stroke-linecap', 'round');
        svg.setAttribute('stroke-linejoin', 'round');
        paths.forEach(d => {
            const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            p.setAttribute('d', d);
            svg.appendChild(p);
        });
        return svg;
    }

    function extractAlbumRgb(imgUrl) {
        return new Promise((resolve) => {
            const img = new Image();
            img.crossOrigin = 'Anonymous';
            img.onload = () => {
                try {
                    const canvas = document.createElement('canvas');
                    canvas.width = 24;
                    canvas.height = 24;
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0, 24, 24);
                    const data = ctx.getImageData(0, 0, 24, 24).data;
                    let r = 0, g = 0, b = 0, weightSum = 0;
                    for (let i = 0; i < data.length; i += 4) {
                        const pr = data[i], pg = data[i + 1], pb = data[i + 2];
                        const max = Math.max(pr, pg, pb);
                        const min = Math.min(pr, pg, pb);
                        const sat = max === 0 ? 0 : (max - min) / max;
                        const weight = 0.25 + sat * 2.2;
                        r += pr * weight;
                        g += pg * weight;
                        b += pb * weight;
                        weightSum += weight;
                    }
                    resolve({
                        r: Math.round(r / weightSum),
                        g: Math.round(g / weightSum),
                        b: Math.round(b / weightSum)
                    });
                } catch {
                    resolve({ r: 28, g: 32, b: 48 });
                }
            };
            img.onerror = () => resolve({ r: 28, g: 32, b: 48 });
            img.src = imgUrl;
        });
    }

    function syncUpgradeVisibility(hideUpgrade) {
        function scan(root) {
            if (!root) return;
            const entries = root.querySelectorAll('ytmusic-guide-entry-renderer, ytmusic-pivot-bar-item-renderer');
            entries.forEach(item => {
                const rawText = (item.innerText || item.textContent || '').trim().toLowerCase();
                const titleAttr = (item.getAttribute('title') || item.getAttribute('aria-label') || '').toLowerCase();
                const hasLink = item.querySelector('a[href*="unlimited"], a[href*="premium"]');
                const hasTitledChild = item.querySelector('[title="Upgrade"], [title="Premium"], [aria-label*="Upgrade"]');
                if (
                    hasLink ||
                    hasTitledChild ||
                    rawText === 'upgrade' ||
                    rawText.startsWith('upgrade') ||
                    titleAttr.includes('upgrade') ||
                    item.getAttribute('tab-id') === 'SPunlimited'
                ) {
                    item.style.setProperty('display', hideUpgrade ? 'none' : '', 'important');
                }
            });
            root.querySelectorAll('*').forEach(node => {
                if (node.shadowRoot) scan(node.shadowRoot);
            });
        }
        scan(document);
    }

    function buildLayoutCSS(layout) {
        const rules = [
            'html, body { height: 100vh !important; overflow: hidden !important; margin: 0 !important; padding: 0 !important; }',
            'ytmusic-app { display: block !important; height: 100vh !important; overflow: hidden !important; }',
            'ytmusic-nav-bar, #nav-bar-background { top: 32px !important; }',
            'ytmusic-app-layout > #content { position: fixed !important; top: 96px !important; left: 0 !important; right: 0 !important; bottom: 0 !important; margin-top: 0 !important; overflow-y: auto !important; overflow-x: hidden !important; }',
            'ytmusic-player-page { top: 32px !important; height: calc(100vh - 32px) !important; }',
            '::-webkit-scrollbar { width: 8px !important; height: 8px !important; }',
            '::-webkit-scrollbar-track { background: transparent !important; }',
            '::-webkit-scrollbar-thumb { background: rgba(144, 144, 144, 0.32) !important; border-radius: 99px !important; border: 2px solid transparent !important; background-clip: content-box !important; }',
            '::-webkit-scrollbar-thumb:hover { background: rgba(170, 170, 170, 0.55) !important; border: 2px solid transparent !important; background-clip: content-box !important; }',
            'ytmusic-guide-renderer, #guide-wrapper, #mini-guide, tp-yt-app-drawer#guide { top: 32px !important; height: calc(100vh - 32px) !important; padding-top: 64px !important; margin-top: 0 !important; box-sizing: border-box !important; scrollbar-width: none !important; }',
            '#guide-spacer, ytmusic-guide-renderer #header { display: none !important; }',
            '#mini-guide::-webkit-scrollbar, ytmusic-guide-renderer::-webkit-scrollbar { display: none !important; }',
            'ytmusic-player-page #main-panel { display: flex !important; align-items: center !important; justify-content: center !important; padding: 24px 24px 110px 24px !important; box-sizing: border-box !important; }',
            'ytmusic-player-page #player { max-width: min(460px, 56vh) !important; max-height: min(460px, 56vh) !important; width: 100% !important; height: auto !important; aspect-ratio: 1 / 1 !important; border-radius: 16px !important; overflow: hidden !important; box-shadow: 0 18px 48px rgba(0,0,0,0.55) !important; }',
            'ytmusic-player-page #song-image, ytmusic-player-page #song-image yt-img-shadow, ytmusic-player-page #song-image img { width: 100% !important; height: 100% !important; object-fit: contain !important; border-radius: 16px !important; }',
            'yt-img-shadow, yt-img-shadow img, ytmusic-thumbnail-renderer img { opacity: 1 !important; filter: none !important; mix-blend-mode: normal !important; }',
            'ytmusic-two-column-browse-results-renderer yt-img-shadow { border-radius: 12px !important; overflow: hidden !important; }',
            'ytmusic-player[player-ui-state="MINIPLAYER"] { bottom: 96px !important; right: 20px !important; border-radius: 14px !important; overflow: hidden !important; box-shadow: 0 12px 32px rgba(0,0,0,0.6) !important; }'
        ];

        if (layout.hideUpgrade) {
            rules.push('ytmusic-pivot-bar-item-renderer[tab-id="SPunlimited"], ytmusic-guide-entry-renderer:has([title="Upgrade"]), ytmusic-guide-entry-renderer:has(a[href*="unlimited"]), ytmusic-guide-entry-renderer:has(a[href*="premium"]) { display: none !important; }');
        }
        if (layout.hideSidebar) {
            rules.push('ytmusic-guide-renderer, #guide-wrapper, #mini-guide, tp-yt-app-drawer#guide, ytmusic-nav-bar #guide-button, ytmusic-nav-bar #left-content tp-yt-paper-icon-button { display: none !important; } ytmusic-app-layout { --ytmusic-guide-width: 0px !important; --ytmusic-mini-guide-width: 0px !important; } ytmusic-nav-bar #left-content { padding-left: 16px !important; }');
        }
        if (layout.hideVideo) {
            rules.push('#song-video, .html5-video-container { opacity: 0 !important; pointer-events: none !important; } #song-image { opacity: 1 !important; display: block !important; }');
        }
        if (layout.hideCast) {
            rules.push('ytmusic-cast-button, .cast-button { display: none !important; }');
        }
        if (layout.floatingPlayer) {
            rules.push('#player-bar-background { display: none !important; } ytmusic-player-bar { width: calc(100% - 32px) !important; left: 16px !important; bottom: 12px !important; border-radius: 12px !important; border: 1px solid rgba(255,255,255,0.14) !important; box-shadow: 0 12px 32px rgba(0,0,0,0.45) !important; overflow: visible !important; } ytmusic-player-bar #progress-bar, #progress-bar.ytmusic-player-bar { top: -14px !important; left: 12px !important; right: 12px !important; width: calc(100% - 24px) !important; max-width: calc(100% - 24px) !important; margin: 0 !important; padding: 0 !important; box-sizing: border-box !important; opacity: 0 !important; } #browse-page, ytmusic-browse-response, ytmusic-search-page, ytmusic-section-list-renderer { padding-bottom: 115px !important; } ytmusic-player-page #side-panel { padding-bottom: 96px !important; box-sizing: border-box !important; }');
        }
        return rules.join(' ');
    }

    async function bootStudio() {
        if (!document.body || !document.head) {
            setTimeout(bootStudio, 50);
            return;
        }
        if (document.getElementById('ytm-custom-titlebar')) return;

        const layoutStyle = el('style', null, { id: 'ytm-studio-layout-css' });
        const dynamicThemeStyle = el('style', null, { id: 'ytm-dynamic-theme-css' });
        document.head.appendChild(layoutStyle);
        document.head.appendChild(dynamicThemeStyle);

        const titleBar = el('div', {
            position: 'fixed', top: '0', left: '0', right: '0', height: '32px',
            zIndex: '999999', display: 'flex', alignItems: 'center',
            paddingLeft: '14px', boxSizing: 'border-box',
            background: '#090a0f', borderBottom: '1px solid rgba(255,255,255,0.08)',
            userSelect: 'none', fontFamily: 'Segoe UI, sans-serif', fontSize: '11.5px',
            fontWeight: '600', color: 'rgba(255, 255, 255, 0.85)',
            transition: 'background 0.4s ease, border-color 0.4s ease'
        }, { id: 'ytm-custom-titlebar' }, [
            el('span', { id: 'ytm-titlebar-dot', display: 'inline-block', width: '8px', height: '8px', borderRadius: '50%', background: '#ff0033', marginRight: '8px', pointerEvents: 'none' }),
            el('span', { pointerEvents: 'none' }, { textContent: 'D-Music' })
        ]);
        titleBar.setAttribute('data-tauri-drag-region', '');

        const isExternalAuthPage = () => {
            const host = (window.location && window.location.hostname) || '';
            return host !== '' && host !== 'music.youtube.com';
        };

        const backToHomeBtn = el('button', {
            height: '22px',
            padding: '0 10px',
            marginLeft: '12px',
            borderRadius: '6px',
            border: '1px solid rgba(255, 255, 255, 0.16)',
            background: 'rgba(255, 255, 255, 0.08)',
            color: '#f4f4f5',
            fontFamily: 'Segoe UI, sans-serif',
            fontSize: '11px',
            fontWeight: '600',
            display: isExternalAuthPage() ? 'inline-flex' : 'none',
            alignItems: 'center',
            cursor: 'pointer',
            outline: 'none'
        }, {
            id: 'ytm-titlebar-back-btn',
            type: 'button',
            title: 'Back to D-Music Home (Alt+Left)',
            textContent: '← Back to D-Music'
        });
        backToHomeBtn.style.setProperty('-webkit-app-region', 'no-drag', 'important');
        backToHomeBtn.style.setProperty('pointer-events', 'auto', 'important');
        backToHomeBtn.onmouseenter = () => { backToHomeBtn.style.background = 'rgba(255, 42, 109, 0.24)'; };
        backToHomeBtn.onmouseleave = () => { backToHomeBtn.style.background = 'rgba(255, 255, 255, 0.08)'; };
        backToHomeBtn.onclick = (e) => {
            if (e) { e.preventDefault(); e.stopPropagation(); }
            window.location.assign('https://music.youtube.com');
        };
        titleBar.appendChild(backToHomeBtn);

        const winControls = el('div', {
            marginLeft: 'auto', display: 'flex', height: '32px', alignItems: 'center'
        });

        function mkWinBtn(paths, title, isClose, onClick) {
            const btn = el('button', {
                width: '44px', height: '32px', border: 'none', outline: 'none',
                background: 'transparent', color: '#e4e4e7', cursor: 'pointer',
                display: 'inline-grid', placeItems: 'center', transition: 'background 0.15s ease'
            }, { title: title }, [makeSvg(paths, 13)]);
            btn.onmouseenter = () => { btn.style.background = isClose ? '#e81123' : 'rgba(255,255,255,0.12)'; };
            btn.onmouseleave = () => { btn.style.background = 'transparent'; };
            btn.onclick = (e) => {
                e.stopPropagation();
                onClick();
            };
            return btn;
        }

        winControls.appendChild(mkWinBtn(['M5 12h14'], 'Minimize', false, () => {
            const w = getTauriWin();
            if (w) w.minimize().catch(() => {});
        }));
        winControls.appendChild(mkWinBtn(['M5 5h14v14H5z'], 'Maximize / Restore', false, () => {
            const w = getTauriWin();
            if (w) w.toggleMaximize().catch(() => {});
        }));
        winControls.appendChild(mkWinBtn(['M6 6l12 12', 'M18 6L6 18'], 'Close', true, () => {
            try {
                const tauriCore = window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__);
                if (tauriCore && typeof tauriCore.invoke === 'function') {
                    tauriCore.invoke('ytm_force_exit').catch(() => {});
                }
            } catch (_) {}
            const w = getTauriWin();
            if (w) w.close().catch(() => {});
            setTimeout(() => { try { window.close(); } catch (_) {} }, 120);
        }));

        titleBar.appendChild(winControls);
        document.body.appendChild(titleBar);

        const iconBtnStyle = {
            width: '40px', height: '40px', borderRadius: '50%',
            background: 'transparent', color: 'rgba(255, 255, 255, 0.88)',
            border: 'none', outline: 'none', cursor: 'pointer',
            display: 'inline-grid', placeItems: 'center', flexShrink: '0',
            marginRight: '4px', transition: 'background 0.2s ease, color 0.2s ease, transform 0.15s ease'
        };

        const lyricsBtn = el('button', iconBtnStyle, {
            id: 'ytm-lyrics-trigger',
            title: 'Full-Screen Lyrics (Alt + L)'
        }, [makeSvg([
            'M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z',
            'M19 10v2a7 7 0 0 1-14 0v-2',
            'M12 19v3',
            'M8 22h8'
        ], 20)]);

        const trigger = el('button', iconBtnStyle, {
            id: 'ytm-studio-trigger',
            title: 'Studio Customizer'
        }, [makeSvg([
            'M4 21v-7', 'M4 10V3', 'M12 21v-9', 'M12 8V3', 'M20 21v-5', 'M20 12V3',
            'M1 14h6', 'M9 8h6', 'M17 16h6'
        ], 20)]);

        [lyricsBtn, trigger].forEach(btn => {
            btn.onmouseenter = () => { btn.style.background = 'rgba(255, 255, 255, 0.14)'; btn.style.color = '#fff'; };
            btn.onmouseleave = () => { btn.style.background = 'transparent'; btn.style.color = 'rgba(255, 255, 255, 0.88)'; };
            btn.onmousedown = () => { btn.style.transform = 'scale(0.92)'; };
            btn.onmouseup = () => { btn.style.transform = 'scale(1)'; };
        });

        lyricsBtn.onclick = () => {
            lyricsBtn.blur();
            window.dispatchEvent(new CustomEvent('toggle-beautiful-lyrics'));
        };

        const drawer = el('div', {
            position: 'fixed', top: '32px', right: '-340px', width: '316px', height: 'calc(100vh - 32px)',
            background: '#121318', backdropFilter: 'none',
            borderLeft: '1px solid rgba(255,255,255,0.10)', borderTopLeftRadius: '14px',
            zIndex: '999998', padding: '0 14px 14px 14px', color: '#f4f4f5', fontFamily: 'Segoe UI, sans-serif',
            transition: 'right 0.24s cubic-bezier(0.22, 1, 0.36, 1)', overflowY: 'auto', overflowX: 'hidden',
            boxSizing: 'border-box', boxShadow: '-12px 0 36px rgba(0,0,0,0.65)'
        }, { id: 'ytm-studio-drawer' });

        trigger.onclick = () => {
            trigger.blur();
            const opening = drawer.style.right !== '0px';
            if (opening && typeof window.__ytmClosePlayedHistory === 'function') {
                window.__ytmClosePlayedHistory();
            }
            drawer.style.right = opening ? '0px' : '-360px';
        };

        lyricsBtn.id = 'ytm-fullscreen-lyrics-btn';
        lyricsBtn.type = 'button';
        lyricsBtn.title = 'Fullscreen Synced Lyrics (Alt+L)';
        Object.assign(lyricsBtn.style, {
            position: 'relative',
            zIndex: '2147483000'
        });
        lyricsBtn.style.setProperty('-webkit-app-region', 'no-drag', 'important');
        lyricsBtn.style.setProperty('pointer-events', 'auto', 'important');
        lyricsBtn.style.setProperty('cursor', 'pointer', 'important');

        const triggerLyricsToggle = (e) => {
            if (e) {
                e.preventDefault();
                e.stopPropagation();
            }
            lyricsBtn.blur();
            if (typeof window.__ytmToggleSyncedLyrics === 'function') {
                window.__ytmToggleSyncedLyrics();
            }
        };
        lyricsBtn.onclick = triggerLyricsToggle;

        if (!window.__ytmLyricsDocClickBound) {
            window.__ytmLyricsDocClickBound = true;
            document.addEventListener('click', (e) => {
                const targetBtn = e.target && e.target.closest ? e.target.closest('#ytm-fullscreen-lyrics-btn') : null;
                if (targetBtn) {
                    triggerLyricsToggle(e);
                }
            }, true);
        }

        const historyIconSvg = makeSvg([
            'M3.2 12a8.8 8.8 0 1 0 2.6-6.2L3.2 8.4',
            'M3.2 3.8v4.6h4.6',
            'M12.5 15.2V8.8l3.5 1.1v1.8'
        ], 19);
        const historyNoteCircle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        historyNoteCircle.setAttribute('cx', '10.8');
        historyNoteCircle.setAttribute('cy', '15.2');
        historyNoteCircle.setAttribute('r', '1.75');
        historyIconSvg.appendChild(historyNoteCircle);

        const historyBtn = document.createElement('button');
        historyBtn.id = 'ytm-history-btn';
        historyBtn.type = 'button';
        historyBtn.title = 'Played Song History (Alt+H)';
        historyBtn.dataset.ytmUpgradedIcon = 'music-history';
        historyBtn.appendChild(historyIconSvg);
        Object.assign(historyBtn.style, {
            width: '36px',
            height: '36px',
            minWidth: '36px',
            minHeight: '36px',
            borderRadius: '50%',
            border: 'none',
            background: 'transparent',
            color: 'rgba(255, 255, 255, 0.85)',
            display: (typeof window.__ytmIsPluginEnabled === 'function' && !window.__ytmIsPluginEnabled('Played-History.js')) ? 'none' : 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            marginRight: '4px',
            padding: '0',
            position: 'relative',
            zIndex: '2147483000',
            transition: 'background 0.18s ease, color 0.18s ease, transform 0.15s ease'
        });
        historyBtn.style.setProperty('-webkit-app-region', 'no-drag', 'important');
        historyBtn.style.setProperty('pointer-events', 'auto', 'important');
        historyBtn.style.setProperty('cursor', 'pointer', 'important');

        historyBtn.addEventListener('mouseenter', () => {
            historyBtn.style.background = 'rgba(255, 255, 255, 0.12)';
            historyBtn.style.color = '#ffffff';
        });
        historyBtn.addEventListener('mouseleave', () => {
            const hd = document.getElementById('ytm-history-drawer');
            const isOpen = hd && hd.style.right === '0px';
            historyBtn.style.background = isOpen ? 'rgba(255, 42, 109, 0.2)' : 'transparent';
            historyBtn.style.color = isOpen ? '#ff2a6d' : 'rgba(255, 255, 255, 0.85)';
        });

        const triggerHistoryToggle = (e) => {
            if (e) {
                e.preventDefault();
                e.stopPropagation();
            }
            historyBtn.blur();
            if (typeof window.__ytmTogglePlayedHistory === 'function') {
                window.__ytmTogglePlayedHistory();
            }
        };
        historyBtn.onclick = triggerHistoryToggle;

        if (!window.__ytmHistoryDocClickBound) {
            window.__ytmHistoryDocClickBound = true;
            document.addEventListener('click', (e) => {
                const targetBtn = e.target && e.target.closest ? e.target.closest('#ytm-history-btn') : null;
                if (targetBtn) {
                    triggerHistoryToggle(e);
                }
            }, true);
        }

        [historyBtn, lyricsBtn, trigger].forEach((b) => {
            if (!b) return;
            b.style.setProperty('width', '36px', 'important');
            b.style.setProperty('height', '36px', 'important');
            b.style.setProperty('min-width', '36px', 'important');
            b.style.setProperty('min-height', '36px', 'important');
            b.style.setProperty('flex-shrink', '0', 'important');
            b.style.setProperty('border-radius', '50%', 'important');
            b.style.setProperty('align-items', 'center', 'important');
            b.style.setProperty('justify-content', 'center', 'important');
            b.style.setProperty('color', 'rgba(255, 255, 255, 0.88)', 'important');
            b.style.setProperty('opacity', '1', 'important');
            b.style.setProperty('visibility', 'visible', 'important');
            b.style.setProperty('-webkit-app-region', 'no-drag', 'important');
            b.style.setProperty('pointer-events', 'auto', 'important');
            b.style.setProperty('cursor', 'pointer', 'important');
        });
        if (lyricsBtn) lyricsBtn.style.setProperty('display', 'inline-flex', 'important');
        if (trigger) trigger.style.setProperty('display', 'inline-flex', 'important');

        const navRightCluster = el('div', {
            display: 'inline-flex', alignItems: 'center', gap: '4px', zIndex: '2147483000', marginRight: '8px',
            position: 'relative', WebkitAppRegion: 'no-drag', pointerEvents: 'auto', opacity: '1', visibility: 'visible', flexShrink: '0'
        }, { id: 'ytm-custom-nav-cluster' }, [historyBtn, lyricsBtn, trigger]);
        navRightCluster.style.setProperty('display', 'inline-flex', 'important');
        navRightCluster.style.setProperty('align-items', 'center', 'important');
        navRightCluster.style.setProperty('flex-shrink', '0', 'important');
        navRightCluster.style.setProperty('visibility', 'visible', 'important');
        navRightCluster.style.setProperty('opacity', '1', 'important');
        navRightCluster.style.setProperty('-webkit-app-region', 'no-drag', 'important');
        navRightCluster.style.setProperty('pointer-events', 'auto', 'important');

        function mountNavButtons() {
            const rightContent = document.querySelector('ytmusic-nav-bar #right-content');
            if (rightContent && !rightContent.contains(navRightCluster)) {
                rightContent.insertBefore(navRightCluster, rightContent.firstChild);
            }
        }
        mountNavButtons();
        setInterval(mountNavButtons, 1000);
        document.body.appendChild(drawer);

        const state = await studioAPI.getState();
        const cfg = Object.assign({}, defaultCfg, state.config || {});
        cfg.layout = Object.assign({}, defaultCfg.layout, cfg.layout || {});
        if (typeof cfg.zoomFactor !== 'number') cfg.zoomFactor = 1.0;

        document.documentElement.style.zoom = String(cfg.zoomFactor);
        layoutStyle.textContent = buildLayoutCSS(cfg.layout);

        let lastThumbSrc = '';
        let currentRgb = { r: 24, g: 28, b: 42 };

        function applyThemeColors(themeMode, rgb) {
            const dot = document.getElementById('ytm-titlebar-dot');
            if (themeMode === 'default') {
                dynamicThemeStyle.textContent = '';
                Object.assign(titleBar.style, {
                    background: '#030303',
                    borderBottom: '1px solid rgba(255,255,255,0.08)',
                    backdropFilter: 'none'
                });
                if (dot) dot.style.background = '#ff0033';
                return;
            }

            const dr = Math.round(rgb.r * 0.42);
            const dg = Math.round(rgb.g * 0.42);
            const db = Math.round(rgb.b * 0.42);
            const navR = Math.round(rgb.r * 0.34);
            const navG = Math.round(rgb.g * 0.34);
            const navB = Math.round(rgb.b * 0.34);
            const accentR = Math.min(255, Math.round(rgb.r * 1.15 + 30));
            const accentG = Math.min(255, Math.round(rgb.g * 1.15 + 30));
            const accentB = Math.min(255, Math.round(rgb.b * 1.15 + 30));

            Object.assign(titleBar.style, {
                background: 'rgba(' + navR + ',' + navG + ',' + navB + ',0.85)',
                borderBottom: '1px solid rgba(' + accentR + ',' + accentG + ',' + accentB + ',0.22)',
                backdropFilter: 'blur(22px) saturate(160%)'
            });
            if (dot) dot.style.background = 'rgb(' + accentR + ',' + accentG + ',' + accentB + ')';

            dynamicThemeStyle.textContent =
                'html, body, ytmusic-app { background: radial-gradient(circle at 22% 18%, rgba(' + dr + ',' + dg + ',' + db + ',0.85) 0%, rgba(10,11,15,0.95) 78%) !important; transition: background 0.8s ease !important; }' +
                '#content, #browse-page, ytmusic-browse-response, ytmusic-section-list-renderer, ytmusic-item-section-renderer { background: transparent !important; }' +
                '#nav-bar-background, ytmusic-nav-bar { background: rgba(' + navR + ',' + navG + ',' + navB + ',0.72) !important; backdrop-filter: blur(22px) saturate(160%) !important; border-bottom: 1px solid rgba(' + accentR + ',' + accentG + ',' + accentB + ',0.16) !important; }' +
                'ytmusic-guide-renderer, #guide-wrapper { background: rgba(' + navR + ',' + navG + ',' + navB + ',0.45) !important; backdrop-filter: blur(20px) !important; border-right: 1px solid rgba(255,255,255,0.06) !important; }' +
                'ytmusic-player-bar { background: rgba(' + dr + ',' + dg + ',' + db + ',0.85) !important; backdrop-filter: blur(26px) saturate(180%) !important; border-top: 1px solid rgba(' + accentR + ',' + accentG + ',' + accentB + ',0.25) !important; }' +
                'ytmusic-player-page { background: radial-gradient(circle at 30% 35%, rgba(' + dr + ',' + dg + ',' + db + ',0.88) 0%, rgba(9,10,14,0.95) 80%) !important; }' +
                '#progress-bar #primaryProgress { background: rgb(' + accentR + ',' + accentG + ',' + accentB + ') !important; }';
        }

        applyThemeColors(cfg.activeTheme, currentRgb);

        setInterval(async () => {
            if (document.hidden || cfg.activeTheme !== 'dynamic-album') return;
            const thumbEl = document.querySelector('ytmusic-player-bar img.image');
            if (thumbEl && thumbEl.src && thumbEl.src !== lastThumbSrc && !thumbEl.src.startsWith('data:')) {
                lastThumbSrc = thumbEl.src;
                currentRgb = await extractAlbumRgb(thumbEl.src);
                applyThemeColors('dynamic-album', currentRgb);
            }
        }, 600);

        syncUpgradeVisibility(cfg.layout.hideUpgrade);
        let upgradeSyncScheduled = false;
        const navObserver = new MutationObserver(() => {
            if (upgradeSyncScheduled || document.hidden) return;
            upgradeSyncScheduled = true;
            setTimeout(() => {
                upgradeSyncScheduled = false;
                syncUpgradeVisibility(cfg.layout.hideUpgrade);
            }, 500);
        });
        navObserver.observe(document.body, { childList: true, subtree: true });

        document.addEventListener('fullscreenchange', () => {
            titleBar.style.display = document.fullscreenElement ? 'none' : 'flex';
        });

        const closeBtn = el('button', {
            width: '26px', height: '26px', borderRadius: '50%', background: 'rgba(255,255,255,0.06)',
            border: '1px solid rgba(255,255,255,0.08)', color: '#a1a1aa', fontSize: '13px',
            display: 'grid', placeItems: 'center', cursor: 'pointer', padding: '0'
        }, { textContent: '✕', className: 'ytm-drawer-close' });
        closeBtn.onclick = () => { drawer.style.right = '-340px'; };

        drawer.appendChild(el('div', {
            position: 'sticky', top: '0', zIndex: '20',
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            margin: '0 -14px 10px -14px', padding: '11px 14px 10px 14px',
            background: '#121318', borderBottom: '1px solid rgba(255,255,255,0.08)'
        }, { className: 'ytm-drawer-header' }, [
            el('span', { fontSize: '14.5px', fontWeight: '700', letterSpacing: '0.2px' }, { textContent: 'Studio Customizer' }),
            closeBtn
        ]));

        drawer.appendChild(el('div', {
            fontSize: '10.5px', fontWeight: '700', color: '#9ca3af', letterSpacing: '0.8px', margin: '2px 0 6px 0'
        }, { textContent: '🎨 THEME' }));

        const themeSelect = el('select', {
            width: '100%', padding: '7px 10px', background: 'rgba(255,255,255,0.06)', color: '#fff',
            border: '1px solid rgba(255,255,255,0.14)', borderRadius: '8px', marginBottom: '10px',
            fontSize: '12px', cursor: 'pointer', outline: 'none'
        });
        [
            ['default', 'Default YouTube Music'],
            ['dynamic-album', 'Dynamic Album Color (Auto)']
        ].forEach(([val, label]) => {
            const opt = el('option', { background: '#18181b', color: '#fff' }, { value: val, textContent: label });
            if (cfg.activeTheme === val) opt.selected = true;
            themeSelect.appendChild(opt);
        });
        themeSelect.onchange = async () => {
            cfg.activeTheme = themeSelect.value;
            lastThumbSrc = '';
            applyThemeColors(cfg.activeTheme, currentRgb);
            await studioAPI.saveConfig(cfg);
        };
        drawer.appendChild(themeSelect);

        const zoomValueSpan = el('span', {
            color: '#ff2a6d', fontWeight: '700', fontSize: '11px',
            background: 'rgba(255, 42, 109, 0.14)', border: '1px solid rgba(255, 42, 109, 0.35)',
            padding: '1px 7px', borderRadius: '6px'
        }, { textContent: Math.round(cfg.zoomFactor * 100) + '%' });
        const zoomLabel = el('div', {
            fontSize: '11.5px', fontWeight: '500', marginBottom: '5px',
            display: 'flex', justifyContent: 'space-between', alignItems: 'center'
        }, null, [
            el('span', null, { textContent: 'UI Scale' }),
            zoomValueSpan
        ]);
        const zoomSlider = el('input', { flex: '1', cursor: 'pointer', accentColor: '#ff2a6d' }, {
            type: 'range', min: '0.75', max: '1.35', step: '0.05', value: String(cfg.zoomFactor)
        });

        async function setZoom(newVal, persist) {
            const clamped = Math.round(Math.min(1.35, Math.max(0.75, newVal)) * 100) / 100;
            cfg.zoomFactor = clamped;
            zoomSlider.value = String(clamped);
            zoomValueSpan.textContent = Math.round(clamped * 100) + '%';
            document.documentElement.style.zoom = String(clamped);
            if (persist) await studioAPI.saveConfig(cfg);
        }

        const zoomBtnStyle = {
            background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.14)',
            color: '#fff', borderRadius: '6px', padding: '3px 9px', fontSize: '11.5px',
            fontWeight: '700', cursor: 'pointer'
        };
        const btnZoomOut = el('button', zoomBtnStyle, { textContent: '−', title: 'Zoom Out (Ctrl + -)' });
        const btnZoomIn = el('button', zoomBtnStyle, { textContent: '+', title: 'Zoom In (Ctrl + +)' });
        const btnZoomReset = el('button', Object.assign({}, zoomBtnStyle, { fontSize: '11px', fontWeight: '600' }), { textContent: 'Reset' });

        btnZoomOut.onclick = () => setZoom(cfg.zoomFactor - 0.05, true);
        btnZoomIn.onclick = () => setZoom(cfg.zoomFactor + 0.05, true);
        btnZoomReset.onclick = () => setZoom(1.0, true);
        zoomSlider.oninput = () => setZoom(parseFloat(zoomSlider.value), false);
        zoomSlider.onchange = () => studioAPI.saveConfig(cfg);

        window.addEventListener('keydown', (e) => {
            if (!e.ctrlKey) return;
            if (e.key === '=' || e.key === '+') { e.preventDefault(); setZoom(cfg.zoomFactor + 0.05, true); }
            if (e.key === '-') { e.preventDefault(); setZoom(cfg.zoomFactor - 0.05, true); }
            if (e.key === '0') { e.preventDefault(); setZoom(1.0, true); }
        });

        drawer.appendChild(zoomLabel);
        drawer.appendChild(el('div', { display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '10px' }, null, [
            btnZoomOut, zoomSlider, btnZoomIn, btnZoomReset
        ]));

        drawer.appendChild(el('div', {
            fontSize: '10.5px', fontWeight: '700', color: '#9ca3af', letterSpacing: '0.8px', margin: '10px 0 6px 0'
        }, { textContent: '📐 LAYOUT & VISIBILITY (LIVE)' }));

        const rowBaseStyle = {
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            padding: '6px 10px', background: 'rgba(255,255,255,0.045)',
            border: '1px solid rgba(255,255,255,0.06)', borderRadius: '8px',
            marginBottom: '4px', fontSize: '12px', cursor: 'pointer', boxSizing: 'border-box'
        };

        const layoutItems = [
            ['hideUpgrade', 'Hide Upgrade Menu'],
            ['hideSidebar', 'Hide Left Sidebar (Clean)'],
            ['hideVideo', 'Audio-Only (Hide Video)'],
            ['hideCast', 'Hide Cast Button'],
            ['floatingPlayer', 'Floating Glass Player Bar']
        ];
        layoutItems.forEach(([key, label]) => {
            const cb = el('input', { cursor: 'pointer' }, { type: 'checkbox', checked: !!cfg.layout[key] });
            cb.onchange = async () => {
                cfg.layout[key] = cb.checked;
                layoutStyle.textContent = buildLayoutCSS(cfg.layout);
                if (key === 'hideUpgrade') syncUpgradeVisibility(cb.checked);
                await studioAPI.saveConfig(cfg);
            };
            drawer.appendChild(el('label', rowBaseStyle, { className: 'ytm-drawer-row' }, [
                el('span', null, { textContent: label }),
                cb
            ]));
        });

        drawer.appendChild(el('div', {
            fontSize: '10.5px', fontWeight: '700', color: '#9ca3af', letterSpacing: '0.8px', margin: '10px 0 6px 0'
        }, { textContent: '🧩 ADD-ONS & PLUGINS' }));

        const pluginList = (state.plugins && state.plugins.length) ? state.plugins : defaultCfg.enabledPlugins;
        pluginList.forEach(p => {
            if (p.includes('Better-Synced-Lyrics')) return;
            const displayName = p.replace('.js', '').replace('AdBlocker-Pro', 'AdBlocker');
            const cb = el('input', { cursor: 'pointer' }, { type: 'checkbox', checked: cfg.enabledPlugins.includes(p) });
            const LIVE_TOGGLE_PLUGINS = new Set([
                'AdBlocker-Pro.js',
                'Anti-AutoPause.js',
                'Album-Motion-FX.js',
                'Played-History.js'
            ]);
            cb.onchange = async () => {
                if (cb.checked && !cfg.enabledPlugins.includes(p)) cfg.enabledPlugins.push(p);
                if (!cb.checked) cfg.enabledPlugins = cfg.enabledPlugins.filter(x => x !== p);
                await studioAPI.saveConfig(cfg);
                window.dispatchEvent(new CustomEvent('ytm-plugin-toggled', {
                    detail: { plugin: p, enabled: cb.checked, cfg }
                }));
                if (LIVE_TOGGLE_PLUGINS.has(p) || (window.__ytmLivePluginHandlers && typeof window.__ytmLivePluginHandlers[p] === 'function')) {
                    if (window.__ytmLivePluginHandlers && typeof window.__ytmLivePluginHandlers[p] === 'function') {
                        window.__ytmLivePluginHandlers[p](cb.checked, cfg);
                    }
                    return;
                }
                if (typeof window.__ytmPromptPluginReload === 'function') {
                    window.__ytmPromptPluginReload(displayName, cb.checked);
                } else {
                    studioAPI.reloadApp();
                }
            };
            if (p === 'Album-Motion-FX.js') {
                const motionCard = el('div', Object.assign({}, rowBaseStyle, {
                    flexDirection: 'column',
                    alignItems: 'stretch',
                    gap: '8px'
                }), { className: 'ytm-drawer-row' });

                const motionTopLine = el('label', {
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    width: '100%',
                    cursor: 'pointer',
                    margin: '0'
                }, null, [
                    el('span', null, { className: 'ytm-row-title', textContent: displayName }),
                    cb
                ]);

                motionCard.appendChild(motionTopLine);

                const presetWrap = el('div', {
                    display: cb.checked ? 'flex' : 'none',
                    flexDirection: 'column',
                    gap: '6px',
                    padding: '8px 10px',
                    marginTop: '2px', marginBottom: '0', width: '100%',
                    borderRadius: '8px',
                    background: 'rgba(255, 255, 255, 0.045)',
                    border: '1px solid rgba(255, 255, 255, 0.06)',
                    boxSizing: 'border-box'
                }, { id: 'ytm-album-motion-preset-wrap' });

                const presetLabel = el('span', {
                    fontSize: '11px',
                    fontWeight: '600',
                    color: 'rgba(255, 255, 255, 0.62)',
                    letterSpacing: '0.02em'
                }, { textContent: 'Album Animation Style' });

                const presetSelect = el('select', {
                    width: '100%',
                    backgroundColor: 'rgba(255, 255, 255, 0.07)',
                    border: '1px solid rgba(255, 255, 255, 0.14)',
                    borderRadius: '7px',
                    color: '#f4f4f5',
                    fontSize: '12px',
                    fontWeight: '500',
                    padding: '6px 9px',
                    cursor: 'pointer',
                    outline: 'none'
                }, { id: 'ytm-album-motion-preset-select' });

                const motionPresets = [
                    { id: 'flip3d', label: '1. 3D Card Flip (180°)' },
                    { id: 'prism', label: '2. Holographic Prism Sweep' },
                    { id: 'iris', label: '3. Iris Aperture Reveal' },
                    { id: 'unfold', label: '4. 3D Hinged Unfold' },
                    { id: 'glitch', label: '5. Real Digital Glitch (RGB Slice)' },
                    { id: 'zoom', label: '6. Deep Exponential Zoom' }
                ];

                const activePresetId = motionPresets.some(x => x.id === cfg.albumMotionPreset)
                    ? cfg.albumMotionPreset
                    : 'flip3d';

                motionPresets.forEach(item => {
                    const opt = el('option', {
                        backgroundColor: '#141418',
                        color: '#f4f4f5'
                    }, {
                        value: item.id,
                        textContent: item.label,
                        selected: item.id === activePresetId
                    });
                    presetSelect.appendChild(opt);
                });

                presetSelect.onchange = async () => {
                    cfg.albumMotionPreset = presetSelect.value;
                    try {
                        window.localStorage.setItem('ytm_plugin_album_motion_preset', presetSelect.value);
                    } catch (_) {}
                    await studioAPI.saveConfig(cfg);
                    if (typeof window.__ytmPreviewAlbumAnimation === 'function') {
                        window.__ytmPreviewAlbumAnimation();
                    }
                };

                presetWrap.appendChild(presetLabel);
                presetWrap.appendChild(presetSelect);
                motionCard.appendChild(presetWrap);
            
                const origMotionOnChange = cb.onchange;
                cb.onchange = async (ev) => {
                    presetWrap.style.display = cb.checked ? 'flex' : 'none';
                    if (origMotionOnChange) await origMotionOnChange(ev);
                };

                drawer.appendChild(motionCard);
            } else {
                drawer.appendChild(el('label', rowBaseStyle, { className: 'ytm-drawer-row' }, [
                    el('span', null, { className: 'ytm-row-title', textContent: displayName }),
                    cb
                ]));
            }
        });
    
        // Built-in Plugin Row inside ADD-ONS & PLUGINS: Discord Rich Presence
        if (window.__dmusicDiscordRpc) {
            const rpc = window.__dmusicDiscordRpc;
            const rpcCb = el('input', { cursor: 'pointer', margin: '0', flexShrink: '0' }, { type: 'checkbox', checked: rpc.isEnabled() });

            const rpcStatusEl = el('div', {
                display: rpc.isEnabled() ? 'block' : 'none',
                fontSize: '11px',
                lineHeight: '1.3',
                color: '#9ca3af',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis'
            }, { id: 'dmusic-discord-rpc-status', textContent: rpc.getStatusText() });

            rpcCb.onchange = () => {
                rpc.setEnabled(rpcCb.checked);
                rpcStatusEl.style.display = rpcCb.checked ? 'block' : 'none';
            };

            const rpcTopLine = el('div', {
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                width: '100%',
                gap: '8px'
            }, null, [
                el('span', null, { className: 'ytm-row-title', textContent: 'Discord Rich Presence' }),
                rpcCb
            ]);

            drawer.appendChild(el('label', Object.assign({}, rowBaseStyle, {
                flexDirection: 'column',
                alignItems: 'stretch',
                gap: '5px',
                cursor: 'pointer'
            }), { className: 'ytm-drawer-row' }, [
                rpcTopLine,
                rpcStatusEl
            ]));
            rpc.refreshStatus();
        }

        drawer.appendChild(el('div', {
            marginTop: '12px',
            paddingTop: '10px',
            borderTop: '1px solid rgba(255, 255, 255, 0.08)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '11px',
            color: '#6b7280',
            userSelect: 'none'
        }, null, [
            el('span', null, { textContent: 'D-Music Studio' }),
            el('span', { fontWeight: '600', color: '#9ca3af' }, { textContent: 'v1.0.1' })
        ]));
}

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', bootStudio);
    } else {
        bootStudio();
    }
})();

;(function () {
    if (window.__ytmForceLyricsHydratorInstalled) return;
    window.__ytmForceLyricsHydratorInstalled = true;

    function clearNode(node) {
        while (node.firstChild) {
            node.removeChild(node.firstChild);
        }
    }

    function createMiniSvg(paths, size) {
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('width', String(size || 15));
        svg.setAttribute('height', String(size || 15));
        svg.setAttribute('fill', 'none');
        svg.setAttribute('stroke', 'currentColor');
        svg.setAttribute('stroke-width', '2');
        svg.setAttribute('stroke-linecap', 'round');
        svg.setAttribute('stroke-linejoin', 'round');
        paths.forEach((d) => {
            const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            p.setAttribute('d', d);
            svg.appendChild(p);
        });
        return svg;
    }

    function setStatusText(panel, text) {
        clearNode(panel);
        const msg = document.createElement('div');
        msg.textContent = text;
        Object.assign(msg.style, {
            fontSize: '18px',
            fontWeight: '600',
            color: 'rgba(255, 255, 255, 0.65)',
            padding: '24px 0'
        });
        panel.appendChild(msg);
    }

    function parseLrcLines(rawText) {
        const lines = String(rawText || '').split(/\r?\n/);
        const parsed = [];
        const timeRegex = /\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]/g;
        for (const line of lines) {
            const matches = [...line.matchAll(timeRegex)];
            const cleanText = line.replace(timeRegex, '').trim();
            if (!cleanText || cleanText.startsWith('by ') || cleanText.startsWith('ti:') || cleanText.startsWith('ar:')) continue;

            const parts = cleanText.split(/\s*\^\s*/).map((s) => s.trim()).filter(Boolean);
            const mainText = parts[0] || cleanText;
            const subText = parts.length > 1 ? parts.slice(1).join(' • ') : '';

            if (matches.length > 0) {
                for (const m of matches) {
                    const mins = parseInt(m[1], 10) || 0;
                    const secs = parseInt(m[2], 10) || 0;
                    const msRaw = m[3] || '0';
                    const ms = parseInt(msRaw.padEnd(3, '0').slice(0, 3), 10) || 0;
                    parsed.push({ time: mins * 60 + secs + ms / 1000, text: mainText, subText });
                }
            } else {
                parsed.push({ time: null, text: mainText, subText });
            }
        }
        parsed.sort((a, b) => (a.time ?? 999999) - (b.time ?? 999999));
        return parsed;
    }

    function getSongMetaNow() {
        const playerEl = document.querySelector('.html5-video-player');
        if (playerEl && (playerEl.classList.contains('ad-showing') || playerEl.classList.contains('ad-interrupting'))) {
            return { track: '', artist: '' };
        }
        const titleEl = document.querySelector('ytmusic-player-bar .title.ytmusic-player-bar, ytmusic-player-bar yt-formatted-string.title');
        const bylineEl = document.querySelector('ytmusic-player-bar .byline.ytmusic-player-bar');
        let rawTrack = titleEl ? (titleEl.textContent || '').trim() : '';
        let rawArtist = '';
        if (bylineEl) {
            const firstLink = bylineEl.querySelector('a');
            rawArtist = firstLink ? (firstLink.textContent || '').trim() : (bylineEl.textContent || '').split('•')[0].trim();
        }
        if ((!rawTrack || !rawArtist) && navigator.mediaSession && navigator.mediaSession.metadata) {
            rawTrack = rawTrack || navigator.mediaSession.metadata.title || '';
            rawArtist = rawArtist || navigator.mediaSession.metadata.artist || '';
        }
        const track = rawTrack.replace(/\s*[\(\[]\s*(official|lyrics|lirik|audio|video|mv|visualizer|live|remaster|explicit).*?[\)\]]/gi, '').trim();
        const artist = rawArtist.split('•')[0].split('&')[0].split(',')[0].trim();
        return { track, artist };
    }

    function fetchLyricsDirect(artist, track) {
        return new Promise((resolve) => {
            const ev = window.__TAURI__ && window.__TAURI__.event;
            if (!ev || !ev.emit || !ev.listen) {
                resolve(null);
                return;
            }
            const reqId = 'hyd_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
            let done = false;
            let unlistenFn = null;

            const timer = setTimeout(() => {
                if (!done) {
                    done = true;
                    if (unlistenFn) unlistenFn();
                    resolve(null);
                }
            }, 6000);

            ev.listen('ytm-res-lyrics', (event) => {
                const payload = event && event.payload;
                if (!done && payload && payload.reqId === reqId) {
                    done = true;
                    clearTimeout(timer);
                    if (unlistenFn) unlistenFn();
                    resolve(payload.lyrics || null);
                }
            }).then((u) => {
                unlistenFn = u;
                ev.emit('ytm-req-lyrics', { reqId, artist, track });
            }).catch(() => {
                if (!done) {
                    done = true;
                    clearTimeout(timer);
                    resolve(null);
                }
            });
        });
    }

    function getCurrentVolume() {
        const mp = document.getElementById('movie_player');
        if (mp && typeof mp.getVolume === 'function') {
            if (typeof mp.isMuted === 'function' && mp.isMuted()) return 0;
            const v = Number(mp.getVolume());
            if (!Number.isNaN(v)) return Math.min(1, Math.max(0, v / 100));
        }
        const vid = document.querySelector('video');
        if (vid) {
            return vid.muted ? 0 : Math.min(1, Math.max(0, vid.volume));
        }
        return 1;
    }

    function applyPlayerVolume(vol) {
        const clamped = Math.min(1, Math.max(0, Number(vol) || 0));
        const pct = Math.round(clamped * 100);

        const mp = document.getElementById('movie_player');
        if (mp && typeof mp.setVolume === 'function') {
            if (pct === 0) {
                if (typeof mp.mute === 'function') mp.mute();
            } else {
                if (typeof mp.isMuted === 'function' && mp.isMuted() && typeof mp.unMute === 'function') {
                    mp.unMute();
                }
                mp.setVolume(pct);
            }
        }

        const vid = document.querySelector('video');
        if (vid) {
            vid.muted = pct === 0;
            vid.volume = clamped;
        }

        const barSlider = document.querySelector('ytmusic-player-bar #volume-slider');
        if (barSlider) {
            barSlider.value = pct;
        }
    }

    let lastNonZeroVolume = 0.8;
    let badgeHideTimer = null;
    let activeGlowTimer = null;

    function ensureVerticalVolumeControl() {
        let wrap = document.getElementById('ytm-vertical-volume-wrap');
        if (wrap) return wrap;

        wrap = document.createElement('div');
        wrap.id = 'ytm-vertical-volume-wrap';
        Object.assign(wrap.style, {
            position: 'fixed',
            left: '22px',
            top: '16vh',
            height: '36vh',
            width: '36px',
            zIndex: '2147483647',
            display: 'none',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
            userSelect: 'none',
            fontFamily: 'Segoe UI, sans-serif',
            opacity: '0.28',
            transition: 'opacity 0.25s ease'
        });

        const badge = document.createElement('div');
        badge.id = 'ytm-vertical-volume-badge';
        badge.textContent = '100%';
        Object.assign(badge.style, {
            position: 'absolute',
            left: '36px',
            top: '50%',
            transform: 'translateY(-50%)',
            padding: '3px 8px',
            borderRadius: '8px',
            background: 'rgba(15, 17, 24, 0.88)',
            border: '1px solid rgba(255, 255, 255, 0.2)',
            color: '#ffffff',
            fontSize: '11px',
            fontWeight: '700',
            pointerEvents: 'none',
            opacity: '0',
            transition: 'opacity 0.18s ease',
            whiteSpace: 'nowrap',
            boxShadow: '0 4px 16px rgba(0, 0, 0, 0.45)'
        });

        const iconBaseStyle = {
            width: '24px',
            height: '24px',
            border: 'none',
            outline: 'none',
            borderRadius: '50%',
            background: 'transparent',
            color: 'rgba(255, 255, 255, 0.78)',
            display: 'inline-grid',
            placeItems: 'center',
            cursor: 'pointer',
            padding: '0',
            opacity: '0',
            transform: 'scale(0.82)',
            pointerEvents: 'none',
            transition: 'opacity 0.2s ease, transform 0.2s ease, color 0.15s ease, background 0.15s ease'
        };

        const btnMax = document.createElement('button');
        btnMax.title = 'Volume Penuh (100%)';
        Object.assign(btnMax.style, iconBaseStyle);
        btnMax.appendChild(createMiniSvg([
            'M11 5L6 9H2v6h4l5 4V5z',
            'M15.54 8.46a5 5 0 0 1 0 7.07',
            'M19.07 4.93a10 10 0 0 1 0 14.14'
        ], 14));

        const trackHitArea = document.createElement('div');
        Object.assign(trackHitArea.style, {
            position: 'relative',
            flex: '1',
            width: '28px',
            display: 'flex',
            justifyContent: 'center',
            cursor: 'pointer'
        });

        const track = document.createElement('div');
        track.id = 'ytm-vertical-volume-track';
        Object.assign(track.style, {
            position: 'relative',
            height: '100%',
            width: '3px',
            borderRadius: '999px',
            background: 'rgba(255, 255, 255, 0.16)',
            overflow: 'visible',
            transition: 'width 0.18s ease, background 0.18s ease'
        });

        const fill = document.createElement('div');
        fill.id = 'ytm-vertical-volume-fill';
        Object.assign(fill.style, {
            position: 'absolute',
            left: '0',
            right: '0',
            bottom: '0',
            height: '100%',
            borderRadius: '999px',
            background: 'rgba(255, 255, 255, 0.75)',
            boxShadow: 'none',
            transition: 'background 0.18s ease, box-shadow 0.2s ease',
            pointerEvents: 'none'
        });
        track.appendChild(fill);
        trackHitArea.appendChild(track);

        const btnMute = document.createElement('button');
        btnMute.title = 'Mute / Unmute';
        Object.assign(btnMute.style, iconBaseStyle);
        btnMute.appendChild(createMiniSvg([
            'M11 5L6 9H2v6h4l5 4V5z',
            'M23 9l-6 6',
            'M17 9l6 6'
        ], 14));

        function setIconsVisible(visible) {
            [btnMax, btnMute].forEach((b) => {
                b.style.opacity = visible ? '1' : '0';
                b.style.transform = visible ? 'scale(1)' : 'scale(0.82)';
                b.style.pointerEvents = visible ? 'auto' : 'none';
            });
        }

        let isDragging = false;
        let isHovered = false;

        function setSliderActiveState(active, showIcons) {
            if (active) {
                wrap.style.opacity = '1';
                track.style.width = '5px';
                track.style.background = 'rgba(255, 255, 255, 0.26)';
                fill.style.background = '#ffffff';
                fill.style.boxShadow = '0 0 10px rgba(255, 255, 255, 0.95), 0 0 22px rgba(255, 255, 255, 0.55)';
                if (showIcons) setIconsVisible(true);
            } else {
                wrap.style.opacity = '0.28';
                track.style.width = '3px';
                track.style.background = 'rgba(255, 255, 255, 0.16)';
                fill.style.background = 'rgba(255, 255, 255, 0.75)';
                fill.style.boxShadow = 'none';
                setIconsVisible(false);
            }
        }

        function pulseGlowTemporarily() {
            setSliderActiveState(true, isHovered || isDragging);
            if (activeGlowTimer) clearTimeout(activeGlowTimer);
            activeGlowTimer = setTimeout(() => {
                if (!isHovered && !isDragging) {
                    setSliderActiveState(false, false);
                }
            }, 950);
        }

        [btnMax, btnMute].forEach((b) => {
            b.onmouseenter = () => {
                b.style.color = '#ffffff';
                b.style.background = 'rgba(255, 255, 255, 0.14)';
            };
            b.onmouseleave = () => {
                const isMuteBtn = b === btnMute;
                const isMutedNow = Math.round(getCurrentVolume() * 100) === 0;
                b.style.color = (isMuteBtn && isMutedNow) ? '#ff5566' : 'rgba(255, 255, 255, 0.78)';
                b.style.background = 'transparent';
            };
        });

        function showBadgeTemporarily(pct) {
            badge.textContent = pct + '%';
            badge.style.opacity = '1';
            if (badgeHideTimer) clearTimeout(badgeHideTimer);
            badgeHideTimer = setTimeout(() => {
                badge.style.opacity = '0';
            }, 950);
        }

        function setVolumeAndRender(vol, showTip) {
            const clamped = Math.min(1, Math.max(0, vol));
            if (clamped > 0.02) lastNonZeroVolume = clamped;
            applyPlayerVolume(clamped);
            const pct = Math.round(clamped * 100);
            fill.style.height = pct + '%';
            btnMute.style.color = pct === 0 ? '#ff5566' : 'rgba(255, 255, 255, 0.78)';
            if (showTip) {
                showBadgeTemporarily(pct);
                pulseGlowTemporarily();
            }
        }

        function updateFromClientY(clientY) {
            const rect = track.getBoundingClientRect();
            if (!rect.height) return;
            const ratio = 1 - ((clientY - rect.top) / rect.height);
            setVolumeAndRender(ratio, true);
        }

        wrap.addEventListener('mouseenter', () => {
            isHovered = true;
            setSliderActiveState(true, true);
        });

        wrap.addEventListener('mouseleave', () => {
            isHovered = false;
            if (!isDragging) {
                setSliderActiveState(false, false);
            }
        });

        trackHitArea.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            isDragging = true;
            setSliderActiveState(true, true);
            trackHitArea.setPointerCapture(e.pointerId);
            updateFromClientY(e.clientY);
        });
        trackHitArea.addEventListener('pointermove', (e) => {
            if (!isDragging) return;
            updateFromClientY(e.clientY);
        });
        trackHitArea.addEventListener('pointerup', (e) => {
            if (!isDragging) return;
            isDragging = false;
            if (!isHovered) {
                setSliderActiveState(false, false);
            }
            try { trackHitArea.releasePointerCapture(e.pointerId); } catch {}
        });

        wrap.addEventListener('wheel', (e) => {
            e.preventDefault();
            const cur = getCurrentVolume();
            const delta = e.deltaY < 0 ? 0.05 : -0.05;
            setVolumeAndRender(cur + delta, true);
        }, { passive: false });

        btnMax.onclick = () => setVolumeAndRender(1.0, true);
        btnMute.onclick = () => {
            const cur = getCurrentVolume();
            if (cur > 0.01) {
                setVolumeAndRender(0, true);
            } else {
                setVolumeAndRender(lastNonZeroVolume || 0.8, true);
            }
        };

        wrap.appendChild(btnMax);
        wrap.appendChild(trackHitArea);
        wrap.appendChild(btnMute);
        wrap.appendChild(badge);
        document.body.appendChild(wrap);
        return wrap;
    }

    function findNotFoundElementInRoot(root) {
        if (!root) return null;
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        let node;
        while ((node = walker.nextNode())) {
            if (node.nodeValue && node.nodeValue.includes('Lyrics not found')) {
                return node.parentElement;
            }
        }
        return null;
    }

    function getDirectChildContaining(parent, target) {
        let cur = target;
        while (cur && cur.parentElement !== parent) {
            cur = cur.parentElement;
        }
        return cur;
    }

    function findLowestCommonAncestor(a, b) {
        if (!a || !b) return null;
        const ancestors = new Set();
        let cur = a;
        while (cur) {
            ancestors.add(cur);
            cur = cur.parentElement;
        }
        cur = b;
        while (cur) {
            if (ancestors.has(cur)) return cur;
            cur = cur.parentElement;
        }
        return null;
    }

    function findTwoColumnSplit(overlay, albumImg) {
        // 1. Jika pesan "Lirik tidak ditemukan" ada di DOM, pakai LCA agar 100% akurat
        const notFoundEl = findNotFoundElementInRoot(overlay);
        if (notFoundEl) {
            const lca = findLowestCommonAncestor(albumImg, notFoundEl);
            if (lca && lca !== document.body && lca !== document.documentElement) {
                const leftCol = getDirectChildContaining(lca, albumImg);
                const rightCol = getDirectChildContaining(lca, notFoundEl);
                if (leftCol && rightCol && leftCol !== rightCol) {
                    return { rowContainer: lca, leftCol, rightCol };
                }
            }
        }

        // 2. Jika lirik bawaan muncul di kanan, cari kontainer kolom kiri yang memuat gambar + tombol pemutar
        let cur = albumImg.parentElement;
        while (cur && cur !== overlay) {
            const parent = cur.parentElement;
            if (parent && parent !== document.body && parent !== document.documentElement) {
                const hasControls = Boolean(cur.querySelector('button'));
                const siblings = Array.from(parent.children).filter((c) => c !== cur && !c.contains(albumImg));
                const rightCandidate = siblings.find((c) => {
                    const rect = c.getBoundingClientRect();
                    return rect.width > 120 && rect.height > 120;
                });
                if (hasControls && rightCandidate) {
                    return { rowContainer: parent, leftCol: cur, rightCol: rightCandidate };
                }
            }
            cur = parent;
        }
        return null;
    }

    function applyBalancedTwoColumnLayout(overlay, albumImg) {
        if (!overlay || !albumImg) return null;

        const maxByHeight = Math.max(220, Math.round(window.innerHeight * 0.48));
        const maxByWidth = Math.max(220, Math.round(window.innerWidth * 0.34));
        const targetSize = Math.round(Math.min(440, maxByHeight, maxByWidth));

        Object.assign(overlay.style, {
            top: '0px',
            left: '0px',
            width: '100vw',
            height: '100vh',
            overflow: 'hidden',
            boxSizing: 'border-box'
        });

        let box = albumImg.parentElement;
        while (box && box !== overlay && !box.querySelector('button') && (box.textContent || '').trim() === '') {
            Object.assign(box.style, {
                width: targetSize + 'px',
                height: targetSize + 'px',
                maxWidth: targetSize + 'px',
                maxHeight: targetSize + 'px',
                borderRadius: '18px',
                overflow: 'hidden',
                boxShadow: '0 22px 56px rgba(0, 0, 0, 0.65)',
                flexShrink: '0',
                margin: '0 auto',
                padding: '0'
            });
            box = box.parentElement;
        }

        Object.assign(albumImg.style, {
            width: targetSize + 'px',
            height: targetSize + 'px',
            maxWidth: targetSize + 'px',
            maxHeight: targetSize + 'px',
            objectFit: 'cover',
            borderRadius: '18px',
            boxShadow: '0 22px 56px rgba(0, 0, 0, 0.65)',
            display: 'block'
        });

        const split = findTwoColumnSplit(overlay, albumImg);
        if (split) {
            const { rowContainer, leftCol, rightCol } = split;

            Object.assign(rowContainer.style, {
                display: 'flex',
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                width: '100vw',
                height: 'calc(100vh - 32px)',
                marginTop: '32px',
                padding: '0',
                gap: '0',
                boxSizing: 'border-box',
                overflow: 'hidden',
                position: 'relative',
                top: '0',
                transform: 'none'
            });

            Object.assign(leftCol.style, {
                width: '50vw',
                maxWidth: '50vw',
                flex: '0 0 50vw',
                height: '100%',
                maxHeight: '100%',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '12px 24px 12px 56px',
                boxSizing: 'border-box',
                overflow: 'visible',
                margin: '0',
                position: 'relative',
                top: '0',
                left: '0',
                transform: 'none',
                background: 'transparent',
                border: 'none',
                boxShadow: 'none'
            });

            Array.from(leftCol.children).forEach((child) => {
                if (child.contains(albumImg) && child.querySelector('button')) {
                    Object.assign(child.style, {
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        width: targetSize + 'px',
                        maxWidth: targetSize + 'px',
                        padding: '0',
                        margin: '0',
                        background: 'transparent',
                        border: 'none',
                        boxShadow: 'none',
                        position: 'relative',
                        top: '0',
                        transform: 'none'
                    });
                    Array.from(child.children).forEach((grandChild) => {
                        if (!grandChild.contains(albumImg)) {
                            grandChild.style.width = targetSize + 'px';
                            grandChild.style.maxWidth = targetSize + 'px';
                            grandChild.style.boxSizing = 'border-box';
                        }
                    });
                } else if (!child.contains(albumImg)) {
                    child.style.width = targetSize + 'px';
                    child.style.maxWidth = targetSize + 'px';
                    child.style.boxSizing = 'border-box';
                }
            });

            Object.assign(rightCol.style, {
                width: '50vw',
                maxWidth: '50vw',
                flex: '0 0 50vw',
                height: '100%',
                background: 'transparent',
                border: 'none',
                boxShadow: 'none',
                backdropFilter: 'none',
                opacity: '0',
                visibility: 'hidden',
                pointerEvents: 'none'
            });
        }

        return albumImg.getBoundingClientRect();
    }

    function findFullScreenOverlayAndAlbumImg() {
        const allDivs = document.querySelectorAll('div, section');
        for (const el of allDivs) {
            if (
                el.id === 'ytm-custom-titlebar' ||
                el.id === 'ytm-studio-drawer' ||
                el.id === 'ytm-synced-lyrics-panel' ||
                el.id === 'ytm-vertical-volume-wrap' ||
                el.id === 'ytm-btn-click-fx-layer'
            ) continue;

            // Abaikan seluruh elemen halaman pemutar biasa di dalam <ytmusic-app>
            if (el.closest('ytmusic-app')) continue;

            const cs = getComputedStyle(el);
            if (
                cs.position !== 'fixed' ||
                cs.display === 'none' ||
                cs.visibility === 'hidden' ||
                parseFloat(cs.opacity || '1') < 0.1
            ) continue;

            const r = el.getBoundingClientRect();
            const z = parseInt(cs.zIndex || '0', 10);
            if (r.width < window.innerWidth * 0.92 || r.height < window.innerHeight * 0.92 || z < 999) continue;

            // Overlay Full-Screen Lyrics wajib memiliki tombol kontrol pemutar di dalamnya
            if (!el.querySelector('button')) continue;

            const taggedImg = el.querySelector('img[data-ytm-fs-album="1"]');
            if (taggedImg) {
                const updatedRect = applyBalancedTwoColumnLayout(el, taggedImg);
                return { overlay: el, albumRect: updatedRect };
            }

            const imgs = el.querySelectorAll('img');
            for (const img of imgs) {
                const ir = img.getBoundingClientRect();
                if (ir.width >= 140 && ir.height >= 140 && ir.left < window.innerWidth * 0.5) {
                    img.dataset.ytmFsAlbum = '1';
                    const updatedRect = applyBalancedTwoColumnLayout(el, img);
                    return { overlay: el, albumRect: updatedRect };
                }
            }
        }
        return null;
    }

    function ensureLyricsPanel() {
        let panel = document.getElementById('ytm-synced-lyrics-panel');
        if (!panel) {
            panel = document.createElement('div');
            panel.id = 'ytm-synced-lyrics-panel';
            document.body.appendChild(panel);
        }
        Object.assign(panel.style, {
            position: 'fixed',
            top: '56px',
            left: '50vw',
            right: '36px',
            height: 'calc(100vh - 96px)',
            overflowY: 'auto',
            padding: '40px 36px 64px 24px',
            zIndex: '2147483647',
            background: 'transparent',
            color: '#ffffff',
            fontFamily: 'Segoe UI, sans-serif',
            boxSizing: 'border-box',
            scrollbarWidth: 'none',
            maskImage: 'linear-gradient(to bottom, transparent 0%, black 7%, black 90%, transparent 100%)',
            webkitMaskImage: 'linear-gradient(to bottom, transparent 0%, black 7%, black 90%, transparent 100%)'
        });
        return panel;
    }

    let currentKey = '';
    let busy = false;
    let activeRows = [];
    let lastActiveIdx = -1;

    async function syncFullScreenExperience() { return; 
        const titlebar = document.getElementById('ytm-custom-titlebar');
        if (titlebar) titlebar.style.zIndex = '2147483647';

        const wrap = ensureVerticalVolumeControl();
        const panel = ensureLyricsPanel();
        const found = findFullScreenOverlayAndAlbumImg();

        if (!found) {
            wrap.style.display = 'none';
            panel.style.display = 'none';
            return;
        }

        wrap.style.display = 'flex';
        if (found.albumRect && found.albumRect.width > 0) {
            const leftPos = Math.max(16, Math.round(found.albumRect.left - 58));
            wrap.style.left = leftPos + 'px';
            wrap.style.top = Math.round(found.albumRect.top) + 'px';
            wrap.style.height = Math.round(found.albumRect.height) + 'px';
        }

        const fill = document.getElementById('ytm-vertical-volume-fill');
        if (fill) {
            const pct = Math.round(getCurrentVolume() * 100);
            fill.style.height = pct + '%';
        }

        panel.style.left = '50vw';
        panel.style.display = 'block';

        const meta = getSongMetaNow();
        if (!meta.track) return;
        const key = meta.track + '||' + meta.artist;

        if (key === currentKey && panel.dataset.ready === '1') { }

        if (busy) return;
        busy = true;
        currentKey = key;
        lastActiveIdx = -1;
        panel.dataset.ready = '0';
        setStatusText(panel, 'Mengambil lirik untuk ' + meta.track + '...');

        const raw = await fetchLyricsDirect(meta.artist, meta.track);
        if (!raw) {
            setStatusText(panel, 'Lyrics not found for this track.');
            panel.dataset.ready = '1';
            busy = false;
            return;
        }

        const lines = parseLrcLines(raw);
        clearNode(panel);
        activeRows = lines.map((item) => {
            const row = document.createElement('div');
            Object.assign(row.style, {
                padding: item.subText ? '11px 0' : '10px 0',
                cursor: item.time !== null ? 'pointer' : 'default',
                transition: 'transform 0.25s ease',
                transformOrigin: 'left center'
            });

            const mainEl = document.createElement('div');
            mainEl.textContent = item.text;
            Object.assign(mainEl.style, {
                fontSize: '23px',
                lineHeight: '1.4',
                fontWeight: '700',
                color: 'rgba(255, 255, 255, 0.35)',
                textShadow: 'none',
                transition: 'color 0.25s ease, text-shadow 0.25s ease'
            });
            row.appendChild(mainEl);

            let subEl = null;
            if (item.subText) {
                subEl = document.createElement('div');
                subEl.textContent = item.subText;
                Object.assign(subEl.style, {
                    marginTop: '3px',
                    fontSize: '15.5px',
                    lineHeight: '1.35',
                    fontWeight: '500',
                    color: 'rgba(255, 255, 255, 0.24)',
                    textShadow: 'none',
                    transition: 'color 0.25s ease, text-shadow 0.25s ease'
                });
                row.appendChild(subEl);
            }

            if (item.time !== null) {
                row.onclick = () => {
                    const v = document.querySelector('video');
                    if (v) v.currentTime = item.time;
                };
            }
            panel.appendChild(row);
            return { el: row, mainEl, subEl, time: item.time };
        });
        panel.dataset.ready = '1';
        busy = false;
    }

    setInterval(() => {
        syncFullScreenExperience();

        const panel = document.getElementById('ytm-synced-lyrics-panel');
        if (!panel || panel.style.display === 'none' || activeRows.length === 0) return;
        const video = document.querySelector('video');
        if (!video) return;
        const cur = video.currentTime || 0;
        let idxActive = -1;
        for (let i = 0; i < activeRows.length; i++) {
            if (activeRows[i].time !== null && activeRows[i].time <= cur + 0.15) {
                idxActive = i;
            }
        }
        if (idxActive === -1 || idxActive === lastActiveIdx) return;
        lastActiveIdx = idxActive;

        activeRows.forEach((r, i) => {
            if (i === idxActive) {
                r.el.style.transform = 'scale(1.03)';
                r.mainEl.style.color = '#ffffff';
                r.mainEl.style.textShadow = '0 0 12px rgba(255, 255, 255, 0.85), 0 0 28px rgba(255, 255, 255, 0.45), 0 0 48px rgba(255, 255, 255, 0.25)';
                if (r.subEl) {
                    r.subEl.style.color = 'rgba(255, 255, 255, 0.78)';
                    r.subEl.style.textShadow = '0 0 10px rgba(255, 255, 255, 0.35)';
                }
                r.el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            } else {
                r.el.style.transform = 'scale(1)';
                r.mainEl.style.color = 'rgba(255, 255, 255, 0.35)';
                r.mainEl.style.textShadow = 'none';
                if (r.subEl) {
                    r.subEl.style.color = 'rgba(255, 255, 255, 0.24)';
                    r.subEl.style.textShadow = 'none';
                }
            }
        });
    }, 250);
})();


/* === YTM_CUSTOM_ICONS_START === */
;(function () {
    if (window.__ytmCustomSvgIconsInstalled) return;
    window.__ytmCustomSvgIconsInstalled = true;

    const SVG_NS = 'http://www.w3.org/2000/svg';

    function clearEl(el) {
        while (el && el.firstChild) {
            el.removeChild(el.firstChild);
        }
    }

    // Ikon 1: Full-Screen Lyrics (4 siku bingkai + 3 baris lirik + not balok)
    function createFullScreenLyricsSvg(size) {
        const s = size || 20;
        const svg = document.createElementNS(SVG_NS, 'svg');
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('width', String(s));
        svg.setAttribute('height', String(s));
        svg.setAttribute('fill', 'none');
        svg.setAttribute('stroke', 'currentColor');
        svg.setAttribute('stroke-width', '2');
        svg.setAttribute('stroke-linecap', 'round');
        svg.setAttribute('stroke-linejoin', 'round');
        svg.style.display = 'block';
        svg.style.pointerEvents = 'none';

        const paths = [
            // 4 siku frame full-screen
            'M3.5 7.5V5A1.5 1.5 0 0 1 5 3.5h2.5',
            'M16.5 3.5H19A1.5 1.5 0 0 1 20.5 5v2.5',
            'M20.5 16.5V19a1.5 1.5 0 0 1-1.5 1.5h-2.5',
            'M7.5 20.5H5A1.5 1.5 0 0 1 3.5 19v-2.5',
            // 3 baris lirik di sisi kiri
            'M6.8 9.2h5.4',
            'M6.8 12h5.4',
            'M6.8 14.8h4.2',
            // Tangkai & bendera not balok di sisi kanan
            'M16.45 15.8V8.1l2.7 1.35v2.05'
        ];

        paths.forEach((d) => {
            const p = document.createElementNS(SVG_NS, 'path');
            p.setAttribute('d', d);
            svg.appendChild(p);
        });

        const noteHead = document.createElementNS(SVG_NS, 'circle');
        noteHead.setAttribute('cx', '14.4');
        noteHead.setAttribute('cy', '15.8');
        noteHead.setAttribute('r', '2.05');
        svg.appendChild(noteHead);

        return svg;
    }

    // Ikon 1B: Music History (Jam riwayat + not balok musik)
    function createMusicHistorySvg(size) {
        const s = size || 19;
        const svg = document.createElementNS(SVG_NS, 'svg');
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('width', String(s));
        svg.setAttribute('height', String(s));
        svg.setAttribute('fill', 'none');
        svg.setAttribute('stroke', 'currentColor');
        svg.setAttribute('stroke-width', '2');
        svg.setAttribute('stroke-linecap', 'round');
        svg.setAttribute('stroke-linejoin', 'round');
        svg.style.display = 'block';
        svg.style.pointerEvents = 'none';

        const paths = [
            'M3.2 12a8.8 8.8 0 1 0 2.6-6.2L3.2 8.4',
            'M3.2 3.8v4.6h4.6',
            'M12.5 15.2V8.8l3.5 1.1v1.8'
        ];
        paths.forEach((d) => {
            const p = document.createElementNS(SVG_NS, 'path');
            p.setAttribute('d', d);
            svg.appendChild(p);
        });

        const noteHead = document.createElementNS(SVG_NS, 'circle');
        noteHead.setAttribute('cx', '10.8');
        noteHead.setAttribute('cy', '15.2');
        noteHead.setAttribute('r', '1.75');
        svg.appendChild(noteHead);

        return svg;
    }

    // Ikon 2: Browser Plugin / Extension Puzzle Piece
    function createPluginPuzzleSvg(size) {
        const s = size || 19;
        const svg = document.createElementNS(SVG_NS, 'svg');
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('width', String(s));
        svg.setAttribute('height', String(s));
        svg.setAttribute('fill', 'none');
        svg.setAttribute('stroke', 'currentColor');
        svg.setAttribute('stroke-width', '1.9');
        svg.setAttribute('stroke-linecap', 'round');
        svg.setAttribute('stroke-linejoin', 'round');
        svg.style.display = 'block';
        svg.style.pointerEvents = 'none';

        const puzzlePath = document.createElementNS(SVG_NS, 'path');
        puzzlePath.setAttribute(
            'd',
            'M6.5 6H9.8a2.3 2.3 0 1 1 4.4 0H17.5A1.5 1.5 0 0 1 19 7.5v3.3a2.3 2.3 0 1 1 0 4.4v3.3a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 18.5v-3.3a2.3 2.3 0 1 0 0-4.4V7.5A1.5 1.5 0 0 1 6.5 6Z'
        );
        svg.appendChild(puzzlePath);

        return svg;
    }

    function getButtonHintText(btn) {
        return [
            btn.id || '',
            btn.className || '',
            btn.getAttribute('title') || '',
            btn.getAttribute('aria-label') || '',
            btn.dataset ? (btn.dataset.tooltip || btn.dataset.action || '') : ''
        ].join(' ').toLowerCase();
    }

    function replaceButtonIcon(btn, svgFactory, tag) {
        if (!btn || btn.dataset.ytmUpgradedIcon === tag) return;
        const oldSvg = btn.querySelector('svg');
        let size = 19;
        if (oldSvg) {
            const w = parseInt(oldSvg.getAttribute('width') || '0', 10);
            if (w >= 14 && w <= 26) size = w;
        }
        // Pertahankan teks label jika tombol memang memakai teks + ikon
        const hasTextLabel = Array.from(btn.childNodes).some(
            (n) => n.nodeType === Node.TEXT_NODE && n.nodeValue && n.nodeValue.trim().length > 0
        );
        if (hasTextLabel && oldSvg) {
            oldSvg.replaceWith(svgFactory(size));
        } else {
            clearEl(btn);
            btn.appendChild(svgFactory(size));
        }
        btn.dataset.ytmUpgradedIcon = tag;
    }

    function upgradeCustomButtons() {
        const candidates = document.querySelectorAll('button, [role="button"]');
        candidates.forEach((btn) => {
            if (btn.closest('#ytm-vertical-volume-wrap') || btn.closest('#ytm-synced-lyrics-panel')) return;

            const hint = getButtonHintText(btn);
            const rect = btn.getBoundingClientRect();
            const inTopArea = rect.top >= 0 && rect.top <= 115 && rect.width > 16 && rect.width < 140;
            const inPlayerBar = Boolean(btn.closest('ytmusic-player-bar'));

            // 0. Deteksi tombol Played Music History
            if (btn.id === 'ytm-history-btn') {
                replaceButtonIcon(btn, createMusicHistorySvg, 'music-history');
                return;
            }

            // 1. Deteksi tombol Full-Screen Lyrics
            const isFsLyricsBtn =
                /ytm.*(full|fs|lyric|lirik)/i.test(btn.id || '') ||
                /(full\s*-?\s*screen\s*(lyric|lirik)?|layar\s*penuh|synced\s*lyric|lirik\s*layar\s*penuh)/i.test(hint);

            if (isFsLyricsBtn && (inTopArea || inPlayerBar)) {
                replaceButtonIcon(btn, createFullScreenLyricsSvg, 'fs-lyrics');
                return;
            }

            // 2. Deteksi tombol Studio / Customization / Plugins
            const isStudioPluginBtn =
                /ytm.*(studio|plugin|custom|kustom|addon|ext)/i.test(btn.id || '') ||
                /(studio|plugin|kustom|customiz|ekstensi|extension|tampilan)/i.test(hint);

            if (isStudioPluginBtn && inTopArea) {
                replaceButtonIcon(btn, createPluginPuzzleSvg, 'plugin-puzzle');
                return;
            }

            // 3. Fallback deteksi tombol custom di kanan top navbar (sebelah mic / cast)
            if (inTopArea && btn.querySelector('svg') && !btn.closest('ytmusic-nav-bar #left-content') && !btn.closest('ytmusic-search-box')) {
                const svgEl = btn.querySelector('svg');
                const innerMarkup = svgEl ? svgEl.outerHTML : '';
                // Tombol Studio/Customisasi sebelumnya memakai ikon sliders/equalizer (3 garis vertikal/horizontal)
                const looksLikeSliders =
                    /line|M4\s*21|M12\s*21|M20\s*21|M3\s*6h18|M4\s*8h16/i.test(innerMarkup) &&
                    !/search|mic|cast|close|minimize|maximize/i.test(hint);
                if (looksLikeSliders && !btn.dataset.ytmUpgradedIcon) {
                    replaceButtonIcon(btn, createPluginPuzzleSvg, 'plugin-puzzle');
                }
            }
        });
    }

    if (document.body) {
        upgradeCustomButtons();
    } else {
        window.addEventListener('DOMContentLoaded', upgradeCustomButtons, { once: true });
    }

    const obs = new MutationObserver(() => upgradeCustomButtons());
    if (document.documentElement) {
        obs.observe(document.documentElement, { childList: true, subtree: true });
    }
    setInterval(upgradeCustomButtons, 800);
})();
/* === YTM_CUSTOM_ICONS_END === */

/* === YTM_CUSTOMIZER_POLISH_START === */
;(function () {
    if (window.__ytmCustomizerPolishInstalled) return;
    window.__ytmCustomizerPolishInstalled = true;

    const TEXT_MAP = new Map([
        ['TEMA & TRANSPARANSI', 'THEME & TRANSPARENCY'],
        ['Zoom Tampilan (UI Scale)', 'UI Scale'],
        ['LAYOUT & HIDE MENU (LIVE)', 'LAYOUT & VISIBILITY (LIVE)'],
        ['Sembunyikan Menu Upgrade', 'Hide Upgrade Menu'],
        ['Sembunyikan Mini-Player (Pojok Kanan)', 'Hide Mini-Player (Bottom Right)'],
        ['Sembunyikan Sidebar Kiri (Clean)', 'Hide Left Sidebar (Clean)'],
        ['Audio-Only (Sembunyikan Video)', 'Audio-Only (Hide Video)'],
        ['Sembunyikan Tombol Cast', 'Hide Cast Button'],
        ['ADD-ON & PLUGINS', 'ADD-ONS & PLUGINS'],
        ['Buka Folder Plugin', 'Open Plugins Folder'],
        ['Gelap Standar', 'Standard Dark'],
        ['Hitam Pekat (OLED)', 'Pure OLED Black'],
        ['Kaca Transparan', 'Frosted Glass']
    ]);

    function clearEl(el) {
        while (el && el.firstChild) {
            el.removeChild(el.firstChild);
        }
    }

    function injectCustomizerAndScaleCss() {
        if (document.getElementById('ytm-customizer-polish-css')) return;
        const style = document.createElement('style');
        style.id = 'ytm-customizer-polish-css';
        style.appendChild(document.createTextNode([
            '/* Blend Studio Customizer font & surfaces with YouTube Music */',
            '#ytm-studio-drawer, #ytm-studio-drawer * {',
            '  font-family: "Roboto", "YouTube Sans", -apple-system, BlinkMacSystemFont, sans-serif !important;',
            '  letter-spacing: 0.01em;',
            '}',
            '#ytm-studio-drawer {',
            '  background: rgba(15, 15, 17, 0.94) !important;',
            '  backdrop-filter: blur(28px) saturate(170%) !important;',
            '  border-left: 1px solid rgba(255, 255, 255, 0.09) !important;',
            '  box-shadow: -16px 0 44px rgba(0, 0, 0, 0.65) !important;',
            '}',
            '#ytm-studio-drawer select {',
            '  background-color: rgba(255, 255, 255, 0.06) !important;',
            '  border: 1px solid rgba(255, 255, 255, 0.12) !important;',
            '  border-radius: 10px !important;',
            '  color: #f1f1f1 !important;',
            '  font-size: 13px !important;',
            '  font-weight: 500 !important;',
            '  padding: 9px 12px !important;',
            '  transition: border-color 0.18s ease, background-color 0.18s ease !important;',
            '}',
            '#ytm-studio-drawer select:hover {',
            '  background-color: rgba(255, 255, 255, 0.09) !important;',
            '  border-color: rgba(255, 255, 255, 0.22) !important;',
            '}',
            '/* Modern sleek UI Scale range slider */',
            '#ytm-studio-drawer input[type="range"] {',
            '  -webkit-appearance: none !important;',
            '  appearance: none !important;',
            '  height: 6px !important;',
            '  border-radius: 999px !important;',
            '  background: linear-gradient(90deg, #ff2a55 0%, #ff5e7e var(--ytm-slider-pct, 40%), rgba(255, 255, 255, 0.14) var(--ytm-slider-pct, 40%), rgba(255, 255, 255, 0.14) 100%) !important;',
            '  outline: none !important;',
            '  border: none !important;',
            '  cursor: pointer !important;',
            '  margin: 0 4px !important;',
            '  transition: filter 0.15s ease !important;',
            '}',
            '#ytm-studio-drawer input[type="range"]:hover {',
            '  filter: brightness(1.08);',
            '}',
            '#ytm-studio-drawer input[type="range"]::-webkit-slider-thumb {',
            '  -webkit-appearance: none !important;',
            '  appearance: none !important;',
            '  width: 15px !important;',
            '  height: 15px !important;',
            '  border-radius: 50% !important;',
            '  background: #ffffff !important;',
            '  border: 2.5px solid #ff2a55 !important;',
            '  box-shadow: 0 0 10px rgba(255, 42, 85, 0.72), 0 2px 6px rgba(0, 0, 0, 0.55) !important;',
            '  cursor: grab !important;',
            '  transition: transform 0.15s ease, box-shadow 0.15s ease !important;',
            '}',
            '#ytm-studio-drawer input[type="range"]::-webkit-slider-thumb:hover {',
            '  transform: scale(1.18) !important;',
            '  box-shadow: 0 0 15px rgba(255, 42, 85, 0.95), 0 2px 8px rgba(0, 0, 0, 0.65) !important;',
            '}',
            '#ytm-studio-drawer input[type="range"]::-webkit-slider-thumb:active {',
            '  cursor: grabbing !important;',
            '  transform: scale(1.06) !important;',
            '}',
            '/* Sleek stepper & reset buttons */',
            '#ytm-studio-drawer .ytm-polished-scale-btn {',
            '  background: rgba(255, 255, 255, 0.07) !important;',
            '  border: 1px solid rgba(255, 255, 255, 0.12) !important;',
            '  border-radius: 8px !important;',
            '  color: #f1f1f1 !important;',
            '  font-size: 12px !important;',
            '  font-weight: 600 !important;',
            '  min-width: 28px !important;',
            '  height: 28px !important;',
            '  padding: 0 8px !important;',
            '  display: inline-flex !important;',
            '  align-items: center !important;',
            '  justify-content: center !important;',
            '  cursor: pointer !important;',
            '  transition: background 0.15s ease, border-color 0.15s ease, transform 0.12s ease !important;',
            '}',
            '#ytm-studio-drawer .ytm-polished-scale-btn:hover {',
            '  background: rgba(255, 255, 255, 0.14) !important;',
            '  border-color: rgba(255, 255, 255, 0.24) !important;',
            '}',
            '#ytm-studio-drawer .ytm-polished-scale-btn:active {',
            '  transform: scale(0.95) !important;',
            '}'
        ].join('\n')));
        (document.head || document.documentElement).appendChild(style);
    }

    function detectCurrentUiScale() {
        const appEl = document.querySelector('ytmusic-app');
        const candidates = [
            appEl && appEl.style ? parseFloat(appEl.style.zoom) : NaN,
            document.body && document.body.style ? parseFloat(document.body.style.zoom) : NaN,
            document.documentElement && document.documentElement.style ? parseFloat(document.documentElement.style.zoom) : NaN
        ];
        for (const v of candidates) {
            if (!Number.isNaN(v) && v >= 0.5 && v <= 2.0) return v;
        }

        const slider = document.querySelector('#ytm-studio-drawer input[type="range"]');
        if (slider) {
            const raw = parseFloat(slider.value);
            if (!Number.isNaN(raw)) {
                return raw > 5 ? raw / 100 : raw;
            }
        }
        return 1;
    }

    let lastAppliedScale = null;
    let lastFloatingState = null;

    function fixFooterBarScaleGap() {
        const scale = detectCurrentUiScale();
        const playerBar = document.querySelector('ytmusic-player-bar');
        let isFloatingGlass = false;
        if (playerBar) {
            const cs = getComputedStyle(playerBar);
            const br = parseFloat(cs.borderTopLeftRadius || '0');
            const btm = parseFloat(cs.bottom || '0');
            isFloatingGlass = br >= 8 || btm >= 4;
        }

        if (scale === lastAppliedScale && isFloatingGlass === lastFloatingState) return;
        lastAppliedScale = scale;
        lastFloatingState = isFloatingGlass;

        let gapStyle = document.getElementById('ytm-uiscale-gap-fix-css');
        if (!gapStyle) {
            gapStyle = document.createElement('style');
            gapStyle.id = 'ytm-uiscale-gap-fix-css';
            (document.head || document.documentElement).appendChild(gapStyle);
        }
        clearEl(gapStyle);

        if (Math.abs(scale - 1) < 0.001) return;

        const invW = 'calc(100vw / ' + scale + ')';
        const invH = 'calc(100vh / ' + scale + ')';
        const playerRules = isFloatingGlass
            ? [
                'ytmusic-player-bar {',
                '  position: fixed !important;',
                '  left: 16px !important;',
                '  right: auto !important;',
                '  bottom: 12px !important;',
                '  width: calc((' + invW + ') - 32px) !important;',
                '  max-width: none !important;',
                '  box-sizing: border-box !important;',
                '}'
            ].join('\n')
            : [
                'ytmusic-player-bar {',
                '  position: fixed !important;',
                '  left: 0px !important;',
                '  right: auto !important;',
                '  bottom: 0px !important;',
                '  width: ' + invW + ' !important;',
                '  max-width: none !important;',
                '  margin: 0 !important;',
                '  box-sizing: border-box !important;',
                '}'
            ].join('\n');

        gapStyle.appendChild(document.createTextNode([
            'html, body, ytmusic-app, ytmusic-app-layout {',
            '  width: ' + invW + ' !important;',
            '  min-height: ' + invH + ' !important;',
            '  overflow-x: hidden !important;',
            '}',
            'ytmusic-nav-bar {',
            '  width: ' + invW + ' !important;',
            '  left: 0px !important;',
            '  right: auto !important;',
            '}',
            '#guide-wrapper, tp-yt-app-drawer#guide {',
            '  height: calc((' + invH + ') - 64px) !important;',
            '}',
            playerRules
        ].join('\n')));
    }

    function updateSliderVisualFill(slider) {
        if (!slider) return;
        const min = parseFloat(slider.min || '50');
        const max = parseFloat(slider.max || '150');
        const val = parseFloat(slider.value || '100');
        const pct = max > min ? Math.min(100, Math.max(0, ((val - min) / (max - min)) * 100)) : 50;
        slider.style.setProperty('--ytm-slider-pct', pct.toFixed(1) + '%');
    }

    function polishStudioDrawer() {
        const drawer = document.getElementById('ytm-studio-drawer');
        if (!drawer) return;

        // 1. Translate any remaining Indonesian text nodes inside drawer safely (TrustedHTML compliant)
        const walker = document.createTreeWalker(drawer, NodeFilter.SHOW_TEXT);
        let textNode;
        while ((textNode = walker.nextNode())) {
            const raw = textNode.nodeValue;
            if (!raw) continue;
            const trimmed = raw.trim();
            if (TEXT_MAP.has(trimmed)) {
                textNode.nodeValue = raw.replace(trimmed, TEXT_MAP.get(trimmed));
            }
        }

        // 2. Enhance UI Scale range slider & stepper buttons
        const slider = drawer.querySelector('input[type="range"]');
        if (slider) {
            updateSliderVisualFill(slider);
            if (!slider.dataset.ytmPolished) {
                slider.dataset.ytmPolished = '1';
                slider.addEventListener('input', () => {
                    updateSliderVisualFill(slider);
                    fixFooterBarScaleGap();
                });
                slider.addEventListener('change', () => {
                    updateSliderVisualFill(slider);
                    fixFooterBarScaleGap();
                });
            }

            const row = slider.parentElement;
            if (row) {
                row.querySelectorAll('button').forEach((btn) => {
                    btn.classList.add('ytm-polished-scale-btn');
                    if (!btn.dataset.ytmScaleHooked) {
                        btn.dataset.ytmScaleHooked = '1';
                        btn.addEventListener('click', () => {
                            setTimeout(() => {
                                updateSliderVisualFill(slider);
                                fixFooterBarScaleGap();
                            }, 20);
                        });
                    }
                });
            }
        }

        // 3. Polish percentage readout badge if present
        drawer.querySelectorAll('span, div').forEach((el) => {
            if (el.children.length === 0 && /^\d{2,3}%$/.test((el.textContent || '').trim())) {
                Object.assign(el.style, {
                    fontVariantNumeric: 'tabular-nums',
                    fontWeight: '700',
                    fontSize: '12px',
                    color: '#ff4d73',
                    background: 'rgba(255, 42, 85, 0.14)',
                    border: '1px solid rgba(255, 42, 85, 0.28)',
                    borderRadius: '6px',
                    padding: '2px 7px'
                });
            }
        });
    }

    function runAll() {
        injectCustomizerAndScaleCss();
        polishStudioDrawer();
        fixFooterBarScaleGap();
    }

    if (document.body) {
        runAll();
    } else {
        window.addEventListener('DOMContentLoaded', runAll, { once: true });
    }

    const obs = new MutationObserver(() => {
        polishStudioDrawer();
        fixFooterBarScaleGap();
    });
    if (document.documentElement) {
        obs.observe(document.documentElement, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['style', 'class']
        });
    }
    setInterval(runAll, 400);
})();
/* === YTM_CUSTOMIZER_POLISH_END === */



/* === YTM_FORCE_EXIT_START === */
;(function () {
    if (window.__ytmForceExitHookInstalled) return;
    window.__ytmForceExitHookInstalled = true;

    function triggerAppExit() {
        const tauri = window.__TAURI__;
        if (tauri && tauri.core && typeof tauri.core.invoke === 'function') {
            tauri.core.invoke('ytm_force_exit').catch(() => {});
        } else if (tauri && typeof tauri.invoke === 'function') {
            tauri.invoke('ytm_force_exit').catch(() => {});
        }
        try {
            if (tauri && tauri.window && typeof tauri.window.getCurrentWindow === 'function') {
                tauri.window.getCurrentWindow().close();
            }
        } catch (_) {}
        try { window.close(); } catch (_) {}
    }

    document.addEventListener('click', function (e) {
        const btn = e.target && e.target.closest ? e.target.closest('button, [role="button"]') : null;
        if (!btn) return;

        const rect = btn.getBoundingClientRect();
        const inCustomTitlebar = Boolean(btn.closest('#ytm-custom-titlebar'));
        const isTopRightCorner = rect.top >= 0 && rect.top <= 34 && rect.right >= window.innerWidth - 52 && rect.width <= 52;

        if (!inCustomTitlebar && !isTopRightCorner) return;

        const txt = (btn.textContent || '').trim();
        const hint = [
            btn.id || '',
            btn.className || '',
            btn.getAttribute('title') || '',
            btn.getAttribute('aria-label') || ''
        ].join(' ').toLowerCase();

        const isCloseBtn =
            txt === '×' ||
            txt === '✕' ||
            txt === '✖' ||
            txt.toLowerCase() === 'x' ||
            /close|exit|quit|tutup/.test(hint) ||
            (isTopRightCorner && !/min|max|restore|–|-|□/.test(txt + ' ' + hint));

        if (isCloseBtn) {
            e.preventDefault();
            e.stopImmediatePropagation();
            triggerAppExit();
        }
    }, true);
})();
/* === YTM_FORCE_EXIT_END === */



/* === YTM_TASKBAR_SYNC_START === */
;(function () {
    if (window.__ytmTaskbarThumbSyncInstalled) return;
    window.__ytmTaskbarThumbSyncInstalled = true;

    let lastSentState = null;

    function pushPlayingState(isPlaying) {
        if (lastSentState === isPlaying) return;
        lastSentState = isPlaying;

        const tauri = window.__TAURI__;
        if (tauri && tauri.event && typeof tauri.event.emit === 'function') {
            tauri.event.emit('ytm-thumb-playing', { playing: isPlaying }).catch(() => {});
        }
        if (tauri && tauri.core && typeof tauri.core.invoke === 'function') {
            tauri.core.invoke('ytm_set_thumb_playing', { playing: isPlaying }).catch(() => {});
        } else if (tauri && typeof tauri.invoke === 'function') {
            tauri.invoke('ytm_set_thumb_playing', { playing: isPlaying }).catch(() => {});
        }
    }

    function detectIsPlayingNow() {
        const ppHost = document.querySelector('ytmusic-player-bar #play-pause-button');
        const ppInner = ppHost ? ppHost.querySelector('button, tp-yt-paper-icon-button') : null;
        const label = [
            ppHost ? (ppHost.getAttribute('title') || '') : '',
            ppHost ? (ppHost.getAttribute('aria-label') || '') : '',
            ppInner ? (ppInner.getAttribute('title') || '') : '',
            ppInner ? (ppInner.getAttribute('aria-label') || '') : ''
        ].join(' ').toLowerCase();

        if (label.includes('pause') || label.includes('jeda')) return true;
        if (label.includes('play') || label.includes('putar')) return false;

        const videos = document.querySelectorAll('video');
        for (let i = 0; i < videos.length; i++) {
            const v = videos[i];
            if (!v.paused && !v.ended && v.currentTime > 0) {
                return true;
            }
        }
        return false;
    }

    function bindVideoEvents() {
        const videos = document.querySelectorAll('video');
        videos.forEach((video) => {
            if (!video.dataset.ytmThumbHooked) {
                video.dataset.ytmThumbHooked = '1';
                video.addEventListener('play', () => pushPlayingState(true));
                video.addEventListener('playing', () => pushPlayingState(true));
                video.addEventListener('pause', () => pushPlayingState(false));
                video.addEventListener('ended', () => pushPlayingState(false));
            }
        });

        pushPlayingState(detectIsPlayingNow());
    }

    setInterval(bindVideoEvents, 250);
})();
/* === YTM_TASKBAR_SYNC_END === */

/* === YTM_ALBUM_MOTION_FX_START === */
// Album-Motion-FX Plugin for D-Music Studio
;(function () {
    if (window.__ytmAlbumMotionFxInstalled) return;
    window.__ytmAlbumMotionFxInstalled = true;

    const STORAGE_KEY = 'ytm_plugin_album_motion_fx';
    const PRESET_KEY = 'ytm_plugin_album_motion_preset';

    window.__YTM_ALBUM_PRESETS = [
        { id: 'flip3d', label: '1. 3D Card Flip (180°)' },
        { id: 'prism', label: '2. Holographic Prism Sweep' },
        { id: 'iris', label: '3. Iris Aperture Reveal' },
        { id: 'unfold', label: '4. 3D Hinged Unfold' },
        { id: 'glitch', label: '5. Real Digital Glitch (RGB Slice)' },
        { id: 'zoom', label: '6. Deep Exponential Zoom' }
    ];

    function getActivePreset() {
        const cfg = window.__ytmReadCachedStudioCfg();
        const fromCfg = cfg && typeof cfg.albumMotionPreset === 'string' ? cfg.albumMotionPreset : '';
        const val = fromCfg || window.localStorage.getItem(PRESET_KEY) || 'flip3d';
        if (window.__YTM_ALBUM_PRESETS.some((p) => p.id === val)) return val;
        return 'flip3d';
    }

    function isMotionEnabled() {
        if (typeof window.__ytmIsPluginEnabled === 'function') {
            return window.__ytmIsPluginEnabled('Album-Motion-FX.js');
        }
        return window.localStorage.getItem(STORAGE_KEY) !== '0';
    }

    function ensureMotionStyles() {
        let style = document.getElementById('ytm-album-motion-fx-css');
        if (!style) {
            style = document.createElement('style');
            style.id = 'ytm-album-motion-fx-css';
            (document.head || document.documentElement).appendChild(style);
        }
        while (style.firstChild) style.removeChild(style.firstChild);

        style.appendChild(document.createTextNode([
            'ytmusic-player-page ytmusic-player,',
            'ytmusic-player-page #player {',
            '  position: relative !important;',
            '  background: transparent !important;',
            '  background-color: transparent !important;',
            '  overflow: visible !important;',
            '}',
            'ytmusic-player-page #song-image,',
            'ytmusic-player-page #song-media-window {',
            '  background: transparent !important;',
            '  background-color: transparent !important;',
            '  border-radius: 16px !important;',
            '  overflow: hidden !important;',
            '}',
            '#ytm-album-art-stage {',
            '  position: absolute !important;',
            '  inset: 0 !important;',
            '  width: 100% !important;',
            '  height: 100% !important;',
            '  border-radius: 16px !important;',
            '  overflow: hidden !important;',
            '  background: #141419 !important;',
            '  box-shadow: 0 22px 54px rgba(0, 0, 0, 0.65) !important;',
            '  z-index: 12 !important;',
            '  pointer-events: none !important;',
            '  transition: box-shadow 0.4s ease !important;',
            '}',
            '#ytm-album-art-img {',
            '  display: block !important;',
            '  width: 100% !important;',
            '  height: 100% !important;',
            '  object-fit: cover !important;',
            '  border-radius: inherit !important;',
            '  opacity: 1 !important;',
            '  visibility: visible !important;',
            '}',
            'html.ytm-motion-active ytmusic-two-row-item-renderer,',
            'html.ytm-motion-active ytmusic-responsive-list-item-renderer {',
            '  transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1), background-color 0.22s ease !important;',
            '}',
            'html.ytm-motion-active ytmusic-two-row-item-renderer:hover {',
            '  transform: translateY(-3px) scale(1.022) !important;',
            '}'
        ].join('\n')));
    }

    function getCoverImageUrl() {
        if (navigator.mediaSession && navigator.mediaSession.metadata && Array.isArray(navigator.mediaSession.metadata.artwork)) {
            const arts = navigator.mediaSession.metadata.artwork;
            for (let i = arts.length - 1; i >= 0; i--) {
                if (arts[i] && arts[i].src && !arts[i].src.startsWith('data:image/gif')) {
                    return arts[i].src;
                }
            }
        }
        const barImg = document.querySelector('ytmusic-player-bar .thumbnail-image-wrapper img, ytmusic-player-bar img.image, ytmusic-player-bar img');
        if (barImg) {
            const bs = barImg.currentSrc || barImg.src || '';
            if (bs && !bs.startsWith('data:image/gif')) {
                return bs.replace(/=w\d+-h\d+/i, '=w600-h600');
            }
        }
        const songImg = document.querySelector('ytmusic-player-page #song-image img');
        if (songImg) {
            const s = songImg.currentSrc || songImg.src || '';
            if (s && !s.startsWith('data:image/gif')) {
                return s.replace(/=w\d+-h\d+/i, '=w600-h600');
            }
        }
        return '';
    }

    function isAudioOnlyEnabled() {
        const drawer = document.getElementById('ytm-studio-drawer');
        if (drawer) {
            const labels = drawer.querySelectorAll('label, div, span');
            for (let i = 0; i < labels.length; i++) {
                const el = labels[i];
                if (el.children.length === 0 && /audio-only/i.test((el.textContent || '').trim())) {
                    const row = el.closest('label') || el.parentElement;
                    const cb = row ? row.querySelector('input[type="checkbox"]') : null;
                    if (cb) return cb.checked;
                }
            }
        }
        return false;
    }

    function syncAlbumArtStage() {
        const playerHost = document.querySelector('ytmusic-player-page ytmusic-player#player, ytmusic-player-page #player');
        if (!playerHost) return null;

        let stage = document.getElementById('ytm-album-art-stage');
        if (!stage) {
            stage = document.createElement('div');
            stage.id = 'ytm-album-art-stage';

            const img = document.createElement('img');
            img.id = 'ytm-album-art-img';
            img.alt = 'Album Cover';
            stage.appendChild(img);
            playerHost.appendChild(stage);
        } else if (stage.parentElement !== playerHost) {
            playerHost.appendChild(stage);
        }

        const coverUrl = getCoverImageUrl();
        const imgEl = document.getElementById('ytm-album-art-img');
        if (imgEl && coverUrl && imgEl.dataset.currentUrl !== coverUrl) {
            imgEl.dataset.currentUrl = coverUrl;
            imgEl.src = coverUrl;
        }

        // Cek apakah ada video musik asli dengan frame video aktif (bukan stream audio-only)
        const video = document.querySelector('ytmusic-player-page video, #movie_player video');
        const hasRealVideoFrames = Boolean(
            video &&
            video.videoWidth > 0 &&
            video.videoHeight > 0 &&
            !isAudioOnlyEnabled()
        );

        if (hasRealVideoFrames || !coverUrl) {
            stage.style.display = 'none';
        } else {
            stage.style.display = 'block';
        }

        return stage;
    }

    function getActivePlayerVisualEl() {
        const stage = syncAlbumArtStage();
        if (stage && stage.style.display !== 'none' && stage.offsetWidth > 0) {
            return stage;
        }
        const mediaWin = document.querySelector('ytmusic-player-page #song-media-window');
        if (mediaWin && mediaWin.offsetWidth > 0) return mediaWin;
        return document.querySelector('ytmusic-player-page #song-image');
    }

    function cleanupElementOverlays(el) {
        if (!el) return;
        if (el.__ytmGlitchTimer) {
            clearInterval(el.__ytmGlitchTimer);
            el.__ytmGlitchTimer = null;
        }
        el.style.transform = '';
        el.style.filter = '';
        const oldSheen = el.querySelector('.ytm-prism-sheen');
        if (oldSheen) oldSheen.remove();
        const oldGlitch = el.querySelector('.ytm-real-glitch-overlay');
        if (oldGlitch) oldGlitch.remove();
    }

    function runPrismSweepEffect(el, isMainCover) {
        if (!el || typeof el.animate !== 'function') return;

        el.animate(
            [
                { transform: 'perspective(1100px) rotateY(-22deg) rotateX(8deg) scale(0.86)', opacity: 0.35, filter: 'saturate(1.35) brightness(1.12)' },
                { transform: 'perspective(1100px) rotateY(4deg) rotateX(-2deg) scale(1.02)', opacity: 1, filter: 'saturate(1.15) brightness(1.05)', offset: 0.68 },
                { transform: 'perspective(1100px) rotateY(0deg) rotateX(0deg) scale(1)', opacity: 1, filter: 'saturate(1) brightness(1)' }
            ],
            { duration: 720, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }
        );

        if (!isMainCover) return;
        const sheen = document.createElement('div');
        sheen.className = 'ytm-prism-sheen';
        Object.assign(sheen.style, {
            position: 'absolute',
            inset: '-25%',
            background: 'linear-gradient(115deg, transparent 25%, rgba(255, 255, 255, 0.46) 44%, rgba(90, 220, 255, 0.32) 51%, rgba(255, 70, 175, 0.3) 58%, transparent 76%)',
            pointerEvents: 'none',
            zIndex: '25'
        });
        el.appendChild(sheen);

        const anim = sheen.animate(
            [
                { transform: 'translateX(-85%) skewX(-18deg)', opacity: 0.95 },
                { transform: 'translateX(95%) skewX(-18deg)', opacity: 0 }
            ],
            { duration: 760, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' }
        );
        anim.onfinish = () => sheen.remove();
        setTimeout(() => { if (sheen.parentNode) sheen.remove(); }, 820);
    }

    function runRealDigitalGlitchEffect(el, isMainCover) {
        if (!el) return;

        const imgUrl = getCoverImageUrl();
        const overlay = document.createElement('div');
        overlay.className = 'ytm-real-glitch-overlay';
        Object.assign(overlay.style, {
            position: 'absolute',
            inset: '0',
            width: '100%',
            height: '100%',
            borderRadius: 'inherit',
            overflow: 'hidden',
            pointerEvents: 'none',
            zIndex: '30'
        });

        function createChannelLayer(tintColor) {
            const layer = document.createElement('div');
            Object.assign(layer.style, {
                position: 'absolute',
                inset: '0',
                backgroundImage: imgUrl ? 'url("' + imgUrl + '")' : 'none',
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                backgroundColor: tintColor,
                backgroundBlendMode: imgUrl ? 'multiply' : 'normal',
                opacity: '0.46',
                willChange: 'transform, clip-path'
            });
            return layer;
        }

        const redChannel = createChannelLayer('rgba(255, 24, 80, 0.9)');
        const cyanChannel = createChannelLayer('rgba(0, 235, 255, 0.9)');
        overlay.appendChild(redChannel);
        overlay.appendChild(cyanChannel);

        const sliceCount = isMainCover ? 6 : 3;
        const slices = [];
        for (let i = 0; i < sliceCount; i++) {
            const sl = document.createElement('div');
            Object.assign(sl.style, {
                position: 'absolute',
                left: '0',
                right: '0',
                height: '10%',
                backgroundImage: imgUrl ? 'url("' + imgUrl + '")' : 'none',
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                backgroundColor: imgUrl ? 'transparent' : 'rgba(255, 255, 255, 0.25)',
                willChange: 'transform, top, height, filter'
            });
            overlay.appendChild(sl);
            slices.push(sl);
        }

        const scanlines = document.createElement('div');
        Object.assign(scanlines.style, {
            position: 'absolute',
            inset: '0',
            background: 'repeating-linear-gradient(0deg, rgba(0, 0, 0, 0.36) 0px, rgba(0, 0, 0, 0.36) 1px, transparent 1px, transparent 3px)',
            opacity: '0.8'
        });
        overlay.appendChild(scanlines);

        el.appendChild(overlay);

        let tick = 0;
        const totalTicks = 17;
        const maxShift = isMainCover ? 34 : 12;

        function applyGlitchFrame() {
            const progress = tick / totalTicks;
            const power = Math.max(0.08, 1 - progress * 0.85);

            const rX = ((Math.random() - 0.5) * maxShift * 0.9 * power).toFixed(1);
            const rY = ((Math.random() - 0.5) * 8 * power).toFixed(1);
            const rTop = Math.floor(Math.random() * 55);
            const rBot = Math.floor(Math.random() * 40);
            redChannel.style.transform = 'translate(' + rX + 'px, ' + rY + 'px)';
            redChannel.style.clipPath = 'inset(' + rTop + '% 0 ' + rBot + '% 0)';

            const cX = (-parseFloat(rX) * 1.15).toFixed(1);
            const cY = (-parseFloat(rY)).toFixed(1);
            const cTop = Math.floor(Math.random() * 45);
            const cBot = Math.floor(Math.random() * 50);
            cyanChannel.style.transform = 'translate(' + cX + 'px, ' + cY + 'px)';
            cyanChannel.style.clipPath = 'inset(' + cTop + '% 0 ' + cBot + '% 0)';

            slices.forEach((sl) => {
                const topPct = Math.floor(Math.random() * 88);
                const heightPct = 3 + Math.floor(Math.random() * 14);
                const jumpX = ((Math.random() - 0.5) * maxShift * 1.8 * power).toFixed(1);
                sl.style.top = topPct + '%';
                sl.style.height = heightPct + '%';
                sl.style.transform = 'translateX(' + jumpX + 'px)';
                sl.style.filter = Math.random() > 0.62
                    ? 'hue-rotate(' + Math.floor(Math.random() * 180) + 'deg) contrast(1.55) brightness(1.2)'
                    : 'contrast(1.2)';
            });

            const baseJitterX = ((Math.random() - 0.5) * (isMainCover ? 14 : 5) * power).toFixed(1);
            const baseSkew = ((Math.random() - 0.5) * (isMainCover ? 9 : 4) * power).toFixed(1);
            el.style.transform = 'translateX(' + baseJitterX + 'px) skewX(' + baseSkew + 'deg)';
            el.style.filter = tick % 4 === 0 ? 'contrast(1.24) brightness(1.1)' : 'none';
        }

        applyGlitchFrame();
        el.__ytmGlitchTimer = setInterval(() => {
            tick++;
            if (tick >= totalTicks) {
                clearInterval(el.__ytmGlitchTimer);
                el.__ytmGlitchTimer = null;
                el.style.transform = '';
                el.style.filter = '';
                if (overlay.parentNode) overlay.remove();
                return;
            }
            applyGlitchFrame();
        }, 36);
    }

    function playDistinctAlbumAnimation() {
        syncAlbumArtStage();
        if (!isMotionEnabled()) return;
        const preset = getActivePreset();

        const targets = [
            getActivePlayerVisualEl(),
            document.querySelector('ytmusic-player-bar .thumbnail-image-wrapper, ytmusic-player-bar img.image')
        ].filter(Boolean);

        targets.forEach((el, idx) => {
            const isMainCover = idx === 0;
            try {
                cleanupElementOverlays(el);
                if (typeof el.getAnimations === 'function') {
                    el.getAnimations().forEach((anim) => anim.cancel());
                }
                el.style.transformOrigin = 'center center';

                if (preset === 'glitch') {
                    runRealDigitalGlitchEffect(el, isMainCover);
                    return;
                }

                if (preset === 'prism') {
                    runPrismSweepEffect(el, isMainCover);
                    return;
                }

                if (preset === 'flip3d') {
                    el.animate(
                        [
                            { transform: 'perspective(1100px) rotateY(-180deg) scale(0.76)', opacity: 0.2 },
                            { transform: 'perspective(1100px) rotateY(14deg) scale(1.03)', opacity: 1, offset: 0.72 },
                            { transform: 'perspective(1100px) rotateY(-5deg) scale(0.99)', opacity: 1, offset: 0.88 },
                            { transform: 'perspective(1100px) rotateY(0deg) scale(1)', opacity: 1 }
                        ],
                        { duration: 760, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
                    );
                    return;
                }

                if (preset === 'iris') {
                    el.animate(
                        [
                            { clipPath: 'circle(4% at 50% 50%)', transform: 'scale(1.32)', filter: 'brightness(1.55) blur(4px)', opacity: 0.3 },
                            { clipPath: 'circle(55% at 50% 50%)', transform: 'scale(1.05)', filter: 'brightness(1.12) blur(0px)', opacity: 1, offset: 0.58 },
                            { clipPath: 'circle(100% at 50% 50%)', transform: 'scale(1)', filter: 'brightness(1) blur(0px)', opacity: 1 }
                        ],
                        { duration: 680, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }
                    );
                    return;
                }

                if (preset === 'unfold') {
                    el.style.transformOrigin = 'top center';
                    const anim = el.animate(
                        [
                            { transform: 'perspective(1100px) rotateX(-78deg) translateY(-14px) scale(0.88)', filter: 'brightness(0.42)', opacity: 0.2 },
                            { transform: 'perspective(1100px) rotateX(10deg) translateY(3px) scale(1.015)', filter: 'brightness(1.06)', opacity: 1, offset: 0.68 },
                            { transform: 'perspective(1100px) rotateX(-3deg) translateY(0px) scale(0.995)', filter: 'brightness(1)', opacity: 1, offset: 0.86 },
                            { transform: 'perspective(1100px) rotateX(0deg) translateY(0px) scale(1)', filter: 'brightness(1)', opacity: 1 }
                        ],
                        { duration: 760, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
                    );
                    anim.onfinish = () => { el.style.transformOrigin = 'center center'; };
                    return;
                }

                const s0 = isMainCover ? 0.68 : 0.78;
                el.animate(
                    [
                        { transform: 'scale(' + s0 + ')', opacity: 0.2, filter: 'blur(10px)' },
                        { transform: 'scale(1.02)', opacity: 1, filter: 'blur(0px)', offset: 0.75 },
                        { transform: 'scale(1)', opacity: 1, filter: 'blur(0px)' }
                    ],
                    { duration: 640, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }
                );
            } catch (_) {}
        });
    }

    window.__ytmPreviewAlbumAnimation = function () {
        const layout = document.querySelector('ytmusic-app-layout');
        const playerPage = document.querySelector('ytmusic-player-page');
        const isOpen = Boolean(
            (layout && layout.hasAttribute('player-page-open')) ||
            (playerPage && playerPage.hasAttribute('player-page-open'))
        );
        const titleEl = document.querySelector('ytmusic-player-bar .title');
        const hasSong = titleEl && (titleEl.textContent || '').trim().length > 0;

        if (!isOpen && hasSong) {
            const toggleBtn = document.querySelector('ytmusic-player-bar .toggle-player-page-button, ytmusic-player-bar .middle-controls');
            if (toggleBtn) toggleBtn.click();
            setTimeout(() => playDistinctAlbumAnimation(), 160);
        } else {
            playDistinctAlbumAnimation();
        }
    };

    let lastPageOpen = false;
    let lastCoverSrc = '';
    let lastAnimAt = 0;

    function triggerSafeAnim() {
        const now = Date.now();
        if (now - lastAnimAt < 220) return;
        lastAnimAt = now;
        requestAnimationFrame(() => playDistinctAlbumAnimation());
    }

    function syncMotionObserver() {
        ensureMotionStyles();
        syncAlbumArtStage();

        const enabled = isMotionEnabled();
        document.documentElement.classList.toggle('ytm-motion-active', enabled);

        if (!enabled) return;

        const layout = document.querySelector('ytmusic-app-layout');
        const playerPage = document.querySelector('ytmusic-player-page');
        const isOpen = Boolean(
            (layout && layout.hasAttribute('player-page-open')) ||
            (playerPage && playerPage.hasAttribute('player-page-open'))
        );

        if (isOpen && !lastPageOpen) {
            triggerSafeAnim();
        }
        lastPageOpen = isOpen;

        const curSrc = getCoverImageUrl();
        if (curSrc && curSrc !== lastCoverSrc && !curSrc.startsWith('data:image/gif')) {
            const hadPrev = Boolean(lastCoverSrc);
            lastCoverSrc = curSrc;
            if (hadPrev) {
                triggerSafeAnim();
            }
        }
    }

    document.addEventListener('click', function (e) {
        if (!isMotionEnabled()) return;
        const card = e.target && e.target.closest
            ? e.target.closest('ytmusic-two-row-item-renderer, ytmusic-responsive-list-item-renderer, ytmusic-player-bar .middle-controls')
            : null;
        if (!card) return;
        setTimeout(() => triggerSafeAnim(), 110);
    }, true);

    if (document.body) {
        ensureMotionStyles();
        syncAlbumArtStage();
    } else {
        window.addEventListener('DOMContentLoaded', () => {
            ensureMotionStyles();
            syncAlbumArtStage();
        }, { once: true });
    }

    setInterval(() => {
        if (!document.hidden) syncMotionObserver();
    }, 320);
})();

;(function () {
    if (window.__ytmAlbumMotionDrawerAndWatchCleanInstalled) return;
    window.__ytmAlbumMotionDrawerAndWatchCleanInstalled = true;

    const STORAGE_KEY = 'ytm_plugin_album_motion_fx';
    const PRESET_KEY = 'ytm_plugin_album_motion_preset';

    function cleanWatchPageStrayOverlay() { return;
        const fsPanel = document.getElementById('ytm-synced-lyrics-panel');
        const fsOpen = fsPanel && fsPanel.style.display !== 'none';

        const allBoxes = document.querySelectorAll('div, section');
        for (let i = 0; i < allBoxes.length; i++) {
            const el = allBoxes[i];
            if (
                el.id === 'ytm-custom-titlebar' ||
                el.id === 'ytm-studio-drawer' ||
                el.id === 'ytm-synced-lyrics-panel' ||
                el.id === 'ytm-vertical-volume-wrap' ||
                el.id === 'ytm-album-art-stage' ||
                el.id === 'ytm-studio-toast'
            ) continue;

            const cs = getComputedStyle(el);
            if (cs.display === 'none' || cs.visibility === 'hidden') continue;
            if (cs.position !== 'fixed' && cs.position !== 'absolute') continue;

            const r = el.getBoundingClientRect();
            const isRightHalfBox =
                r.left >= window.innerWidth * 0.42 &&
                r.width >= window.innerWidth * 0.35 &&
                r.height >= window.innerHeight * 0.45 &&
                r.top >= 50 &&
                r.bottom <= window.innerHeight - 60;

            if (!isRightHalfBox) continue;

            if (
                el.closest('ytmusic-player-page #side-panel') ||
                el.tagName.toLowerCase().startsWith('ytmusic-') ||
                el.tagName.toLowerCase().startsWith('tp-yt-')
            ) continue;

            const hasBlur = (cs.backdropFilter && cs.backdropFilter !== 'none') || (cs.webkitBackdropFilter && cs.webkitBackdropFilter !== 'none');
            const isYtmCustomBox = /^ytm-/i.test(el.id || '') || /lyric|lirik|overlay|glass/i.test((el.id || '') + ' ' + (el.className || ''));

            if ((hasBlur || isYtmCustomBox) && !fsOpen) {
                el.style.display = 'none';
            }
        }

        const sidePanel = document.querySelector('ytmusic-player-page #side-panel');
        if (sidePanel) {
            sidePanel.style.opacity = '1';
            sidePanel.style.visibility = 'visible';
            sidePanel.style.pointerEvents = 'auto';
        }
    }

    function findRowByText(drawer, targetText) {
        const walker = document.createTreeWalker(drawer, NodeFilter.SHOW_TEXT);
        let node;
        while ((node = walker.nextNode())) {
            if (node.nodeValue && node.nodeValue.trim() === targetText) {
                let cur = node.parentElement;
                while (cur && cur !== drawer) {
                    if (cur.querySelector('input[type="checkbox"]')) {
                        return cur;
                    }
                    cur = cur.parentElement;
                }
            }
        }
        return null;
    }

    function injectMotionControlsInDrawer() {
        const drawer = document.getElementById('ytm-studio-drawer');
        if (!drawer || drawer.querySelector('#ytm-album-motion-preset-wrap')) return;

        let motionRow = Array.from(drawer.querySelectorAll('label.ytm-drawer-row, label, div')).find((el) => {
            if (el.id === 'ytm-album-motion-preset-wrap') return false;
            const span = el.querySelector('span');
            return span && span.textContent.trim() === 'Album-Motion-FX';
        }) || findRowByText(drawer, 'Album-Motion-FX');
        if (!motionRow) {
            const anchorRow = findRowByText(drawer, 'Anti-AutoPause');
            if (!anchorRow || !anchorRow.parentElement) return;

            motionRow = document.createElement('label');
            motionRow.setAttribute('data-ytm-motionfx-row', '1');
            Object.assign(motionRow.style, {
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '9px 12px',
                marginTop: '6px',
                borderRadius: '8px',
                background: 'rgba(255, 255, 255, 0.04)',
                border: '1px solid rgba(255, 255, 255, 0.07)',
                cursor: 'pointer',
                userSelect: 'none'
            });

            const title = document.createElement('span');
            title.textContent = 'Album-Motion-FX';
            Object.assign(title.style, {
                fontSize: '13px',
                fontWeight: '500',
                color: '#f1f1f1'
            });

            const cb = document.createElement('input');
            cb.type = 'checkbox';
            cb.checked = localStorage.getItem(STORAGE_KEY) !== '0';
            Object.assign(cb.style, {
                width: '15px',
                height: '15px',
                accentColor: '#2ea043',
                cursor: 'pointer'
            });

            cb.addEventListener('change', function () {
                localStorage.setItem(STORAGE_KEY, cb.checked ? '1' : '0');
            });

            motionRow.appendChild(title);
            motionRow.appendChild(cb);
            anchorRow.insertAdjacentElement('afterend', motionRow);
        }

        if (!drawer.querySelector('#ytm-album-motion-preset-wrap')) {
            const wrap = document.createElement('div');
            wrap.id = 'ytm-album-motion-preset-wrap';
            Object.assign(wrap.style, {
                display: 'flex',
                flexDirection: 'column',
                gap: '5px',
                padding: '7px 10px',
                marginTop: '4px',
                marginBottom: '4px',
                borderRadius: '8px',
                background: 'rgba(255, 255, 255, 0.045)',
                border: '1px solid rgba(255, 255, 255, 0.06)',
                boxSizing: 'border-box'
            });

            const lbl = document.createElement('span');
            lbl.textContent = 'Album Animation Style';
            Object.assign(lbl.style, {
                fontSize: '11px',
                fontWeight: '600',
                color: 'rgba(255, 255, 255, 0.58)',
                letterSpacing: '0.02em'
            });

            const sel = document.createElement('select');
            sel.id = 'ytm-album-motion-preset-select';
            Object.assign(sel.style, {
                width: '100%',
                backgroundColor: 'rgba(255, 255, 255, 0.07)',
                border: '1px solid rgba(255, 255, 255, 0.14)',
                borderRadius: '7px',
                color: '#f1f1f1',
                fontSize: '12.5px',
                fontWeight: '500',
                padding: '7px 10px',
                cursor: 'pointer',
                outline: 'none'
            });

            const presets = window.__YTM_ALBUM_PRESETS || [
                { id: 'flip3d', label: '1. 3D Card Flip (180°)' },
                { id: 'prism', label: '2. Holographic Prism Sweep' },
                { id: 'iris', label: '3. Iris Aperture Reveal' },
                { id: 'unfold', label: '4. 3D Hinged Unfold' },
                { id: 'glitch', label: '5. Real Digital Glitch (RGB Slice)' },
                { id: 'zoom', label: '6. Deep Exponential Zoom' }
            ];

            let savedPreset = getActivePreset();
            if (!presets.some((p) => p.id === savedPreset)) {
                savedPreset = 'flip3d';
            }

            presets.forEach((p) => {
                const opt = document.createElement('option');
                opt.value = p.id;
                opt.textContent = p.label;
                opt.style.backgroundColor = '#141418';
                opt.style.color = '#f1f1f1';
                if (p.id === savedPreset) opt.selected = true;
                sel.appendChild(opt);
            });

            sel.addEventListener('change', async function () {
                const chosen = sel.value;
                try { window.localStorage.setItem(PRESET_KEY, chosen); } catch (_) {}
                const liveCfg = window.__ytmReadCachedStudioCfg();
                if (liveCfg) {
                    liveCfg.albumMotionPreset = chosen;
                    if (window.ytmStudio && typeof window.ytmStudio.saveConfig === 'function') {
                        await window.ytmStudio.saveConfig(liveCfg);
                    } else {
                        window.__ytmWriteCachedStudioCfg(liveCfg);
                    }
                }
                if (typeof window.__ytmPreviewAlbumAnimation === 'function') {
                    window.__ytmPreviewAlbumAnimation();
                }
            });

            wrap.appendChild(lbl);
            wrap.appendChild(sel);
            motionRow.insertAdjacentElement('afterend', wrap);
        }
    }

    setInterval(() => {
        if (document.hidden) return;
        cleanWatchPageStrayOverlay();
        injectMotionControlsInDrawer();
        const wrapEl = document.getElementById('ytm-album-motion-preset-wrap');
        if (wrapEl && typeof window.__ytmIsPluginEnabled === 'function') {
            const on = window.__ytmIsPluginEnabled('Album-Motion-FX.js');
            wrapEl.style.display = on ? 'flex' : 'none';
        }
        const selEl = document.getElementById('ytm-album-motion-preset-select');
        if (selEl && document.activeElement !== selEl) {
            const expected = getActivePreset();
            if (selEl.value !== expected) {
                selEl.value = expected;
            }
        }
    }, 300);
})();
/* === YTM_ALBUM_MOTION_FX_END === */

/* === YTM_CUSTOMIZER_TOAST_START === */
;(function () {
    if (window.__ytmCustomizerToastInstalled) return;
    window.__ytmCustomizerToastInstalled = true;

    const SVG_NS = 'http://www.w3.org/2000/svg';
    let hideTimer = null;

    function showStudioToast(titleText, subtitleText, isEnabledState) {
        const host = document.body || document.documentElement;
        if (!host) return;

        let toast = document.getElementById('ytm-studio-toast');
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'ytm-studio-toast';
            Object.assign(toast.style, {
                position: 'fixed',
                bottom: '96px',
                left: '50%',
                transform: 'translate(-50%, 14px) scale(0.96)',
                opacity: '0',
                zIndex: '2147483647',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '9px 16px',
                borderRadius: '999px',
                background: 'rgba(18, 18, 24, 0.94)',
                backdropFilter: 'blur(20px) saturate(160%)',
                border: '1px solid rgba(255, 255, 255, 0.14)',
                boxShadow: '0 14px 36px rgba(0, 0, 0, 0.65)',
                fontFamily: '"Roboto", "YouTube Sans", sans-serif',
                color: '#f5f5f7',
                pointerEvents: 'none',
                transition: 'opacity 0.24s cubic-bezier(0.16, 1, 0.3, 1), transform 0.24s cubic-bezier(0.16, 1, 0.3, 1)'
            });
            host.appendChild(toast);
        }

        while (toast.firstChild) toast.removeChild(toast.firstChild);

        const badge = document.createElement('span');
        const activeColor = isEnabledState === false ? '#ff4d73' : '#2ea043';
        Object.assign(badge.style, {
            width: '20px',
            height: '20px',
            borderRadius: '50%',
            background: isEnabledState === false ? 'rgba(255, 77, 115, 0.18)' : 'rgba(46, 160, 67, 0.2)',
            border: '1px solid ' + activeColor,
            display: 'grid',
            placeItems: 'center',
            flexShrink: '0'
        });

        const icon = document.createElementNS(SVG_NS, 'svg');
        icon.setAttribute('viewBox', '0 0 24 24');
        icon.setAttribute('width', '12');
        icon.setAttribute('height', '12');
        icon.setAttribute('fill', 'none');
        icon.setAttribute('stroke', activeColor);
        icon.setAttribute('stroke-width', '2.8');
        icon.setAttribute('stroke-linecap', 'round');
        icon.setAttribute('stroke-linejoin', 'round');

        const path = document.createElementNS(SVG_NS, 'path');
        path.setAttribute('d', isEnabledState === false ? 'M18 6L6 18M6 6l12 12' : 'M20 6L9 17l-5-5');
        icon.appendChild(path);
        badge.appendChild(icon);

        const textWrap = document.createElement('div');
        Object.assign(textWrap.style, {
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            fontSize: '12.5px',
            lineHeight: '1.2'
        });

        const mainLbl = document.createElement('span');
        mainLbl.textContent = titleText;
        mainLbl.style.fontWeight = '600';
        mainLbl.style.color = '#ffffff';

        const dot = document.createElement('span');
        dot.textContent = '•';
        dot.style.color = 'rgba(255, 255, 255, 0.35)';

        const subLbl = document.createElement('span');
        subLbl.textContent = subtitleText || 'Changes applied';
        subLbl.style.fontWeight = '400';
        subLbl.style.color = 'rgba(255, 255, 255, 0.72)';

        textWrap.appendChild(mainLbl);
        textWrap.appendChild(dot);
        textWrap.appendChild(subLbl);

        toast.appendChild(badge);
        toast.appendChild(textWrap);

        if (hideTimer) clearTimeout(hideTimer);
        requestAnimationFrame(() => {
            toast.style.opacity = '1';
            toast.style.transform = 'translate(-50%, 0px) scale(1)';
        });

        hideTimer = setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translate(-50%, 10px) scale(0.97)';
        }, 2200);
    }

    document.addEventListener('change', function (e) {
        const target = e.target;
        if (!target || !target.closest || !target.closest('#ytm-studio-drawer')) return;

        if (target.type === 'checkbox') {
            const row = target.closest('label') || target.parentElement;
            const labelText = row ? (row.textContent || '').trim().replace(/\s+/g, ' ') : 'Option';
            const stateLabel = target.checked ? 'Enabled' : 'Disabled';
            showStudioToast(labelText + ' (' + stateLabel + ')', 'Changes applied', target.checked);
            return;
        }

        if (target.tagName === 'SELECT') {
            const opt = target.options && target.selectedIndex >= 0 ? target.options[target.selectedIndex] : null;
            const optLabel = opt ? (opt.querySelector && opt.querySelector('.ytm-row-title') ? opt.querySelector('.ytm-row-title').textContent.trim() : opt.textContent.trim()) : target.value;
            const prefix = target.id === 'ytm-album-motion-preset-select' ? 'Animation: ' : 'Theme: ';
            showStudioToast(prefix + optLabel, 'Changes applied', true);
            return;
        }

        if (target.type === 'range') {
            showStudioToast('UI Scale: ' + target.value + '%', 'Changes applied', true);
        }
    }, true);

    document.addEventListener('click', function (e) {
        const btn = e.target && e.target.closest ? e.target.closest('#ytm-studio-drawer button') : null;
        if (!btn) return;
        const txt = (btn.textContent || '').trim();
        if (txt === '-' || txt === '+' || txt.toLowerCase() === 'reset') {
            setTimeout(() => {
                const slider = document.querySelector('#ytm-studio-drawer input[type="range"]');
                if (slider) {
                    showStudioToast('UI Scale: ' + slider.value + '%', 'Changes applied', true);
                }
            }, 40);
        }
    }, true);
})();
/* === YTM_CUSTOMIZER_TOAST_END === */

/* === YTM_FLOATING_RAIL_START === */
;(function () {
    if (window.__ytmFloatingPrecisionRailInstalled) return;
    window.__ytmFloatingPrecisionRailInstalled = true;

    const CORNER_INSET = 12;

    function getActiveAccentColor() {
        const styles = document.querySelectorAll('style');
        for (let i = 0; i < styles.length; i++) {
            const txt = styles[i].textContent || '';
            const m = txt.match(/#primaryProgress\s*\{\s*background:\s*(rgb\([^)]+\))/);
            if (m && m[1]) return m[1];
        }
        return '#ff0033';
    }

    function ensurePrecisionRail(bar) {
        let rail = document.getElementById('ytm-floating-progress-rail');
        if (!rail) {
            rail = document.createElement('div');
            rail.id = 'ytm-floating-progress-rail';
            Object.assign(rail.style, {
                position: 'absolute',
                top: '0px',
                left: CORNER_INSET + 'px',
                right: CORNER_INSET + 'px',
                height: '2.5px',
                borderRadius: '999px',
                background: 'rgba(255, 255, 255, 0.16)',
                overflow: 'visible',
                pointerEvents: 'none',
                zIndex: '6',
                transition: 'height 0.14s ease, background 0.14s ease'
            });

            const buf = document.createElement('div');
            buf.id = 'ytm-floating-progress-buf';
            Object.assign(buf.style, {
                position: 'absolute',
                top: '0',
                left: '0',
                bottom: '0',
                width: '0%',
                borderRadius: '999px',
                background: 'rgba(255, 255, 255, 0.24)',
                pointerEvents: 'none'
            });

            const fill = document.createElement('div');
            fill.id = 'ytm-floating-progress-fill';
            Object.assign(fill.style, {
                position: 'absolute',
                top: '0',
                left: '0',
                bottom: '0',
                width: '0%',
                borderRadius: '999px',
                background: '#ff0033',
                pointerEvents: 'none'
            });

            const thumb = document.createElement('div');
            thumb.id = 'ytm-floating-progress-thumb';
            Object.assign(thumb.style, {
                position: 'absolute',
                right: '-6px',
                top: '50%',
                width: '12px',
                height: '12px',
                borderRadius: '50%',
                background: '#ff0033',
                boxShadow: '0 0 8px rgba(0,0,0,0.45)',
                transform: 'translateY(-50%) scale(0)',
                transition: 'transform 0.14s ease',
                pointerEvents: 'none'
            });

            fill.appendChild(thumb);
            rail.appendChild(buf);
            rail.appendChild(fill);
            bar.appendChild(rail);
        }
        return rail;
    }

    function syncPrecisionFloatingBar() {
        const bar = document.querySelector('ytmusic-player-bar');
        const pb = bar ? bar.querySelector('#progress-bar') : null;
        if (!bar || !pb) return;

        const isFloating = parseFloat(getComputedStyle(bar).borderTopLeftRadius) > 4;
        const rail = ensurePrecisionRail(bar);
        const bufEl = document.getElementById('ytm-floating-progress-buf');
        const fillEl = document.getElementById('ytm-floating-progress-fill');
        const thumbEl = document.getElementById('ytm-floating-progress-thumb');
        const sliderCont = pb.shadowRoot ? pb.shadowRoot.getElementById('sliderContainer') : null;

        if (!isFloating) {
            rail.style.display = 'none';
            ['top', 'left', 'right', 'width', 'max-width', 'margin', 'padding', 'opacity'].forEach((p) => pb.style.removeProperty(p));
            if (sliderCont) {
                ['margin-left', 'margin-right', 'width', 'max-width'].forEach((p) => sliderCont.style.removeProperty(p));
            }
            return;
        }

        rail.style.display = 'block';

        // Sembunyikan visual slider bawaan (opacity: 0) namun pertahankan area klik & gesernya
        pb.style.setProperty('position', 'absolute', 'important');
        pb.style.setProperty('top', '-14px', 'important');
        pb.style.setProperty('left', CORNER_INSET + 'px', 'important');
        pb.style.setProperty('right', CORNER_INSET + 'px', 'important');
        pb.style.setProperty('width', 'calc(100% - ' + (CORNER_INSET * 2) + 'px)', 'important');
        pb.style.setProperty('max-width', 'calc(100% - ' + (CORNER_INSET * 2) + 'px)', 'important');
        pb.style.setProperty('margin', '0px', 'important');
        pb.style.setProperty('padding', '0px', 'important');
        pb.style.setProperty('opacity', '0', 'important');

        if (sliderCont) {
            sliderCont.style.setProperty('margin-left', '0px', 'important');
            sliderCont.style.setProperty('margin-right', '0px', 'important');
            sliderCont.style.setProperty('width', '100%', 'important');
            sliderCont.style.setProperty('max-width', '100%', 'important');
        }

        const isHovering = pb.matches(':hover') || pb.hasAttribute('dragging') || pb.hasAttribute('pressed');
        rail.style.height = isHovering ? '4px' : '2.5px';
        rail.style.background = isHovering ? 'rgba(255, 255, 255, 0.24)' : 'rgba(255, 255, 255, 0.16)';

        const maxVal = Number(pb.max || pb.getAttribute('aria-valuemax')) || 0;
        const curVal = Number(pb.value || pb.getAttribute('aria-valuenow')) || 0;
        const secVal = Number(pb.secondaryProgress) || 0;

        const pct = maxVal > 0 ? Math.max(0, Math.min(100, (curVal / maxVal) * 100)) : 0;
        const bufPct = maxVal > 0 ? Math.max(pct, Math.min(100, (secVal / maxVal) * 100)) : 0;
        const accent = getActiveAccentColor();

        if (fillEl) {
            fillEl.style.width = pct.toFixed(3) + '%';
            fillEl.style.background = accent;
        }
        if (bufEl) {
            bufEl.style.width = bufPct.toFixed(3) + '%';
        }
        if (thumbEl) {
            thumbEl.style.background = accent;
            thumbEl.style.transform = isHovering ? 'translateY(-50%) scale(1)' : 'translateY(-50%) scale(0)';
        }
    }

    setInterval(() => {
        if (!document.hidden) syncPrecisionFloatingBar();
    }, 120);
    document.addEventListener('pointermove', (e) => {
        if (!document.hidden && e.target && e.target.closest && e.target.closest('ytmusic-player-bar')) {
            syncPrecisionFloatingBar();
        }
    }, { passive: true });
    document.addEventListener('visibilitychange', () => {
        if (!document.hidden) syncPrecisionFloatingBar();
    });
})();
/* === YTM_FLOATING_RAIL_END === */


/* === YTM_DRAWER_POLISH_START === */
;(function () {
    if (window.__ytmDrawerPolishInstalled) return;
    window.__ytmDrawerPolishInstalled = true;

    function ensureDrawerPolishCss() {
        const host = document.head || document.documentElement;
        if (!host) return;
        let st = document.getElementById('ytm-drawer-polish-css');
        if (!st) {
            st = document.createElement('style');
            st.id = 'ytm-drawer-polish-css';
            st.textContent = [
                '#ytm-studio-drawer::-webkit-scrollbar { width: 4px !important; }',
                '#ytm-studio-drawer::-webkit-scrollbar-track { background: transparent !important; }',
                '#ytm-studio-drawer::-webkit-scrollbar-thumb { background: rgba(255, 255, 255, 0.16) !important; border-radius: 99px !important; }',
                '#ytm-studio-drawer::-webkit-scrollbar-thumb:hover { background: rgba(255, 255, 255, 0.30) !important; }',
                '#ytm-studio-drawer .ytm-drawer-close:hover { background: rgba(255, 255, 255, 0.14) !important; color: #ffffff !important; }',
                '#ytm-studio-drawer .ytm-drawer-row:hover { background: rgba(255, 255, 255, 0.08) !important; border-color: rgba(255, 255, 255, 0.12) !important; }',
                '#ytm-studio-drawer input[type="checkbox"] {',
                '  -webkit-appearance: none !important;',
                '  appearance: none !important;',
                '  width: 15px !important;',
                '  height: 15px !important;',
                '  min-width: 15px !important;',
                '  min-height: 15px !important;',
                '  margin: 0 !important;',
                '  padding: 0 !important;',
                '  border-radius: 4px !important;',
                '  border: 1.5px solid rgba(255, 255, 255, 0.32) !important;',
                '  background: rgba(255, 255, 255, 0.06) !important;',
                '  display: inline-grid !important;',
                '  place-content: center !important;',
                '  cursor: pointer !important;',
                '  flex-shrink: 0 !important;',
                '  transition: background-color 0.15s ease, border-color 0.15s ease !important;',
                '}',
                '#ytm-studio-drawer input[type="checkbox"]:hover {',
                '  border-color: #ff2a6d !important;',
                '}',
                '#ytm-studio-drawer input[type="checkbox"]:checked {',
                '  background: #ff2a6d !important;',
                '  border-color: #ff2a6d !important;',
                '}',
                '#ytm-studio-drawer input[type="checkbox"]:checked::after {',
                '  content: "" !important;',
                '  width: 4px !important;',
                '  height: 7.5px !important;',
                '  border: solid #ffffff !important;',
                '  border-width: 0 2px 2px 0 !important;',
                '  transform: rotate(45deg) translate(-0.5px, -0.5px) !important;',
                '}',
                '#ytm-studio-drawer .ytm-motion-group {',
                '  background: rgba(255, 255, 255, 0.045) !important;',
                '  border: 1px solid rgba(255, 255, 255, 0.06) !important;',
                '  border-radius: 8px !important;',
                '  padding: 6px 10px 8px 10px !important;',
                '  margin-top: 2px !important;',
                '  box-sizing: border-box !important;',
                '}',
                '#ytm-studio-drawer .ytm-motion-group > label,',
                '#ytm-studio-drawer .ytm-motion-group > div:first-child {',
                '  display: flex !important;',
                '  align-items: center !important;',
                '  justify-content: space-between !important;',
                '  width: 100% !important;',
                '  padding: 0 !important;',
                '  margin: 0 !important;',
                '  background: transparent !important;',
                '  border: none !important;',
                '  font-size: 12px !important;',
                '}',
                '#ytm-studio-drawer .ytm-motion-group select {',
                '  width: 100% !important;',
                '  padding: 5px 8px !important;',
                '  margin-top: 5px !important;',
                '  font-size: 11.5px !important;',
                '  border-radius: 6px !important;',
                '  background: rgba(255, 255, 255, 0.07) !important;',
                '  border: 1px solid rgba(255, 255, 255, 0.14) !important;',
                '  color: #ffffff !important;',
                '}'
            ].join('\n');
            host.appendChild(st);
        }
    }

    function syncDrawerElements() {
        ensureDrawerPolishCss();
        const drawer = document.getElementById('ytm-studio-drawer');
        if (!drawer) return;

        const allDivs = drawer.querySelectorAll('div');
        for (let i = 0; i < allDivs.length; i++) {
            const d = allDivs[i];
            if (d.parentElement === drawer && (d.textContent || '').includes('Album-Motion-FX') && (d.textContent || '').includes('Album Animation Style')) {
                if (!d.classList.contains('ytm-motion-group')) {
                    d.classList.add('ytm-motion-group');
                }
            }
        }

        drawer.querySelectorAll('input[type="checkbox"]').forEach((cb) => {
            cb.style.removeProperty('accent-color');
            if (cb.checked) {
                cb.style.setProperty('background', '#ff2a6d', 'important');
                cb.style.setProperty('border-color', '#ff2a6d', 'important');
            } else {
                cb.style.setProperty('background', 'rgba(255, 255, 255, 0.06)', 'important');
                cb.style.setProperty('border-color', 'rgba(255, 255, 255, 0.32)', 'important');
            }
        });
    }

    setTimeout(syncDrawerElements, 400);
    setInterval(() => {
        if (document.hidden) return;
        const d = document.getElementById('ytm-studio-drawer');
        if (d && d.style.right === '0px') syncDrawerElements();
    }, 450);
})();
/* === YTM_DRAWER_POLISH_END === */


/* === YTM_PRECISION_LYRICS_START === */
;(function () {
    try {
        if (window.top !== window.self) return;
        if (window.__ytmLyricsStageV32Installed) return;
        window.__ytmLyricsStageV32Installed = true;

        const SVG_NS = 'http://www.w3.org/2000/svg';
        const VARIANTS_STORAGE_KEY = 'ytm_lrc_track_variants_v1';
        const lyricsCache = new Map();

        let savedVariantPrefs = {};
        try {
            savedVariantPrefs = JSON.parse(window.localStorage.getItem(VARIANTS_STORAGE_KEY) || '{}') || {};
        } catch (_) {
            savedVariantPrefs = {};
        }

        let currentTrackKey = '';
        let inFlightTrackKey = '';
        let pendingTrackKey = '';
        let pendingSince = 0;

        let currentVariants = [];
        let currentVariantIdx = 0;
        let currentLines = [];
        let currentIsSynced = false;

        let activeLineIndex = -1;
        let userManualScrollUntil = 0;
        let fetchTicket = 0;
        let isSeekingSlider = false;
        let isDraggingVolume = false;
        let volActivityTimer = null;
        let boundVideoEl = null;
        let isStageOpen = false;
        let lastToggleTimestamp = 0;
        let lastClosedAt = 0;
        let lastNonZeroVolume = 0.8;
        let didEnableFullscreen = false;

        ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'].forEach((evtName) => {
            window.addEventListener(evtName, (e) => {
                if (lastClosedAt > 0 && (Date.now() - lastClosedAt) < 350) {
                    e.preventDefault();
                    e.stopPropagation();
                    e.stopImmediatePropagation();
                }
            }, true);
        });

        function syncStageZoom() {
            const stage = document.getElementById('ytm-lrc-stage');
            if (!stage || !isStageOpen) return;

            let targetZoom = 1;
            try {
                const htmlZoom = parseFloat(getComputedStyle(document.documentElement).zoom);
                if (Number.isFinite(htmlZoom) && htmlZoom > 0.05) {
                    targetZoom = 1 / htmlZoom;
                }
            } catch (_) {}

            stage.style.setProperty('zoom', targetZoom.toFixed(6), 'important');

            const rect = stage.getBoundingClientRect();
            const vpW = window.innerWidth || document.documentElement.clientWidth || 0;
            if (rect.width > 0 && vpW > 0 && Math.abs(rect.width - vpW) > 2) {
                const calibrated = targetZoom * (vpW / rect.width);
                if (Number.isFinite(calibrated) && calibrated > 0.1 && calibrated < 10) {
                    stage.style.setProperty('zoom', calibrated.toFixed(6), 'important');
                }
            }
        }

        window.addEventListener('resize', syncStageZoom);

        function getTauriWindow() {
            try {
                const tauriObj = window.__TAURI__;
                if (tauriObj && tauriObj.window && typeof tauriObj.window.getCurrentWindow === 'function') {
                    return tauriObj.window.getCurrentWindow();
                }
            } catch (_) {}
            return null;
        }

        async function setWindowFullscreen(enable) {
            const winApi = getTauriWindow();
            if (winApi) {
                try {
                    if (enable) {
                        const alreadyFs = typeof winApi.isFullscreen === 'function' ? await winApi.isFullscreen() : false;
                        if (!alreadyFs && isStageOpen) {
                            didEnableFullscreen = true;
                            await winApi.setFullscreen(true);
                        }
                    } else if (didEnableFullscreen) {
                        didEnableFullscreen = false;
                        await winApi.setFullscreen(false);
                    }
                    return;
                } catch (_) {
                    didEnableFullscreen = false;
                }
            }

            try {
                if (enable) {
                    if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
                        didEnableFullscreen = true;
                        await document.documentElement.requestFullscreen();
                    }
                } else if (didEnableFullscreen) {
                    didEnableFullscreen = false;
                    if (document.fullscreenElement && document.exitFullscreen) {
                        await document.exitFullscreen();
                    }
                }
            } catch (_) {
                didEnableFullscreen = false;
            }
        }

        function safeReleasePointerCapture(el, pointerId) {
            if (!el || pointerId === undefined || pointerId === null) return;
            try {
                if (typeof el.hasPointerCapture === 'function' && el.hasPointerCapture(pointerId)) {
                    el.releasePointerCapture(pointerId);
                }
            } catch (_) {}
        }

        function triggerVolumeActivity() {
            const volCol = document.getElementById('ytm-lrc-vol-col');
            if (!volCol) return;
            volCol.classList.add('is-active-vol');
            if (volActivityTimer) clearTimeout(volActivityTimer);
            volActivityTimer = setTimeout(() => {
                const col = document.getElementById('ytm-lrc-vol-col');
                if (col && !isDraggingVolume) {
                    col.classList.remove('is-active-vol');
                }
            }, 1600);
        }

        function persistVariantChoice(trackKey, idx) {
            if (!trackKey) return;
            if (idx <= 0) {
                delete savedVariantPrefs[trackKey];
            } else {
                savedVariantPrefs[trackKey] = idx;
            }
            try {
                window.localStorage.setItem(VARIANTS_STORAGE_KEY, JSON.stringify(savedVariantPrefs));
            } catch (_) {}
        }

        function createSvgIcon(viewBox, size, pathData, fillMode, strokeWidth) {
            const svg = document.createElementNS(SVG_NS, 'svg');
            svg.setAttribute('viewBox', viewBox);
            svg.setAttribute('width', String(size));
            svg.setAttribute('height', String(size));
            svg.style.pointerEvents = 'none';
            svg.style.flexShrink = '0';
            svg.style.display = 'block';
            const p = document.createElementNS(SVG_NS, 'path');
            p.setAttribute('d', pathData);
            if (fillMode === 'stroke') {
                svg.setAttribute('fill', 'none');
                svg.setAttribute('stroke', 'currentColor');
                svg.setAttribute('stroke-width', String(strokeWidth || 2.1));
                svg.setAttribute('stroke-linecap', 'round');
                svg.setAttribute('stroke-linejoin', 'round');
            } else {
                svg.setAttribute('fill', 'currentColor');
            }
            svg.appendChild(p);
            return svg;
        }

        function formatDuration(sec) {
            if (!Number.isFinite(sec) || sec < 0) return '0:00';
            const total = Math.floor(sec);
            const m = Math.floor(total / 60);
            const s = total % 60;
            return m + ':' + String(s).padStart(2, '0');
        }

        function cleanTrackTitle(raw) {
            return (raw || '')
                .replace(/\s*[\(\[](official\s*(music\s*)?video|official\s*audio|lyric\s*video|lyrics?|audio|mv|hd|4k|remastered.*?|live.*?)[\)\]]/gi, '')
                .replace(/\s+-\s+(official|lyric|audio|mv).*$/i, '')
                .replace(/\s+/g, ' ')
                .trim();
        }

        function cleanArtistName(raw) {
            return (raw || '')
                .replace(/\s*-\s*Topic$/i, '')
                .split(/[•·,&]/)[0]
                .replace(/\s+(feat\.?|ft\.?)\s+.*$/i, '')
                .replace(/\s+/g, ' ')
                .trim();
        }

        function getCoverUrl() {
            if (navigator.mediaSession && navigator.mediaSession.metadata && Array.isArray(navigator.mediaSession.metadata.artwork)) {
                const arts = navigator.mediaSession.metadata.artwork;
                for (let i = arts.length - 1; i >= 0; i--) {
                    if (arts[i] && arts[i].src && !arts[i].src.startsWith('data:image/gif')) {
                        return arts[i].src;
                    }
                }
            }
            const barImg = document.querySelector('ytmusic-player-bar .thumbnail-image-wrapper img, ytmusic-player-bar img.image, ytmusic-player-bar img');
            if (barImg) {
                const src = barImg.currentSrc || barImg.src || '';
                if (src && !src.startsWith('data:image/gif')) {
                    return src.replace(/=w\d+-h\d+/i, '=w800-h800');
                }
            }
            return '';
        }

        function getPrimaryPlayerVideo() {
            const mainVid = document.querySelector('#movie_player video.html5-main-video, #movie_player video');
            if (mainVid && Number.isFinite(mainVid.duration) && mainVid.duration > 0) {
                return mainVid;
            }
            const allVideos = document.querySelectorAll('video');
            let best = null;
            for (let i = 0; i < allVideos.length; i++) {
                const v = allVideos[i];
                if (Number.isFinite(v.duration) && v.duration > 5) {
                    if (!v.paused) return v;
                    best = v;
                }
            }
            return best || mainVid;
        }

        function getPlaybackTimes() {
            const video = getPrimaryPlayerVideo();
            let cur = 0;
            let dur = 0;

            if (video) {
                if (Number.isFinite(video.currentTime)) cur = video.currentTime;
                if (Number.isFinite(video.duration) && video.duration > 0) dur = video.duration;
            }

            if (dur <= 0) {
                const mp = document.getElementById('movie_player');
                if (mp) {
                    try {
                        if (typeof mp.getCurrentTime === 'function') cur = mp.getCurrentTime() || cur;
                        if (typeof mp.getDuration === 'function') dur = mp.getDuration() || dur;
                    } catch (_) {}
                }
            }

            return { video, cur, dur };
        }

        function getEffectiveVolume() {
            const moviePlayer = document.getElementById('movie_player');
            if (moviePlayer && typeof moviePlayer.getVolume === 'function' && typeof moviePlayer.isMuted === 'function') {
                if (moviePlayer.isMuted()) return 0;
                const v = moviePlayer.getVolume();
                if (Number.isFinite(v)) return Math.max(0, Math.min(1, v / 100));
            }
            const video = getPrimaryPlayerVideo();
            if (video) {
                if (video.muted) return 0;
                if (Number.isFinite(video.volume)) return Math.max(0, Math.min(1, video.volume));
            }
            return 1;
        }

        function applyPlayerVolume(volNorm) {
            const clamped = Math.max(0, Math.min(1, volNorm));
            if (clamped > 0.01) {
                lastNonZeroVolume = clamped;
            }

            const pct = Math.round(clamped * 100);
            const moviePlayer = document.getElementById('movie_player');
            if (moviePlayer) {
                try {
                    if (pct === 0) {
                        if (typeof moviePlayer.setVolume === 'function') moviePlayer.setVolume(0);
                        if (typeof moviePlayer.mute === 'function') moviePlayer.mute();
                    } else {
                        if (typeof moviePlayer.unMute === 'function') moviePlayer.unMute();
                        if (typeof moviePlayer.setVolume === 'function') moviePlayer.setVolume(pct);
                    }
                } catch (_) {}
            }

            const video = getPrimaryPlayerVideo();
            if (video) {
                video.muted = pct === 0;
                video.volume = clamped;
            }

            syncVolumeUi(clamped);
            triggerVolumeActivity();
        }

        function getCurrentSongInfo() {
            let title = '';
            let artist = '';
            let album = '';

            const barTitle = document.querySelector('ytmusic-player-bar .title');
            const bylineLinks = document.querySelectorAll('ytmusic-player-bar .byline a');
            const barByline = document.querySelector('ytmusic-player-bar .byline');

            if (barTitle && (barTitle.textContent || '').trim()) {
                title = cleanTrackTitle(barTitle.textContent);
            }
            if (bylineLinks.length > 0 && (bylineLinks[0].textContent || '').trim()) {
                artist = cleanArtistName(bylineLinks[0].textContent);
            } else if (barByline && (barByline.textContent || '').trim()) {
                artist = cleanArtistName(barByline.textContent);
            }
            if (bylineLinks.length > 1 && (bylineLinks[1].textContent || '').trim()) {
                album = (bylineLinks[1].textContent || '').trim();
            }

            if ((!title || !artist) && navigator.mediaSession && navigator.mediaSession.metadata) {
                const md = navigator.mediaSession.metadata;
                if (!title && md.title) title = cleanTrackTitle(md.title);
                if (!artist && md.artist) artist = cleanArtistName(md.artist);
                if (!album && md.album) album = md.album.trim();
            }

            const video = getPrimaryPlayerVideo();
            const ready = Boolean(video && video.readyState >= 1 && Number.isFinite(video.duration) && video.duration > 0);
            const duration = ready ? Math.round(video.duration) : 0;

            return {
                title,
                artist,
                album,
                duration,
                ready,
                key: (artist.toLowerCase() + '::' + title.toLowerCase() + '::' + duration).trim()
            };
        }

        function isSectionHeaderLine(text) {
            const t = (text || '').trim();
            if (!t) return true;
            return /^\[(verse|chorus|pre-chorus|post-chorus|bridge|intro|outro|hook|refrain|instrumental|interlude|solo|break).*?\]$/i.test(t);
        }

        function parseLrcText(lrcRaw) {
            const rows = (lrcRaw || '').split(/\r?\n/);
            const parsed = [];
            const timeTagRegex = /\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\]/g;
            let offsetSeconds = 0;

            for (let i = 0; i < rows.length; i++) {
                const offsetMatch = rows[i].match(/^\[offset:\s*([+-]?\d+)\s*\]$/i);
                if (offsetMatch) {
                    offsetSeconds = (parseInt(offsetMatch[1], 10) || 0) / 1000;
                }
            }

            for (let i = 0; i < rows.length; i++) {
                const line = rows[i];
                const matches = [...line.matchAll(timeTagRegex)];
                if (matches.length === 0) continue;

                const lyricText = line.replace(timeTagRegex, '').trim();
                if (!lyricText || isSectionHeaderLine(lyricText)) continue;

                for (let m = 0; m < matches.length; m++) {
                    const min = parseInt(matches[m][1], 10) || 0;
                    const sec = parseInt(matches[m][2], 10) || 0;
                    const fracStr = matches[m][3] || '0';
                    const frac = fracStr.length === 3
                        ? parseInt(fracStr, 10) / 1000
                        : fracStr.length === 2
                            ? parseInt(fracStr, 10) / 100
                            : parseInt(fracStr, 10) / 10;
                    const adjustedTime = Math.max(0, min * 60 + sec + frac - offsetSeconds);
                    parsed.push({
                        time: adjustedTime,
                        text: lyricText
                    });
                }
            }

            parsed.sort((a, b) => a.time - b.time);
            return parsed;
        }

        function parsePlainText(plainRaw) {
            return (plainRaw || '')
                .split(/\r?\n/)
                .map((l) => l.trim())
                .filter((l) => l.length > 0 && !isSectionHeaderLine(l))
                .map((text) => ({ time: null, text }));
        }

        function scoreLrcCandidate(item, info) {
            let score = 0;
            const itemTitle = cleanTrackTitle(item.trackName || item.name || '').toLowerCase();
            const itemArtist = cleanArtistName(item.artistName || '').toLowerCase();
            const itemAlbum = (item.albumName || '').toLowerCase();
            const targetTitle = info.title.toLowerCase();
            const targetArtist = info.artist.toLowerCase();
            const targetAlbum = (info.album || '').toLowerCase();

            if (itemTitle === targetTitle) score += 120;
            else if (itemTitle.includes(targetTitle) || targetTitle.includes(itemTitle)) score += 60;

            if (targetArtist && (itemArtist === targetArtist || itemArtist.includes(targetArtist) || targetArtist.includes(itemArtist))) {
                score += 90;
            }

            if (targetAlbum && itemAlbum && (itemAlbum === targetAlbum || itemAlbum.includes(targetAlbum) || targetAlbum.includes(itemAlbum))) {
                score += 45;
            }

            if (info.duration > 0 && Number.isFinite(item.duration) && item.duration > 0) {
                const diff = Math.abs(item.duration - info.duration);
                if (diff <= 0.8) score += 260;
                else if (diff <= 1.8) score += 200;
                else if (diff <= 3.0) score += 110;
                else if (diff <= 5.0) score += 30;
                else score -= diff * 50;
            }

            return score;
        }

        async function fetchWithTimeout(url, ms) {
            const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
            const timer = setTimeout(() => {
                if (ctrl) ctrl.abort();
            }, ms || 4000);
            try {
                return await fetch(url, ctrl ? { signal: ctrl.signal } : undefined);
            } finally {
                clearTimeout(timer);
            }
        }

        async function fetchSyncedLyricsForTrack(info) {
            if (!info.title) return [];
            if (lyricsCache.has(info.key)) {
                return lyricsCache.get(info.key);
            }

            const rawCandidates = [];
            let fallbackPlain = '';

            try {
                const params = new URLSearchParams({
                    track_name: info.title,
                    artist_name: info.artist
                });
                if (info.album) params.set('album_name', info.album);
                if (info.duration > 0) params.set('duration', String(info.duration));

                const res = await fetchWithTimeout('https://lrclib.net/api/get?' + params.toString(), 4000);
                if (res.ok) {
                    const data = await res.json();
                    if (data && typeof data.syncedLyrics === 'string' && data.syncedLyrics.trim()) {
                        rawCandidates.push(data);
                    }
                    if (data && typeof data.plainLyrics === 'string' && data.plainLyrics.trim()) {
                        fallbackPlain = data.plainLyrics;
                    }
                }
            } catch (_) {}

            try {
                const sParams = new URLSearchParams({
                    track_name: info.title,
                    artist_name: info.artist
                });
                const sRes = await fetchWithTimeout('https://lrclib.net/api/search?' + sParams.toString(), 4000);
                if (sRes.ok) {
                    const list = await sRes.json();
                    if (Array.isArray(list)) {
                        for (let i = 0; i < list.length; i++) {
                            const item = list[i];
                            if (item && typeof item.syncedLyrics === 'string' && item.syncedLyrics.trim()) {
                                rawCandidates.push(item);
                            } else if (!fallbackPlain && item && typeof item.plainLyrics === 'string' && item.plainLyrics.trim()) {
                                fallbackPlain = item.plainLyrics;
                            }
                        }
                    }
                }
            } catch (_) {}

            const variants = [];
            const seenSignatures = new Set();

            if (rawCandidates.length > 0) {
                rawCandidates.sort((a, b) => scoreLrcCandidate(b, info) - scoreLrcCandidate(a, info));

                for (let i = 0; i < rawCandidates.length; i++) {
                    const item = rawCandidates[i];
                    const parsed = parseLrcText(item.syncedLyrics);
                    if (parsed.length < 3) continue;

                    const sig = parsed.length + ':' + Math.round(parsed[0].time * 10) + ':' + Math.round(parsed[parsed.length - 1].time * 10);
                    if (seenSignatures.has(sig)) continue;
                    seenSignatures.add(sig);

                    variants.push({
                        synced: true,
                        lines: parsed,
                        duration: item.duration || 0
                    });
                }
            }

            if (variants.length === 0 && !fallbackPlain) {
                try {
                    const tauriCore = window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__);
                    if (tauriCore && typeof tauriCore.invoke === 'function') {
                        const rawRes = await tauriCore.invoke('fetch_lyrics', {
                            artist: info.artist || '',
                            track: info.title || ''
                        });
                        if (typeof rawRes === 'string' && rawRes.trim()) {
                            const parsedRust = parseLrcText(rawRes);
                            if (parsedRust.length >= 3) {
                                variants.push({ synced: true, lines: parsedRust, duration: info.duration || 0 });
                            } else {
                                fallbackPlain = rawRes;
                            }
                        }
                    }
                } catch (_) {}
            }

            if (variants.length === 0 && fallbackPlain) {
                variants.push({
                    synced: false,
                    lines: parsePlainText(fallbackPlain),
                    duration: 0
                });
            }

            lyricsCache.set(info.key, variants);
            return variants;
        }

        function ensureStageCss() {
            const host = document.head || document.documentElement;
            if (!host) return;
            let style = document.getElementById('ytm-lrc-stage-css');
            if (!style) {
                style = document.createElement('style');
                style.id = 'ytm-lrc-stage-css';
                style.appendChild(document.createTextNode([
                    'html.ytm-stage-active > *:not(#ytm-lrc-stage):not(body),',
                    'html.ytm-stage-active body > *:not(#ytm-lrc-stage) {',
                    '  pointer-events: none !important;',
                    '}',
                    'html.ytm-stage-active #ytm-studio-drawer,',
                    'html.ytm-stage-active #ytm-titlebar,',
                    'html.ytm-stage-active .ytm-titlebar {',
                    '  display: none !important;',
                    '}',
                    '#ytm-fullscreen-lyrics-btn {',
                    '  -webkit-app-region: no-drag !important;',
                    '  pointer-events: auto !important;',
                    '  cursor: pointer !important;',
                    '}',
                    '#ytm-lrc-stage {',
                    '  position: fixed !important;',
                    '  top: 0px !important;',
                    '  left: 0px !important;',
                    '  right: 0px !important;',
                    '  bottom: 0px !important;',
                    '  width: 100vw !important;',
                    '  height: 100vh !important;',
                    '  max-width: none !important;',
                    '  max-height: none !important;',
                    '  margin: 0 !important;',
                    '  padding: 0 !important;',
                    '  box-sizing: border-box !important;',
                    '  z-index: 2147483647 !important;',
                    '  align-items: center !important;',
                    '  justify-content: center !important;',
                    '  background: #101014 !important;',
                    '  font-family: "Roboto", "YouTube Sans", sans-serif !important;',
                    '  color: #ffffff !important;',
                    '  overflow: hidden !important;',
                    '  pointer-events: auto !important;',
                    '  -webkit-app-region: no-drag !important;',
                    '}',
                    '#ytm-lrc-stage-bg {',
                    '  position: absolute !important;',
                    '  inset: -48px !important;',
                    '  background-size: cover !important;',
                    '  background-position: center !important;',
                    '  filter: blur(80px) brightness(0.28) saturate(160%) !important;',
                    '  transform: scale(1.2) !important;',
                    '  pointer-events: none !important;',
                    '  z-index: 0 !important;',
                    '}',
                    '#ytm-lrc-stage-close {',
                    '  position: absolute !important;',
                    '  top: 22px !important;',
                    '  right: 24px !important;',
                    '  width: 30px !important;',
                    '  height: 30px !important;',
                    '  padding: 0 !important;',
                    '  border-radius: 50% !important;',
                    '  border: 1px solid rgba(255, 255, 255, 0.12) !important;',
                    '  background: rgba(255, 255, 255, 0.05) !important;',
                    '  color: rgba(255, 255, 255, 0.8) !important;',
                    '  display: grid !important;',
                    '  place-items: center !important;',
                    '  cursor: pointer !important;',
                    '  pointer-events: auto !important;',
                    '  -webkit-app-region: no-drag !important;',
                    '  z-index: 50 !important;',
                    '  opacity: 0.35 !important;',
                    '  transition: opacity 0.22s ease, background 0.2s ease, border-color 0.2s ease, color 0.2s ease, transform 0.18s ease !important;',
                    '}',
                    '#ytm-lrc-stage-close:hover {',
                    '  opacity: 1 !important;',
                    '  background: rgba(255, 255, 255, 0.16) !important;',
                    '  border-color: rgba(255, 255, 255, 0.28) !important;',
                    '  color: #ffffff !important;',
                    '  transform: scale(1.08) !important;',
                    '}',
                    '#ytm-lrc-stage-grid {',
                    '  position: relative !important;',
                    '  z-index: 2 !important;',
                    '  width: min(1240px, 92%) !important;',
                    '  height: 88% !important;',
                    '  display: grid !important;',
                    '  grid-template-columns: auto 1fr !important;',
                    '  gap: clamp(44px, 5.2%, 78px) !important;',
                    '  align-items: center !important;',
                    '}',
                    '#ytm-lrc-stage-left {',
                    '  display: grid !important;',
                    '  grid-template-columns: 30px clamp(290px, 32vw, 415px) !important;',
                    '  grid-template-rows: clamp(290px, 32vw, 415px) auto !important;',
                    '  column-gap: 18px !important;',
                    '  row-gap: 20px !important;',
                    '  align-items: start !important;',
                    '  min-width: 0 !important;',
                    '}',
                    '#ytm-lrc-vol-col {',
                    '  grid-column: 1 !important;',
                    '  grid-row: 1 !important;',
                    '  height: clamp(290px, 32vw, 415px) !important;',
                    '  display: flex !important;',
                    '  flex-direction: column !important;',
                    '  align-items: center !important;',
                    '  justify-content: space-between !important;',
                    '  padding: 4px 0 !important;',
                    '  box-sizing: border-box !important;',
                    '  user-select: none !important;',
                    '  opacity: 0.16 !important;',
                    '  transition: opacity 0.32s ease !important;',
                    '}',
                    '#ytm-lrc-vol-col:hover,',
                    '#ytm-lrc-vol-col.is-dragging,',
                    '#ytm-lrc-vol-col.is-active-vol {',
                    '  opacity: 1 !important;',
                    '}',
                    '#ytm-lrc-vol-pct {',
                    '  font-size: 10px !important;',
                    '  font-weight: 600 !important;',
                    '  font-variant-numeric: tabular-nums !important;',
                    '  color: rgba(255, 255, 255, 0.85) !important;',
                    '  text-shadow: 0 0 10px rgba(255, 255, 255, 0.55) !important;',
                    '  margin-bottom: 8px !important;',
                    '  opacity: 0 !important;',
                    '  transform: translateY(3px) !important;',
                    '  transition: opacity 0.2s ease, transform 0.2s ease !important;',
                    '  pointer-events: none !important;',
                    '}',
                    '#ytm-lrc-vol-col:hover #ytm-lrc-vol-pct,',
                    '#ytm-lrc-vol-col.is-dragging #ytm-lrc-vol-pct,',
                    '#ytm-lrc-vol-col.is-active-vol #ytm-lrc-vol-pct {',
                    '  opacity: 1 !important;',
                    '  transform: translateY(0) !important;',
                    '}',
                    '#ytm-lrc-vol-hit {',
                    '  position: relative !important;',
                    '  flex: 1 1 auto !important;',
                    '  width: 24px !important;',
                    '  display: flex !important;',
                    '  align-items: center !important;',
                    '  justify-content: center !important;',
                    '  cursor: pointer !important;',
                    '  touch-action: none !important;',
                    '}',
                    '#ytm-lrc-vol-track {',
                    '  position: relative !important;',
                    '  width: 3px !important;',
                    '  height: 100% !important;',
                    '  border-radius: 999px !important;',
                    '  background: rgba(255, 255, 255, 0.18) !important;',
                    '  overflow: hidden !important;',
                    '  transition: width 0.16s ease, background 0.16s ease !important;',
                    '}',
                    '#ytm-lrc-vol-hit:hover #ytm-lrc-vol-track,',
                    '#ytm-lrc-vol-col.is-dragging #ytm-lrc-vol-track,',
                    '#ytm-lrc-vol-col.is-active-vol #ytm-lrc-vol-track {',
                    '  width: 4px !important;',
                    '  background: rgba(255, 255, 255, 0.26) !important;',
                    '}',
                    '#ytm-lrc-vol-fill {',
                    '  position: absolute !important;',
                    '  left: 0 !important;',
                    '  right: 0 !important;',
                    '  bottom: 0 !important;',
                    '  height: 80%;',
                    '  border-radius: 999px !important;',
                    '  background: #ffffff !important;',
                    '  box-shadow: 0 0 8px rgba(255, 255, 255, 0.72), 0 0 18px rgba(255, 255, 255, 0.35) !important;',
                    '  pointer-events: none !important;',
                    '}',
                    '#ytm-lrc-vol-btn {',
                    '  margin-top: 10px !important;',
                    '  width: 28px !important;',
                    '  height: 28px !important;',
                    '  padding: 0 !important;',
                    '  border-radius: 50% !important;',
                    '  border: none !important;',
                    '  background: transparent !important;',
                    '  color: rgba(255, 255, 255, 0.85) !important;',
                    '  display: grid !important;',
                    '  place-items: center !important;',
                    '  cursor: pointer !important;',
                    '  opacity: 0 !important;',
                    '  pointer-events: none !important;',
                    '  transform: translateY(-4px) !important;',
                    '  transition: opacity 0.2s ease, transform 0.2s ease, color 0.16s ease, background 0.16s ease !important;',
                    '}',
                    '#ytm-lrc-vol-col:hover #ytm-lrc-vol-btn,',
                    '#ytm-lrc-vol-col.is-dragging #ytm-lrc-vol-btn,',
                    '#ytm-lrc-vol-col.is-active-vol #ytm-lrc-vol-btn {',
                    '  opacity: 1 !important;',
                    '  pointer-events: auto !important;',
                    '  transform: translateY(0) !important;',
                    '}',
                    '#ytm-lrc-vol-btn:hover {',
                    '  background: rgba(255, 255, 255, 0.14) !important;',
                    '  color: #ffffff !important;',
                    '}',
                    '#ytm-lrc-stage-art-box {',
                    '  grid-column: 2 !important;',
                    '  grid-row: 1 !important;',
                    '  width: clamp(290px, 32vw, 415px) !important;',
                    '  height: clamp(290px, 32vw, 415px) !important;',
                    '  border-radius: 18px !important;',
                    '  overflow: hidden !important;',
                    '  background: rgba(255, 255, 255, 0.06) !important;',
                    '  box-shadow: 0 28px 68px rgba(0, 0, 0, 0.68) !important;',
                    '}',
                    '#ytm-lrc-stage-art {',
                    '  width: 100% !important;',
                    '  height: 100% !important;',
                    '  object-fit: cover !important;',
                    '  display: block !important;',
                    '}',
                    '#ytm-lrc-stage-meta-col {',
                    '  grid-column: 2 !important;',
                    '  grid-row: 2 !important;',
                    '  display: flex !important;',
                    '  flex-direction: column !important;',
                    '  align-items: stretch !important;',
                    '  min-width: 0 !important;',
                    '}',
                    '#ytm-lrc-stage-title {',
                    '  font-size: 24px !important;',
                    '  font-weight: 700 !important;',
                    '  color: #ffffff !important;',
                    '  line-height: 31px !important;',
                    '  height: 31px !important;',
                    '  margin-bottom: 4px !important;',
                    '  white-space: nowrap !important;',
                    '  overflow: hidden !important;',
                    '  text-overflow: ellipsis !important;',
                    '}',
                    '#ytm-lrc-stage-artist {',
                    '  font-size: 15px !important;',
                    '  font-weight: 400 !important;',
                    '  color: rgba(255, 255, 255, 0.68) !important;',
                    '  line-height: 20px !important;',
                    '  height: 20px !important;',
                    '  margin-bottom: 16px !important;',
                    '  white-space: nowrap !important;',
                    '  overflow: hidden !important;',
                    '  text-overflow: ellipsis !important;',
                    '}',
                    '#ytm-lrc-seek-hit {',
                    '  position: relative !important;',
                    '  width: 100% !important;',
                    '  height: 20px !important;',
                    '  display: flex !important;',
                    '  align-items: center !important;',
                    '  cursor: pointer !important;',
                    '  touch-action: none !important;',
                    '  user-select: none !important;',
                    '}',
                    '#ytm-lrc-seek-track {',
                    '  position: relative !important;',
                    '  width: 100% !important;',
                    '  height: 4px !important;',
                    '  border-radius: 999px !important;',
                    '  background: rgba(255, 255, 255, 0.16) !important;',
                    '  overflow: visible !important;',
                    '  transition: height 0.16s ease, background 0.16s ease !important;',
                    '}',
                    '#ytm-lrc-seek-hit:hover #ytm-lrc-seek-track,',
                    '#ytm-lrc-seek-hit.is-seeking #ytm-lrc-seek-track {',
                    '  height: 6px !important;',
                    '  background: rgba(255, 255, 255, 0.25) !important;',
                    '}',
                    '#ytm-lrc-seek-fill {',
                    '  position: absolute !important;',
                    '  left: 0 !important;',
                    '  top: 0 !important;',
                    '  bottom: 0 !important;',
                    '  width: 0%;',
                    '  border-radius: 999px !important;',
                    '  background: #ffffff !important;',
                    '  box-shadow: 0 0 10px rgba(255, 255, 255, 0.8), 0 0 22px rgba(255, 255, 255, 0.38) !important;',
                    '  pointer-events: none !important;',
                    '}',
                    '#ytm-lrc-seek-thumb {',
                    '  position: absolute !important;',
                    '  top: 50% !important;',
                    '  left: 0%;',
                    '  width: 11px !important;',
                    '  height: 11px !important;',
                    '  border-radius: 50% !important;',
                    '  background: #ffffff !important;',
                    '  transform: translate(-50%, -50%) scale(0.9) !important;',
                    '  box-shadow: 0 0 12px rgba(255, 255, 255, 0.95), 0 0 24px rgba(255, 255, 255, 0.5) !important;',
                    '  transition: transform 0.16s ease !important;',
                    '  pointer-events: none !important;',
                    '}',
                    '#ytm-lrc-seek-hit:hover #ytm-lrc-seek-thumb,',
                    '#ytm-lrc-seek-hit.is-seeking #ytm-lrc-seek-thumb {',
                    '  transform: translate(-50%, -50%) scale(1.2) !important;',
                    '}',
                    '#ytm-lrc-seek-tip {',
                    '  position: absolute !important;',
                    '  bottom: 22px !important;',
                    '  left: 0%;',
                    '  transform: translateX(-50%) !important;',
                    '  padding: 2px 7px !important;',
                    '  border-radius: 6px !important;',
                    '  background: rgba(16, 16, 22, 0.85) !important;',
                    '  border: 1px solid rgba(255, 255, 255, 0.16) !important;',
                    '  color: #ffffff !important;',
                    '  font-size: 10.5px !important;',
                    '  font-weight: 600 !important;',
                    '  font-variant-numeric: tabular-nums !important;',
                    '  pointer-events: none !important;',
                    '  opacity: 0 !important;',
                    '  transition: opacity 0.14s ease !important;',
                    '}',
                    '#ytm-lrc-seek-hit:hover #ytm-lrc-seek-tip,',
                    '#ytm-lrc-seek-hit.is-seeking #ytm-lrc-seek-tip {',
                    '  opacity: 1 !important;',
                    '}',
                    '#ytm-lrc-stage-times {',
                    '  display: flex !important;',
                    '  justify-content: space-between !important;',
                    '  font-size: 11.5px !important;',
                    '  line-height: 15px !important;',
                    '  height: 15px !important;',
                    '  color: rgba(255, 255, 255, 0.6) !important;',
                    '  font-variant-numeric: tabular-nums !important;',
                    '  margin: 2px 0 16px 0 !important;',
                    '}',
                    '#ytm-lrc-stage-ctrls {',
                    '  display: flex !important;',
                    '  align-items: center !important;',
                    '  justify-content: center !important;',
                    '  height: 56px !important;',
                    '  gap: 30px !important;',
                    '}',
                    '.ytm-lrc-stage-nav {',
                    '  background: transparent !important;',
                    '  border: none !important;',
                    '  color: rgba(255, 255, 255, 0.85) !important;',
                    '  cursor: pointer !important;',
                    '  display: grid !important;',
                    '  place-items: center !important;',
                    '  padding: 6px !important;',
                    '  transition: transform 0.16s ease, color 0.16s ease !important;',
                    '}',
                    '.ytm-lrc-stage-nav:hover {',
                    '  color: #ffffff !important;',
                    '  transform: scale(1.1) !important;',
                    '}',
                    '#ytm-lrc-stage-play {',
                    '  width: 56px !important;',
                    '  height: 56px !important;',
                    '  border-radius: 50% !important;',
                    '  border: none !important;',
                    '  background: #ffffff !important;',
                    '  color: #111115 !important;',
                    '  display: grid !important;',
                    '  place-items: center !important;',
                    '  cursor: pointer !important;',
                    '  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.45) !important;',
                    '  transition: transform 0.16s ease !important;',
                    '}',
                    '#ytm-lrc-stage-play:hover {',
                    '  transform: scale(1.06) !important;',
                    '}',
                    '#ytm-lrc-variant-slot {',
                    '  height: 42px !important;',
                    '  min-height: 42px !important;',
                    '  max-height: 42px !important;',
                    '  display: flex !important;',
                    '  align-items: flex-end !important;',
                    '  justify-content: center !important;',
                    '  flex-shrink: 0 !important;',
                    '}',
                    '#ytm-lrc-variant-btn {',
                    '  width: 28px !important;',
                    '  height: 28px !important;',
                    '  padding: 0 !important;',
                    '  border-radius: 50% !important;',
                    '  border: 1px solid rgba(255, 255, 255, 0.1) !important;',
                    '  background: rgba(255, 255, 255, 0.04) !important;',
                    '  color: rgba(255, 255, 255, 0.78) !important;',
                    '  display: grid !important;',
                    '  place-items: center !important;',
                    '  cursor: pointer !important;',
                    '  opacity: 0.22 !important;',
                    '  transition: opacity 0.22s ease, background 0.2s ease, border-color 0.2s ease, color 0.2s ease, transform 0.18s ease !important;',
                    '}',
                    '#ytm-lrc-stage-meta-col:hover #ytm-lrc-variant-btn {',
                    '  opacity: 0.55 !important;',
                    '}',
                    '#ytm-lrc-variant-btn:hover {',
                    '  opacity: 1 !important;',
                    '  background: rgba(255, 255, 255, 0.14) !important;',
                    '  border-color: rgba(255, 255, 255, 0.26) !important;',
                    '  color: #ffffff !important;',
                    '  transform: scale(1.08) !important;',
                    '}',
                    '#ytm-lrc-stage-right {',
                    '  position: relative !important;',
                    '  height: 100% !important;',
                    '  min-width: 0 !important;',
                    '  display: flex !important;',
                    '  flex-direction: column !important;',
                    '  overflow: hidden !important;',
                    '}',
                    '#ytm-lrc-stage-scroll {',
                    '  flex: 1 1 auto !important;',
                    '  width: 100% !important;',
                    '  overflow-y: auto !important;',
                    '  padding: 32% 14px 38% 4px !important;',
                    '  scrollbar-width: none !important;',
                    '  mask-image: linear-gradient(to bottom, transparent 0%, black 14%, black 86%, transparent 100%) !important;',
                    '  -webkit-mask-image: linear-gradient(to bottom, transparent 0%, black 14%, black 86%, transparent 100%) !important;',
                    '}',
                    '#ytm-lrc-stage-scroll::-webkit-scrollbar {',
                    '  display: none !important;',
                    '}',
                    '.ytm-lrc-stage-line {',
                    '  font-size: 25px !important;',
                    '  font-weight: 700 !important;',
                    '  line-height: 1.5 !important;',
                    '  margin: 16px 0 !important;',
                    '  color: rgba(255, 255, 255, 0.28) !important;',
                    '  transform-origin: left center !important;',
                    '  transform: scale(0.97) !important;',
                    '  transition: color 0.14s ease, transform 0.18s cubic-bezier(0.22, 1, 0.36, 1), text-shadow 0.14s ease !important;',
                    '  cursor: pointer !important;',
                    '  user-select: none !important;',
                    '}',
                    '.ytm-lrc-stage-line:hover {',
                    '  color: rgba(255, 255, 255, 0.65) !important;',
                    '}',
                    '.ytm-lrc-stage-line.is-past {',
                    '  color: rgba(255, 255, 255, 0.36) !important;',
                    '}',
                    '.ytm-lrc-stage-line.is-active {',
                    '  color: #ffffff !important;',
                    '  transform: scale(1.03) !important;',
                    '  text-shadow: 0 0 22px rgba(255, 255, 255, 0.55) !important;',
                    '}',
                    '.ytm-lrc-stage-line.is-static {',
                    '  color: rgba(255, 255, 255, 0.86) !important;',
                    '  transform: none !important;',
                    '  cursor: default !important;',
                    '}'
                ].join('\n')));
            }
            if (host.lastElementChild !== style) {
                host.appendChild(style);
            }
        }

        function setStageMessage(scrollBox, msgText) {
            if (!scrollBox) return;
            while (scrollBox.firstChild) scrollBox.removeChild(scrollBox.firstChild);
            const div = document.createElement('div');
            div.className = 'ytm-lrc-stage-line is-active';
            div.textContent = msgText;
            scrollBox.appendChild(div);
        }

        function syncVolumeUi(volNorm) {
            const vol = typeof volNorm === 'number' ? volNorm : getEffectiveVolume();
            const pct = Math.round(vol * 100);

            const pctEl = document.getElementById('ytm-lrc-vol-pct');
            const fillEl = document.getElementById('ytm-lrc-vol-fill');
            const btnEl = document.getElementById('ytm-lrc-vol-btn');

            if (pctEl && pctEl.textContent !== pct + '%') pctEl.textContent = pct + '%';
            if (fillEl && fillEl.dataset.volPct !== String(pct)) {
                fillEl.dataset.volPct = String(pct);
                fillEl.style.setProperty('height', pct + '%', 'important');
            }

            if (btnEl) {
                const iconKey = pct === 0 ? 'mute' : pct < 50 ? 'low' : 'high';
                if (btnEl.dataset.volIcon !== iconKey) {
                    btnEl.dataset.volIcon = iconKey;
                    while (btnEl.firstChild) btnEl.removeChild(btnEl.firstChild);
                    if (iconKey === 'mute') {
                        btnEl.appendChild(createSvgIcon('0 0 24 24', 15, 'M11 5L6 9H2v6h4l5 4V5zM23 9l-6 6M17 9l6 6', 'stroke'));
                    } else if (iconKey === 'low') {
                        btnEl.appendChild(createSvgIcon('0 0 24 24', 15, 'M11 5L6 9H2v6h4l5 4V5zM15.54 8.46a5 5 0 0 1 0 7.07', 'stroke'));
                    } else {
                        btnEl.appendChild(createSvgIcon('0 0 24 24', 15, 'M11 5L6 9H2v6h4l5 4V5zM15.54 8.46a5 5 0 0 1 0 7.07M19.07 4.93a10 10 0 0 1 0 14.14', 'stroke'));
                    }
                }
                btnEl.title = pct === 0 ? 'Unmute' : 'Mute (' + pct + '%)';
            }
        }

        function syncSeekBarUi(curSec, durSec) {
            const fillEl = document.getElementById('ytm-lrc-seek-fill');
            const thumbEl = document.getElementById('ytm-lrc-seek-thumb');
            const ratio = durSec > 0 ? Math.max(0, Math.min(1, curSec / durSec)) : 0;
            const pctStr = (ratio * 100).toFixed(2) + '%';
            if (fillEl && fillEl.dataset.seekPct !== pctStr) {
                fillEl.dataset.seekPct = pctStr;
                fillEl.style.setProperty('width', pctStr, 'important');
            }
            if (thumbEl && thumbEl.dataset.seekPct !== pctStr) {
                thumbEl.dataset.seekPct = pctStr;
                thumbEl.style.setProperty('left', pctStr, 'important');
            }
        }

        function updateVariantButtonUi() {
            const variantBtn = document.getElementById('ytm-lrc-variant-btn');
            if (!variantBtn) return;

            if (currentIsSynced && currentVariants.length > 1) {
                const tip = 'Lyrics out of sync? Click to switch timing source (' + (currentVariantIdx + 1) + ' of ' + currentVariants.length + ')';
                variantBtn.title = tip;
                variantBtn.setAttribute('aria-label', tip);
                variantBtn.style.setProperty('visibility', 'visible', 'important');
                variantBtn.style.setProperty('pointer-events', 'auto', 'important');
            } else {
                variantBtn.style.setProperty('visibility', 'hidden', 'important');
                variantBtn.style.setProperty('pointer-events', 'none', 'important');
            }
        }

        function applyVariant(idx, shouldPersist) {
            if (!Array.isArray(currentVariants) || currentVariants.length === 0) return;
            currentVariantIdx = ((idx % currentVariants.length) + currentVariants.length) % currentVariants.length;
            if (shouldPersist) {
                persistVariantChoice(currentTrackKey, currentVariantIdx);
            }
            const chosen = currentVariants[currentVariantIdx];
            renderLyricLines(chosen.lines, chosen.synced);
            updateVariantButtonUi();
            syncLyricsHighlight(true);
        }

        function buildStageDom(stage) {
            while (stage.firstChild) stage.removeChild(stage.firstChild);

            const bgBlur = document.createElement('div');
            bgBlur.id = 'ytm-lrc-stage-bg';
            stage.appendChild(bgBlur);

            const closeBtn = document.createElement('button');
            closeBtn.id = 'ytm-lrc-stage-close';
            closeBtn.type = 'button';
            closeBtn.title = 'Exit Fullscreen Lyrics (Esc)';
            closeBtn.appendChild(createSvgIcon('0 0 24 24', 14, 'M18 6L6 18M6 6l12 12', 'stroke'));

            const onCloseTrigger = (e) => {
                if (e.type === 'pointerdown' && e.button !== 0) return;
                e.preventDefault();
                e.stopPropagation();
                e.stopImmediatePropagation();
                closeLyricsStage();
            };
            closeBtn.addEventListener('pointerdown', onCloseTrigger, true);
            closeBtn.addEventListener('click', onCloseTrigger, true);
            stage.appendChild(closeBtn);

            const grid = document.createElement('div');
            grid.id = 'ytm-lrc-stage-grid';

            const leftCol = document.createElement('div');
            leftCol.id = 'ytm-lrc-stage-left';

            const volCol = document.createElement('div');
            volCol.id = 'ytm-lrc-vol-col';

            const volPct = document.createElement('div');
            volPct.id = 'ytm-lrc-vol-pct';
            volPct.textContent = '100%';
            volCol.appendChild(volPct);

            const volHit = document.createElement('div');
            volHit.id = 'ytm-lrc-vol-hit';
            volHit.title = 'Volume (Drag or Scroll)';

            const volTrack = document.createElement('div');
            volTrack.id = 'ytm-lrc-vol-track';

            const volFill = document.createElement('div');
            volFill.id = 'ytm-lrc-vol-fill';

            volTrack.appendChild(volFill);
            volHit.appendChild(volTrack);

            const updateVolFromPointer = (clientY) => {
                const rect = volTrack.getBoundingClientRect();
                if (rect.height <= 0) return;
                const ratio = 1 - ((clientY - rect.top) / rect.height);
                applyPlayerVolume(ratio);
            };

            volHit.addEventListener('pointerdown', (e) => {
                if (e.button !== 0) return;
                e.preventDefault();
                isDraggingVolume = true;
                volCol.classList.add('is-dragging');
                try { volHit.setPointerCapture(e.pointerId); } catch (_) {}
                updateVolFromPointer(e.clientY);
            });
            volHit.addEventListener('pointermove', (e) => {
                if (!isDraggingVolume) return;
                updateVolFromPointer(e.clientY);
            });
            const stopVolDrag = (e) => {
                safeReleasePointerCapture(volHit, e && e.pointerId);
                if (!isDraggingVolume) return;
                isDraggingVolume = false;
                volCol.classList.remove('is-dragging');
                triggerVolumeActivity();
            };
            volHit.addEventListener('pointerup', stopVolDrag);
            volHit.addEventListener('pointercancel', stopVolDrag);

            volCol.addEventListener('wheel', (e) => {
                e.preventDefault();
                const step = e.deltaY < 0 ? 0.05 : -0.05;
                applyPlayerVolume(getEffectiveVolume() + step);
            }, { passive: false });

            volCol.appendChild(volHit);

            const volBtn = document.createElement('button');
            volBtn.id = 'ytm-lrc-vol-btn';
            volBtn.type = 'button';
            volBtn.title = 'Mute / Unmute';
            volBtn.appendChild(createSvgIcon('0 0 24 24', 15, 'M11 5L6 9H2v6h4l5 4V5zM15.54 8.46a5 5 0 0 1 0 7.07M19.07 4.93a10 10 0 0 1 0 14.14', 'stroke'));
            volBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                const cur = getEffectiveVolume();
                if (cur > 0.01) {
                    lastNonZeroVolume = cur;
                    applyPlayerVolume(0);
                } else {
                    applyPlayerVolume(lastNonZeroVolume > 0.05 ? lastNonZeroVolume : 0.75);
                }
            });
            volCol.appendChild(volBtn);

            leftCol.appendChild(volCol);

            const artBox = document.createElement('div');
            artBox.id = 'ytm-lrc-stage-art-box';
            Object.assign(artBox.style, {
                background: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid rgba(255, 255, 255, 0.08)'
            });
            const artImg = document.createElement('img');
            artImg.id = 'ytm-lrc-stage-art';
            artImg.alt = 'Album Cover';
            artImg.style.setProperty('display', 'none', 'important');
            artBox.appendChild(artImg);
            leftCol.appendChild(artBox);

            const metaCol = document.createElement('div');
            metaCol.id = 'ytm-lrc-stage-meta-col';

            const titleEl = document.createElement('div');
            titleEl.id = 'ytm-lrc-stage-title';
            titleEl.textContent = 'No song playing';
            metaCol.appendChild(titleEl);

            const artistEl = document.createElement('div');
            artistEl.id = 'ytm-lrc-stage-artist';
            artistEl.textContent = 'D-Music Desktop Player';
            metaCol.appendChild(artistEl);

            const seekHit = document.createElement('div');
            seekHit.id = 'ytm-lrc-seek-hit';

            const seekTrack = document.createElement('div');
            seekTrack.id = 'ytm-lrc-seek-track';

            const seekFill = document.createElement('div');
            seekFill.id = 'ytm-lrc-seek-fill';

            const seekThumb = document.createElement('div');
            seekThumb.id = 'ytm-lrc-seek-thumb';

            const seekTip = document.createElement('div');
            seekTip.id = 'ytm-lrc-seek-tip';
            seekTip.textContent = '0:00';

            seekTrack.appendChild(seekFill);
            seekTrack.appendChild(seekThumb);
            seekHit.appendChild(seekTrack);
            seekHit.appendChild(seekTip);

            const computeSeekRatio = (clientX) => {
                const rect = seekTrack.getBoundingClientRect();
                if (rect.width <= 0) return 0;
                return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
            };

            const previewSeekAt = (clientX) => {
                const { video, dur } = getPlaybackTimes();
                const ratio = computeSeekRatio(clientX);
                seekTip.style.setProperty('left', (ratio * 100).toFixed(2) + '%', 'important');
                seekTip.textContent = formatDuration(ratio * dur);
                return { video, dur, ratio };
            };

            seekHit.addEventListener('pointerdown', (e) => {
                if (e.button !== 0) return;
                e.preventDefault();
                isSeekingSlider = true;
                seekHit.classList.add('is-seeking');
                try { seekHit.setPointerCapture(e.pointerId); } catch (_) {}
                const { video, dur, ratio } = previewSeekAt(e.clientX);
                if (video && dur > 0) {
                    const nextTime = ratio * dur;
                    video.currentTime = nextTime;
                    syncSeekBarUi(nextTime, dur);
                    const curTimeEl = document.getElementById('ytm-lrc-stage-cur');
                    if (curTimeEl) curTimeEl.textContent = formatDuration(nextTime);
                    syncLyricsHighlight(true);
                }
            });

            seekHit.addEventListener('pointermove', (e) => {
                const { video, dur, ratio } = previewSeekAt(e.clientX);
                if (isSeekingSlider && video && dur > 0) {
                    const nextTime = ratio * dur;
                    video.currentTime = nextTime;
                    syncSeekBarUi(nextTime, dur);
                    const curTimeEl = document.getElementById('ytm-lrc-stage-cur');
                    if (curTimeEl) curTimeEl.textContent = formatDuration(nextTime);
                    syncLyricsHighlight(true);
                }
            });

            const stopSeeking = (e) => {
                safeReleasePointerCapture(seekHit, e && e.pointerId);
                if (!isSeekingSlider) return;
                isSeekingSlider = false;
                seekHit.classList.remove('is-seeking');
            };
            seekHit.addEventListener('pointerup', stopSeeking);
            seekHit.addEventListener('pointercancel', stopSeeking);

            metaCol.appendChild(seekHit);

            const timeRow = document.createElement('div');
            timeRow.id = 'ytm-lrc-stage-times';
            const curTimeEl = document.createElement('span');
            curTimeEl.id = 'ytm-lrc-stage-cur';
            curTimeEl.textContent = '0:00';
            const totTimeEl = document.createElement('span');
            totTimeEl.id = 'ytm-lrc-stage-tot';
            totTimeEl.textContent = '0:00';
            timeRow.appendChild(curTimeEl);
            timeRow.appendChild(totTimeEl);
            metaCol.appendChild(timeRow);

            const controlsRow = document.createElement('div');
            controlsRow.id = 'ytm-lrc-stage-ctrls';

            const prevBtn = document.createElement('button');
            prevBtn.type = 'button';
            prevBtn.className = 'ytm-lrc-stage-nav';
            prevBtn.title = 'Previous';
            prevBtn.appendChild(createSvgIcon('0 0 24 24', 22, 'M6 6h2v12H6zm3.5 6l8.5 6V6z', 'fill'));
            prevBtn.addEventListener('click', () => {
                const btn = document.querySelector('ytmusic-player-bar .previous-button');
                if (btn) btn.click();
            });

            const playBtn = document.createElement('button');
            playBtn.id = 'ytm-lrc-stage-play';
            playBtn.type = 'button';
            playBtn.title = 'Play / Pause';
            playBtn.appendChild(createSvgIcon('0 0 24 24', 24, 'M6 5h4v14H6zm8 0h4v14h-4z', 'fill'));
            playBtn.addEventListener('click', () => {
                const btn = document.querySelector('ytmusic-player-bar #play-pause-button, ytmusic-player-bar .play-pause-button');
                if (btn) btn.click();
            });

            const nextBtn = document.createElement('button');
            nextBtn.type = 'button';
            nextBtn.className = 'ytm-lrc-stage-nav';
            nextBtn.title = 'Next';
            nextBtn.appendChild(createSvgIcon('0 0 24 24', 22, 'M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z', 'fill'));
            nextBtn.addEventListener('click', () => {
                const btn = document.querySelector('ytmusic-player-bar .next-button');
                if (btn) btn.click();
            });

            controlsRow.appendChild(prevBtn);
            controlsRow.appendChild(playBtn);
            controlsRow.appendChild(nextBtn);
            metaCol.appendChild(controlsRow);

            const variantSlot = document.createElement('div');
            variantSlot.id = 'ytm-lrc-variant-slot';

            const variantBtn = document.createElement('button');
            variantBtn.id = 'ytm-lrc-variant-btn';
            variantBtn.type = 'button';
            variantBtn.style.setProperty('visibility', 'hidden', 'important');
            variantBtn.style.setProperty('pointer-events', 'none', 'important');
            variantBtn.appendChild(
                createSvgIcon(
                    '0 0 24 24',
                    13,
                    'M3 12a9 9 0 0 1 15-6.7L21 8M21 3v5h-5M21 12a9 9 0 0 1-15 6.7L3 16M3 21v-5h5',
                    'stroke'
                )
            );
            variantBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                applyVariant(currentVariantIdx + 1, true);
            });
            variantSlot.appendChild(variantBtn);
            metaCol.appendChild(variantSlot);

            leftCol.appendChild(metaCol);

            const rightCol = document.createElement('div');
            rightCol.id = 'ytm-lrc-stage-right';

            const scrollBox = document.createElement('div');
            scrollBox.id = 'ytm-lrc-stage-scroll';
            scrollBox.addEventListener('wheel', () => {
                userManualScrollUntil = Date.now() + 3200;
            }, { passive: true });
            rightCol.appendChild(scrollBox);

            grid.appendChild(leftCol);
            grid.appendChild(rightCol);
            stage.appendChild(grid);
            stage.dataset.stageReady = '1';
        }

        function ensureLyricsStage() {
            ensureStageCss();
            const host = document.body || document.documentElement;
            if (!host) return null;

            let stage = document.getElementById('ytm-lrc-stage');
            if (!stage) {
                stage = document.createElement('div');
                stage.id = 'ytm-lrc-stage';
                stage.style.setProperty('display', isStageOpen ? 'flex' : 'none', 'important');
                host.appendChild(stage);
            } else if (stage.parentElement !== host || (isStageOpen && host.lastElementChild !== stage)) {
                host.appendChild(stage);
            }

            if (stage.dataset.stageReady !== '1' || !document.getElementById('ytm-lrc-stage-grid')) {
                buildStageDom(stage);
                if (currentLines.length > 0) {
                    renderLyricLines(currentLines, currentIsSynced);
                    updateVariantButtonUi();
                }
            }

            return stage;
        }

        function openLyricsStage() {
            const stage = ensureLyricsStage();
            if (!stage) return;
            isStageOpen = true;
            document.documentElement.classList.add('ytm-stage-active');
            const stageHost = document.body || document.documentElement;
            if (stageHost && stageHost.lastElementChild !== stage) {
                stageHost.appendChild(stage);
            }
            stage.style.setProperty('display', 'flex', 'important');
            syncStageZoom();
            setWindowFullscreen(true);
            updateVariantButtonUi();
            syncVolumeUi();
            syncLeftCardMetadataAndPlayback();
            syncLyricsHighlight(true);
        }

        function closeLyricsStage() {
            if (!isStageOpen) return;
            lastClosedAt = Date.now();
            isStageOpen = false;
            isSeekingSlider = false;
            isDraggingVolume = false;
            const stage = document.getElementById('ytm-lrc-stage');
            if (stage) {
                stage.style.setProperty('display', 'none', 'important');
            }
            document.documentElement.classList.remove('ytm-stage-active');
            setWindowFullscreen(false);
        }

        function toggleLyricsStage() {
            const now = Date.now();
            if (now - lastToggleTimestamp < 250) return;
            lastToggleTimestamp = now;

            if (isStageOpen) {
                closeLyricsStage();
            } else {
                openLyricsStage();
            }
        }

        window.__ytmToggleSyncedLyrics = toggleLyricsStage;

        function renderLyricLines(lines, isSynced) {
            currentLines = lines || [];
            currentIsSynced = Boolean(isSynced);
            activeLineIndex = -1;

            ensureLyricsStage();
            const scrollBox = document.getElementById('ytm-lrc-stage-scroll');
            if (!scrollBox) return;
            while (scrollBox.firstChild) scrollBox.removeChild(scrollBox.firstChild);

            if (currentLines.length === 0) {
                setStageMessage(scrollBox, 'Lyrics not found for this track.');
                return;
            }

            const frag = document.createDocumentFragment();
            currentLines.forEach((item, idx) => {
                const lineEl = document.createElement('div');
                lineEl.className = currentIsSynced ? 'ytm-lrc-stage-line' : 'ytm-lrc-stage-line is-static';
                lineEl.dataset.lineIdx = String(idx);
                lineEl.textContent = item.text;

                if (currentIsSynced && typeof item.time === 'number') {
                    lineEl.title = 'Jump to ' + formatDuration(item.time);
                    lineEl.addEventListener('click', () => {
                        const video = getPrimaryPlayerVideo();
                        if (video) {
                            video.currentTime = Math.max(0, item.time);
                            userManualScrollUntil = 0;
                            syncLyricsHighlight(true);
                        }
                    });
                }

                frag.appendChild(lineEl);
            });
            scrollBox.appendChild(frag);
        }

        function syncLeftCardMetadataAndPlayback() {
            if (!isStageOpen) return;

            const stage = document.getElementById('ytm-lrc-stage');
            if (stage) {
                if (stage.style.display !== 'flex') {
                    stage.style.setProperty('display', 'flex', 'important');
                }
                const stageHost = document.body || document.documentElement;
            if (stageHost && stageHost.lastElementChild !== stage) {
                stageHost.appendChild(stage);
            }
            }

            syncStageZoom();

            const info = getCurrentSongInfo();
            const titleEl = document.getElementById('ytm-lrc-stage-title');
            const artistEl = document.getElementById('ytm-lrc-stage-artist');
            if (titleEl && info.title && titleEl.textContent !== info.title) titleEl.textContent = info.title;
            if (artistEl && info.artist && artistEl.textContent !== info.artist) artistEl.textContent = info.artist;

            const coverUrl = getCoverUrl();
            const hasRealCover = Boolean(coverUrl && !coverUrl.startsWith('data:image/gif'));
            const coverImg = document.getElementById('ytm-lrc-stage-art');
            const bgBlur = document.getElementById('ytm-lrc-stage-bg');
            if (hasRealCover) {
                if (coverImg) {
                    coverImg.style.setProperty('display', 'block', 'important');
                    if (coverImg.dataset.src !== coverUrl) {
                        coverImg.dataset.src = coverUrl;
                        coverImg.src = coverUrl;
                    }
                }
                if (bgBlur && bgBlur.dataset.src !== coverUrl) {
                    bgBlur.dataset.src = coverUrl;
                    bgBlur.style.backgroundImage = 'url("' + coverUrl.replace(/"/g, '%22') + '")';
                }
            } else {
                if (titleEl && !info.title) titleEl.textContent = 'No song playing';
                if (artistEl && !info.artist) artistEl.textContent = 'D-Music Desktop Player';
                if (coverImg) {
                    coverImg.dataset.src = '';
                    coverImg.removeAttribute('src');
                    coverImg.style.setProperty('display', 'none', 'important');
                }
                if (bgBlur) {
                    bgBlur.dataset.src = '';
                    bgBlur.style.backgroundImage = 'none';
                }
                const scrollBoxIdle = document.getElementById('ytm-lrc-stage-scroll');
                if (scrollBoxIdle && !info.title && scrollBoxIdle.children.length === 0) {
                    setStageMessage(scrollBoxIdle, 'Play a song to view synced lyrics.');
                }
            }

            if (!isDraggingVolume) {
                syncVolumeUi();
            }

            const { video, cur, dur } = getPlaybackTimes();
            const curTimeEl = document.getElementById('ytm-lrc-stage-cur');
            const totTimeEl = document.getElementById('ytm-lrc-stage-tot');
            const playBtn = document.getElementById('ytm-lrc-stage-play');

            if (!isSeekingSlider) {
                const curText = formatDuration(cur);
                if (curTimeEl && curTimeEl.textContent !== curText) curTimeEl.textContent = curText;
                syncSeekBarUi(cur, dur);
            }
            const totText = formatDuration(dur);
            if (totTimeEl && totTimeEl.textContent !== totText) totTimeEl.textContent = totText;

            if (video && playBtn) {
                const wantPausedIcon = !video.paused && !video.ended;
                const stateKey = wantPausedIcon ? 'pause' : 'play';
                if (playBtn.dataset.iconState !== stateKey) {
                    playBtn.dataset.iconState = stateKey;
                    while (playBtn.firstChild) playBtn.removeChild(playBtn.firstChild);
                    playBtn.appendChild(
                        createSvgIcon(
                            '0 0 24 24',
                            24,
                            wantPausedIcon ? 'M6 5h4v14H6zm8 0h4v14h-4z' : 'M8 5v14l11-7z',
                            'fill'
                        )
                    );
                }
            }
        }

        function syncLyricsHighlight(forceScroll) {
            if (!isStageOpen) return;

            syncLeftCardMetadataAndPlayback();

            if (!currentIsSynced || currentLines.length === 0) return;

            const scrollBox = document.getElementById('ytm-lrc-stage-scroll');
            const { cur } = getPlaybackTimes();
            if (!scrollBox || !Number.isFinite(cur)) return;

            let nextIdx = -1;

            for (let i = 0; i < currentLines.length; i++) {
                if (cur >= currentLines[i].time) {
                    nextIdx = i;
                } else {
                    break;
                }
            }

            if (nextIdx === activeLineIndex && !forceScroll) return;
            activeLineIndex = nextIdx;

            const lineNodes = scrollBox.querySelectorAll('.ytm-lrc-stage-line');
            let activeNode = null;

            for (let i = 0; i < lineNodes.length; i++) {
                const node = lineNodes[i];
                node.classList.toggle('is-active', i === activeLineIndex);
                node.classList.toggle('is-past', activeLineIndex >= 0 && i < activeLineIndex);
                if (i === activeLineIndex) activeNode = node;
            }

            if (activeNode && (forceScroll || Date.now() > userManualScrollUntil)) {
                const targetTop = activeNode.offsetTop - scrollBox.clientHeight * 0.42 + activeNode.clientHeight * 0.5;
                scrollBox.scrollTo({
                    top: Math.max(0, targetTop),
                    behavior: 'smooth'
                });
            }
        }

        function bindVideoEvents() {
            const video = getPrimaryPlayerVideo();
            if (!video || video === boundVideoEl) return;
            boundVideoEl = video;
            ['timeupdate', 'seeking', 'seeked', 'playing'].forEach((evt) => {
                video.addEventListener(evt, () => syncLyricsHighlight(evt !== 'timeupdate'));
            });
            video.addEventListener('volumechange', () => {
                if (!isDraggingVolume) {
                    syncVolumeUi();
                    triggerVolumeActivity();
                }
            });
        }

        function bindNavbarLyricsButton() {
            const cluster = document.getElementById('ytm-custom-nav-cluster');
            if (!cluster) return;
            cluster.style.setProperty('-webkit-app-region', 'no-drag', 'important');
            cluster.style.setProperty('pointer-events', 'auto', 'important');

            const btn = document.getElementById('ytm-fullscreen-lyrics-btn') || cluster.firstElementChild;
            if (btn && btn.dataset.stageBound !== '1') {
                btn.dataset.stageBound = '1';
                btn.style.setProperty('-webkit-app-region', 'no-drag', 'important');
                btn.style.setProperty('pointer-events', 'auto', 'important');
                btn.style.setProperty('cursor', 'pointer', 'important');
                btn.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopImmediatePropagation();
                    toggleLyricsStage();
                }, true);
            }
        }

        window.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && isStageOpen) {
                e.preventDefault();
                e.stopPropagation();
                closeLyricsStage();
            } else if (e.altKey && (e.key === 'l' || e.key === 'L')) {
                e.preventDefault();
                toggleLyricsStage();
            } else if (isStageOpen) {
                if (e.key === 'ArrowUp' && !e.altKey && !e.ctrlKey && !e.metaKey) {
                    e.preventDefault();
                    applyPlayerVolume(getEffectiveVolume() + 0.05);
                } else if (e.key === 'ArrowDown' && !e.altKey && !e.ctrlKey && !e.metaKey) {
                    e.preventDefault();
                    applyPlayerVolume(getEffectiveVolume() - 0.05);
                } else if (e.key === 'AudioVolumeUp' || e.key === 'AudioVolumeDown' || e.key === 'AudioVolumeMute') {
                    triggerVolumeActivity();
                }
            }
        }, true);

        async function checkSongAndLoadLyrics() {
            ensureLyricsStage();
            bindNavbarLyricsButton();
            bindVideoEvents();

            const info = getCurrentSongInfo();
            if (!info.title || !info.ready) return;

            if (info.key !== pendingTrackKey) {
                pendingTrackKey = info.key;
                pendingSince = Date.now();
                return;
            }
            if (Date.now() - pendingSince < 300) return;

            if (info.key !== currentTrackKey && info.key !== inFlightTrackKey) {
                inFlightTrackKey = info.key;
                const myTicket = ++fetchTicket;

                currentVariants = [];
                currentVariantIdx = 0;
                currentIsSynced = false;
                updateVariantButtonUi();

                const scrollBox = document.getElementById('ytm-lrc-stage-scroll');
                setStageMessage(scrollBox, 'Loading synced lyrics...');

                try {
                    const variants = await fetchSyncedLyricsForTrack(info);
                    if (myTicket !== fetchTicket) return;
                    currentTrackKey = info.key;
                    currentVariants = variants;

                    if (variants.length > 0) {
                        const preferred = typeof savedVariantPrefs[info.key] === 'number' && savedVariantPrefs[info.key] < variants.length
                            ? savedVariantPrefs[info.key]
                            : 0;
                        applyVariant(preferred, false);
                    } else {
                        renderLyricLines([], false);
                        updateVariantButtonUi();
                    }
                } catch (_) {
                    if (myTicket === fetchTicket) {
                        renderLyricLines([], false);
                        updateVariantButtonUi();
                    }
                } finally {
                    if (inFlightTrackKey === info.key) {
                        inFlightTrackKey = '';
                    }
                }
            }
        }

        setInterval(checkSongAndLoadLyrics, 700);
        setInterval(() => {
            if (isStageOpen) {
                syncLyricsHighlight(false);
            }
        }, 120);
    } catch (err) {
        console.error('[YTM Lyrics Bridge]', err);
    }
})();
/* === YTM_PRECISION_LYRICS_END === */


/* === YTM_PLAYED_HISTORY_START === */
;(function () {
    if (window.__ytmPlayedHistoryInstalled) return;
    window.__ytmPlayedHistoryInstalled = true;

    const HISTORY_STORAGE_KEY = 'ytm_played_history_v1';
    const MAX_HISTORY_ITEMS = 250;
    let historyItems = [];
    let historyLoaded = false;
    let lastRecordedKey = '';
    let pendingTrackKey = '';
    let pendingTrackStartAt = 0;
    let searchQuery = '';
    let confirmClearPending = false;

    function isPlayedHistoryPluginEnabled() {
        if (typeof window.__ytmIsPluginEnabled === 'function') {
            return window.__ytmIsPluginEnabled('Played-History.js');
        }
        return true;
    }

    function syncPlayedHistoryPluginVisibility() {
        const enabled = isPlayedHistoryPluginEnabled();
        const btn = document.getElementById('ytm-history-btn');
        if (btn) {
            btn.style.display = enabled ? 'inline-flex' : 'none';
        }
        if (!enabled && typeof window.__ytmClosePlayedHistory === 'function') {
            window.__ytmClosePlayedHistory();
        }
    }

    function readLocalHistory() {
        try {
            const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
            const parsed = raw ? JSON.parse(raw) : [];
            return Array.isArray(parsed) ? parsed : [];
        } catch (_) {
            return [];
        }
    }

    async function initHistoryStore() {
        historyItems = readLocalHistory();
        if (window.ytmStudio && typeof window.ytmStudio.getHistory === 'function') {
            try {
                const diskList = await window.ytmStudio.getHistory();
                if (Array.isArray(diskList) && diskList.length > 0) {
                    historyItems = diskList;
                    try {
                        window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(historyItems));
                    } catch (_) {}
                } else if (historyItems.length > 0 && typeof window.ytmStudio.saveHistory === 'function') {
                    await window.ytmStudio.saveHistory(historyItems);
                }
            } catch (_) {}
        }
        historyLoaded = true;
        renderHistoryList();
    }

    async function persistHistory() {
        try {
            window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(historyItems));
        } catch (_) {}
        if (window.ytmStudio && typeof window.ytmStudio.saveHistory === 'function') {
            await window.ytmStudio.saveHistory(historyItems);
        }
    }

    function extractCurrentVideoId() {
        try {
            const mp = document.getElementById('movie_player');
            if (mp && typeof mp.getVideoData === 'function') {
                const vd = mp.getVideoData();
                if (vd && vd.video_id) return String(vd.video_id);
            }
        } catch (_) {}

        try {
            const u = new URL(window.location.href);
            const v = u.searchParams.get('v');
            if (v) return v;
        } catch (_) {}

        const linkSelectors = [
            'ytmusic-player-bar a.ytp-title-link[href*="watch?v="]',
            'ytmusic-player-bar .title a[href*="watch?v="]',
            'ytmusic-player-page a[href*="watch?v="]'
        ];
        for (const sel of linkSelectors) {
            const a = document.querySelector(sel);
            if (a && a.href) {
                try {
                    const v = new URL(a.href).searchParams.get('v');
                    if (v) return v;
                } catch (_) {}
            }
        }

        const barImg = document.querySelector('ytmusic-player-bar img');
        const src = barImg ? (barImg.currentSrc || barImg.src || '') : '';
        const m = src.match(/\/vi\/([a-zA-Z0-9_-]{11})\//);
        return m ? m[1] : '';
    }

    function getNowPlayingSnapshot() {
        let title = '';
        let artist = '';
        let thumbnail = '';

        if (navigator.mediaSession && navigator.mediaSession.metadata) {
            const md = navigator.mediaSession.metadata;
            title = (md.title || '').trim();
            artist = (md.artist || '').trim();
            if (Array.isArray(md.artwork) && md.artwork.length > 0) {
                for (let i = md.artwork.length - 1; i >= 0; i--) {
                    if (md.artwork[i] && md.artwork[i].src && !md.artwork[i].src.startsWith('data:image/gif')) {
                        thumbnail = md.artwork[i].src;
                        break;
                    }
                }
            }
        }

        if (!title) {
            const titleEl = document.querySelector('ytmusic-player-bar .title');
            if (titleEl) title = (titleEl.textContent || '').trim();
        }
        if (!artist) {
            const bylineEl = document.querySelector('ytmusic-player-bar .byline');
            if (bylineEl) {
                const rawByline = (bylineEl.textContent || '').trim();
                artist = rawByline.split('•')[0].trim();
            }
        }
        if (!thumbnail) {
            const imgEl = document.querySelector('ytmusic-player-bar .thumbnail-image-wrapper img, ytmusic-player-bar img.image, ytmusic-player-bar img');
            if (imgEl) {
                const s = imgEl.currentSrc || imgEl.src || '';
                if (s && !s.startsWith('data:image/gif')) thumbnail = s;
            }
        }

        const videoId = extractCurrentVideoId();
        return { videoId, title, artist, thumbnail };
    }

    function formatPlayedTime(ts) {
        if (!ts) return '';
        const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
        if (diffSec < 60) return 'Just now';
        const diffMin = Math.floor(diffSec / 60);
        if (diffMin < 60) return diffMin + 'm ago';
        const diffHr = Math.floor(diffMin / 60);
        if (diffHr < 24) return diffHr + 'h ago';

        const d = new Date(ts);
        const pad = (n) => String(n).padStart(2, '0');
        return pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
    }

    function recordTrackPlay(snap) {
        if (!snap || !snap.title) return;
        const identity = snap.videoId
            ? 'vid:' + snap.videoId
            : 'meta:' + snap.title.toLowerCase() + '||' + (snap.artist || '').toLowerCase();

        if (lastRecordedKey === identity) return;
        lastRecordedKey = identity;

        const existingIdx = historyItems.findIndex((item) => {
            if (snap.videoId && item.videoId) return item.videoId === snap.videoId;
            return (item.title || '').toLowerCase() === snap.title.toLowerCase() &&
                   (item.artist || '').toLowerCase() === (snap.artist || '').toLowerCase();
        });

        let playCount = 1;
        if (existingIdx !== -1) {
            const prev = historyItems[existingIdx];
            playCount = (Number(prev.playCount) || 1) + 1;
            if (!snap.thumbnail && prev.thumbnail) snap.thumbnail = prev.thumbnail;
            if (!snap.videoId && prev.videoId) snap.videoId = prev.videoId;
            historyItems.splice(existingIdx, 1);
        }

        historyItems.unshift({
            videoId: snap.videoId || '',
            title: snap.title,
            artist: snap.artist || 'Unknown Artist',
            thumbnail: snap.thumbnail || '',
            playedAt: Date.now(),
            playCount: playCount
        });

        if (historyItems.length > MAX_HISTORY_ITEMS) {
            historyItems.length = MAX_HISTORY_ITEMS;
        }

        persistHistory();
        renderHistoryList();
    }

    function playHistoryItem(item) {
        if (!item) return;
        if (item.videoId) {
            const targetUrl = 'https://music.youtube.com/watch?v=' + encodeURIComponent(item.videoId);
            try {
                document.dispatchEvent(new CustomEvent('yt-navigate', {
                    bubbles: true,
                    detail: {
                        endpoint: {
                            watchEndpoint: {
                                videoId: item.videoId
                            }
                        }
                    }
                }));
            } catch (_) {}

            setTimeout(() => {
                const curVid = extractCurrentVideoId();
                if (curVid !== item.videoId) {
                    window.location.href = targetUrl;
                }
            }, 420);
            return;
        }

        const q = encodeURIComponent((item.title + ' ' + (item.artist || '')).trim());
        window.location.href = 'https://music.youtube.com/search?q=' + q;
    }

    function ensureHistoryDrawer() {
        let drawer = document.getElementById('ytm-history-drawer');
        if (drawer) return drawer;

        if (!document.getElementById('ytm-history-drawer-css')) {
            const st = document.createElement('style');
            st.id = 'ytm-history-drawer-css';
            st.appendChild(document.createTextNode([
                '#ytm-history-drawer::-webkit-scrollbar,',
                '#ytm-history-list::-webkit-scrollbar { width: 5px; }',
                '#ytm-history-drawer::-webkit-scrollbar-track,',
                '#ytm-history-list::-webkit-scrollbar-track { background: transparent; }',
                '#ytm-history-drawer::-webkit-scrollbar-thumb,',
                '#ytm-history-list::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.16); border-radius: 99px; }',
                '.ytm-hist-row {',
                '    display: flex;',
                '    align-items: center;',
                '    gap: 10px;',
                '    padding: 8px 10px;',
                '    border-radius: 10px;',
                '    background: rgba(255, 255, 255, 0.03);',
                '    border: 1px solid rgba(255, 255, 255, 0.05);',
                '    cursor: pointer;',
                '    transition: background 0.16s ease, border-color 0.16s ease, transform 0.12s ease;',
                '}',
                '.ytm-hist-row:hover {',
                '    background: rgba(255, 255, 255, 0.08);',
                '    border-color: rgba(255, 42, 109, 0.35);',
                '}',
                '.ytm-hist-row:active {',
                '    transform: scale(0.99);',
                '}'
            ].join('\n')));
            (document.head || document.documentElement).appendChild(st);
        }

        drawer = document.createElement('div');
        drawer.id = 'ytm-history-drawer';
        Object.assign(drawer.style, {
            position: 'fixed',
            top: '56px',
            right: '-380px',
            width: '356px',
            height: 'calc(100vh - 136px)',
            background: 'rgba(18, 19, 24, 0.96)',
            backdropFilter: 'blur(18px)',
            borderLeft: '1px solid rgba(255, 255, 255, 0.1)',
            borderTop: '1px solid rgba(255, 255, 255, 0.08)',
            borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
            borderTopLeftRadius: '14px',
            borderBottomLeftRadius: '14px',
            color: '#f4f4f5',
            zIndex: '99998',
            display: 'flex',
            flexDirection: 'column',
            fontFamily: '"Segoe UI", sans-serif',
            transition: 'right 0.24s cubic-bezier(0.22, 1, 0.36, 1)',
            boxShadow: '-14px 0 40px rgba(0, 0, 0, 0.72)',
            boxSizing: 'border-box',
            overflow: 'hidden'
        });

        // Header
        const header = document.createElement('div');
        Object.assign(header.style, {
            padding: '14px 16px 12px 16px',
            borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
            flexShrink: '0'
        });

        const topBar = document.createElement('div');
        Object.assign(topBar.style, {
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px'
        });

        const titleWrap = document.createElement('div');
        Object.assign(titleWrap.style, {
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
        });

        const heading = document.createElement('span');
        heading.textContent = 'Played History';
        Object.assign(heading.style, {
            fontSize: '15px',
            fontWeight: '700',
            color: '#ffffff'
        });

        const countBadge = document.createElement('span');
        countBadge.id = 'ytm-history-count-badge';
        countBadge.textContent = '0';
        Object.assign(countBadge.style, {
            fontSize: '11px',
            fontWeight: '700',
            padding: '2px 7px',
            borderRadius: '99px',
            background: 'rgba(255, 42, 109, 0.16)',
            color: '#ff2a6d',
            border: '1px solid rgba(255, 42, 109, 0.32)'
        });

        titleWrap.appendChild(heading);
        titleWrap.appendChild(countBadge);

        const actionsWrap = document.createElement('div');
        Object.assign(actionsWrap.style, {
            display: 'flex',
            alignItems: 'center',
            gap: '6px'
        });

        const clearBtn = document.createElement('button');
        clearBtn.id = 'ytm-history-clear-btn';
        clearBtn.type = 'button';
        clearBtn.textContent = 'Clear';
        Object.assign(clearBtn.style, {
            padding: '4px 9px',
            borderRadius: '7px',
            border: '1px solid rgba(255, 255, 255, 0.12)',
            background: 'rgba(255, 255, 255, 0.05)',
            color: '#a1a1aa',
            fontSize: '11.5px',
            fontWeight: '600',
            cursor: 'pointer'
        });
        clearBtn.onclick = () => {
            if (!historyItems.length) return;
            if (!confirmClearPending) {
                confirmClearPending = true;
                clearBtn.textContent = 'Confirm?';
                clearBtn.style.background = 'rgba(255, 42, 109, 0.22)';
                clearBtn.style.borderColor = 'rgba(255, 42, 109, 0.45)';
                clearBtn.style.color = '#ff2a6d';
                setTimeout(() => {
                    confirmClearPending = false;
                    clearBtn.textContent = 'Clear';
                    clearBtn.style.background = 'rgba(255, 255, 255, 0.05)';
                    clearBtn.style.borderColor = 'rgba(255, 255, 255, 0.12)';
                    clearBtn.style.color = '#a1a1aa';
                }, 3000);
                return;
            }
            confirmClearPending = false;
            clearBtn.textContent = 'Clear';
            clearBtn.style.background = 'rgba(255, 255, 255, 0.05)';
            clearBtn.style.borderColor = 'rgba(255, 255, 255, 0.12)';
            clearBtn.style.color = '#a1a1aa';
            historyItems = [];
            lastRecordedKey = '';
            persistHistory();
            renderHistoryList();
        };

        const closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.textContent = '✕';
        Object.assign(closeBtn.style, {
            width: '26px',
            height: '26px',
            borderRadius: '50%',
            border: 'none',
            background: 'rgba(255, 255, 255, 0.07)',
            color: '#d4d4d8',
            fontSize: '12px',
            cursor: 'pointer',
            display: 'grid',
            placeItems: 'center'
        });
        closeBtn.onclick = () => window.__ytmClosePlayedHistory();

        actionsWrap.appendChild(clearBtn);
        actionsWrap.appendChild(closeBtn);
        topBar.appendChild(titleWrap);
        topBar.appendChild(actionsWrap);

        // Search Input
        const searchInput = document.createElement('input');
        searchInput.id = 'ytm-history-search';
        searchInput.type = 'text';
        searchInput.placeholder = 'Search played songs or artists...';
        Object.assign(searchInput.style, {
            width: '100%',
            padding: '7px 11px',
            borderRadius: '8px',
            border: '1px solid rgba(255, 255, 255, 0.12)',
            background: 'rgba(255, 255, 255, 0.06)',
            color: '#f4f4f5',
            fontSize: '12.5px',
            outline: 'none',
            boxSizing: 'border-box'
        });
        searchInput.oninput = () => {
            searchQuery = (searchInput.value || '').trim().toLowerCase();
            renderHistoryList();
        };

        header.appendChild(topBar);
        header.appendChild(searchInput);

        // Scrollable list container
        const listBox = document.createElement('div');
        listBox.id = 'ytm-history-list';
        Object.assign(listBox.style, {
            flex: '1',
            overflowY: 'auto',
            padding: '10px 12px',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px'
        });

        drawer.appendChild(header);
        drawer.appendChild(listBox);
        document.body.appendChild(drawer);
        return drawer;
    }

    function renderHistoryList() {
        const drawer = document.getElementById('ytm-history-drawer');
        if (!drawer) return;

        const badge = document.getElementById('ytm-history-count-badge');
        if (badge) badge.textContent = String(historyItems.length);

        const listBox = document.getElementById('ytm-history-list');
        if (!listBox) return;

        const filtered = searchQuery
            ? historyItems.filter((it) =>
                  (it.title || '').toLowerCase().includes(searchQuery) ||
                  (it.artist || '').toLowerCase().includes(searchQuery)
              )
            : historyItems;

        while (listBox.firstChild) listBox.removeChild(listBox.firstChild);

        if (!filtered.length) {
            const empty = document.createElement('div');
            Object.assign(empty.style, {
                padding: '36px 16px',
                textAlign: 'center',
                color: '#71717a',
                fontSize: '12.5px',
                lineHeight: '1.5'
            });
            empty.textContent = historyItems.length
                ? 'No songs match your search.'
                : 'No played songs yet. Play any track to start recording history.';
            listBox.appendChild(empty);
            return;
        }

        const activeVid = extractCurrentVideoId();
        const activeSnap = getNowPlayingSnapshot();

        filtered.forEach((item) => {
            const isCurrent = Boolean(
                (activeVid && item.videoId && activeVid === item.videoId) ||
                (!activeVid && activeSnap.title &&
                 item.title.toLowerCase() === activeSnap.title.toLowerCase() &&
                 (item.artist || '').toLowerCase() === (activeSnap.artist || '').toLowerCase())
            );

            const row = document.createElement('div');
            row.className = 'ytm-hist-row';
            if (isCurrent) {
                row.style.borderColor = 'rgba(255, 42, 109, 0.45)';
                row.style.background = 'rgba(255, 42, 109, 0.08)';
            }

            const thumbWrap = document.createElement('div');
            Object.assign(thumbWrap.style, {
                width: '42px',
                height: '42px',
                borderRadius: '8px',
                background: '#1e2028',
                overflow: 'hidden',
                flexShrink: '0',
                display: 'grid',
                placeItems: 'center',
                position: 'relative'
            });

            if (item.thumbnail) {
                const img = document.createElement('img');
                img.src = item.thumbnail;
                img.alt = '';
                Object.assign(img.style, {
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    display: 'block'
                });
                img.onerror = () => { img.style.display = 'none'; };
                thumbWrap.appendChild(img);
            } else {
                const note = document.createElement('span');
                note.textContent = '♪';
                note.style.color = '#71717a';
                note.style.fontSize = '16px';
                thumbWrap.appendChild(note);
            }

            const metaCol = document.createElement('div');
            Object.assign(metaCol.style, {
                flex: '1',
                minWidth: '0',
                display: 'flex',
                flexDirection: 'column',
                gap: '3px'
            });

            const titleRow = document.createElement('div');
            titleRow.textContent = item.title;
            titleRow.title = item.title;
            Object.assign(titleRow.style, {
                fontSize: '12.5px',
                fontWeight: '600',
                color: isCurrent ? '#ff2a6d' : '#f4f4f5',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis'
            });

            const subRow = document.createElement('div');
            Object.assign(subRow.style, {
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '6px',
                fontSize: '11px',
                color: '#a1a1aa'
            });

            const artistSpan = document.createElement('span');
            artistSpan.textContent = item.artist || 'Unknown Artist';
            Object.assign(artistSpan.style, {
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                flex: '1',
                minWidth: '0'
            });

            const timeSpan = document.createElement('span');
            const countTag = (item.playCount && item.playCount > 1) ? ' · ' + item.playCount + 'x' : '';
            timeSpan.textContent = formatPlayedTime(item.playedAt) + countTag;
            Object.assign(timeSpan.style, {
                flexShrink: '0',
                color: '#71717a',
                fontSize: '10.5px'
            });

            subRow.appendChild(artistSpan);
            subRow.appendChild(timeSpan);
            metaCol.appendChild(titleRow);
            metaCol.appendChild(subRow);

            row.appendChild(thumbWrap);
            row.appendChild(metaCol);

            row.onclick = () => playHistoryItem(item);
            listBox.appendChild(row);
        });
    }

    window.__ytmClosePlayedHistory = function () {
        const drawer = document.getElementById('ytm-history-drawer');
        if (drawer) drawer.style.right = '-380px';
        const btn = document.getElementById('ytm-history-btn');
        if (btn) {
            btn.style.background = 'transparent';
            btn.style.color = 'rgba(255, 255, 255, 0.85)';
        }
    };

    window.__ytmTogglePlayedHistory = function () {
        if (!isPlayedHistoryPluginEnabled()) return;
        const drawer = ensureHistoryDrawer();
        const opening = drawer.style.right !== '0px';
        if (opening) {
            const studioDrawer = document.getElementById('ytm-studio-drawer');
            if (studioDrawer) studioDrawer.style.right = '-360px';
            drawer.style.zIndex = '999998';
            drawer.style.right = '0px';
            try { renderHistoryList(); } catch (_) {}
            const btn = document.getElementById('ytm-history-btn');
            if (btn) {
                btn.style.background = 'rgba(255, 42, 109, 0.2)';
                btn.style.color = '#ff2a6d';
            }
        } else {
            window.__ytmClosePlayedHistory();
        }
    };

    document.addEventListener('keydown', (e) => {
        if (e.altKey && (e.key === 'h' || e.key === 'H')) {
            if (!isPlayedHistoryPluginEnabled()) return;
            e.preventDefault();
            window.__ytmTogglePlayedHistory();
        } else if (e.key === 'Escape') {
            const hd = document.getElementById('ytm-history-drawer');
            if (hd && hd.style.right === '0px') {
                window.__ytmClosePlayedHistory();
            }
        }
    });

    // Pantau pemutaran lagu aktif (tetap berjalan walau aplikasi diminimize ke tray)
    setInterval(() => {
        syncPlayedHistoryPluginVisibility();
        if (!isPlayedHistoryPluginEnabled()) return;
        if (!historyLoaded) return;
        const video = document.querySelector('video');
        if (!video || video.paused || video.ended) {
            pendingTrackKey = '';
            pendingTrackStartAt = 0;
            return;
        }

        // Jangan catat saat iklan diputar
        if (document.querySelector('.ad-showing')) return;

        const snap = getNowPlayingSnapshot();
        if (!snap.title) return;

        const candidateKey = snap.videoId
            ? 'vid:' + snap.videoId
            : 'meta:' + snap.title.toLowerCase() + '||' + (snap.artist || '').toLowerCase();

        if (candidateKey === lastRecordedKey) return;

        if (pendingTrackKey !== candidateKey) {
            pendingTrackKey = candidateKey;
            pendingTrackStartAt = Date.now();
            return;
        }

        if (Date.now() - pendingTrackStartAt >= 2500) {
            recordTrackPlay(snap);
        }
    }, 900);

    initHistoryStore();
})();
/* === YTM_PLAYED_HISTORY_END === */


// =========================================================
// Built-in Plugin Controller: Discord Rich Presence
// =========================================================
(function initDiscordRpcController() {
    if (window.__dmusicDiscordRpc) return;

    const STORAGE_ENABLED_KEY = 'dmusic.plugin.discordRpc.enabled';
    const STORAGE_CLIENT_ID_KEY = 'dmusic.plugin.discordRpc.clientId';
    const DEFAULT_CLIENT_ID = '1582225507557048322';

    let rpcEnabled = localStorage.getItem(STORAGE_ENABLED_KEY) !== '0';
    const discordClientId = DEFAULT_CLIENT_ID;
    let lastSentSig = '';
    let lastHeartbeatAt = 0;
    let statusText = rpcEnabled ? 'Status: Ready (play a song)' : 'Status: Disabled';
    let statusColor = '#9ca3af';

    function getInvoke() {
        if (window.__TAURI_INTERNALS__ && typeof window.__TAURI_INTERNALS__.invoke === 'function') {
            return window.__TAURI_INTERNALS__.invoke.bind(window.__TAURI_INTERNALS__);
        }
        const core = window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__);
        return core && typeof core.invoke === 'function' ? core.invoke.bind(core) : null;
    }

    function setStatus(text, color) {
        statusText = text;
        statusColor = color;
        const el = document.getElementById('dmusic-discord-rpc-status');
        if (el) {
            el.textContent = text;
            el.style.color = color;
        }
    }

    function extractNowPlaying() {
        const bar = document.querySelector('ytmusic-player-bar');
        const titleEl = bar && bar.querySelector('.title.ytmusic-player-bar');
        const bylineEl = bar && bar.querySelector('.byline.ytmusic-player-bar');
        const imgEl = bar && bar.querySelector('img.image');
        const video = document.querySelector('video');
        const ms = navigator.mediaSession && navigator.mediaSession.metadata;

        const title = ((titleEl && titleEl.textContent) || (ms && ms.title) || '').trim();
        let artist = (ms && ms.artist ? ms.artist : '').trim();
        let album = (ms && ms.album ? ms.album : '').trim();

        if (!artist && bylineEl) {
            const parts = bylineEl.textContent.split('•').map(function (s) { return s.trim(); }).filter(Boolean);
            if (parts[0]) artist = parts[0];
            if (parts[1] && !/^\d{4}$/.test(parts[1])) album = parts[1];
        }

        let coverUrl = '';
        if (ms && Array.isArray(ms.artwork) && ms.artwork.length > 0) {
            coverUrl = ms.artwork[ms.artwork.length - 1].src || '';
        }
        if (!coverUrl && imgEl && imgEl.src) {
            coverUrl = imgEl.src;
        }
        if (coverUrl.includes('googleusercontent.com')) {
            coverUrl = coverUrl.replace(/=w\d+-h\d+[^&?]*/i, '=w544-h544-l90-rj');
        }

        const isPlaying = Boolean(video && !video.paused && !video.ended && video.readyState >= 2 && title.length > 0);
        let startMs = 0;
        let endMs = 0;
        if (isPlaying && video && Number.isFinite(video.duration) && video.duration > 0) {
            const posMs = Math.max(0, Math.floor((video.currentTime || 0) * 1000));
            const durMs = Math.floor(video.duration * 1000);
            startMs = Date.now() - posMs;
            endMs = startMs + durMs;
        }

        return { title: title, artist: artist, album: album, coverUrl: coverUrl, isPlaying: isPlaying, startMs: startMs, endMs: endMs };
    }

    function clearDiscordPresence() {
        const invoke = getInvoke();
        if (!invoke || !discordClientId) return;
        lastSentSig = 'CLEARED';
        invoke('ytm_discord_rpc_clear', { clientId: discordClientId })
            .then(function () {
                if (rpcEnabled) setStatus('Status: Connected (Idle / Paused)', '#9ca3af');
                else setStatus('Status: Disabled', '#9ca3af');
            })
            .catch(function (err) {
                setStatus('Status: ' + String(err), '#fbbf24');
            });
    }

    function tickDiscordPresence(force) {
        const invoke = getInvoke();
        if (!invoke) {
            setStatus('Status: Tauri IPC unavailable', '#f87171');
            return;
        }

        if (!rpcEnabled || !discordClientId) {
            if (lastSentSig !== 'CLEARED') clearDiscordPresence();
            return;
        }

        const track = extractNowPlaying();
        if (!track.isPlaying || !track.title) {
            if (lastSentSig !== 'CLEARED') clearDiscordPresence();
            return;
        }

        const now = Date.now();
        const quantizedStart = Math.floor(track.startMs / 3000);
        const sig = discordClientId + '|' + track.title + '|' + track.artist + '|' + quantizedStart;

        if (!force && sig === lastSentSig && now - lastHeartbeatAt < 15000) {
            return;
        }

        lastSentSig = sig;
        lastHeartbeatAt = now;

        invoke('ytm_discord_rpc_update', {
            payload: {
                clientId: discordClientId,
                title: track.title,
                artist: track.artist,
                album: track.album,
                coverUrl: track.coverUrl,
                isPlaying: true,
                startMs: track.startMs,
                endMs: track.endMs
            }
        })
            .then(function () {
                setStatus('Status: Connected • ' + track.title, '#4ade80');
            })
            .catch(function (err) {
                setStatus('Status: ' + String(err), '#fbbf24');
            });
    }

    function bindVideoListeners() {
        const video = document.querySelector('video');
        if (!video || video.__dmusicRpcBound) return;
        video.__dmusicRpcBound = true;
        ['play', 'pause', 'seeked', 'loadedmetadata'].forEach(function (evt) {
            video.addEventListener(evt, function () { tickDiscordPresence(true); });
        });
    }

    window.__dmusicDiscordRpc = {
        isEnabled: function () { return rpcEnabled; },
        setEnabled: function (val) {
            rpcEnabled = Boolean(val);
            localStorage.setItem(STORAGE_ENABLED_KEY, rpcEnabled ? '1' : '0');
            if (rpcEnabled) tickDiscordPresence(true);
            else clearDiscordPresence();
        },
        getClientId: function () { return discordClientId; },
        setClientId: function (val) {
            discordClientId = (val || '').trim() || DEFAULT_CLIENT_ID;
            localStorage.setItem(STORAGE_CLIENT_ID_KEY, discordClientId);
            if (rpcEnabled) tickDiscordPresence(true);
        },
        getStatusText: function () { return statusText; },
        refreshStatus: function () { setStatus(statusText, statusColor); }
    };

    setInterval(function () {
        bindVideoListeners();
        tickDiscordPresence(false);
    }, 2000);
})();

