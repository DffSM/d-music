/* === DMUSIC_PREBOOT_SKIN_START === */
;(function prebootSkinBoot() {
  try {
    if (window.top !== window.self) return;
    const host = (window.location && window.location.hostname) || "";
    if (!/(^|\.)music\.youtube\.com$/i.test(host)) return;
    if (window.__dmusicPrebootInstalled) return;
    window.__dmusicPrebootInstalled = true;

    const CFG_CACHE_KEY = "ytm_studio_config_cache_v1";
    const PALETTE_KEY = "dmusic-preboot-palette-v1";
    const STARTED_AT = Date.now();
    const HARD_FAILSAFE_MS = 15000;
    const DCL_GRACE_MS = 4500;

    const state = (window.__dmusicPrebootState = {
      startedAt: STARTED_AT,
      mountedAt: 0,
      dclAt: 0,
      revealedAt: 0,
      mountMethod: "",
      reason: "",
      isLight: false,
    });

    function readJsonLS(k) {
      try {
        const raw = window.localStorage.getItem(k);
        return raw ? JSON.parse(raw) : null;
      } catch (_) {
        return null;
      }
    }

    function isOpaque(c) {
      if (!c) return false;
      const s = String(c).trim().toLowerCase();
      if (
        !s ||
        s === "transparent" ||
        s === "initial" ||
        s === "inherit" ||
        s === "rgba(0, 0, 0, 0)"
      ) {
        return false;
      }
      const m = s.match(
        /^rgba\(\s*[\d.]+\s*,\s*[\d.]+\s*,\s*[\d.]+\s*,\s*([\d.]+)\s*\)$/,
      );
      return !(m && parseFloat(m[1]) < 0.65);
    }

    function detectIsLight() {
      const cached = readJsonLS(CFG_CACHE_KEY);
      const initCfg =
        window.__DMUSIC_INITIAL_CFG__ &&
        typeof window.__DMUSIC_INITIAL_CFG__ === "object"
          ? window.__DMUSIC_INITIAL_CFG__
          : null;
      const src = cached || initCfg || {};
      const t = String(
        (src.layout && src.layout.theme) || src.theme || "",
      ).toLowerCase();
      return t === "light";
    }

    const isLight = detectIsLight();
    state.isLight = isLight;

    const fallback = isLight
      ? {
          bg: "#f4f5f8",
          bar: "#ffffff",
          rail: "#ffffff",
          border: "rgba(0, 0, 0, 0.09)",
          accent: "#e11d48",
        }
      : {
          bg: "#0b0910",
          bar: "#090a0f",
          rail: "#12101a",
          border: "rgba(255, 42, 109, 0.22)",
          accent: "#ff2a6d",
        };

    const savedPal = readJsonLS(PALETTE_KEY);
    const pal =
      savedPal && savedPal.isLight === isLight
        ? {
            bg: isOpaque(savedPal.bg) ? savedPal.bg : fallback.bg,
            bar: isOpaque(savedPal.bar) ? savedPal.bar : fallback.bar,
            rail: isOpaque(savedPal.rail) ? savedPal.rail : fallback.rail,
            border: isOpaque(savedPal.border)
              ? savedPal.border
              : fallback.border,
            accent: isOpaque(savedPal.accent)
              ? savedPal.accent
              : fallback.accent,
          }
        : fallback;

    function isDmusicUiMounted() {
      const layoutEl = document.getElementById("ytm-studio-layout-css");
      const titleEl = document.getElementById("ytm-custom-titlebar");
      const sbEl = document.getElementById("dmusic-left-sidebar-css");
      const layoutOk = Boolean(
        layoutEl &&
        layoutEl.textContent &&
        layoutEl.textContent.trim().length > 50,
      );
      const sbOk = Boolean(
        (sbEl && sbEl.textContent && sbEl.textContent.trim().length > 50) ||
        window.__dmusicHideSidebar === true,
      );
      return layoutOk && Boolean(titleEl) && sbOk;
    }

    function savePaletteSnapshot() {
      try {
        if (!isDmusicUiMounted()) return;
        const root = document.documentElement;
        if (!root) return;
        const cs = getComputedStyle(root);
        const titleEl = document.getElementById("ytm-custom-titlebar");
        const bg = cs.getPropertyValue("--dm-bg").trim();
        const rail = cs.getPropertyValue("--dm-surface").trim();
        const accent = cs.getPropertyValue("--dm-accent").trim();
        const border =
          cs.getPropertyValue("--dm-border-subtle").trim() ||
          cs.getPropertyValue("--dm-border").trim();
        const bar = titleEl ? getComputedStyle(titleEl).backgroundColor : "";
        window.localStorage.setItem(
          PALETTE_KEY,
          JSON.stringify({
            isLight: detectIsLight(),
            bg: isOpaque(bg) ? bg : "",
            bar: isOpaque(bar) ? bar : "",
            rail: isOpaque(rail) ? rail : "",
            border: border || "",
            accent: isOpaque(accent) ? accent : "",
          }),
        );
      } catch (_) {}
    }

    function buildCss() {
      return [
        "html.dmusic-preboot, html.dmusic-preboot body {",
        "  background: var(--dm-pre-bg) !important;",
        "  color-scheme: " + (isLight ? "light" : "dark") + " !important;",
        "}",
        "html.dmusic-preboot body > ytmusic-app {",
        "  opacity: 0 !important;",
        "  pointer-events: none !important;",
        "}",
        "html.dmusic-preboot-fade body > ytmusic-app {",
        "  transition: opacity 0.16s ease-out !important;",
        "}",
        "html.dmusic-preboot #guide,",
        "html.dmusic-preboot #guide-wrapper,",
        "html.dmusic-preboot ytmusic-guide-renderer,",
        "html.dmusic-preboot #mini-guide,",
        "html.dmusic-preboot tp-yt-app-drawer#guide,",
        "html.dmusic-preboot #guide-spacer,",
        "html.dmusic-preboot #mini-guide-background,",
        "html.dmusic-preboot ytmusic-nav-bar {",
        "  visibility: hidden !important;",
        "  opacity: 0 !important;",
        "}",
        "html.dmusic-preboot::before {",
        '  content: "";',
        "  position: fixed;",
        "  top: 0;",
        "  left: 0;",
        "  right: 0;",
        "  height: 32px;",
        "  background-color: var(--dm-pre-bar);",
        "  background-image: linear-gradient(90deg, transparent 0%, var(--dm-pre-accent) 50%, transparent 100%);",
        "  background-size: 40% 2px;",
        "  background-repeat: no-repeat;",
        "  background-position: -40% 100%;",
        "  border-bottom: 1px solid rgba(128, 128, 128, 0.16);",
        "  z-index: 999990;",
        "  pointer-events: none;",
        "  animation: dmPrebootProgress 1.15s ease-in-out infinite;",
        "}",
        "html.dmusic-preboot::after {",
        '  content: "";',
        "  position: fixed;",
        "  left: 10px;",
        "  top: 42px;",
        "  bottom: 12px;",
        "  width: 68px;",
        "  border-radius: 20px;",
        "  background: var(--dm-pre-rail);",
        "  border: 1px solid var(--dm-pre-border);",
        "  z-index: 999980;",
        "  pointer-events: none;",
        "}",
        "@keyframes dmPrebootProgress {",
        "  0% { background-position: -40% 100%; }",
        "  100% { background-position: 140% 100%; }",
        "}",
      ].join("\n");
    }

    let mounted = false;
    let revealed = false;
    let pollTimer = 0;
    let hardFailTimer = 0;
    let readyAt = 0;
    let obs = null;

    function stopMountObserver() {
      if (obs) {
        try {
          obs.disconnect();
        } catch (_) {}
        obs = null;
      }
    }

    function markDcl() {
      if (!state.dclAt) state.dclAt = Date.now();
    }

    function applyPrebootToRoot(root) {
      root.style.setProperty("--dm-pre-bg", pal.bg);
      root.style.setProperty("--dm-pre-bar", pal.bar);
      root.style.setProperty("--dm-pre-rail", pal.rail);
      root.style.setProperty("--dm-pre-border", pal.border);
      root.style.setProperty("--dm-pre-accent", pal.accent);
      if (!root.classList.contains("dmusic-preboot")) {
        root.classList.add("dmusic-preboot");
      }
      if (!document.getElementById("dmusic-preboot-css")) {
        const st = document.createElement("style");
        st.id = "dmusic-preboot-css";
        st.textContent = buildCss();
        (document.head || root).appendChild(st);
      }
    }

    function reveal(reason) {
      if (revealed) return;
      revealed = true;
      state.revealedAt = Date.now();
      state.reason = reason || "ready";
      stopMountObserver();
      clearInterval(pollTimer);
      clearTimeout(hardFailTimer);
      const root = document.documentElement;
      if (root) {
        root.classList.add("dmusic-preboot-fade");
        root.classList.remove("dmusic-preboot");
      }
      setTimeout(() => {
        if (root) root.classList.remove("dmusic-preboot-fade");
        const st = document.getElementById("dmusic-preboot-css");
        if (st && st.isConnected) st.remove();
        savePaletteSnapshot();
      }, 260);
    }

    function checkReady() {
      if (revealed) return;
      const now = Date.now();
      const root = document.documentElement;
      if (root) {
        applyPrebootToRoot(root);
      }
      if (!state.dclAt && document.readyState !== "loading") {
        markDcl();
      }

      if (now - STARTED_AT >= HARD_FAILSAFE_MS) {
        reveal("hard-failsafe");
        return;
      }

      if (isDmusicUiMounted()) {
        if (!readyAt) readyAt = now;
        const settled = now - readyAt;

        const themeEl = document.getElementById("ytm-dynamic-theme-css");
        const themeOk = Boolean(
          themeEl &&
          themeEl.textContent &&
          themeEl.textContent.trim().length > 20,
        );
        if (!themeOk && settled < 220) return;

        const isHome =
          (window.location.pathname || "/") === "/" &&
          !/[?&]list=/.test(window.location.search || "");
        const hasShelf = Boolean(
          document.querySelector("ytmusic-carousel-shelf-renderer"),
        );
        const flushOk = Boolean(
          document.querySelector(
            'ytmusic-carousel-shelf-renderer[data-dm-flush-v2="1"]',
          ),
        );
        if (isHome && hasShelf && !flushOk && settled < 350) return;
        if (settled < 60) return;

        reveal("ready");
        return;
      }

      if (state.dclAt && now - state.dclAt >= DCL_GRACE_MS) {
        reveal("dcl-failsafe");
      }
    }

    function tryMount(method) {
      if (mounted) return true;
      const root = document.documentElement;
      if (!root) return false;
      mounted = true;
      state.mountedAt = Date.now();
      state.mountMethod = method || "sync";
      stopMountObserver();
      applyPrebootToRoot(root);
      pollTimer = setInterval(checkReady, 60);
      hardFailTimer = setTimeout(
        () => reveal("hard-failsafe"),
        HARD_FAILSAFE_MS,
      );
      checkReady();
      return true;
    }

    document.addEventListener(
      "DOMContentLoaded",
      () => {
        markDcl();
        tryMount("dcl");
        checkReady();
      },
      { once: true },
    );

    if (!tryMount("sync")) {
      if (typeof MutationObserver !== "undefined") {
        try {
          obs = new MutationObserver(() => {
            tryMount("observer");
          });
          obs.observe(document, { childList: true });
          setTimeout(stopMountObserver, 5000);
        } catch (_) {}
      }
      let tries = 0;
      const retryMount = () => {
        if (mounted || tryMount("retry")) return;
        if (++tries < 250) setTimeout(retryMount, 16);
      };
      setTimeout(retryMount, 4);
    }

    setInterval(() => {
      if (!document.hidden && revealed) savePaletteSnapshot();
    }, 4000);
  } catch (_) {
    try {
      if (document.documentElement)
        document.documentElement.classList.remove("dmusic-preboot");
      const st = document.getElementById("dmusic-preboot-css");
      if (st) st.remove();
    } catch (_) {}
  }
})();
/* === DMUSIC_PREBOOT_SKIN_END === */

/* === YTM_THEMED_RELOAD_MODAL_START === */
(function () {
  if (window.__ytmThemedReloadInstalled) return;
  window.__ytmThemedReloadInstalled = true;

  // Hilangkan dialog putih bawaan Chromium ("Leave site?" / "Reload site?") di seluruh navigasi & akun
  try {
    const origPreventDefault = Event.prototype.preventDefault;
    Event.prototype.preventDefault = function () {
      if (this && this.type === "beforeunload") {
        return;
      }
      return origPreventDefault.apply(this, arguments);
    };
  } catch (_) {}

  try {
    if (typeof BeforeUnloadEvent !== "undefined") {
      Object.defineProperty(BeforeUnloadEvent.prototype, "returnValue", {
        configurable: true,
        get: function () {
          return "";
        },
        set: function () {},
      });
    }
  } catch (_) {}

  window.addEventListener(
    "beforeunload",
    function (e) {
      try {
        e.stopImmediatePropagation();
      } catch (_) {}
    },
    true,
  );

  window.__ytmExecuteCleanReload = function () {
    try {
      window.onbeforeunload = null;
    } catch (_) {}
    window.location.reload();
  };

  function showYtmDarkDialog(opts) {
    const existing = document.getElementById("ytm-reload-modal-overlay");
    if (existing) existing.remove();

    const overlay = document.createElement("div");
    overlay.id = "ytm-reload-modal-overlay";
    Object.assign(overlay.style, {
      position: "fixed",
      inset: "0",
      zIndex: "2147483646",
      background: "rgba(7, 8, 12, 0.74)",
      backdropFilter: "blur(8px)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontFamily: '"Segoe UI", sans-serif',
      opacity: "0",
      transition: "opacity 0.18s ease",
    });

    const card = document.createElement("div");
    Object.assign(card.style, {
      width: "348px",
      maxWidth: "calc(100vw - 32px)",
      background: "#121318",
      border: "1px solid rgba(255, 255, 255, 0.12)",
      borderRadius: "14px",
      padding: "20px",
      color: "#f4f4f5",
      boxShadow: "0 24px 60px rgba(0, 0, 0, 0.78)",
      transform: "scale(0.95)",
      transition: "transform 0.18s cubic-bezier(0.22, 1, 0.36, 1)",
    });

    const headerRow = document.createElement("div");
    Object.assign(headerRow.style, {
      display: "flex",
      alignItems: "center",
      gap: "10px",
      marginBottom: "10px",
    });

    const badge = document.createElement("div");
    Object.assign(badge.style, {
      width: "32px",
      height: "32px",
      borderRadius: "9px",
      background: "rgba(255, 42, 109, 0.14)",
      border: "1px solid rgba(255, 42, 109, 0.35)",
      color: "#ff2a6d",
      display: "grid",
      placeItems: "center",
      fontSize: "15px",
      fontWeight: "700",
      flexShrink: "0",
    });
    badge.textContent = opts.icon || "↻";

    const titleEl = document.createElement("div");
    Object.assign(titleEl.style, {
      fontSize: "15px",
      fontWeight: "700",
      color: "#ffffff",
    });
    titleEl.textContent = opts.title || "D-Music";

    headerRow.appendChild(badge);
    headerRow.appendChild(titleEl);

    const descEl = document.createElement("div");
    Object.assign(descEl.style, {
      fontSize: "12.5px",
      lineHeight: "1.5",
      color: "#a1a1aa",
      marginBottom: "18px",
    });
    descEl.textContent = opts.message || "";

    const btnRow = document.createElement("div");
    Object.assign(btnRow.style, {
      display: "flex",
      justifyContent: "flex-end",
      gap: "8px",
    });

    const closeModal = () => {
      document.removeEventListener("keydown", onKey);
      overlay.style.opacity = "0";
      card.style.transform = "scale(0.95)";
      setTimeout(() => overlay.remove(), 160);
    };

    const cancelBtn = document.createElement("button");
    cancelBtn.type = "button";
    cancelBtn.textContent = opts.cancelText || "Cancel";
    Object.assign(cancelBtn.style, {
      padding: "7px 14px",
      borderRadius: "8px",
      border: "1px solid rgba(255, 255, 255, 0.12)",
      background: "rgba(255, 255, 255, 0.06)",
      color: "#d4d4d8",
      fontSize: "12.5px",
      fontWeight: "600",
      cursor: "pointer",
    });
    cancelBtn.onmouseenter = () => {
      cancelBtn.style.background = "rgba(255, 255, 255, 0.12)";
    };
    cancelBtn.onmouseleave = () => {
      cancelBtn.style.background = "rgba(255, 255, 255, 0.06)";
    };
    cancelBtn.onclick = closeModal;

    const confirmBtn = document.createElement("button");
    confirmBtn.type = "button";
    confirmBtn.textContent = opts.confirmText || "Continue";
    Object.assign(confirmBtn.style, {
      padding: "7px 16px",
      borderRadius: "8px",
      border: "none",
      background: "#ff2a6d",
      color: "#ffffff",
      fontSize: "12.5px",
      fontWeight: "600",
      cursor: "pointer",
      boxShadow: "0 4px 14px rgba(255, 42, 109, 0.35)",
    });
    confirmBtn.onmouseenter = () => {
      confirmBtn.style.background = "#ff437e";
    };
    confirmBtn.onmouseleave = () => {
      confirmBtn.style.background = "#ff2a6d";
    };
    confirmBtn.onclick = () => {
      confirmBtn.disabled = true;
      closeModal();
      if (typeof opts.onConfirm === "function") opts.onConfirm();
    };

    const onKey = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeModal();
      }
      if (e.key === "Enter") {
        e.preventDefault();
        confirmBtn.click();
      }
    };
    document.addEventListener("keydown", onKey);

    overlay.addEventListener("click", (e) => {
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
      overlay.style.opacity = "1";
      card.style.transform = "scale(1)";
      confirmBtn.focus();
    });
  }

  window.__ytmPromptPluginReload = function (pluginName, enabled) {
    const stateText =
      typeof enabled === "boolean"
        ? enabled
          ? "enabled"
          : "disabled"
        : "updated";
    showYtmDarkDialog({
      icon: "↻",
      title: "Reload D-Music?",
      message: pluginName
        ? pluginName +
          " has been " +
          stateText +
          ". Reload now to apply the changes?"
        : "Your plugin changes have been saved. Reload now to apply them?",
      cancelText: "Later",
      confirmText: "Reload Now",
      onConfirm: () => window.__ytmExecuteCleanReload(),
    });
  };

  // Tampilkan konfirmasi bertema D-Music saat pengguna memilih Logout / Switch Account
  let bypassAccountPrompt = false;
  document.addEventListener(
    "click",
    function (e) {
      if (bypassAccountPrompt) return;
      const item =
        e.target && e.target.closest
          ? e.target.closest(
              'ytd-compact-link-renderer, tp-yt-paper-item, a[href*="logout"], a[href*="AccountChooser"]',
            )
          : null;
      if (!item) return;

      const inAccountMenu = Boolean(
        item.closest("ytd-multi-page-menu-renderer, tp-yt-iron-dropdown"),
      );
      if (!inAccountMenu) return;

      const href = (
        item.getAttribute("href") ||
        (item.querySelector("a") && item.querySelector("a").href) ||
        ""
      ).toLowerCase();
      const label = (item.textContent || "").trim().toLowerCase();

      const isLogout =
        href.includes("logout") || /\b(logout|sign out|keluar)\b/.test(label);
      const isSwitch =
        href.includes("accountchooser") ||
        /\b(switch account|ganti akun)\b/.test(label);

      if (!isLogout && !isSwitch) return;

      e.preventDefault();
      e.stopImmediatePropagation();

      showYtmDarkDialog({
        icon: "⇄",
        title: isLogout ? "Sign Out of D-Music?" : "Switch Account?",
        message: isLogout
          ? "You will be signed out from your YouTube Music account in D-Music."
          : "Open Google account switcher to change your active D-Music account?",
        cancelText: "Cancel",
        confirmText: isLogout ? "Sign Out" : "Switch Account",
        onConfirm: () => {
          bypassAccountPrompt = true;
          setTimeout(() => {
            bypassAccountPrompt = false;
          }, 1500);
          const clickable = item.querySelector("a, tp-yt-paper-item") || item;
          clickable.click();
        },
      });
    },
    true,
  );
})();
/* === YTM_THEMED_RELOAD_MODAL_END === */

/* === YTM_PERSISTENT_PLUGIN_STATE_START === */
(function () {
  const CFG_CACHE_KEY = "ytm_studio_config_cache_v1";
  const DEFAULT_ENABLED = [
    "AdBlocker-Pro.js",
    "Anti-AutoPause.js",
    "Played-History.js",
  ];

  window.__ytmReadCachedStudioCfg = function () {
    if (window.__ytmStudioCfg && typeof window.__ytmStudioCfg === "object") {
      return window.__ytmStudioCfg;
    }
    try {
      const raw = window.localStorage.getItem(CFG_CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") return parsed;
      }
    } catch (_) {}
    return null;
  };

  window.__ytmWriteCachedStudioCfg = function (cfg) {
    if (!cfg || typeof cfg !== "object") return;
    window.__ytmStudioCfg = cfg;
    try {
      window.localStorage.setItem(CFG_CACHE_KEY, JSON.stringify(cfg));
      if (Array.isArray(cfg.enabledPlugins)) {
        window.localStorage.setItem(
          "ytm_plugin_album_motion_fx",
          cfg.enabledPlugins.includes("Album-Motion-FX.js") ? "1" : "0",
        );
      }
      if (typeof cfg.albumMotionPreset === "string" && cfg.albumMotionPreset) {
        window.localStorage.setItem(
          "ytm_plugin_album_motion_preset",
          cfg.albumMotionPreset,
        );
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
(function () {
  if (window.top !== window.self) return;
  if (window.__ytmPopupZoomFixInstalled) return;
  window.__ytmPopupZoomFixInstalled = true;

  const OVERLAY_TAGS = new Set(["tp-yt-iron-dropdown", "tp-yt-paper-dialog"]);
  const POS_PROPS = ["left", "top", "right", "bottom", "maxWidth", "maxHeight"];

  function getHtmlZoom() {
    try {
      const z = parseFloat(getComputedStyle(document.documentElement).zoom);
      if (Number.isFinite(z) && z > 0.05) return z;
    } catch (_) {}
    return 1;
  }

  function compensateOverlay(el) {
    if (!el || el.nodeType !== 1) return;
    const tag = el.tagName ? el.tagName.toLowerCase() : "";
    if (!OVERLAY_TAGS.has(tag)) return;

    const z = getHtmlZoom();
    if (Math.abs(z - 1) <= 0.005) {
      for (let i = 0; i < POS_PROPS.length; i++) {
        delete el.dataset["ytmZoomComp_" + POS_PROPS[i]];
      }
      return;
    }

    for (let i = 0; i < POS_PROPS.length; i++) {
      const prop = POS_PROPS[i];
      const raw = el.style[prop];
      const key = "ytmZoomComp_" + prop;
      if (!raw || !raw.endsWith("px")) {
        delete el.dataset[key];
        continue;
      }
      if (el.dataset[key] === raw) continue;
      const num = parseFloat(raw);
      if (!Number.isFinite(num)) continue;
      const adjusted = (num / z).toFixed(2) + "px";
      el.dataset[key] = adjusted;
      el.style[prop] = adjusted;
    }
  }

  function refitOpenOverlays() {
    document
      .querySelectorAll(
        "tp-yt-iron-dropdown[opened], tp-yt-paper-dialog[opened]",
      )
      .forEach((el) => {
        if (typeof el.refit === "function") {
          try {
            el.refit();
          } catch (_) {}
        }
        compensateOverlay(el);
      });
  }

  const observer = new MutationObserver((mutations) => {
    for (let i = 0; i < mutations.length; i++) {
      const m = mutations[i];
      const target = m.target;
      if (!target || target.nodeType !== 1) continue;

      if (target === document.documentElement && m.attributeName === "style") {
        refitOpenOverlays();
        continue;
      }

      const tag = target.tagName ? target.tagName.toLowerCase() : "";
      if (OVERLAY_TAGS.has(tag)) {
        compensateOverlay(target);
        if (m.attributeName === "opened") {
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
      attributeFilter: ["style", "opened"],
      subtree: true,
    });
  };

  if (document.documentElement) {
    startObserver();
  } else {
    window.addEventListener("DOMContentLoaded", startObserver, { once: true });
  }
})();

/* === YTM_POPUP_ZOOM_FIX_END === */

/* === YTM_ROOT_ADBLOCK_START === */
(function () {
  if (window.__ytmRootAdblockInstalled) return;
  window.__ytmRootAdblockInstalled = true;

  function isAdblockEnabled() {
    if (typeof window.__ytmIsPluginEnabled === "function") {
      return window.__ytmIsPluginEnabled("AdBlocker-Pro.js");
    }
    try {
      const raw = window.localStorage.getItem("ytm_studio_config_cache_v1");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.enabledPlugins)) {
          return parsed.enabledPlugins.includes("AdBlocker-Pro.js");
        }
      }
    } catch (_) {}
    return true;
  }

  const AD_OBJECT_KEYS = [
    "adPlacements",
    "playerAds",
    "adSlots",
    "adBreakHeartbeatParams",
  ];

  const AD_RENDERER_KEYS = [
    "adSlotRenderer",
    "promotedSparklesWebRenderer",
    "promotedVideoRenderer",
    "bannerPromoRenderer",
    "statementBannerRenderer",
    "mealbarPromoRenderer",
    "ytmusicMealbarPromoRenderer",
    "ytmusicStatementBannerRenderer",
    "inFeedAdLayoutRenderer",
  ];

  const AD_URL_PATTERNS = [
    "doubleclick.net",
    "googlesyndication.com",
    "googleadservices.com",
    "/pagead/",
    "/api/stats/ads",
    "/ptracking",
    "/pcs/activeview",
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
    if (!item || typeof item !== "object") return false;
    for (let i = 0; i < AD_RENDERER_KEYS.length; i++) {
      if (Object.prototype.hasOwnProperty.call(item, AD_RENDERER_KEYS[i])) {
        return true;
      }
    }
    return false;
  }

  function pruneAdsDeep(node, seen) {
    if (!node || typeof node !== "object") return node;
    if (seen.has(node)) return node;
    seen.add(node);

    if (Array.isArray(node)) {
      for (let i = node.length - 1; i >= 0; i--) {
        const entry = node[i];
        if (hasAdRendererKey(entry)) {
          node.splice(i, 1);
        } else if (entry && typeof entry === "object") {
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
      if (val && typeof val === "object") {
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
      typeof text === "string" &&
      (text.includes("adPlacements") ||
        text.includes("playerAds") ||
        text.includes("adSlots") ||
        text.includes("PromoRenderer") ||
        text.includes("adSlotRenderer"))
    ) {
      try {
        pruneAdsDeep(result, new WeakSet());
      } catch (_) {}
    }
    return result;
  };

  // 2. Intercept window.fetch hanya saat AdBlocker aktif
  const origFetch = window.fetch;
  if (typeof origFetch === "function") {
    window.fetch = async function (input, init) {
      if (!isAdblockEnabled()) {
        return origFetch.apply(this, arguments);
      }
      const url =
        typeof input === "string" ? input : (input && input.url) || "";
      if (isAdUrl(url)) {
        return new Response("", { status: 204, statusText: "No Content" });
      }

      const response = await origFetch.apply(this, arguments);
      if (
        url.includes("/youtubei/v1/player") ||
        url.includes("/youtubei/v1/next") ||
        url.includes("/youtubei/v1/browse") ||
        url.includes("/youtubei/v1/get_watch")
      ) {
        const origJson = response.json.bind(response);
        response.json = async function () {
          const data = await origJson();
          if (isAdblockEnabled() && data && typeof data === "object") {
            try {
              pruneAdsDeep(data, new WeakSet());
            } catch (_) {}
          }
          return data;
        };
      }
      return response;
    };
  }

  // 3. Intercept XMLHttpRequest hanya saat AdBlocker aktif
  const origXhrOpen = XMLHttpRequest.prototype.open;
  const origXhrSend = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.open = function (method, url) {
    this.__ytmReqUrl = String(url || "");
    return origXhrOpen.apply(this, arguments);
  };
  XMLHttpRequest.prototype.send = function (body) {
    if (isAdblockEnabled() && isAdUrl(this.__ytmReqUrl)) {
      Object.defineProperty(this, "readyState", { value: 4 });
      Object.defineProperty(this, "status", { value: 204 });
      Object.defineProperty(this, "responseText", { value: "" });
      setTimeout(() => {
        if (typeof this.onreadystatechange === "function")
          this.onreadystatechange();
        if (typeof this.onload === "function") this.onload();
      }, 0);
      return;
    }
    return origXhrSend.apply(this, arguments);
  };

  // 4. Sinkronkan CSS penyembunyi banner iklan sesuai status AdBlocker
  function syncAdblockStyles() {
    const existing = document.getElementById("ytm-root-adblock-css");
    if (!isAdblockEnabled()) {
      if (existing) existing.remove();
      return;
    }
    if (existing) return;
    const style = document.createElement("style");
    style.id = "ytm-root-adblock-css";
    style.appendChild(
      document.createTextNode(
        [
          "ytmusic-mealbar-promo-renderer,",
          "ytmusic-statement-banner-renderer,",
          "ytmusic-full-width-promo-renderer,",
          "ytd-ad-slot-renderer,",
          ".ytp-ad-module,",
          ".ytp-ad-overlay-container,",
          ".ytp-ad-player-overlay,",
          ".ytp-ad-image-overlay,",
          "#player-ads {",
          "  display: none !important;",
          "  visibility: hidden !important;",
          "}",
        ].join("\n"),
      ),
    );
    (document.head || document.documentElement).appendChild(style);
  }

  if (document.documentElement) {
    syncAdblockStyles();
  } else {
    window.addEventListener("DOMContentLoaded", syncAdblockStyles, {
      once: true,
    });
  }
  setInterval(syncAdblockStyles, 1500);
})();
/* === YTM_ROOT_ADBLOCK_END === */

(function () {
  if (window.__ytmStudioBridgeInitialized) return;
  window.__ytmStudioBridgeInitialized = true;

  function getTauriInvoke() {
    return window.__TAURI__ &&
      window.__TAURI__.core &&
      window.__TAURI__.core.invoke
      ? window.__TAURI__.core.invoke
      : null;
  }

  function getTauriWin() {
    return window.__TAURI__ &&
      window.__TAURI__.window &&
      window.__TAURI__.window.getCurrentWindow
      ? window.__TAURI__.window.getCurrentWindow()
      : null;
  }

  async function waitForTauri(timeoutMs) {
    const start = Date.now();
    while (!getTauriInvoke() && Date.now() - start < timeoutMs) {
      await new Promise((r) => setTimeout(r, 50));
    }
    return getTauriInvoke();
  }

  const defaultCfg = {
    activeTheme: "dynamic-album",
    glassOpacity: 0.96,
    acrylicBlur: false,
    zoomFactor: 1.0,
    albumMotionPreset: "flip3d",
    layout: {
      hideUpgrade: true,
      hideSidebar: false,
      hideVideo: false,
      hideCast: true,
      floatingPlayer: false,
      rightPanel: true,
      theme: "dark",
    },
    enabledPlugins: [
      "AdBlocker-Pro.js",
      "Anti-AutoPause.js",
      "Played-History.js",
    ],
  };

  function cleanTrackMeta(rawArtist, rawTrack) {
    if (rawArtist && typeof rawArtist === "object") {
      const obj = rawArtist;
      rawTrack = obj.track || obj.title || obj.name || "";
      rawArtist = obj.artist || obj.author || "";
    }
    const track = String(rawTrack || "")
      .replace(
        /\s*[\(\[]\s*(official|lyrics|lirik|audio|video|mv|visualizer|live|remaster|explicit).*?[\)\]]/gi,
        "",
      )
      .trim();
    const artist = String(rawArtist || "")
      .split("•")[0]
      .split("&")[0]
      .split(",")[0]
      .trim();
    return { track, artist };
  }

  function getActiveSongMetaFromDOM() {
    const titleEl = document.querySelector(
      "ytmusic-player-bar .title.ytmusic-player-bar",
    );
    const bylineEl = document.querySelector(
      "ytmusic-player-bar .byline.ytmusic-player-bar",
    );
    const rawTrack = titleEl ? (titleEl.textContent || "").trim() : "";
    let rawArtist = "";
    if (bylineEl) {
      const firstLink = bylineEl.querySelector("a");
      rawArtist = firstLink
        ? (firstLink.textContent || "").trim()
        : (bylineEl.textContent || "").split("•")[0].trim();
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
      const reqId =
        "lrc_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7);
      let settled = false;
      let unlistenFn = null;

      const timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          if (unlistenFn) unlistenFn();
          resolve(null);
        }
      }, 6000);

      ev.listen("ytm-res-lyrics", (event) => {
        const data = event && event.payload;
        if (!settled && data && data.reqId === reqId) {
          settled = true;
          clearTimeout(timer);
          if (unlistenFn) unlistenFn();
          resolve(data.lyrics || null);
        }
      })
        .then((unlisten) => {
          unlistenFn = unlisten;
          ev.emit("ytm-req-lyrics", { reqId, artist, track });
        })
        .catch(() => {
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
        root.querySelectorAll(selector).forEach((el) => acc.push(el));
      }
      const all = root.querySelectorAll ? root.querySelectorAll("*") : [];
      all.forEach((el) => {
        if (el.shadowRoot) deepQueryAll(el.shadowRoot, selector, acc);
      });
    } catch {}
    return acc;
  }

  function extractLyricsFromDom() {
    const playerPage = document.querySelector("ytmusic-player-page");
    if (!playerPage) return null;

    const timedLines = deepQueryAll(
      playerPage,
      "ytmusic-timed-lyrics-line-renderer, ytmusic-timed-lyrics-renderer .lyrics-line",
    );
    if (timedLines.length > 0) {
      const lines = [];
      timedLines.forEach((node) => {
        const txt = (node.innerText || node.textContent || "").trim();
        if (
          txt &&
          !txt.toLowerCase().startsWith("sumber:") &&
          !txt.toLowerCase().startsWith("source:")
        ) {
          lines.push(txt);
        }
      });
      const joined = lines.join("\n").trim();
      if (joined.length > 20) return joined;
    }

    const descNodes = deepQueryAll(
      playerPage,
      "ytmusic-description-shelf-renderer #description, ytmusic-description-shelf-renderer yt-formatted-string.description",
    );
    for (const node of descNodes) {
      const text = (node.innerText || node.textContent || "").trim();
      const lower = text.toLowerCase();
      if (
        text.length > 20 &&
        !lower.includes("lyrics not available") &&
        !lower.includes("lirik tidak tersedia") &&
        !lower.includes("tidak ada lirik")
      ) {
        return text;
      }
    }
    return null;
  }

  async function scrapeYouTubeMusicNativeLyrics() {
    try {
      const playerPage = document.querySelector("ytmusic-player-page");
      if (!playerPage) return null;

      const toggleBtn = document.querySelector(
        "ytmusic-player-bar .toggle-player-page-button, ytmusic-player-bar tp-yt-paper-icon-button.toggle-player-page-button",
      );
      const wasPlayerOpen = playerPage.hasAttribute("player-page-open");

      if (!wasPlayerOpen && toggleBtn) {
        toggleBtn.click();
        await new Promise((r) => setTimeout(r, 500));
      }

      let lyricsTab = null;
      let allTabs = [];
      for (let attempt = 0; attempt < 15; attempt++) {
        allTabs = deepQueryAll(playerPage, "tp-yt-paper-tab");
        lyricsTab =
          allTabs.find((t) => {
            const label = (t.innerText || t.textContent || "")
              .trim()
              .toLowerCase();
            return label === "lirik" || label === "lyrics";
          }) ||
          allTabs[1] ||
          null;

        if (
          lyricsTab &&
          !lyricsTab.hasAttribute("disabled") &&
          lyricsTab.getAttribute("aria-disabled") !== "true"
        ) {
          break;
        }
        await new Promise((r) => setTimeout(r, 200));
      }

      if (
        !lyricsTab ||
        lyricsTab.hasAttribute("disabled") ||
        lyricsTab.getAttribute("aria-disabled") === "true"
      ) {
        if (!wasPlayerOpen && toggleBtn) toggleBtn.click();
        return null;
      }

      const prevSelectedTab = allTabs.find(
        (t) =>
          t.classList.contains("iron-selected") ||
          t.getAttribute("aria-selected") === "true",
      );
      const wasLyricsSelected = prevSelectedTab === lyricsTab;

      if (!wasLyricsSelected) {
        lyricsTab.click();
      }

      let foundLyrics = null;
      for (let i = 0; i < 18; i++) {
        await new Promise((r) => setTimeout(r, 200));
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
    const lines = String(rawText || "").split(/\r?\n/);
    const parsed = [];
    const timeRegex = /\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]/g;
    for (const line of lines) {
      const matches = [...line.matchAll(timeRegex)];
      const cleanText = line.replace(timeRegex, "").trim();
      if (
        !cleanText ||
        cleanText.startsWith("by ") ||
        cleanText.startsWith("ti:") ||
        cleanText.startsWith("ar:")
      )
        continue;
      if (matches.length > 0) {
        for (const m of matches) {
          const mins = parseInt(m[1], 10) || 0;
          const secs = parseInt(m[2], 10) || 0;
          const msRaw = m[3] || "0";
          const ms = parseInt(msRaw.padEnd(3, "0").slice(0, 3), 10) || 0;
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
    const candidates = deepQueryAll(document, "div, p, span, h1, h2, h3");
    for (const elNode of candidates) {
      if (elNode.children && elNode.children.length > 0) continue;
      const txt = (elNode.textContent || "").trim();
      if (txt.includes("Lyrics not found for this track")) {
        return elNode.parentElement || elNode;
      }
    }
    return null;
  }

  function getOrCreateFloatingLyricsBox() {
    let box = document.getElementById("ytm-fallback-synced-lyrics-box");
    if (!box) {
      box = document.createElement("div");
      box.id = "ytm-fallback-synced-lyrics-box";
      Object.assign(box.style, {
        position: "fixed",
        top: "72px",
        right: "32px",
        width: "48vw",
        maxWidth: "680px",
        height: "calc(100vh - 180px)",
        overflowY: "auto",
        padding: "20px 28px",
        zIndex: "999990",
        background: "rgba(12, 14, 20, 0.78)",
        backdropFilter: "blur(18px)",
        borderRadius: "16px",
        border: "1px solid rgba(255,255,255,0.1)",
        textAlign: "left",
        boxSizing: "border-box",
        display: "none",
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
    const allFixed = [...document.querySelectorAll("div, section")];
    for (const node of allFixed) {
      const cs = getComputedStyle(node);
      const r = node.getBoundingClientRect();
      if (
        cs.position === "fixed" &&
        r.width > window.innerWidth * 0.7 &&
        r.height > window.innerHeight * 0.7 &&
        parseInt(cs.zIndex || "0", 10) >= 100
      ) {
        return true;
      }
    }
    return false;
  }

  let lastHydratedTrackKey = "";
  let isHydratingLyrics = false;

  async function tryHydrateMissingLyricsOverlay(force) {
    const overlayOpen = isFullScreenLyricsVisible();
    const notFoundContainer = findNotFoundContainerDeep();
    const floatBox = getOrCreateFloatingLyricsBox();

    if (!overlayOpen && !notFoundContainer) {
      floatBox.style.display = "none";
      return;
    }

    const meta = getActiveSongMetaFromDOM();
    if (!meta.track) return;
    const trackKey = meta.track + "||" + meta.artist;
    if (
      !force &&
      lastHydratedTrackKey === trackKey &&
      floatBox.dataset.loadedKey === trackKey
    ) {
      if (!notFoundContainer) floatBox.style.display = "block";
      return;
    }

    if (isHydratingLyrics) return;
    isHydratingLyrics = true;

    const target = notFoundContainer || floatBox;
    if (!notFoundContainer) {
      floatBox.style.display = "block";
    }
    target.innerHTML =
      '<div style="color:rgba(255,255,255,0.7);font-size:16px;padding:12px;">Memuat lirik untuk ' +
      meta.track +
      "...</div>";

    const rawLyrics = await studioAPI.fetchLyrics(meta.artist, meta.track);
    lastHydratedTrackKey = trackKey;

    const activeTarget =
      findNotFoundContainerDeep() ||
      (!notFoundContainer ? floatBox : notFoundContainer);
    if (!rawLyrics) {
      activeTarget.innerHTML =
        '<div style="color:rgba(255,255,255,0.65);font-size:18px;padding:12px;">Lirik tidak ditemukan untuk lagu ini.</div>';
      isHydratingLyrics = false;
      return;
    }

    const parsedLines = parseLrcLines(rawLyrics);
    activeTarget.innerHTML = "";
    activeTarget.style.maxHeight = notFoundContainer
      ? "65vh"
      : "calc(100vh - 180px)";
    activeTarget.style.overflowY = "auto";
    activeTarget.style.textAlign = "left";
    activeTarget.style.padding = "12px 24px";
    floatBox.dataset.loadedKey = trackKey;

    const rowEls = parsedLines.map((item) => {
      const row = document.createElement("div");
      row.textContent = item.text;
      row.style.padding = "7px 0";
      row.style.fontSize = "21px";
      row.style.lineHeight = "1.45";
      row.style.fontWeight = "600";
      row.style.color = "rgba(255,255,255,0.48)";
      row.style.transition = "color 0.2s ease, transform 0.2s ease";
      activeTarget.appendChild(row);
      return { el: row, time: item.time };
    });

    if (window.__ytmLyricsSyncTimer) clearInterval(window.__ytmLyricsSyncTimer);
    window.__ytmLyricsSyncTimer = setInterval(() => {
      if (
        !isFullScreenLyricsVisible() &&
        !document.getElementById("ytm-fallback-synced-lyrics-box")?.style
          .display === "block"
      ) {
      }
      const video = document.querySelector("video");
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
          r.el.style.color = "#ffffff";
          r.el.style.transform = "scale(1.02)";
          r.el.scrollIntoView({ behavior: "smooth", block: "center" });
        } else {
          r.el.style.color = "rgba(255,255,255,0.42)";
          r.el.style.transform = "scale(1)";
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
          res = await inv("get_state");
        } catch (_) {}
      }

      const cached = window.__ytmReadCachedStudioCfg();
      const rawCfg =
        res && res.config && typeof res.config === "object"
          ? res.config
          : cached || JSON.parse(JSON.stringify(defaultCfg));

      const mergedCfg = Object.assign({}, defaultCfg, rawCfg);
      mergedCfg.layout = Object.assign(
        {},
        defaultCfg.layout,
        rawCfg.layout || {},
      );
      if (!Array.isArray(mergedCfg.enabledPlugins)) {
        mergedCfg.enabledPlugins = defaultCfg.enabledPlugins.slice();
      }

      // Migrasi otomatis satu kali dari localStorage lama ke config.json permanen
      let needsPersist = false;
      if (
        typeof rawCfg.albumMotionPreset !== "string" ||
        !rawCfg.albumMotionPreset
      ) {
        let legacyPreset = "flip3d";
        let legacyMotionFlag = null;
        try {
          legacyPreset =
            window.localStorage.getItem("ytm_plugin_album_motion_preset") ||
            "flip3d";
          legacyMotionFlag = window.localStorage.getItem(
            "ytm_plugin_album_motion_fx",
          );
        } catch (_) {}
        mergedCfg.albumMotionPreset = legacyPreset;
        if (
          legacyMotionFlag !== "0" &&
          !mergedCfg.enabledPlugins.includes("Album-Motion-FX.js")
        ) {
          mergedCfg.enabledPlugins.push("Album-Motion-FX.js");
        }
        needsPersist = true;
      }

      const corePlugins = [
        "AdBlocker-Pro.js",
        "Anti-AutoPause.js",
        "Played-History.js",
      ];
      const diskPlugins = res && Array.isArray(res.plugins) ? res.plugins : [];
      const allPlugins = Array.from(new Set(corePlugins.concat(diskPlugins)));

      window.__ytmWriteCachedStudioCfg(mergedCfg);

      if (needsPersist && inv) {
        try {
          await inv("save_config", { config: mergedCfg });
        } catch (_) {}
      }

      return {
        config: mergedCfg,
        plugins: allPlugins,
        themes: res && Array.isArray(res.themes) ? res.themes : [],
      };
    },
    saveConfig: async (cfg) => {
      window.__ytmWriteCachedStudioCfg(cfg);
      const inv = getTauriInvoke() || (await waitForTauri(3000));
      if (inv) {
        try {
          await inv("save_config", { config: cfg });
        } catch (err) {
          console.error("[YTM saveConfig]", err);
        }
      }
    },
    getHistory: async () => {
      const inv = getTauriInvoke() || (await waitForTauri(2500));
      if (inv) {
        try {
          const list = await inv("get_history");
          if (Array.isArray(list)) return list;
        } catch (_) {}
      }
      try {
        const raw = window.localStorage.getItem("ytm_played_history_v1");
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
      } catch (_) {
        return [];
      }
    },
    saveHistory: async (list) => {
      try {
        window.localStorage.setItem(
          "ytm_played_history_v1",
          JSON.stringify(list),
        );
      } catch (_) {}
      const inv = getTauriInvoke() || (await waitForTauri(2500));
      if (inv) {
        try {
          await inv("save_history", { history: list });
        } catch (_) {}
      }
    },
    openFolder: (folderType) => {
      const inv = getTauriInvoke();
      if (inv) inv("open_folder", { folderType }).catch(() => {});
    },
    setWindowGlass: (opts) => {
      const inv = getTauriInvoke();
      if (inv)
        inv("set_window_glass", { glassOpacity: opts.glassOpacity }).catch(
          () => {},
        );
    },
    updateTitlebar: () => {},
    setFullScreen: (flag) => {
      const w = getTauriWin();
      if (w && w.setFullscreen) w.setFullscreen(!!flag).catch(() => {});
    },
    sendPlaybackState: () => {},
    reloadApp: () => {
      if (typeof window.__ytmExecuteCleanReload === "function") {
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
          const rustRes = await inv("fetch_lyrics", { artist, track });
          if (rustRes) return rustRes;
        } catch {}
      }

      return await scrapeYouTubeMusicNativeLyrics();
    },
  };

  window.ytmStudio = studioAPI;

  function el(tag, styles, props, children) {
    const node = document.createElement(tag);
    if (styles) Object.assign(node.style, styles);
    if (props) Object.assign(node, props);
    if (children)
      children.forEach((c) =>
        node.appendChild(
          typeof c === "string" ? document.createTextNode(c) : c,
        ),
      );
    return node;
  }

  function makeSvg(paths, size) {
    const s = size || 20;
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", String(s));
    svg.setAttribute("height", String(s));
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "1.8");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    paths.forEach((d) => {
      const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
      p.setAttribute("d", d);
      svg.appendChild(p);
    });
    return svg;
  }

  function extractAlbumRgb(imgUrl) {
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = "Anonymous";
      img.onload = () => {
        try {
          const canvas = document.createElement("canvas");
          canvas.width = 24;
          canvas.height = 24;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, 24, 24);
          const data = ctx.getImageData(0, 0, 24, 24).data;
          let r = 0,
            g = 0,
            b = 0,
            weightSum = 0;
          for (let i = 0; i < data.length; i += 4) {
            const pr = data[i],
              pg = data[i + 1],
              pb = data[i + 2];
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
            b: Math.round(b / weightSum),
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
      const entries = root.querySelectorAll(
        "ytmusic-guide-entry-renderer, ytmusic-pivot-bar-item-renderer",
      );
      entries.forEach((item) => {
        const rawText = (item.innerText || item.textContent || "")
          .trim()
          .toLowerCase();
        const titleAttr = (
          item.getAttribute("title") ||
          item.getAttribute("aria-label") ||
          ""
        ).toLowerCase();
        const hasLink = item.querySelector(
          'a[href*="unlimited"], a[href*="premium"]',
        );
        const hasTitledChild = item.querySelector(
          '[title="Upgrade"], [title="Premium"], [aria-label*="Upgrade"]',
        );
        if (
          hasLink ||
          hasTitledChild ||
          rawText === "upgrade" ||
          rawText.startsWith("upgrade") ||
          titleAttr.includes("upgrade") ||
          item.getAttribute("tab-id") === "SPunlimited"
        ) {
          item.style.setProperty(
            "display",
            hideUpgrade ? "none" : "",
            "important",
          );
        }
      });
      root.querySelectorAll("*").forEach((node) => {
        if (node.shadowRoot) scan(node.shadowRoot);
      });
    }
    scan(document);
  }

  function buildLayoutCSS(layout) {
    const rules = [
      "html, body { height: 100vh !important; overflow: hidden !important; margin: 0 !important; padding: 0 !important; }",
      "ytmusic-app { display: block !important; height: 100vh !important; overflow: hidden !important; }",
      "ytmusic-nav-bar, #nav-bar-background { top: 32px !important; }",
      "ytmusic-app-layout > #content { position: fixed !important; top: 96px !important; left: 0 !important; right: 0 !important; bottom: 0 !important; margin-top: 0 !important; overflow-y: auto !important; overflow-x: hidden !important; }",
      "ytmusic-player-page { top: 32px !important; height: calc(100vh - 32px) !important; }",
      "::-webkit-scrollbar { width: 8px !important; height: 8px !important; }",
      "::-webkit-scrollbar-track { background: transparent !important; }",
      "::-webkit-scrollbar-thumb { background: rgba(144, 144, 144, 0.32) !important; border-radius: 99px !important; border: 2px solid transparent !important; background-clip: content-box !important; }",
      "::-webkit-scrollbar-thumb:hover { background: rgba(170, 170, 170, 0.55) !important; border: 2px solid transparent !important; background-clip: content-box !important; }",
      "ytmusic-guide-renderer, #guide-wrapper, #mini-guide, tp-yt-app-drawer#guide { top: 32px !important; height: calc(100vh - 32px) !important; padding-top: 64px !important; margin-top: 0 !important; box-sizing: border-box !important; scrollbar-width: none !important; }",
      "#guide-spacer, ytmusic-guide-renderer #header { display: none !important; }",
      "#mini-guide::-webkit-scrollbar, ytmusic-guide-renderer::-webkit-scrollbar { display: none !important; }",
      "ytmusic-player-page #main-panel { display: flex !important; align-items: center !important; justify-content: center !important; padding: 24px 24px 110px 24px !important; box-sizing: border-box !important; }",
      "ytmusic-player-page #player { max-width: min(460px, 56vh) !important; max-height: min(460px, 56vh) !important; width: 100% !important; height: auto !important; aspect-ratio: 1 / 1 !important; border-radius: 16px !important; overflow: hidden !important; box-shadow: 0 18px 48px rgba(0,0,0,0.55) !important; }",
      "ytmusic-player-page #song-image, ytmusic-player-page #song-image yt-img-shadow, ytmusic-player-page #song-image img { width: 100% !important; height: 100% !important; object-fit: contain !important; border-radius: 16px !important; }",
      "yt-img-shadow, yt-img-shadow img, ytmusic-thumbnail-renderer img { opacity: 1 !important; filter: none !important; mix-blend-mode: normal !important; }",
      "ytmusic-two-column-browse-results-renderer yt-img-shadow { border-radius: 12px !important; overflow: hidden !important; }",
      'ytmusic-player[player-ui-state="MINIPLAYER"] { bottom: 96px !important; right: 20px !important; border-radius: 14px !important; overflow: hidden !important; box-shadow: 0 12px 32px rgba(0,0,0,0.6) !important; }',
    ];

    if (layout.hideUpgrade) {
      rules.push(
        'ytmusic-pivot-bar-item-renderer[tab-id="SPunlimited"], ytmusic-guide-entry-renderer:has([title="Upgrade"]), ytmusic-guide-entry-renderer:has(a[href*="unlimited"]), ytmusic-guide-entry-renderer:has(a[href*="premium"]) { display: none !important; }',
      );
    }
    if (layout.hideSidebar) {
      rules.push(
        "ytmusic-guide-renderer, #guide-wrapper, #mini-guide, tp-yt-app-drawer#guide, ytmusic-nav-bar #guide-button, ytmusic-nav-bar #left-content tp-yt-paper-icon-button { display: none !important; } ytmusic-app-layout { --ytmusic-guide-width: 0px !important; --ytmusic-mini-guide-width: 0px !important; } ytmusic-nav-bar #left-content { padding-left: 16px !important; }",
      );
    }
    if (layout.hideVideo) {
      rules.push(
        "#song-video, .html5-video-container { opacity: 0 !important; pointer-events: none !important; } #song-image { opacity: 1 !important; display: block !important; }",
      );
    }
    if (layout.hideCast) {
      rules.push(
        "ytmusic-cast-button, .cast-button { display: none !important; }",
      );
    }
    if (layout.floatingPlayer) {
      rules.push(
        "#player-bar-background { display: none !important; } ytmusic-player-bar { width: calc(100% - 32px) !important; left: 16px !important; bottom: 12px !important; border-radius: 12px !important; border: 1px solid rgba(255,255,255,0.14) !important; box-shadow: 0 12px 32px rgba(0,0,0,0.45) !important; overflow: visible !important; } ytmusic-player-bar #progress-bar, #progress-bar.ytmusic-player-bar { top: -14px !important; left: 12px !important; right: 12px !important; width: calc(100% - 24px) !important; max-width: calc(100% - 24px) !important; margin: 0 !important; padding: 0 !important; box-sizing: border-box !important; opacity: 0 !important; } #browse-page, ytmusic-browse-response, ytmusic-search-page, ytmusic-section-list-renderer { padding-bottom: 115px !important; } ytmusic-player-page #side-panel { padding-bottom: 96px !important; box-sizing: border-box !important; }",
      );
    }
    return rules.join(" ");
  }

  async function bootStudio() {
    if (!document.body || !document.head) {
      setTimeout(bootStudio, 50);
      return;
    }
    if (document.getElementById("ytm-custom-titlebar")) return;

    const layoutStyle = el("style", null, { id: "ytm-studio-layout-css" });
    const dynamicThemeStyle = el("style", null, {
      id: "ytm-dynamic-theme-css",
    });
    document.head.appendChild(layoutStyle);
    document.head.appendChild(dynamicThemeStyle);

    const titleBar = el(
      "div",
      {
        position: "fixed",
        top: "0",
        left: "0",
        right: "0",
        height: "32px",
        zIndex: "999999",
        display: "flex",
        alignItems: "center",
        paddingLeft: "14px",
        boxSizing: "border-box",
        background: "#090a0f",
        borderBottom: "1px solid rgba(255,255,255,0.08)",
        userSelect: "none",
        fontFamily: "Segoe UI, sans-serif",
        fontSize: "11.5px",
        fontWeight: "600",
        color: "rgba(255, 255, 255, 0.85)",
        transition: "background 0.4s ease, border-color 0.4s ease",
      },
      { id: "ytm-custom-titlebar" },
      [
        el("span", {
          id: "ytm-titlebar-dot",
          display: "inline-block",
          width: "8px",
          height: "8px",
          borderRadius: "50%",
          background: "#ff0033",
          marginRight: "8px",
          pointerEvents: "none",
        }),
        el("span", { pointerEvents: "none" }, { textContent: "D-Music" }),
      ],
    );
    titleBar.setAttribute("data-tauri-drag-region", "");

    const isExternalAuthPage = () => {
      const host = (window.location && window.location.hostname) || "";
      return host !== "" && host !== "music.youtube.com";
    };

    const backToHomeBtn = el(
      "button",
      {
        height: "22px",
        padding: "0 10px",
        marginLeft: "12px",
        borderRadius: "6px",
        border: "1px solid rgba(255, 255, 255, 0.16)",
        background: "rgba(255, 255, 255, 0.08)",
        color: "#f4f4f5",
        fontFamily: "Segoe UI, sans-serif",
        fontSize: "11px",
        fontWeight: "600",
        display: isExternalAuthPage() ? "inline-flex" : "none",
        alignItems: "center",
        cursor: "pointer",
        outline: "none",
      },
      {
        id: "ytm-titlebar-back-btn",
        type: "button",
        title: "Back to D-Music Home (Alt+Left)",
        textContent: "← Back to D-Music",
      },
    );
    backToHomeBtn.style.setProperty(
      "-webkit-app-region",
      "no-drag",
      "important",
    );
    backToHomeBtn.style.setProperty("pointer-events", "auto", "important");
    backToHomeBtn.onmouseenter = () => {
      backToHomeBtn.style.background = "rgba(255, 42, 109, 0.24)";
    };
    backToHomeBtn.onmouseleave = () => {
      backToHomeBtn.style.background = "rgba(255, 255, 255, 0.08)";
    };
    backToHomeBtn.onclick = (e) => {
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }
      window.location.assign("https://music.youtube.com");
    };
    titleBar.appendChild(backToHomeBtn);

    const winControls = el("div", {
      marginLeft: "auto",
      display: "flex",
      height: "32px",
      alignItems: "center",
    });

    function mkWinBtn(paths, title, isClose, onClick) {
      const btn = el(
        "button",
        {
          width: "44px",
          height: "32px",
          border: "none",
          outline: "none",
          background: "transparent",
          color: "#e4e4e7",
          cursor: "pointer",
          display: "inline-grid",
          placeItems: "center",
          transition: "background 0.15s ease",
        },
        { title: title },
        [makeSvg(paths, 13)],
      );
      btn.onmouseenter = () => {
        btn.style.background = isClose ? "#e81123" : "rgba(255,255,255,0.12)";
      };
      btn.onmouseleave = () => {
        btn.style.background = "transparent";
      };
      btn.onclick = (e) => {
        e.stopPropagation();
        onClick();
      };
      return btn;
    }

    winControls.appendChild(
      mkWinBtn(["M5 12h14"], "Minimize", false, () => {
        const w = getTauriWin();
        if (w) w.minimize().catch(() => {});
      }),
    );
    winControls.appendChild(
      mkWinBtn(["M5 5h14v14H5z"], "Maximize / Restore", false, () => {
        const w = getTauriWin();
        if (w) w.toggleMaximize().catch(() => {});
      }),
    );
    winControls.appendChild(
      mkWinBtn(["M6 6l12 12", "M18 6L6 18"], "Close", true, () => {
        try {
          const tauriCore =
            window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__);
          if (tauriCore && typeof tauriCore.invoke === "function") {
            tauriCore.invoke("ytm_force_exit").catch(() => {});
          }
        } catch (_) {}
        const w = getTauriWin();
        if (w) w.close().catch(() => {});
        setTimeout(() => {
          try {
            window.close();
          } catch (_) {}
        }, 120);
      }),
    );

    titleBar.appendChild(winControls);
    document.body.appendChild(titleBar);

    const iconBtnStyle = {
      width: "40px",
      height: "40px",
      borderRadius: "50%",
      background: "transparent",
      color: "rgba(255, 255, 255, 0.88)",
      border: "none",
      outline: "none",
      cursor: "pointer",
      display: "inline-grid",
      placeItems: "center",
      flexShrink: "0",
      marginRight: "4px",
      transition: "background 0.2s ease, color 0.2s ease, transform 0.15s ease",
    };

    const lyricsBtn = el(
      "button",
      iconBtnStyle,
      {
        id: "ytm-lyrics-trigger",
        title: "Full-Screen Lyrics (Alt + L)",
      },
      [
        makeSvg(
          [
            "M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z",
            "M19 10v2a7 7 0 0 1-14 0v-2",
            "M12 19v3",
            "M8 22h8",
          ],
          20,
        ),
      ],
    );

    const trigger = el(
      "button",
      iconBtnStyle,
      {
        id: "ytm-studio-trigger",
        title: "Studio Customizer",
      },
      [
        makeSvg(
          [
            "M4 21v-7",
            "M4 10V3",
            "M12 21v-9",
            "M12 8V3",
            "M20 21v-5",
            "M20 12V3",
            "M1 14h6",
            "M9 8h6",
            "M17 16h6",
          ],
          20,
        ),
      ],
    );

    [lyricsBtn, trigger].forEach((btn) => {
      btn.onmouseenter = () => {
        btn.style.background = "rgba(255, 255, 255, 0.14)";
        btn.style.color = "#fff";
      };
      btn.onmouseleave = () => {
        btn.style.background = "transparent";
        btn.style.color = "rgba(255, 255, 255, 0.88)";
      };
      btn.onmousedown = () => {
        btn.style.transform = "scale(0.92)";
      };
      btn.onmouseup = () => {
        btn.style.transform = "scale(1)";
      };
    });

    lyricsBtn.onclick = () => {
      lyricsBtn.blur();
      window.dispatchEvent(new CustomEvent("toggle-beautiful-lyrics"));
    };

    const drawer = el(
      "div",
      {
        position: "fixed",
        top: "32px",
        right: "-340px",
        width: "316px",
        height: "calc(100vh - 32px)",
        background: "#121318",
        backdropFilter: "none",
        borderLeft: "1px solid rgba(255,255,255,0.10)",
        borderTopLeftRadius: "14px",
        zIndex: "999998",
        padding: "0 14px 14px 14px",
        color: "#f4f4f5",
        fontFamily: "Segoe UI, sans-serif",
        transition: "right 0.24s cubic-bezier(0.22, 1, 0.36, 1)",
        overflowY: "auto",
        overflowX: "hidden",
        boxSizing: "border-box",
        boxShadow: "-12px 0 36px rgba(0,0,0,0.65)",
      },
      { id: "ytm-studio-drawer" },
    );

    trigger.onclick = () => {
      trigger.blur();
      const opening = drawer.style.right !== "0px";
      if (opening && typeof window.__ytmClosePlayedHistory === "function") {
        window.__ytmClosePlayedHistory();
      }
      drawer.style.right = opening ? "0px" : "-360px";
    };

    lyricsBtn.id = "ytm-fullscreen-lyrics-btn";
    lyricsBtn.type = "button";
    lyricsBtn.title = "Fullscreen Synced Lyrics (Alt+L)";
    Object.assign(lyricsBtn.style, {
      position: "relative",
      zIndex: "2147483000",
    });
    lyricsBtn.style.setProperty("-webkit-app-region", "no-drag", "important");
    lyricsBtn.style.setProperty("pointer-events", "auto", "important");
    lyricsBtn.style.setProperty("cursor", "pointer", "important");

    const triggerLyricsToggle = (e) => {
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }
      lyricsBtn.blur();
      if (typeof window.__ytmToggleSyncedLyrics === "function") {
        window.__ytmToggleSyncedLyrics();
      }
    };
    lyricsBtn.onclick = triggerLyricsToggle;

    if (!window.__ytmLyricsDocClickBound) {
      window.__ytmLyricsDocClickBound = true;
      document.addEventListener(
        "click",
        (e) => {
          const targetBtn =
            e.target && e.target.closest
              ? e.target.closest("#ytm-fullscreen-lyrics-btn")
              : null;
          if (targetBtn) {
            triggerLyricsToggle(e);
          }
        },
        true,
      );
    }

    const historyIconSvg = makeSvg(
      [
        "M3.2 12a8.8 8.8 0 1 0 2.6-6.2L3.2 8.4",
        "M3.2 3.8v4.6h4.6",
        "M12.5 15.2V8.8l3.5 1.1v1.8",
      ],
      19,
    );
    const historyNoteCircle = document.createElementNS(
      "http://www.w3.org/2000/svg",
      "circle",
    );
    historyNoteCircle.setAttribute("cx", "10.8");
    historyNoteCircle.setAttribute("cy", "15.2");
    historyNoteCircle.setAttribute("r", "1.75");
    historyIconSvg.appendChild(historyNoteCircle);

    const historyBtn = document.createElement("button");
    historyBtn.id = "ytm-history-btn";
    historyBtn.type = "button";
    historyBtn.title = "Played Song History (Alt+H)";
    historyBtn.dataset.ytmUpgradedIcon = "music-history";
    historyBtn.appendChild(historyIconSvg);
    Object.assign(historyBtn.style, {
      width: "36px",
      height: "36px",
      minWidth: "36px",
      minHeight: "36px",
      borderRadius: "50%",
      border: "none",
      background: "transparent",
      color: "rgba(255, 255, 255, 0.85)",
      display:
        typeof window.__ytmIsPluginEnabled === "function" &&
        !window.__ytmIsPluginEnabled("Played-History.js")
          ? "none"
          : "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      cursor: "pointer",
      marginRight: "4px",
      padding: "0",
      position: "relative",
      zIndex: "2147483000",
      transition:
        "background 0.18s ease, color 0.18s ease, transform 0.15s ease",
    });
    historyBtn.style.setProperty("-webkit-app-region", "no-drag", "important");
    historyBtn.style.setProperty("pointer-events", "auto", "important");
    historyBtn.style.setProperty("cursor", "pointer", "important");

    historyBtn.addEventListener("mouseenter", () => {
      historyBtn.style.background = "rgba(255, 255, 255, 0.12)";
      historyBtn.style.color = "#ffffff";
    });
    historyBtn.addEventListener("mouseleave", () => {
      const hd = document.getElementById("ytm-history-drawer");
      const isOpen = hd && hd.style.right === "0px";
      historyBtn.style.background = isOpen
        ? "rgba(255, 42, 109, 0.2)"
        : "transparent";
      historyBtn.style.color = isOpen ? "#ff2a6d" : "rgba(255, 255, 255, 0.85)";
    });

    const triggerHistoryToggle = (e) => {
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }
      historyBtn.blur();
      if (typeof window.__ytmTogglePlayedHistory === "function") {
        window.__ytmTogglePlayedHistory();
      }
    };
    historyBtn.onclick = triggerHistoryToggle;

    if (!window.__ytmHistoryDocClickBound) {
      window.__ytmHistoryDocClickBound = true;
      document.addEventListener(
        "click",
        (e) => {
          const targetBtn =
            e.target && e.target.closest
              ? e.target.closest("#ytm-history-btn")
              : null;
          if (targetBtn) {
            triggerHistoryToggle(e);
          }
        },
        true,
      );
    }

    [historyBtn, lyricsBtn, trigger].forEach((b) => {
      if (!b) return;
      b.style.setProperty("width", "36px", "important");
      b.style.setProperty("height", "36px", "important");
      b.style.setProperty("min-width", "36px", "important");
      b.style.setProperty("min-height", "36px", "important");
      b.style.setProperty("flex-shrink", "0", "important");
      b.style.setProperty("border-radius", "50%", "important");
      b.style.setProperty("align-items", "center", "important");
      b.style.setProperty("justify-content", "center", "important");
      b.style.setProperty("color", "rgba(255, 255, 255, 0.88)", "important");
      b.style.setProperty("opacity", "1", "important");
      b.style.setProperty("visibility", "visible", "important");
      b.style.setProperty("-webkit-app-region", "no-drag", "important");
      b.style.setProperty("pointer-events", "auto", "important");
      b.style.setProperty("cursor", "pointer", "important");
    });
    if (lyricsBtn)
      lyricsBtn.style.setProperty("display", "inline-flex", "important");
    if (trigger)
      trigger.style.setProperty("display", "inline-flex", "important");

    const navRightCluster = el(
      "div",
      {
        display: "inline-flex",
        alignItems: "center",
        gap: "4px",
        zIndex: "2147483000",
        marginRight: "8px",
        position: "relative",
        WebkitAppRegion: "no-drag",
        pointerEvents: "auto",
        opacity: "1",
        visibility: "visible",
        flexShrink: "0",
      },
      { id: "ytm-custom-nav-cluster" },
      [historyBtn, lyricsBtn, trigger],
    );
    navRightCluster.style.setProperty("display", "inline-flex", "important");
    navRightCluster.style.setProperty("align-items", "center", "important");
    navRightCluster.style.setProperty("flex-shrink", "0", "important");
    navRightCluster.style.setProperty("visibility", "visible", "important");
    navRightCluster.style.setProperty("opacity", "1", "important");
    navRightCluster.style.setProperty(
      "-webkit-app-region",
      "no-drag",
      "important",
    );
    navRightCluster.style.setProperty("pointer-events", "auto", "important");

    function mountNavButtons() {
      const rightContent = document.querySelector(
        "ytmusic-nav-bar #right-content",
      );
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
    cfg.zoomFactor = 1.0;
    document.documentElement.style.zoom = "1";
    layoutStyle.textContent = buildLayoutCSS(cfg.layout);
    /* DMUSIC_LEFT_CFG_START */
    window.__dmusicHideSidebar = !!cfg.layout.hideSidebar;
    window.__dmusicHideUpgrade = true;
    if (typeof window.__dmusicSyncLeftSidebar === "function") {
      window.__dmusicSyncLeftSidebar();
    }
    /* DMUSIC_LEFT_CFG_END */




    if (!cfg.layout.simpmusicSplitMigrated_v1) {
      cfg.layout.rightPanel = true;
      cfg.layout.hideCast = true;
      cfg.layout.simpmusicSplitMigrated_v1 = true;
      studioAPI.saveConfig(cfg).catch(() => {});
    }
    window.__dmusicRightPanelEnabled = cfg.layout.rightPanel !== false;
    window.__dmusicPersistTheme = (nextTheme) => {
      cfg.layout.theme = nextTheme;
      studioAPI.saveConfig(cfg).catch(() => {});
    };
    const savedTheme = cfg.layout.theme || "dark";
    if (typeof window.__dmusicSetTheme === "function") {
      window.__dmusicSetTheme(savedTheme, false);
    }
    if (typeof window.__dmusicSyncRightPanel === "function") {
      window.__dmusicSyncRightPanel(window.__dmusicRightPanelEnabled);
    }

    let lastThumbSrc = "";
    let currentRgb = { r: 24, g: 28, b: 42 };

    function applyThemeColors(themeMode, rgb) {
      const dot = document.getElementById("ytm-titlebar-dot");
      if (themeMode === "default") {
        dynamicThemeStyle.textContent = "";
        Object.assign(titleBar.style, {
          background: "#030303",
          borderBottom: "1px solid rgba(255,255,255,0.08)",
          backdropFilter: "none",
        });
        if (dot) dot.style.background = "#ff0033";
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
        background: "rgba(" + navR + "," + navG + "," + navB + ",0.85)",
        borderBottom:
          "1px solid rgba(" +
          accentR +
          "," +
          accentG +
          "," +
          accentB +
          ",0.22)",
        backdropFilter: "blur(22px) saturate(160%)",
      });
      if (dot)
        dot.style.background =
          "rgb(" + accentR + "," + accentG + "," + accentB + ")";

      dynamicThemeStyle.textContent =
        "html, body, ytmusic-app { background: radial-gradient(circle at 22% 18%, rgba(" +
        dr +
        "," +
        dg +
        "," +
        db +
        ",0.85) 0%, rgba(10,11,15,0.95) 78%) !important; transition: background 0.8s ease !important; }" +
        "#content, #browse-page, ytmusic-browse-response, ytmusic-section-list-renderer, ytmusic-item-section-renderer { background: transparent !important; }" +
        "#nav-bar-background, ytmusic-nav-bar { background: rgba(" +
        navR +
        "," +
        navG +
        "," +
        navB +
        ",0.72) !important; backdrop-filter: blur(22px) saturate(160%) !important; border-bottom: 1px solid rgba(" +
        accentR +
        "," +
        accentG +
        "," +
        accentB +
        ",0.16) !important; }" +
        "ytmusic-guide-renderer, #guide-wrapper { background: rgba(" +
        navR +
        "," +
        navG +
        "," +
        navB +
        ",0.45) !important; backdrop-filter: blur(20px) !important; border-right: 1px solid rgba(255,255,255,0.06) !important; }" +
        "ytmusic-player-bar { background: rgba(" +
        dr +
        "," +
        dg +
        "," +
        db +
        ",0.85) !important; backdrop-filter: blur(26px) saturate(180%) !important; border-top: 1px solid rgba(" +
        accentR +
        "," +
        accentG +
        "," +
        accentB +
        ",0.25) !important; }" +
        "ytmusic-player-page { background: radial-gradient(circle at 30% 35%, rgba(" +
        dr +
        "," +
        dg +
        "," +
        db +
        ",0.88) 0%, rgba(9,10,14,0.95) 80%) !important; }" +
        "#progress-bar #primaryProgress { background: rgb(" +
        accentR +
        "," +
        accentG +
        "," +
        accentB +
        ") !important; }";
    }

    applyThemeColors(cfg.activeTheme, currentRgb);

    setInterval(async () => {
      if (document.hidden || cfg.activeTheme !== "dynamic-album") return;
      const thumbEl = document.querySelector("ytmusic-player-bar img.image");
      if (
        thumbEl &&
        thumbEl.src &&
        thumbEl.src !== lastThumbSrc &&
        !thumbEl.src.startsWith("data:")
      ) {
        lastThumbSrc = thumbEl.src;
        currentRgb = await extractAlbumRgb(thumbEl.src);
        applyThemeColors("dynamic-album", currentRgb);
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

    document.addEventListener("fullscreenchange", () => {
      titleBar.style.display = document.fullscreenElement ? "none" : "flex";
    });

    const closeBtn = el(
      "button",
      {
        width: "26px",
        height: "26px",
        borderRadius: "50%",
        background: "rgba(255,255,255,0.06)",
        border: "1px solid rgba(255,255,255,0.08)",
        color: "#a1a1aa",
        fontSize: "13px",
        display: "grid",
        placeItems: "center",
        cursor: "pointer",
        padding: "0",
      },
      { textContent: "✕", className: "ytm-drawer-close" },
    );
    closeBtn.onclick = () => {
      drawer.style.right = "-340px";
    };

    drawer.appendChild(
      el(
        "div",
        {
          position: "sticky",
          top: "0",
          zIndex: "20",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          margin: "0 -14px 10px -14px",
          padding: "11px 14px 10px 14px",
          background: "#121318",
          borderBottom: "1px solid rgba(255,255,255,0.08)",
        },
        { className: "ytm-drawer-header" },
        [
          el(
            "span",
            { fontSize: "14.5px", fontWeight: "700", letterSpacing: "0.2px" },
            { textContent: "Studio Customizer" },
          ),
          closeBtn,
        ],
      ),
    );

    drawer.appendChild(
      el(
        "div",
        {
          fontSize: "10.5px",
          fontWeight: "700",
          color: "#9ca3af",
          letterSpacing: "0.8px",
          margin: "2px 0 6px 0",
        },
        { textContent: "🎨 THEME" },
      ),
    );

    const themeSelect = el("select", {
      width: "100%",
      padding: "7px 10px",
      background: "rgba(255,255,255,0.06)",
      color: "#fff",
      border: "1px solid rgba(255,255,255,0.14)",
      borderRadius: "8px",
      marginBottom: "10px",
      fontSize: "12px",
      cursor: "pointer",
      outline: "none",
    });
    [
      ["default", "Default YouTube Music"],
      ["dynamic-album", "Dynamic Album Color (Auto)"],
    ].forEach(([val, label]) => {
      const opt = el(
        "option",
        { background: "#18181b", color: "#fff" },
        { value: val, textContent: label },
      );
      if (cfg.activeTheme === val) opt.selected = true;
      themeSelect.appendChild(opt);
    });
    themeSelect.onchange = async () => {
      cfg.activeTheme = themeSelect.value;
      lastThumbSrc = "";
      applyThemeColors(cfg.activeTheme, currentRgb);
      await studioAPI.saveConfig(cfg);
    };
    drawer.appendChild(themeSelect);

    drawer.appendChild(
      el(
        "div",
        {
          fontSize: "10.5px",
          fontWeight: "700",
          color: "#9ca3af",
          letterSpacing: "0.8px",
          margin: "10px 0 6px 0",
        },
        { textContent: "📐 LAYOUT & VISIBILITY (LIVE)" },
      ),
    );

    const rowBaseStyle = {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      padding: "6px 10px",
      background: "rgba(255,255,255,0.045)",
      border: "1px solid rgba(255,255,255,0.06)",
      borderRadius: "8px",
      marginBottom: "4px",
      fontSize: "12px",
      cursor: "pointer",
      boxSizing: "border-box",
    };

    const layoutItems = [
      ["hideUpgrade", "Hide Upgrade Menu"],
      ["hideSidebar", "Hide Left Sidebar (Clean)"],
      ["hideVideo", "Audio-Only (Hide Video)"],
      ["hideCast", "Hide Cast Button"],
      ["floatingPlayer", "Floating Glass Player Bar"],
      ["rightPanel", "Right-Side Now Playing Panel"],
      ["lightTheme", "Light Mode (Warm Cream)"],
    ];
    layoutItems.forEach(([key, label]) => {
      const cb = el(
        "input",
        { cursor: "pointer" },
        { type: "checkbox", checked: !!cfg.layout[key] },
      );
      cb.onchange = async () => {
        cfg.layout[key] = cb.checked;
        layoutStyle.textContent = buildLayoutCSS(cfg.layout);
        if (key === "hideUpgrade") syncUpgradeVisibility(cb.checked);
        /* DMUSIC_LEFT_HOOK_START */
        if (key === "hideUpgrade") {
          window.__dmusicHideUpgrade = true;
          if (typeof window.__dmusicSyncLeftSidebar === "function") {
            window.__dmusicSyncLeftSidebar();
          }
        }
        if (key === "hideSidebar") {
          window.__dmusicHideSidebar = cb.checked;
          if (typeof window.__dmusicSyncLeftSidebar === "function") {
            window.__dmusicSyncLeftSidebar();
          }
        }
        /* DMUSIC_LEFT_HOOK_END */




        if (key === "rightPanel") {
          window.__dmusicRightPanelEnabled = cb.checked;
          if (typeof window.__dmusicSyncRightPanel === "function") {
            window.__dmusicSyncRightPanel(cb.checked);
          }
        }
        if (key === "lightTheme") {
          const nextTheme = cb.checked ? "light" : "dark";
          cfg.layout.theme = nextTheme;
          if (typeof window.__dmusicSetTheme === "function") {
            window.__dmusicSetTheme(nextTheme, true);
          }
        }
        await studioAPI.saveConfig(cfg);
      };
      drawer.appendChild(
        el("label", rowBaseStyle, { className: "ytm-drawer-row" }, [
          el("span", null, { textContent: label }),
          cb,
        ]),
      );
    });

    drawer.appendChild(
      el(
        "div",
        {
          fontSize: "10.5px",
          fontWeight: "700",
          color: "#9ca3af",
          letterSpacing: "0.8px",
          margin: "10px 0 6px 0",
        },
        { textContent: "🧩 ADD-ONS & PLUGINS" },
      ),
    );

    const pluginList =
      state.plugins && state.plugins.length
        ? state.plugins
        : defaultCfg.enabledPlugins;
    pluginList.forEach((p) => {
      if (p.includes("Better-Synced-Lyrics")) return;
      const displayName = p
        .replace(".js", "")
        .replace("AdBlocker-Pro", "AdBlocker");
      const cb = el(
        "input",
        { cursor: "pointer" },
        { type: "checkbox", checked: cfg.enabledPlugins.includes(p) },
      );
      const LIVE_TOGGLE_PLUGINS = new Set([
        "AdBlocker-Pro.js",
        "Anti-AutoPause.js",
        "Played-History.js",
      ]);
      cb.onchange = async () => {
        if (cb.checked && !cfg.enabledPlugins.includes(p))
          cfg.enabledPlugins.push(p);
        if (!cb.checked)
          cfg.enabledPlugins = cfg.enabledPlugins.filter((x) => x !== p);
        await studioAPI.saveConfig(cfg);
        window.dispatchEvent(
          new CustomEvent("ytm-plugin-toggled", {
            detail: { plugin: p, enabled: cb.checked, cfg },
          }),
        );
        if (
          LIVE_TOGGLE_PLUGINS.has(p) ||
          (window.__ytmLivePluginHandlers &&
            typeof window.__ytmLivePluginHandlers[p] === "function")
        ) {
          if (
            window.__ytmLivePluginHandlers &&
            typeof window.__ytmLivePluginHandlers[p] === "function"
          ) {
            window.__ytmLivePluginHandlers[p](cb.checked, cfg);
          }
          return;
        }
        if (typeof window.__ytmPromptPluginReload === "function") {
          window.__ytmPromptPluginReload(displayName, cb.checked);
        } else {
          studioAPI.reloadApp();
        }
      };
      if (p === "Album-Motion-FX.js") {
        const motionCard = el(
          "div",
          Object.assign({}, rowBaseStyle, {
            flexDirection: "column",
            alignItems: "stretch",
            gap: "8px",
          }),
          { className: "ytm-drawer-row" },
        );

        const motionTopLine = el(
          "label",
          {
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
            cursor: "pointer",
            margin: "0",
          },
          null,
          [
            el("span", null, {
              className: "ytm-row-title",
              textContent: displayName,
            }),
            cb,
          ],
        );

        motionCard.appendChild(motionTopLine);

        const presetWrap = el(
          "div",
          {
            display: cb.checked ? "flex" : "none",
            flexDirection: "column",
            gap: "6px",
            padding: "8px 10px",
            marginTop: "2px",
            marginBottom: "0",
            width: "100%",
            borderRadius: "8px",
            background: "rgba(255, 255, 255, 0.045)",
            border: "1px solid rgba(255, 255, 255, 0.06)",
            boxSizing: "border-box",
          },
          { id: "ytm-album-motion-preset-wrap" },
        );

        const presetLabel = el(
          "span",
          {
            fontSize: "11px",
            fontWeight: "600",
            color: "rgba(255, 255, 255, 0.62)",
            letterSpacing: "0.02em",
          },
          { textContent: "Album Animation Style" },
        );

        const presetSelect = el(
          "select",
          {
            width: "100%",
            backgroundColor: "rgba(255, 255, 255, 0.07)",
            border: "1px solid rgba(255, 255, 255, 0.14)",
            borderRadius: "7px",
            color: "#f4f4f5",
            fontSize: "12px",
            fontWeight: "500",
            padding: "6px 9px",
            cursor: "pointer",
            outline: "none",
          },
          { id: "ytm-album-motion-preset-select" },
        );

        const motionPresets = [
          { id: "flip3d", label: "1. 3D Card Flip (180°)" },
          { id: "prism", label: "2. Holographic Prism Sweep" },
          { id: "iris", label: "3. Iris Aperture Reveal" },
          { id: "unfold", label: "4. 3D Hinged Unfold" },
          { id: "glitch", label: "5. Real Digital Glitch (RGB Slice)" },
          { id: "zoom", label: "6. Deep Exponential Zoom" },
        ];

        const activePresetId = motionPresets.some(
          (x) => x.id === cfg.albumMotionPreset,
        )
          ? cfg.albumMotionPreset
          : "flip3d";

        motionPresets.forEach((item) => {
          const opt = el(
            "option",
            {
              backgroundColor: "#141418",
              color: "#f4f4f5",
            },
            {
              value: item.id,
              textContent: item.label,
              selected: item.id === activePresetId,
            },
          );
          presetSelect.appendChild(opt);
        });

        presetSelect.onchange = async () => {
          cfg.albumMotionPreset = presetSelect.value;
          try {
            window.localStorage.setItem(
              "ytm_plugin_album_motion_preset",
              presetSelect.value,
            );
          } catch (_) {}
          await studioAPI.saveConfig(cfg);
          if (typeof window.__ytmPreviewAlbumAnimation === "function") {
            window.__ytmPreviewAlbumAnimation();
          }
        };

        presetWrap.appendChild(presetLabel);
        presetWrap.appendChild(presetSelect);
        motionCard.appendChild(presetWrap);

        const origMotionOnChange = cb.onchange;
        cb.onchange = async (ev) => {
          presetWrap.style.display = cb.checked ? "flex" : "none";
          if (origMotionOnChange) await origMotionOnChange(ev);
        };

        drawer.appendChild(motionCard);
      } else {
        drawer.appendChild(
          el("label", rowBaseStyle, { className: "ytm-drawer-row" }, [
            el("span", null, {
              className: "ytm-row-title",
              textContent: displayName,
            }),
            cb,
          ]),
        );
      }
    });

    // Built-in Plugin Row inside ADD-ONS & PLUGINS: Discord Rich Presence
    if (window.__dmusicDiscordRpc) {
      const rpc = window.__dmusicDiscordRpc;
      const rpcCb = el(
        "input",
        { cursor: "pointer", margin: "0", flexShrink: "0" },
        { type: "checkbox", checked: rpc.isEnabled() },
      );

      const rpcStatusEl = el(
        "div",
        {
          display: rpc.isEnabled() ? "block" : "none",
          fontSize: "11px",
          lineHeight: "1.3",
          color: "#9ca3af",
          whiteSpace: "nowrap",
          overflow: "hidden",
          textOverflow: "ellipsis",
        },
        { id: "dmusic-discord-rpc-status", textContent: rpc.getStatusText() },
      );

      rpcCb.onchange = () => {
        rpc.setEnabled(rpcCb.checked);
        rpcStatusEl.style.display = rpcCb.checked ? "block" : "none";
      };

      const rpcTopLine = el(
        "div",
        {
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          width: "100%",
          gap: "8px",
        },
        null,
        [
          el("span", null, {
            className: "ytm-row-title",
            textContent: "Discord Rich Presence",
          }),
          rpcCb,
        ],
      );

      drawer.appendChild(
        el(
          "label",
          Object.assign({}, rowBaseStyle, {
            flexDirection: "column",
            alignItems: "stretch",
            gap: "5px",
            cursor: "pointer",
          }),
          { className: "ytm-drawer-row" },
          [rpcTopLine, rpcStatusEl],
        ),
      );
      rpc.refreshStatus();
    }

    drawer.appendChild(
      el(
        "div",
        {
          marginTop: "12px",
          paddingTop: "10px",
          borderTop: "1px solid rgba(255, 255, 255, 0.08)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          fontSize: "11px",
          color: "#6b7280",
          userSelect: "none",
        },
        null,
        [
          el("span", null, { textContent: "D-Music" }),
          el(
            "span",
            { fontWeight: "600", color: "#9ca3af" },
            { textContent: "v1.0.1" },
          ),
        ],
      ),
    );
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootStudio);
  } else {
    bootStudio();
  }
})();

(function () {
  if (window.__ytmForceLyricsHydratorInstalled) return;
  window.__ytmForceLyricsHydratorInstalled = true;

  function clearNode(node) {
    while (node.firstChild) {
      node.removeChild(node.firstChild);
    }
  }

  function createMiniSvg(paths, size) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", String(size || 15));
    svg.setAttribute("height", String(size || 15));
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    paths.forEach((d) => {
      const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
      p.setAttribute("d", d);
      svg.appendChild(p);
    });
    return svg;
  }

  function setStatusText(panel, text) {
    clearNode(panel);
    const msg = document.createElement("div");
    msg.textContent = text;
    Object.assign(msg.style, {
      fontSize: "18px",
      fontWeight: "600",
      color: "rgba(255, 255, 255, 0.65)",
      padding: "24px 0",
    });
    panel.appendChild(msg);
  }

  function parseLrcLines(rawText) {
    const lines = String(rawText || "").split(/\r?\n/);
    const parsed = [];
    const timeRegex = /\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]/g;
    for (const line of lines) {
      const matches = [...line.matchAll(timeRegex)];
      const cleanText = line.replace(timeRegex, "").trim();
      if (
        !cleanText ||
        cleanText.startsWith("by ") ||
        cleanText.startsWith("ti:") ||
        cleanText.startsWith("ar:")
      )
        continue;

      const parts = cleanText
        .split(/\s*\^\s*/)
        .map((s) => s.trim())
        .filter(Boolean);
      const mainText = parts[0] || cleanText;
      const subText = parts.length > 1 ? parts.slice(1).join(" • ") : "";

      if (matches.length > 0) {
        for (const m of matches) {
          const mins = parseInt(m[1], 10) || 0;
          const secs = parseInt(m[2], 10) || 0;
          const msRaw = m[3] || "0";
          const ms = parseInt(msRaw.padEnd(3, "0").slice(0, 3), 10) || 0;
          parsed.push({
            time: mins * 60 + secs + ms / 1000,
            text: mainText,
            subText,
          });
        }
      } else {
        parsed.push({ time: null, text: mainText, subText });
      }
    }
    parsed.sort((a, b) => (a.time ?? 999999) - (b.time ?? 999999));
    return parsed;
  }

  function getSongMetaNow() {
    const playerEl = document.querySelector(".html5-video-player");
    if (
      playerEl &&
      (playerEl.classList.contains("ad-showing") ||
        playerEl.classList.contains("ad-interrupting"))
    ) {
      return { track: "", artist: "" };
    }
    const titleEl = document.querySelector(
      "ytmusic-player-bar .title.ytmusic-player-bar, ytmusic-player-bar yt-formatted-string.title",
    );
    const bylineEl = document.querySelector(
      "ytmusic-player-bar .byline.ytmusic-player-bar",
    );
    let rawTrack = titleEl ? (titleEl.textContent || "").trim() : "";
    let rawArtist = "";
    if (bylineEl) {
      const firstLink = bylineEl.querySelector("a");
      rawArtist = firstLink
        ? (firstLink.textContent || "").trim()
        : (bylineEl.textContent || "").split("•")[0].trim();
    }
    if (
      (!rawTrack || !rawArtist) &&
      navigator.mediaSession &&
      navigator.mediaSession.metadata
    ) {
      rawTrack = rawTrack || navigator.mediaSession.metadata.title || "";
      rawArtist = rawArtist || navigator.mediaSession.metadata.artist || "";
    }
    const track = rawTrack
      .replace(
        /\s*[\(\[]\s*(official|lyrics|lirik|audio|video|mv|visualizer|live|remaster|explicit).*?[\)\]]/gi,
        "",
      )
      .trim();
    const artist = rawArtist.split("•")[0].split("&")[0].split(",")[0].trim();
    return { track, artist };
  }

  function fetchLyricsDirect(artist, track) {
    return new Promise((resolve) => {
      const ev = window.__TAURI__ && window.__TAURI__.event;
      if (!ev || !ev.emit || !ev.listen) {
        resolve(null);
        return;
      }
      const reqId =
        "hyd_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7);
      let done = false;
      let unlistenFn = null;

      const timer = setTimeout(() => {
        if (!done) {
          done = true;
          if (unlistenFn) unlistenFn();
          resolve(null);
        }
      }, 6000);

      ev.listen("ytm-res-lyrics", (event) => {
        const payload = event && event.payload;
        if (!done && payload && payload.reqId === reqId) {
          done = true;
          clearTimeout(timer);
          if (unlistenFn) unlistenFn();
          resolve(payload.lyrics || null);
        }
      })
        .then((u) => {
          unlistenFn = u;
          ev.emit("ytm-req-lyrics", { reqId, artist, track });
        })
        .catch(() => {
          if (!done) {
            done = true;
            clearTimeout(timer);
            resolve(null);
          }
        });
    });
  }

  function getCurrentVolume() {
    const mp = document.getElementById("movie_player");
    if (mp && typeof mp.getVolume === "function") {
      if (typeof mp.isMuted === "function" && mp.isMuted()) return 0;
      const v = Number(mp.getVolume());
      if (!Number.isNaN(v)) return Math.min(1, Math.max(0, v / 100));
    }
    const vid = document.querySelector("video");
    if (vid) {
      return vid.muted ? 0 : Math.min(1, Math.max(0, vid.volume));
    }
    return 1;
  }

  function applyPlayerVolume(vol) {
    const clamped = Math.min(1, Math.max(0, Number(vol) || 0));
    const pct = Math.round(clamped * 100);

    const mp = document.getElementById("movie_player");
    if (mp && typeof mp.setVolume === "function") {
      if (pct === 0) {
        if (typeof mp.mute === "function") mp.mute();
      } else {
        if (
          typeof mp.isMuted === "function" &&
          mp.isMuted() &&
          typeof mp.unMute === "function"
        ) {
          mp.unMute();
        }
        mp.setVolume(pct);
      }
    }

    const vid = document.querySelector("video");
    if (vid) {
      vid.muted = pct === 0;
      vid.volume = clamped;
    }

    const barSlider = document.querySelector(
      "ytmusic-player-bar #volume-slider",
    );
    if (barSlider) {
      barSlider.value = pct;
    }
  }

  let lastNonZeroVolume = 0.8;
  let badgeHideTimer = null;
  let activeGlowTimer = null;

  function ensureVerticalVolumeControl() {
    let wrap = document.getElementById("ytm-vertical-volume-wrap");
    if (wrap) return wrap;

    wrap = document.createElement("div");
    wrap.id = "ytm-vertical-volume-wrap";
    Object.assign(wrap.style, {
      position: "fixed",
      left: "22px",
      top: "16vh",
      height: "36vh",
      width: "36px",
      zIndex: "2147483647",
      display: "none",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "space-between",
      gap: "8px",
      userSelect: "none",
      fontFamily: "Segoe UI, sans-serif",
      opacity: "0.28",
      transition: "opacity 0.25s ease",
    });

    const badge = document.createElement("div");
    badge.id = "ytm-vertical-volume-badge";
    badge.textContent = "100%";
    Object.assign(badge.style, {
      position: "absolute",
      left: "36px",
      top: "50%",
      transform: "translateY(-50%)",
      padding: "3px 8px",
      borderRadius: "8px",
      background: "rgba(15, 17, 24, 0.88)",
      border: "1px solid rgba(255, 255, 255, 0.2)",
      color: "#ffffff",
      fontSize: "11px",
      fontWeight: "700",
      pointerEvents: "none",
      opacity: "0",
      transition: "opacity 0.18s ease",
      whiteSpace: "nowrap",
      boxShadow: "0 4px 16px rgba(0, 0, 0, 0.45)",
    });

    const iconBaseStyle = {
      width: "24px",
      height: "24px",
      border: "none",
      outline: "none",
      borderRadius: "50%",
      background: "transparent",
      color: "rgba(255, 255, 255, 0.78)",
      display: "inline-grid",
      placeItems: "center",
      cursor: "pointer",
      padding: "0",
      opacity: "0",
      transform: "scale(0.82)",
      pointerEvents: "none",
      transition:
        "opacity 0.2s ease, transform 0.2s ease, color 0.15s ease, background 0.15s ease",
    };

    const btnMax = document.createElement("button");
    btnMax.title = "Volume Penuh (100%)";
    Object.assign(btnMax.style, iconBaseStyle);
    btnMax.appendChild(
      createMiniSvg(
        [
          "M11 5L6 9H2v6h4l5 4V5z",
          "M15.54 8.46a5 5 0 0 1 0 7.07",
          "M19.07 4.93a10 10 0 0 1 0 14.14",
        ],
        14,
      ),
    );

    const trackHitArea = document.createElement("div");
    Object.assign(trackHitArea.style, {
      position: "relative",
      flex: "1",
      width: "28px",
      display: "flex",
      justifyContent: "center",
      cursor: "pointer",
    });

    const track = document.createElement("div");
    track.id = "ytm-vertical-volume-track";
    Object.assign(track.style, {
      position: "relative",
      height: "100%",
      width: "3px",
      borderRadius: "999px",
      background: "rgba(255, 255, 255, 0.16)",
      overflow: "visible",
      transition: "width 0.18s ease, background 0.18s ease",
    });

    const fill = document.createElement("div");
    fill.id = "ytm-vertical-volume-fill";
    Object.assign(fill.style, {
      position: "absolute",
      left: "0",
      right: "0",
      bottom: "0",
      height: "100%",
      borderRadius: "999px",
      background: "rgba(255, 255, 255, 0.75)",
      boxShadow: "none",
      transition: "background 0.18s ease, box-shadow 0.2s ease",
      pointerEvents: "none",
    });
    track.appendChild(fill);
    trackHitArea.appendChild(track);

    const btnMute = document.createElement("button");
    btnMute.title = "Mute / Unmute";
    Object.assign(btnMute.style, iconBaseStyle);
    btnMute.appendChild(
      createMiniSvg(["M11 5L6 9H2v6h4l5 4V5z", "M23 9l-6 6", "M17 9l6 6"], 14),
    );

    function setIconsVisible(visible) {
      [btnMax, btnMute].forEach((b) => {
        b.style.opacity = visible ? "1" : "0";
        b.style.transform = visible ? "scale(1)" : "scale(0.82)";
        b.style.pointerEvents = visible ? "auto" : "none";
      });
    }

    let isDragging = false;
    let isHovered = false;

    function setSliderActiveState(active, showIcons) {
      if (active) {
        wrap.style.opacity = "1";
        track.style.width = "5px";
        track.style.background = "rgba(255, 255, 255, 0.26)";
        fill.style.background = "#ffffff";
        fill.style.boxShadow =
          "0 0 10px rgba(255, 255, 255, 0.95), 0 0 22px rgba(255, 255, 255, 0.55)";
        if (showIcons) setIconsVisible(true);
      } else {
        wrap.style.opacity = "0.28";
        track.style.width = "3px";
        track.style.background = "rgba(255, 255, 255, 0.16)";
        fill.style.background = "rgba(255, 255, 255, 0.75)";
        fill.style.boxShadow = "none";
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
        b.style.color = "#ffffff";
        b.style.background = "rgba(255, 255, 255, 0.14)";
      };
      b.onmouseleave = () => {
        const isMuteBtn = b === btnMute;
        const isMutedNow = Math.round(getCurrentVolume() * 100) === 0;
        b.style.color =
          isMuteBtn && isMutedNow ? "#ff5566" : "rgba(255, 255, 255, 0.78)";
        b.style.background = "transparent";
      };
    });

    function showBadgeTemporarily(pct) {
      badge.textContent = pct + "%";
      badge.style.opacity = "1";
      if (badgeHideTimer) clearTimeout(badgeHideTimer);
      badgeHideTimer = setTimeout(() => {
        badge.style.opacity = "0";
      }, 950);
    }

    function setVolumeAndRender(vol, showTip) {
      const clamped = Math.min(1, Math.max(0, vol));
      if (clamped > 0.02) lastNonZeroVolume = clamped;
      applyPlayerVolume(clamped);
      const pct = Math.round(clamped * 100);
      fill.style.height = pct + "%";
      btnMute.style.color = pct === 0 ? "#ff5566" : "rgba(255, 255, 255, 0.78)";
      if (showTip) {
        showBadgeTemporarily(pct);
        pulseGlowTemporarily();
      }
    }

    function updateFromClientY(clientY) {
      const rect = track.getBoundingClientRect();
      if (!rect.height) return;
      const ratio = 1 - (clientY - rect.top) / rect.height;
      setVolumeAndRender(ratio, true);
    }

    wrap.addEventListener("mouseenter", () => {
      isHovered = true;
      setSliderActiveState(true, true);
    });

    wrap.addEventListener("mouseleave", () => {
      isHovered = false;
      if (!isDragging) {
        setSliderActiveState(false, false);
      }
    });

    trackHitArea.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      isDragging = true;
      setSliderActiveState(true, true);
      trackHitArea.setPointerCapture(e.pointerId);
      updateFromClientY(e.clientY);
    });
    trackHitArea.addEventListener("pointermove", (e) => {
      if (!isDragging) return;
      updateFromClientY(e.clientY);
    });
    trackHitArea.addEventListener("pointerup", (e) => {
      if (!isDragging) return;
      isDragging = false;
      if (!isHovered) {
        setSliderActiveState(false, false);
      }
      try {
        trackHitArea.releasePointerCapture(e.pointerId);
      } catch {}
    });

    wrap.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        const cur = getCurrentVolume();
        const delta = e.deltaY < 0 ? 0.05 : -0.05;
        setVolumeAndRender(cur + delta, true);
      },
      { passive: false },
    );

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
      if (node.nodeValue && node.nodeValue.includes("Lyrics not found")) {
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
      if (
        parent &&
        parent !== document.body &&
        parent !== document.documentElement
      ) {
        const hasControls = Boolean(cur.querySelector("button"));
        const siblings = Array.from(parent.children).filter(
          (c) => c !== cur && !c.contains(albumImg),
        );
        const rightCandidate = siblings.find((c) => {
          const rect = c.getBoundingClientRect();
          return rect.width > 120 && rect.height > 120;
        });
        if (hasControls && rightCandidate) {
          return {
            rowContainer: parent,
            leftCol: cur,
            rightCol: rightCandidate,
          };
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
      top: "0px",
      left: "0px",
      width: "100vw",
      height: "100vh",
      overflow: "hidden",
      boxSizing: "border-box",
    });

    let box = albumImg.parentElement;
    while (
      box &&
      box !== overlay &&
      !box.querySelector("button") &&
      (box.textContent || "").trim() === ""
    ) {
      Object.assign(box.style, {
        width: targetSize + "px",
        height: targetSize + "px",
        maxWidth: targetSize + "px",
        maxHeight: targetSize + "px",
        borderRadius: "18px",
        overflow: "hidden",
        boxShadow: "0 22px 56px rgba(0, 0, 0, 0.65)",
        flexShrink: "0",
        margin: "0 auto",
        padding: "0",
      });
      box = box.parentElement;
    }

    Object.assign(albumImg.style, {
      width: targetSize + "px",
      height: targetSize + "px",
      maxWidth: targetSize + "px",
      maxHeight: targetSize + "px",
      objectFit: "cover",
      borderRadius: "18px",
      boxShadow: "0 22px 56px rgba(0, 0, 0, 0.65)",
      display: "block",
    });

    const split = findTwoColumnSplit(overlay, albumImg);
    if (split) {
      const { rowContainer, leftCol, rightCol } = split;

      Object.assign(rowContainer.style, {
        display: "flex",
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        width: "100vw",
        height: "calc(100vh - 32px)",
        marginTop: "32px",
        padding: "0",
        gap: "0",
        boxSizing: "border-box",
        overflow: "hidden",
        position: "relative",
        top: "0",
        transform: "none",
      });

      Object.assign(leftCol.style, {
        width: "50vw",
        maxWidth: "50vw",
        flex: "0 0 50vw",
        height: "100%",
        maxHeight: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "12px 24px 12px 56px",
        boxSizing: "border-box",
        overflow: "visible",
        margin: "0",
        position: "relative",
        top: "0",
        left: "0",
        transform: "none",
        background: "transparent",
        border: "none",
        boxShadow: "none",
      });

      Array.from(leftCol.children).forEach((child) => {
        if (child.contains(albumImg) && child.querySelector("button")) {
          Object.assign(child.style, {
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            width: targetSize + "px",
            maxWidth: targetSize + "px",
            padding: "0",
            margin: "0",
            background: "transparent",
            border: "none",
            boxShadow: "none",
            position: "relative",
            top: "0",
            transform: "none",
          });
          Array.from(child.children).forEach((grandChild) => {
            if (!grandChild.contains(albumImg)) {
              grandChild.style.width = targetSize + "px";
              grandChild.style.maxWidth = targetSize + "px";
              grandChild.style.boxSizing = "border-box";
            }
          });
        } else if (!child.contains(albumImg)) {
          child.style.width = targetSize + "px";
          child.style.maxWidth = targetSize + "px";
          child.style.boxSizing = "border-box";
        }
      });

      Object.assign(rightCol.style, {
        width: "50vw",
        maxWidth: "50vw",
        flex: "0 0 50vw",
        height: "100%",
        background: "transparent",
        border: "none",
        boxShadow: "none",
        backdropFilter: "none",
        opacity: "0",
        visibility: "hidden",
        pointerEvents: "none",
      });
    }

    return albumImg.getBoundingClientRect();
  }

  function findFullScreenOverlayAndAlbumImg() {
    const allDivs = document.querySelectorAll("div, section");
    for (const el of allDivs) {
      if (
        el.id === "ytm-custom-titlebar" ||
        el.id === "ytm-studio-drawer" ||
        el.id === "ytm-synced-lyrics-panel" ||
        el.id === "ytm-vertical-volume-wrap" ||
        el.id === "ytm-btn-click-fx-layer"
      )
        continue;

      // Abaikan seluruh elemen halaman pemutar biasa di dalam <ytmusic-app>
      if (el.closest("ytmusic-app")) continue;

      const cs = getComputedStyle(el);
      if (
        cs.position !== "fixed" ||
        cs.display === "none" ||
        cs.visibility === "hidden" ||
        parseFloat(cs.opacity || "1") < 0.1
      )
        continue;

      const r = el.getBoundingClientRect();
      const z = parseInt(cs.zIndex || "0", 10);
      if (
        r.width < window.innerWidth * 0.92 ||
        r.height < window.innerHeight * 0.92 ||
        z < 999
      )
        continue;

      // Overlay Full-Screen Lyrics wajib memiliki tombol kontrol pemutar di dalamnya
      if (!el.querySelector("button")) continue;

      const taggedImg = el.querySelector('img[data-ytm-fs-album="1"]');
      if (taggedImg) {
        const updatedRect = applyBalancedTwoColumnLayout(el, taggedImg);
        return { overlay: el, albumRect: updatedRect };
      }

      const imgs = el.querySelectorAll("img");
      for (const img of imgs) {
        const ir = img.getBoundingClientRect();
        if (
          ir.width >= 140 &&
          ir.height >= 140 &&
          ir.left < window.innerWidth * 0.5
        ) {
          img.dataset.ytmFsAlbum = "1";
          const updatedRect = applyBalancedTwoColumnLayout(el, img);
          return { overlay: el, albumRect: updatedRect };
        }
      }
    }
    return null;
  }

  function ensureLyricsPanel() {
    let panel = document.getElementById("ytm-synced-lyrics-panel");
    if (!panel) {
      panel = document.createElement("div");
      panel.id = "ytm-synced-lyrics-panel";
      document.body.appendChild(panel);
    }
    Object.assign(panel.style, {
      position: "fixed",
      top: "56px",
      left: "50vw",
      right: "36px",
      height: "calc(100vh - 96px)",
      overflowY: "auto",
      padding: "40px 36px 64px 24px",
      zIndex: "2147483647",
      background: "transparent",
      color: "#ffffff",
      fontFamily: "Segoe UI, sans-serif",
      boxSizing: "border-box",
      scrollbarWidth: "none",
      maskImage:
        "linear-gradient(to bottom, transparent 0%, black 7%, black 90%, transparent 100%)",
      webkitMaskImage:
        "linear-gradient(to bottom, transparent 0%, black 7%, black 90%, transparent 100%)",
    });
    return panel;
  }

  let currentKey = "";
  let busy = false;
  let activeRows = [];
  let lastActiveIdx = -1;

  async function syncFullScreenExperience() {
    return;
    const titlebar = document.getElementById("ytm-custom-titlebar");
    if (titlebar) titlebar.style.zIndex = "2147483647";

    const wrap = ensureVerticalVolumeControl();
    const panel = ensureLyricsPanel();
    const found = findFullScreenOverlayAndAlbumImg();

    if (!found) {
      wrap.style.display = "none";
      panel.style.display = "none";
      return;
    }

    wrap.style.display = "flex";
    if (found.albumRect && found.albumRect.width > 0) {
      const leftPos = Math.max(16, Math.round(found.albumRect.left - 58));
      wrap.style.left = leftPos + "px";
      wrap.style.top = Math.round(found.albumRect.top) + "px";
      wrap.style.height = Math.round(found.albumRect.height) + "px";
    }

    const fill = document.getElementById("ytm-vertical-volume-fill");
    if (fill) {
      const pct = Math.round(getCurrentVolume() * 100);
      fill.style.height = pct + "%";
    }

    panel.style.left = "50vw";
    panel.style.display = "block";

    const meta = getSongMetaNow();
    if (!meta.track) return;
    const key = meta.track + "||" + meta.artist;

    if (key === currentKey && panel.dataset.ready === "1") {
    }

    if (busy) return;
    busy = true;
    currentKey = key;
    lastActiveIdx = -1;
    panel.dataset.ready = "0";
    setStatusText(panel, "Mengambil lirik untuk " + meta.track + "...");

    const raw = await fetchLyricsDirect(meta.artist, meta.track);
    if (!raw) {
      setStatusText(panel, "Lyrics not found for this track.");
      panel.dataset.ready = "1";
      busy = false;
      return;
    }

    const lines = parseLrcLines(raw);
    clearNode(panel);
    activeRows = lines.map((item) => {
      const row = document.createElement("div");
      Object.assign(row.style, {
        padding: item.subText ? "11px 0" : "10px 0",
        cursor: item.time !== null ? "pointer" : "default",
        transition: "transform 0.25s ease",
        transformOrigin: "left center",
      });

      const mainEl = document.createElement("div");
      mainEl.textContent = item.text;
      Object.assign(mainEl.style, {
        fontSize: "23px",
        lineHeight: "1.4",
        fontWeight: "700",
        color: "rgba(255, 255, 255, 0.35)",
        textShadow: "none",
        transition: "color 0.25s ease, text-shadow 0.25s ease",
      });
      row.appendChild(mainEl);

      let subEl = null;
      if (item.subText) {
        subEl = document.createElement("div");
        subEl.textContent = item.subText;
        Object.assign(subEl.style, {
          marginTop: "3px",
          fontSize: "15.5px",
          lineHeight: "1.35",
          fontWeight: "500",
          color: "rgba(255, 255, 255, 0.24)",
          textShadow: "none",
          transition: "color 0.25s ease, text-shadow 0.25s ease",
        });
        row.appendChild(subEl);
      }

      if (item.time !== null) {
        row.onclick = () => {
          const v = document.querySelector("video");
          if (v) v.currentTime = item.time;
        };
      }
      panel.appendChild(row);
      return { el: row, mainEl, subEl, time: item.time };
    });
    panel.dataset.ready = "1";
    busy = false;
  }

  setInterval(() => {
    syncFullScreenExperience();

    const panel = document.getElementById("ytm-synced-lyrics-panel");
    if (!panel || panel.style.display === "none" || activeRows.length === 0)
      return;
    const video = document.querySelector("video");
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
        r.el.style.transform = "scale(1.03)";
        r.mainEl.style.color = "#ffffff";
        r.mainEl.style.textShadow =
          "0 0 12px rgba(255, 255, 255, 0.85), 0 0 28px rgba(255, 255, 255, 0.45), 0 0 48px rgba(255, 255, 255, 0.25)";
        if (r.subEl) {
          r.subEl.style.color = "rgba(255, 255, 255, 0.78)";
          r.subEl.style.textShadow = "0 0 10px rgba(255, 255, 255, 0.35)";
        }
        r.el.scrollIntoView({ behavior: "smooth", block: "center" });
      } else {
        r.el.style.transform = "scale(1)";
        r.mainEl.style.color = "rgba(255, 255, 255, 0.35)";
        r.mainEl.style.textShadow = "none";
        if (r.subEl) {
          r.subEl.style.color = "rgba(255, 255, 255, 0.24)";
          r.subEl.style.textShadow = "none";
        }
      }
    });
  }, 250);
})();

/* === YTM_CUSTOM_ICONS_START === */
(function () {
  if (window.__ytmCustomSvgIconsInstalled) return;
  window.__ytmCustomSvgIconsInstalled = true;

  const SVG_NS = "http://www.w3.org/2000/svg";

  function clearEl(el) {
    while (el && el.firstChild) {
      el.removeChild(el.firstChild);
    }
  }

  // Ikon 1: Full-Screen Lyrics (4 siku bingkai + 3 baris lirik + not balok)
  function createFullScreenLyricsSvg(size) {
    const s = size || 20;
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", String(s));
    svg.setAttribute("height", String(s));
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.style.display = "block";
    svg.style.pointerEvents = "none";

    const paths = [
      // 4 siku frame full-screen
      "M3.5 7.5V5A1.5 1.5 0 0 1 5 3.5h2.5",
      "M16.5 3.5H19A1.5 1.5 0 0 1 20.5 5v2.5",
      "M20.5 16.5V19a1.5 1.5 0 0 1-1.5 1.5h-2.5",
      "M7.5 20.5H5A1.5 1.5 0 0 1 3.5 19v-2.5",
      // 3 baris lirik di sisi kiri
      "M6.8 9.2h5.4",
      "M6.8 12h5.4",
      "M6.8 14.8h4.2",
      // Tangkai & bendera not balok di sisi kanan
      "M16.45 15.8V8.1l2.7 1.35v2.05",
    ];

    paths.forEach((d) => {
      const p = document.createElementNS(SVG_NS, "path");
      p.setAttribute("d", d);
      svg.appendChild(p);
    });

    const noteHead = document.createElementNS(SVG_NS, "circle");
    noteHead.setAttribute("cx", "14.4");
    noteHead.setAttribute("cy", "15.8");
    noteHead.setAttribute("r", "2.05");
    svg.appendChild(noteHead);

    return svg;
  }

  // Ikon 1B: Music History (Jam riwayat + not balok musik)
  function createMusicHistorySvg(size) {
    const s = size || 19;
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", String(s));
    svg.setAttribute("height", String(s));
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.style.display = "block";
    svg.style.pointerEvents = "none";

    const paths = [
      "M3.2 12a8.8 8.8 0 1 0 2.6-6.2L3.2 8.4",
      "M3.2 3.8v4.6h4.6",
      "M12.5 15.2V8.8l3.5 1.1v1.8",
    ];
    paths.forEach((d) => {
      const p = document.createElementNS(SVG_NS, "path");
      p.setAttribute("d", d);
      svg.appendChild(p);
    });

    const noteHead = document.createElementNS(SVG_NS, "circle");
    noteHead.setAttribute("cx", "10.8");
    noteHead.setAttribute("cy", "15.2");
    noteHead.setAttribute("r", "1.75");
    svg.appendChild(noteHead);

    return svg;
  }

  // Ikon 2: Browser Plugin / Extension Puzzle Piece
  function createPluginPuzzleSvg(size) {
    const s = size || 19;
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", String(s));
    svg.setAttribute("height", String(s));
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "1.9");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.style.display = "block";
    svg.style.pointerEvents = "none";

    const puzzlePath = document.createElementNS(SVG_NS, "path");
    puzzlePath.setAttribute(
      "d",
      "M6.5 6H9.8a2.3 2.3 0 1 1 4.4 0H17.5A1.5 1.5 0 0 1 19 7.5v3.3a2.3 2.3 0 1 1 0 4.4v3.3a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 18.5v-3.3a2.3 2.3 0 1 0 0-4.4V7.5A1.5 1.5 0 0 1 6.5 6Z",
    );
    svg.appendChild(puzzlePath);

    return svg;
  }

  function getButtonHintText(btn) {
    return [
      btn.id || "",
      btn.className || "",
      btn.getAttribute("title") || "",
      btn.getAttribute("aria-label") || "",
      btn.dataset ? btn.dataset.tooltip || btn.dataset.action || "" : "",
    ]
      .join(" ")
      .toLowerCase();
  }

  function replaceButtonIcon(btn, svgFactory, tag) {
    if (!btn || btn.dataset.ytmUpgradedIcon === tag) return;
    const oldSvg = btn.querySelector("svg");
    let size = 19;
    if (oldSvg) {
      const w = parseInt(oldSvg.getAttribute("width") || "0", 10);
      if (w >= 14 && w <= 26) size = w;
    }
    // Pertahankan teks label jika tombol memang memakai teks + ikon
    const hasTextLabel = Array.from(btn.childNodes).some(
      (n) =>
        n.nodeType === Node.TEXT_NODE &&
        n.nodeValue &&
        n.nodeValue.trim().length > 0,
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
      if (
        btn.closest("#ytm-vertical-volume-wrap") ||
        btn.closest("#ytm-synced-lyrics-panel")
      )
        return;

      const hint = getButtonHintText(btn);
      const rect = btn.getBoundingClientRect();
      const inTopArea =
        rect.top >= 0 && rect.top <= 115 && rect.width > 16 && rect.width < 140;
      const inPlayerBar = Boolean(btn.closest("ytmusic-player-bar"));

      // 0. Deteksi tombol Played Music History
      if (btn.id === "ytm-history-btn") {
        replaceButtonIcon(btn, createMusicHistorySvg, "music-history");
        return;
      }

      // 1. Deteksi tombol Full-Screen Lyrics
      const isFsLyricsBtn =
        /ytm.*(full|fs|lyric|lirik)/i.test(btn.id || "") ||
        /(full\s*-?\s*screen\s*(lyric|lirik)?|layar\s*penuh|synced\s*lyric|lirik\s*layar\s*penuh)/i.test(
          hint,
        );

      if (isFsLyricsBtn && (inTopArea || inPlayerBar)) {
        replaceButtonIcon(btn, createFullScreenLyricsSvg, "fs-lyrics");
        return;
      }

      // 2. Deteksi tombol Studio / Customization / Plugins
      const isStudioPluginBtn =
        /ytm.*(studio|plugin|custom|kustom|addon|ext)/i.test(btn.id || "") ||
        /(studio|plugin|kustom|customiz|ekstensi|extension|tampilan)/i.test(
          hint,
        );

      if (isStudioPluginBtn && inTopArea) {
        replaceButtonIcon(btn, createPluginPuzzleSvg, "plugin-puzzle");
        return;
      }

      // 3. Fallback deteksi tombol custom di kanan top navbar (sebelah mic / cast)
      if (
        inTopArea &&
        btn.querySelector("svg") &&
        !btn.closest("ytmusic-nav-bar #left-content") &&
        !btn.closest("ytmusic-search-box")
      ) {
        const svgEl = btn.querySelector("svg");
        const innerMarkup = svgEl ? svgEl.outerHTML : "";
        // Tombol Studio/Customisasi sebelumnya memakai ikon sliders/equalizer (3 garis vertikal/horizontal)
        const looksLikeSliders =
          /line|M4\s*21|M12\s*21|M20\s*21|M3\s*6h18|M4\s*8h16/i.test(
            innerMarkup,
          ) && !/search|mic|cast|close|minimize|maximize/i.test(hint);
        if (looksLikeSliders && !btn.dataset.ytmUpgradedIcon) {
          replaceButtonIcon(btn, createPluginPuzzleSvg, "plugin-puzzle");
        }
      }
    });
  }

  if (document.body) {
    upgradeCustomButtons();
  } else {
    window.addEventListener("DOMContentLoaded", upgradeCustomButtons, {
      once: true,
    });
  }

  const obs = new MutationObserver(() => upgradeCustomButtons());
  if (document.documentElement) {
    obs.observe(document.documentElement, { childList: true, subtree: true });
  }
  setInterval(upgradeCustomButtons, 800);
})();
/* === YTM_CUSTOM_ICONS_END === */

/* === YTM_CUSTOMIZER_POLISH_START === */
(function () {
  if (window.__ytmCustomizerPolishInstalled) return;
  window.__ytmCustomizerPolishInstalled = true;

  const TEXT_MAP = new Map([
    ["TEMA & TRANSPARANSI", "THEME & TRANSPARENCY"],
    ["Zoom Tampilan (UI Scale)", "UI Scale"],
    ["LAYOUT & HIDE MENU (LIVE)", "LAYOUT & VISIBILITY (LIVE)"],
    ["Sembunyikan Menu Upgrade", "Hide Upgrade Menu"],
    [
      "Sembunyikan Mini-Player (Pojok Kanan)",
      "Hide Mini-Player (Bottom Right)",
    ],
    ["Sembunyikan Sidebar Kiri (Clean)", "Hide Left Sidebar (Clean)"],
    ["Audio-Only (Sembunyikan Video)", "Audio-Only (Hide Video)"],
    ["Sembunyikan Tombol Cast", "Hide Cast Button"],
    ["ADD-ON & PLUGINS", "ADD-ONS & PLUGINS"],
    ["Buka Folder Plugin", "Open Plugins Folder"],
    ["Gelap Standar", "Standard Dark"],
    ["Hitam Pekat (OLED)", "Pure OLED Black"],
    ["Kaca Transparan", "Frosted Glass"],
  ]);

  function clearEl(el) {
    while (el && el.firstChild) {
      el.removeChild(el.firstChild);
    }
  }

  function injectCustomizerAndScaleCss() {
    if (document.getElementById("ytm-customizer-polish-css")) return;
    const style = document.createElement("style");
    style.id = "ytm-customizer-polish-css";
    style.appendChild(
      document.createTextNode(
        [
          "/* Blend Studio Customizer font & surfaces with YouTube Music */",
          "#ytm-studio-drawer, #ytm-studio-drawer * {",
          '  font-family: "Roboto", "YouTube Sans", -apple-system, BlinkMacSystemFont, sans-serif !important;',
          "  letter-spacing: 0.01em;",
          "}",
          "#ytm-studio-drawer {",
          "  background: rgba(15, 15, 17, 0.94) !important;",
          "  backdrop-filter: blur(28px) saturate(170%) !important;",
          "  border-left: 1px solid rgba(255, 255, 255, 0.09) !important;",
          "  box-shadow: -16px 0 44px rgba(0, 0, 0, 0.65) !important;",
          "}",
          "#ytm-studio-drawer select {",
          "  background-color: rgba(255, 255, 255, 0.06) !important;",
          "  border: 1px solid rgba(255, 255, 255, 0.12) !important;",
          "  border-radius: 10px !important;",
          "  color: #f1f1f1 !important;",
          "  font-size: 13px !important;",
          "  font-weight: 500 !important;",
          "  padding: 9px 12px !important;",
          "  transition: border-color 0.18s ease, background-color 0.18s ease !important;",
          "}",
          "#ytm-studio-drawer select:hover {",
          "  background-color: rgba(255, 255, 255, 0.09) !important;",
          "  border-color: rgba(255, 255, 255, 0.22) !important;",
          "}",
          "/* Modern sleek UI Scale range slider */",
          '#ytm-studio-drawer input[type="range"] {',
          "  -webkit-appearance: none !important;",
          "  appearance: none !important;",
          "  height: 6px !important;",
          "  border-radius: 999px !important;",
          "  background: linear-gradient(90deg, #ff2a55 0%, #ff5e7e var(--ytm-slider-pct, 40%), rgba(255, 255, 255, 0.14) var(--ytm-slider-pct, 40%), rgba(255, 255, 255, 0.14) 100%) !important;",
          "  outline: none !important;",
          "  border: none !important;",
          "  cursor: pointer !important;",
          "  margin: 0 4px !important;",
          "  transition: filter 0.15s ease !important;",
          "}",
          '#ytm-studio-drawer input[type="range"]:hover {',
          "  filter: brightness(1.08);",
          "}",
          '#ytm-studio-drawer input[type="range"]::-webkit-slider-thumb {',
          "  -webkit-appearance: none !important;",
          "  appearance: none !important;",
          "  width: 15px !important;",
          "  height: 15px !important;",
          "  border-radius: 50% !important;",
          "  background: #ffffff !important;",
          "  border: 2.5px solid #ff2a55 !important;",
          "  box-shadow: 0 0 10px rgba(255, 42, 85, 0.72), 0 2px 6px rgba(0, 0, 0, 0.55) !important;",
          "  cursor: grab !important;",
          "  transition: transform 0.15s ease, box-shadow 0.15s ease !important;",
          "}",
          '#ytm-studio-drawer input[type="range"]::-webkit-slider-thumb:hover {',
          "  transform: scale(1.18) !important;",
          "  box-shadow: 0 0 15px rgba(255, 42, 85, 0.95), 0 2px 8px rgba(0, 0, 0, 0.65) !important;",
          "}",
          '#ytm-studio-drawer input[type="range"]::-webkit-slider-thumb:active {',
          "  cursor: grabbing !important;",
          "  transform: scale(1.06) !important;",
          "}",
          "/* Sleek stepper & reset buttons */",
          "#ytm-studio-drawer .ytm-polished-scale-btn {",
          "  background: rgba(255, 255, 255, 0.07) !important;",
          "  border: 1px solid rgba(255, 255, 255, 0.12) !important;",
          "  border-radius: 8px !important;",
          "  color: #f1f1f1 !important;",
          "  font-size: 12px !important;",
          "  font-weight: 600 !important;",
          "  min-width: 28px !important;",
          "  height: 28px !important;",
          "  padding: 0 8px !important;",
          "  display: inline-flex !important;",
          "  align-items: center !important;",
          "  justify-content: center !important;",
          "  cursor: pointer !important;",
          "  transition: background 0.15s ease, border-color 0.15s ease, transform 0.12s ease !important;",
          "}",
          "#ytm-studio-drawer .ytm-polished-scale-btn:hover {",
          "  background: rgba(255, 255, 255, 0.14) !important;",
          "  border-color: rgba(255, 255, 255, 0.24) !important;",
          "}",
          "#ytm-studio-drawer .ytm-polished-scale-btn:active {",
          "  transform: scale(0.95) !important;",
          "}",
        ].join("\n"),
      ),
    );
    (document.head || document.documentElement).appendChild(style);
  }

  function detectCurrentUiScale() {
    const appEl = document.querySelector("ytmusic-app");
    const candidates = [
      appEl && appEl.style ? parseFloat(appEl.style.zoom) : NaN,
      document.body && document.body.style
        ? parseFloat(document.body.style.zoom)
        : NaN,
      document.documentElement && document.documentElement.style
        ? parseFloat(document.documentElement.style.zoom)
        : NaN,
    ];
    for (const v of candidates) {
      if (!Number.isNaN(v) && v >= 0.5 && v <= 2.0) return v;
    }

    const slider = document.querySelector(
      '#ytm-studio-drawer input[type="range"]',
    );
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
    const playerBar = document.querySelector("ytmusic-player-bar");
    let isFloatingGlass = false;
    if (playerBar) {
      const cs = getComputedStyle(playerBar);
      const br = parseFloat(cs.borderTopLeftRadius || "0");
      const btm = parseFloat(cs.bottom || "0");
      isFloatingGlass = br >= 8 || btm >= 4;
    }

    if (scale === lastAppliedScale && isFloatingGlass === lastFloatingState)
      return;
    lastAppliedScale = scale;
    lastFloatingState = isFloatingGlass;

    let gapStyle = document.getElementById("ytm-uiscale-gap-fix-css");
    if (!gapStyle) {
      gapStyle = document.createElement("style");
      gapStyle.id = "ytm-uiscale-gap-fix-css";
      (document.head || document.documentElement).appendChild(gapStyle);
    }
    clearEl(gapStyle);

    if (Math.abs(scale - 1) < 0.001) return;

    const invW = "calc(100vw / " + scale + ")";
    const invH = "calc(100vh / " + scale + ")";
    const playerRules = isFloatingGlass
      ? [
          "ytmusic-player-bar {",
          "  position: fixed !important;",
          "  left: 16px !important;",
          "  right: auto !important;",
          "  bottom: 12px !important;",
          "  width: calc((" + invW + ") - 32px) !important;",
          "  max-width: none !important;",
          "  box-sizing: border-box !important;",
          "}",
        ].join("\n")
      : [
          "ytmusic-player-bar {",
          "  position: fixed !important;",
          "  left: 0px !important;",
          "  right: auto !important;",
          "  bottom: 0px !important;",
          "  width: " + invW + " !important;",
          "  max-width: none !important;",
          "  margin: 0 !important;",
          "  box-sizing: border-box !important;",
          "}",
        ].join("\n");

    gapStyle.appendChild(
      document.createTextNode(
        [
          "html, body, ytmusic-app, ytmusic-app-layout {",
          "  width: " + invW + " !important;",
          "  min-height: " + invH + " !important;",
          "  overflow-x: hidden !important;",
          "}",
          "ytmusic-nav-bar {",
          "  width: " + invW + " !important;",
          "  left: 0px !important;",
          "  right: auto !important;",
          "}",
          "#guide-wrapper, tp-yt-app-drawer#guide {",
          "  height: calc((" + invH + ") - 64px) !important;",
          "}",
          playerRules,
        ].join("\n"),
      ),
    );
  }

  function updateSliderVisualFill(slider) {
    if (!slider) return;
    const min = parseFloat(slider.min || "50");
    const max = parseFloat(slider.max || "150");
    const val = parseFloat(slider.value || "100");
    const pct =
      max > min
        ? Math.min(100, Math.max(0, ((val - min) / (max - min)) * 100))
        : 50;
    slider.style.setProperty("--ytm-slider-pct", pct.toFixed(1) + "%");
  }

  function polishStudioDrawer() {
    const drawer = document.getElementById("ytm-studio-drawer");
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
        slider.dataset.ytmPolished = "1";
        slider.addEventListener("input", () => {
          updateSliderVisualFill(slider);
          fixFooterBarScaleGap();
        });
        slider.addEventListener("change", () => {
          updateSliderVisualFill(slider);
          fixFooterBarScaleGap();
        });
      }

      const row = slider.parentElement;
      if (row) {
        row.querySelectorAll("button").forEach((btn) => {
          btn.classList.add("ytm-polished-scale-btn");
          if (!btn.dataset.ytmScaleHooked) {
            btn.dataset.ytmScaleHooked = "1";
            btn.addEventListener("click", () => {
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
    drawer.querySelectorAll("span, div").forEach((el) => {
      if (
        el.children.length === 0 &&
        /^\d{2,3}%$/.test((el.textContent || "").trim())
      ) {
        Object.assign(el.style, {
          fontVariantNumeric: "tabular-nums",
          fontWeight: "700",
          fontSize: "12px",
          color: "#ff4d73",
          background: "rgba(255, 42, 85, 0.14)",
          border: "1px solid rgba(255, 42, 85, 0.28)",
          borderRadius: "6px",
          padding: "2px 7px",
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
    window.addEventListener("DOMContentLoaded", runAll, { once: true });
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
      attributeFilter: ["style", "class"],
    });
  }
  setInterval(runAll, 400);
})();
/* === YTM_CUSTOMIZER_POLISH_END === */

/* === YTM_FORCE_EXIT_START === */
(function () {
  if (window.__ytmForceExitHookInstalled) return;
  window.__ytmForceExitHookInstalled = true;

  function triggerAppExit() {
    const tauri = window.__TAURI__;
    if (tauri && tauri.core && typeof tauri.core.invoke === "function") {
      tauri.core.invoke("ytm_force_exit").catch(() => {});
    } else if (tauri && typeof tauri.invoke === "function") {
      tauri.invoke("ytm_force_exit").catch(() => {});
    }
    try {
      if (
        tauri &&
        tauri.window &&
        typeof tauri.window.getCurrentWindow === "function"
      ) {
        tauri.window.getCurrentWindow().close();
      }
    } catch (_) {}
    try {
      window.close();
    } catch (_) {}
  }

  document.addEventListener(
    "click",
    function (e) {
      const btn =
        e.target && e.target.closest
          ? e.target.closest('button, [role="button"]')
          : null;
      if (!btn) return;

      const rect = btn.getBoundingClientRect();
      const inCustomTitlebar = Boolean(btn.closest("#ytm-custom-titlebar"));
      const isTopRightCorner =
        rect.top >= 0 &&
        rect.top <= 34 &&
        rect.right >= window.innerWidth - 52 &&
        rect.width <= 52;

      if (!inCustomTitlebar && !isTopRightCorner) return;

      const txt = (btn.textContent || "").trim();
      const hint = [
        btn.id || "",
        btn.className || "",
        btn.getAttribute("title") || "",
        btn.getAttribute("aria-label") || "",
      ]
        .join(" ")
        .toLowerCase();

      const isCloseBtn =
        txt === "×" ||
        txt === "✕" ||
        txt === "✖" ||
        txt.toLowerCase() === "x" ||
        /close|exit|quit|tutup/.test(hint) ||
        (isTopRightCorner && !/min|max|restore|–|-|□/.test(txt + " " + hint));

      if (isCloseBtn) {
        e.preventDefault();
        e.stopImmediatePropagation();
        triggerAppExit();
      }
    },
    true,
  );
})();
/* === YTM_FORCE_EXIT_END === */

/* === YTM_TASKBAR_SYNC_START === */
(function () {
  if (window.__ytmTaskbarThumbSyncInstalled) return;
  window.__ytmTaskbarThumbSyncInstalled = true;

  let lastSentState = null;

  function pushPlayingState(isPlaying) {
    if (lastSentState === isPlaying) return;
    lastSentState = isPlaying;

    const tauri = window.__TAURI__;
    if (tauri && tauri.event && typeof tauri.event.emit === "function") {
      tauri.event
        .emit("ytm-thumb-playing", { playing: isPlaying })
        .catch(() => {});
    }
    if (tauri && tauri.core && typeof tauri.core.invoke === "function") {
      tauri.core
        .invoke("ytm_set_thumb_playing", { playing: isPlaying })
        .catch(() => {});
    } else if (tauri && typeof tauri.invoke === "function") {
      tauri
        .invoke("ytm_set_thumb_playing", { playing: isPlaying })
        .catch(() => {});
    }
  }

  function detectIsPlayingNow() {
    const ppHost = document.querySelector(
      "ytmusic-player-bar #play-pause-button",
    );
    const ppInner = ppHost
      ? ppHost.querySelector("button, tp-yt-paper-icon-button")
      : null;
    const label = [
      ppHost ? ppHost.getAttribute("title") || "" : "",
      ppHost ? ppHost.getAttribute("aria-label") || "" : "",
      ppInner ? ppInner.getAttribute("title") || "" : "",
      ppInner ? ppInner.getAttribute("aria-label") || "" : "",
    ]
      .join(" ")
      .toLowerCase();

    if (label.includes("pause") || label.includes("jeda")) return true;
    if (label.includes("play") || label.includes("putar")) return false;

    const videos = document.querySelectorAll("video");
    for (let i = 0; i < videos.length; i++) {
      const v = videos[i];
      if (!v.paused && !v.ended && v.currentTime > 0) {
        return true;
      }
    }
    return false;
  }

  function bindVideoEvents() {
    const videos = document.querySelectorAll("video");
    videos.forEach((video) => {
      if (!video.dataset.ytmThumbHooked) {
        video.dataset.ytmThumbHooked = "1";
        video.addEventListener("play", () => pushPlayingState(true));
        video.addEventListener("playing", () => pushPlayingState(true));
        video.addEventListener("pause", () => pushPlayingState(false));
        video.addEventListener("ended", () => pushPlayingState(false));
      }
    });

    pushPlayingState(detectIsPlayingNow());
  }

  setInterval(bindVideoEvents, 250);
})();
/* === YTM_TASKBAR_SYNC_END === */

/* === YTM_ALBUM_MOTION_FX_START === */
// Album-Motion-FX Plugin for D-Music Studio
(function () {
  if (window.__ytmAlbumMotionFxInstalled) return;
  window.__ytmAlbumMotionFxInstalled = true;

  const STORAGE_KEY = "ytm_plugin_album_motion_fx";
  const PRESET_KEY = "ytm_plugin_album_motion_preset";

  window.__YTM_ALBUM_PRESETS = [
    { id: "flip3d", label: "1. 3D Card Flip (180°)" },
    { id: "prism", label: "2. Holographic Prism Sweep" },
    { id: "iris", label: "3. Iris Aperture Reveal" },
    { id: "unfold", label: "4. 3D Hinged Unfold" },
    { id: "glitch", label: "5. Real Digital Glitch (RGB Slice)" },
    { id: "zoom", label: "6. Deep Exponential Zoom" },
  ];

  function getActivePreset() {
    const cfg = window.__ytmReadCachedStudioCfg();
    const fromCfg =
      cfg && typeof cfg.albumMotionPreset === "string"
        ? cfg.albumMotionPreset
        : "";
    const val = fromCfg || window.localStorage.getItem(PRESET_KEY) || "flip3d";
    if (window.__YTM_ALBUM_PRESETS.some((p) => p.id === val)) return val;
    return "flip3d";
  }

  function isMotionEnabled() {
    if (typeof window.__ytmIsPluginEnabled === "function") {
      return window.__ytmIsPluginEnabled("Album-Motion-FX.js");
    }
    return window.localStorage.getItem(STORAGE_KEY) !== "0";
  }

  function ensureMotionStyles() {
    let style = document.getElementById("ytm-album-motion-fx-css");
    if (!style) {
      style = document.createElement("style");
      style.id = "ytm-album-motion-fx-css";
      (document.head || document.documentElement).appendChild(style);
    }
    while (style.firstChild) style.removeChild(style.firstChild);

    style.appendChild(
      document.createTextNode(
        [
          "ytmusic-player-page ytmusic-player,",
          "ytmusic-player-page #player {",
          "  position: relative !important;",
          "  background: transparent !important;",
          "  background-color: transparent !important;",
          "  overflow: visible !important;",
          "}",
          "ytmusic-player-page #song-image,",
          "ytmusic-player-page #song-media-window {",
          "  background: transparent !important;",
          "  background-color: transparent !important;",
          "  border-radius: 16px !important;",
          "  overflow: hidden !important;",
          "}",
          "#ytm-album-art-stage {",
          "  position: absolute !important;",
          "  inset: 0 !important;",
          "  width: 100% !important;",
          "  height: 100% !important;",
          "  border-radius: 16px !important;",
          "  overflow: hidden !important;",
          "  background: #141419 !important;",
          "  box-shadow: 0 22px 54px rgba(0, 0, 0, 0.65) !important;",
          "  z-index: 12 !important;",
          "  pointer-events: none !important;",
          "  transition: box-shadow 0.4s ease !important;",
          "}",
          "#ytm-album-art-img {",
          "  display: block !important;",
          "  width: 100% !important;",
          "  height: 100% !important;",
          "  object-fit: cover !important;",
          "  border-radius: inherit !important;",
          "  opacity: 1 !important;",
          "  visibility: visible !important;",
          "}",
          "html.ytm-motion-active ytmusic-two-row-item-renderer,",
          "html.ytm-motion-active ytmusic-responsive-list-item-renderer {",
          "  transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1), background-color 0.22s ease !important;",
          "}",
          "html.ytm-motion-active ytmusic-two-row-item-renderer:hover {",
          "  transform: translateY(-3px) scale(1.022) !important;",
          "}",
        ].join("\n"),
      ),
    );
  }

  function getCoverImageUrl() {
    if (
      navigator.mediaSession &&
      navigator.mediaSession.metadata &&
      Array.isArray(navigator.mediaSession.metadata.artwork)
    ) {
      const arts = navigator.mediaSession.metadata.artwork;
      for (let i = arts.length - 1; i >= 0; i--) {
        if (
          arts[i] &&
          arts[i].src &&
          !arts[i].src.startsWith("data:image/gif")
        ) {
          return arts[i].src;
        }
      }
    }
    const barImg = document.querySelector(
      "ytmusic-player-bar .thumbnail-image-wrapper img, ytmusic-player-bar img.image, ytmusic-player-bar img",
    );
    if (barImg) {
      const bs = barImg.currentSrc || barImg.src || "";
      if (bs && !bs.startsWith("data:image/gif")) {
        return bs.replace(/=w\d+-h\d+/i, "=w600-h600");
      }
    }
    const songImg = document.querySelector(
      "ytmusic-player-page #song-image img",
    );
    if (songImg) {
      const s = songImg.currentSrc || songImg.src || "";
      if (s && !s.startsWith("data:image/gif")) {
        return s.replace(/=w\d+-h\d+/i, "=w600-h600");
      }
    }
    return "";
  }

  function isAudioOnlyEnabled() {
    const drawer = document.getElementById("ytm-studio-drawer");
    if (drawer) {
      const labels = drawer.querySelectorAll("label, div, span");
      for (let i = 0; i < labels.length; i++) {
        const el = labels[i];
        if (
          el.children.length === 0 &&
          /audio-only/i.test((el.textContent || "").trim())
        ) {
          const row = el.closest("label") || el.parentElement;
          const cb = row ? row.querySelector('input[type="checkbox"]') : null;
          if (cb) return cb.checked;
        }
      }
    }
    return false;
  }

  function syncAlbumArtStage() {
    const playerHost = document.querySelector(
      "ytmusic-player-page ytmusic-player#player, ytmusic-player-page #player",
    );
    if (!playerHost) return null;

    let stage = document.getElementById("ytm-album-art-stage");
    if (!stage) {
      stage = document.createElement("div");
      stage.id = "ytm-album-art-stage";

      const img = document.createElement("img");
      img.id = "ytm-album-art-img";
      img.alt = "Album Cover";
      stage.appendChild(img);
      playerHost.appendChild(stage);
    } else if (stage.parentElement !== playerHost) {
      playerHost.appendChild(stage);
    }

    const coverUrl = getCoverImageUrl();
    const imgEl = document.getElementById("ytm-album-art-img");
    if (imgEl && coverUrl && imgEl.dataset.currentUrl !== coverUrl) {
      imgEl.dataset.currentUrl = coverUrl;
      imgEl.src = coverUrl;
    }

    // Cek apakah ada video musik asli dengan frame video aktif (bukan stream audio-only)
    const video = document.querySelector(
      "ytmusic-player-page video, #movie_player video",
    );
    const hasRealVideoFrames = Boolean(
      video &&
      video.videoWidth > 0 &&
      video.videoHeight > 0 &&
      !isAudioOnlyEnabled(),
    );

    if (hasRealVideoFrames || !coverUrl) {
      stage.style.display = "none";
    } else {
      stage.style.display = "block";
    }

    return stage;
  }

  function getActivePlayerVisualEl() {
    const stage = syncAlbumArtStage();
    if (stage && stage.style.display !== "none" && stage.offsetWidth > 0) {
      return stage;
    }
    const mediaWin = document.querySelector(
      "ytmusic-player-page #song-media-window",
    );
    if (mediaWin && mediaWin.offsetWidth > 0) return mediaWin;
    return document.querySelector("ytmusic-player-page #song-image");
  }

  function cleanupElementOverlays(el) {
    if (!el) return;
    if (el.__ytmGlitchTimer) {
      clearInterval(el.__ytmGlitchTimer);
      el.__ytmGlitchTimer = null;
    }
    el.style.transform = "";
    el.style.filter = "";
    const oldSheen = el.querySelector(".ytm-prism-sheen");
    if (oldSheen) oldSheen.remove();
    const oldGlitch = el.querySelector(".ytm-real-glitch-overlay");
    if (oldGlitch) oldGlitch.remove();
  }

  function runPrismSweepEffect(el, isMainCover) {
    if (!el || typeof el.animate !== "function") return;

    el.animate(
      [
        {
          transform:
            "perspective(1100px) rotateY(-22deg) rotateX(8deg) scale(0.86)",
          opacity: 0.35,
          filter: "saturate(1.35) brightness(1.12)",
        },
        {
          transform:
            "perspective(1100px) rotateY(4deg) rotateX(-2deg) scale(1.02)",
          opacity: 1,
          filter: "saturate(1.15) brightness(1.05)",
          offset: 0.68,
        },
        {
          transform: "perspective(1100px) rotateY(0deg) rotateX(0deg) scale(1)",
          opacity: 1,
          filter: "saturate(1) brightness(1)",
        },
      ],
      { duration: 720, easing: "cubic-bezier(0.16, 1, 0.3, 1)" },
    );

    if (!isMainCover) return;
    const sheen = document.createElement("div");
    sheen.className = "ytm-prism-sheen";
    Object.assign(sheen.style, {
      position: "absolute",
      inset: "-25%",
      background:
        "linear-gradient(115deg, transparent 25%, rgba(255, 255, 255, 0.46) 44%, rgba(90, 220, 255, 0.32) 51%, rgba(255, 70, 175, 0.3) 58%, transparent 76%)",
      pointerEvents: "none",
      zIndex: "25",
    });
    el.appendChild(sheen);

    const anim = sheen.animate(
      [
        { transform: "translateX(-85%) skewX(-18deg)", opacity: 0.95 },
        { transform: "translateX(95%) skewX(-18deg)", opacity: 0 },
      ],
      {
        duration: 760,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        fill: "forwards",
      },
    );
    anim.onfinish = () => sheen.remove();
    setTimeout(() => {
      if (sheen.parentNode) sheen.remove();
    }, 820);
  }

  function runRealDigitalGlitchEffect(el, isMainCover) {
    if (!el) return;

    const imgUrl = getCoverImageUrl();
    const overlay = document.createElement("div");
    overlay.className = "ytm-real-glitch-overlay";
    Object.assign(overlay.style, {
      position: "absolute",
      inset: "0",
      width: "100%",
      height: "100%",
      borderRadius: "inherit",
      overflow: "hidden",
      pointerEvents: "none",
      zIndex: "30",
    });

    function createChannelLayer(tintColor) {
      const layer = document.createElement("div");
      Object.assign(layer.style, {
        position: "absolute",
        inset: "0",
        backgroundImage: imgUrl ? 'url("' + imgUrl + '")' : "none",
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundColor: tintColor,
        backgroundBlendMode: imgUrl ? "multiply" : "normal",
        opacity: "0.46",
        willChange: "transform, clip-path",
      });
      return layer;
    }

    const redChannel = createChannelLayer("rgba(255, 24, 80, 0.9)");
    const cyanChannel = createChannelLayer("rgba(0, 235, 255, 0.9)");
    overlay.appendChild(redChannel);
    overlay.appendChild(cyanChannel);

    const sliceCount = isMainCover ? 6 : 3;
    const slices = [];
    for (let i = 0; i < sliceCount; i++) {
      const sl = document.createElement("div");
      Object.assign(sl.style, {
        position: "absolute",
        left: "0",
        right: "0",
        height: "10%",
        backgroundImage: imgUrl ? 'url("' + imgUrl + '")' : "none",
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundColor: imgUrl ? "transparent" : "rgba(255, 255, 255, 0.25)",
        willChange: "transform, top, height, filter",
      });
      overlay.appendChild(sl);
      slices.push(sl);
    }

    const scanlines = document.createElement("div");
    Object.assign(scanlines.style, {
      position: "absolute",
      inset: "0",
      background:
        "repeating-linear-gradient(0deg, rgba(0, 0, 0, 0.36) 0px, rgba(0, 0, 0, 0.36) 1px, transparent 1px, transparent 3px)",
      opacity: "0.8",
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
      redChannel.style.transform = "translate(" + rX + "px, " + rY + "px)";
      redChannel.style.clipPath = "inset(" + rTop + "% 0 " + rBot + "% 0)";

      const cX = (-parseFloat(rX) * 1.15).toFixed(1);
      const cY = (-parseFloat(rY)).toFixed(1);
      const cTop = Math.floor(Math.random() * 45);
      const cBot = Math.floor(Math.random() * 50);
      cyanChannel.style.transform = "translate(" + cX + "px, " + cY + "px)";
      cyanChannel.style.clipPath = "inset(" + cTop + "% 0 " + cBot + "% 0)";

      slices.forEach((sl) => {
        const topPct = Math.floor(Math.random() * 88);
        const heightPct = 3 + Math.floor(Math.random() * 14);
        const jumpX = ((Math.random() - 0.5) * maxShift * 1.8 * power).toFixed(
          1,
        );
        sl.style.top = topPct + "%";
        sl.style.height = heightPct + "%";
        sl.style.transform = "translateX(" + jumpX + "px)";
        sl.style.filter =
          Math.random() > 0.62
            ? "hue-rotate(" +
              Math.floor(Math.random() * 180) +
              "deg) contrast(1.55) brightness(1.2)"
            : "contrast(1.2)";
      });

      const baseJitterX = (
        (Math.random() - 0.5) *
        (isMainCover ? 14 : 5) *
        power
      ).toFixed(1);
      const baseSkew = (
        (Math.random() - 0.5) *
        (isMainCover ? 9 : 4) *
        power
      ).toFixed(1);
      el.style.transform =
        "translateX(" + baseJitterX + "px) skewX(" + baseSkew + "deg)";
      el.style.filter =
        tick % 4 === 0 ? "contrast(1.24) brightness(1.1)" : "none";
    }

    applyGlitchFrame();
    el.__ytmGlitchTimer = setInterval(() => {
      tick++;
      if (tick >= totalTicks) {
        clearInterval(el.__ytmGlitchTimer);
        el.__ytmGlitchTimer = null;
        el.style.transform = "";
        el.style.filter = "";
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
      document.querySelector(
        "ytmusic-player-bar .thumbnail-image-wrapper, ytmusic-player-bar img.image",
      ),
    ].filter(Boolean);

    targets.forEach((el, idx) => {
      const isMainCover = idx === 0;
      try {
        cleanupElementOverlays(el);
        if (typeof el.getAnimations === "function") {
          el.getAnimations().forEach((anim) => anim.cancel());
        }
        el.style.transformOrigin = "center center";

        if (preset === "glitch") {
          runRealDigitalGlitchEffect(el, isMainCover);
          return;
        }

        if (preset === "prism") {
          runPrismSweepEffect(el, isMainCover);
          return;
        }

        if (preset === "flip3d") {
          el.animate(
            [
              {
                transform: "perspective(1100px) rotateY(-180deg) scale(0.76)",
                opacity: 0.2,
              },
              {
                transform: "perspective(1100px) rotateY(14deg) scale(1.03)",
                opacity: 1,
                offset: 0.72,
              },
              {
                transform: "perspective(1100px) rotateY(-5deg) scale(0.99)",
                opacity: 1,
                offset: 0.88,
              },
              {
                transform: "perspective(1100px) rotateY(0deg) scale(1)",
                opacity: 1,
              },
            ],
            { duration: 760, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
          );
          return;
        }

        if (preset === "iris") {
          el.animate(
            [
              {
                clipPath: "circle(4% at 50% 50%)",
                transform: "scale(1.32)",
                filter: "brightness(1.55) blur(4px)",
                opacity: 0.3,
              },
              {
                clipPath: "circle(55% at 50% 50%)",
                transform: "scale(1.05)",
                filter: "brightness(1.12) blur(0px)",
                opacity: 1,
                offset: 0.58,
              },
              {
                clipPath: "circle(100% at 50% 50%)",
                transform: "scale(1)",
                filter: "brightness(1) blur(0px)",
                opacity: 1,
              },
            ],
            { duration: 680, easing: "cubic-bezier(0.16, 1, 0.3, 1)" },
          );
          return;
        }

        if (preset === "unfold") {
          el.style.transformOrigin = "top center";
          const anim = el.animate(
            [
              {
                transform:
                  "perspective(1100px) rotateX(-78deg) translateY(-14px) scale(0.88)",
                filter: "brightness(0.42)",
                opacity: 0.2,
              },
              {
                transform:
                  "perspective(1100px) rotateX(10deg) translateY(3px) scale(1.015)",
                filter: "brightness(1.06)",
                opacity: 1,
                offset: 0.68,
              },
              {
                transform:
                  "perspective(1100px) rotateX(-3deg) translateY(0px) scale(0.995)",
                filter: "brightness(1)",
                opacity: 1,
                offset: 0.86,
              },
              {
                transform:
                  "perspective(1100px) rotateX(0deg) translateY(0px) scale(1)",
                filter: "brightness(1)",
                opacity: 1,
              },
            ],
            { duration: 760, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
          );
          anim.onfinish = () => {
            el.style.transformOrigin = "center center";
          };
          return;
        }

        const s0 = isMainCover ? 0.68 : 0.78;
        el.animate(
          [
            {
              transform: "scale(" + s0 + ")",
              opacity: 0.2,
              filter: "blur(10px)",
            },
            {
              transform: "scale(1.02)",
              opacity: 1,
              filter: "blur(0px)",
              offset: 0.75,
            },
            { transform: "scale(1)", opacity: 1, filter: "blur(0px)" },
          ],
          { duration: 640, easing: "cubic-bezier(0.16, 1, 0.3, 1)" },
        );
      } catch (_) {}
    });
  }

  window.__ytmPreviewAlbumAnimation = function () {
    const layout = document.querySelector("ytmusic-app-layout");
    const playerPage = document.querySelector("ytmusic-player-page");
    const isOpen = Boolean(
      (layout && layout.hasAttribute("player-page-open")) ||
      (playerPage && playerPage.hasAttribute("player-page-open")),
    );
    const titleEl = document.querySelector("ytmusic-player-bar .title");
    const hasSong = titleEl && (titleEl.textContent || "").trim().length > 0;

    if (!isOpen && hasSong) {
      const toggleBtn = document.querySelector(
        "ytmusic-player-bar .toggle-player-page-button, ytmusic-player-bar .middle-controls",
      );
      if (toggleBtn) toggleBtn.click();
      setTimeout(() => playDistinctAlbumAnimation(), 160);
    } else {
      playDistinctAlbumAnimation();
    }
  };

  let lastPageOpen = false;
  let lastCoverSrc = "";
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
    document.documentElement.classList.toggle("ytm-motion-active", enabled);

    if (!enabled) return;

    const layout = document.querySelector("ytmusic-app-layout");
    const playerPage = document.querySelector("ytmusic-player-page");
    const isOpen = Boolean(
      (layout && layout.hasAttribute("player-page-open")) ||
      (playerPage && playerPage.hasAttribute("player-page-open")),
    );

    if (isOpen && !lastPageOpen) {
      triggerSafeAnim();
    }
    lastPageOpen = isOpen;

    const curSrc = getCoverImageUrl();
    if (
      curSrc &&
      curSrc !== lastCoverSrc &&
      !curSrc.startsWith("data:image/gif")
    ) {
      const hadPrev = Boolean(lastCoverSrc);
      lastCoverSrc = curSrc;
      if (hadPrev) {
        triggerSafeAnim();
      }
    }
  }

  document.addEventListener(
    "click",
    function (e) {
      if (!isMotionEnabled()) return;
      const card =
        e.target && e.target.closest
          ? e.target.closest(
              "ytmusic-two-row-item-renderer, ytmusic-responsive-list-item-renderer, ytmusic-player-bar .middle-controls",
            )
          : null;
      if (!card) return;
      setTimeout(() => triggerSafeAnim(), 110);
    },
    true,
  );

  if (document.body) {
    ensureMotionStyles();
    syncAlbumArtStage();
  } else {
    window.addEventListener(
      "DOMContentLoaded",
      () => {
        ensureMotionStyles();
        syncAlbumArtStage();
      },
      { once: true },
    );
  }

  setInterval(() => {
    if (!document.hidden) syncMotionObserver();
  }, 320);
})();

(function () {
  if (window.__ytmAlbumMotionDrawerAndWatchCleanInstalled) return;
  window.__ytmAlbumMotionDrawerAndWatchCleanInstalled = true;

  const STORAGE_KEY = "ytm_plugin_album_motion_fx";
  const PRESET_KEY = "ytm_plugin_album_motion_preset";

  function cleanWatchPageStrayOverlay() {
    return;
    const fsPanel = document.getElementById("ytm-synced-lyrics-panel");
    const fsOpen = fsPanel && fsPanel.style.display !== "none";

    const allBoxes = document.querySelectorAll("div, section");
    for (let i = 0; i < allBoxes.length; i++) {
      const el = allBoxes[i];
      if (
        el.id === "ytm-custom-titlebar" ||
        el.id === "ytm-studio-drawer" ||
        el.id === "ytm-synced-lyrics-panel" ||
        el.id === "ytm-vertical-volume-wrap" ||
        el.id === "ytm-album-art-stage" ||
        el.id === "ytm-studio-toast"
      )
        continue;

      const cs = getComputedStyle(el);
      if (cs.display === "none" || cs.visibility === "hidden") continue;
      if (cs.position !== "fixed" && cs.position !== "absolute") continue;

      const r = el.getBoundingClientRect();
      const isRightHalfBox =
        r.left >= window.innerWidth * 0.42 &&
        r.width >= window.innerWidth * 0.35 &&
        r.height >= window.innerHeight * 0.45 &&
        r.top >= 50 &&
        r.bottom <= window.innerHeight - 60;

      if (!isRightHalfBox) continue;

      if (
        el.closest("ytmusic-player-page #side-panel") ||
        el.tagName.toLowerCase().startsWith("ytmusic-") ||
        el.tagName.toLowerCase().startsWith("tp-yt-")
      )
        continue;

      const hasBlur =
        (cs.backdropFilter && cs.backdropFilter !== "none") ||
        (cs.webkitBackdropFilter && cs.webkitBackdropFilter !== "none");
      const isYtmCustomBox =
        /^ytm-/i.test(el.id || "") ||
        /lyric|lirik|overlay|glass/i.test(
          (el.id || "") + " " + (el.className || ""),
        );

      if ((hasBlur || isYtmCustomBox) && !fsOpen) {
        el.style.display = "none";
      }
    }

    const sidePanel = document.querySelector("ytmusic-player-page #side-panel");
    if (sidePanel) {
      sidePanel.style.opacity = "1";
      sidePanel.style.visibility = "visible";
      sidePanel.style.pointerEvents = "auto";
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
    const drawer = document.getElementById("ytm-studio-drawer");
    if (!drawer || drawer.querySelector("#ytm-album-motion-preset-wrap"))
      return;

    let motionRow =
      Array.from(
        drawer.querySelectorAll("label.ytm-drawer-row, label, div"),
      ).find((el) => {
        if (el.id === "ytm-album-motion-preset-wrap") return false;
        const span = el.querySelector("span");
        return span && span.textContent.trim() === "Album-Motion-FX";
      }) || findRowByText(drawer, "Album-Motion-FX");
    if (!motionRow) {
      const anchorRow = findRowByText(drawer, "Anti-AutoPause");
      if (!anchorRow || !anchorRow.parentElement) return;

      motionRow = document.createElement("label");
      motionRow.setAttribute("data-ytm-motionfx-row", "1");
      Object.assign(motionRow.style, {
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "9px 12px",
        marginTop: "6px",
        borderRadius: "8px",
        background: "rgba(255, 255, 255, 0.04)",
        border: "1px solid rgba(255, 255, 255, 0.07)",
        cursor: "pointer",
        userSelect: "none",
      });

      const title = document.createElement("span");
      title.textContent = "Album-Motion-FX";
      Object.assign(title.style, {
        fontSize: "13px",
        fontWeight: "500",
        color: "#f1f1f1",
      });

      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.checked = localStorage.getItem(STORAGE_KEY) !== "0";
      Object.assign(cb.style, {
        width: "15px",
        height: "15px",
        accentColor: "#2ea043",
        cursor: "pointer",
      });

      cb.addEventListener("change", function () {
        localStorage.setItem(STORAGE_KEY, cb.checked ? "1" : "0");
      });

      motionRow.appendChild(title);
      motionRow.appendChild(cb);
      anchorRow.insertAdjacentElement("afterend", motionRow);
    }

    if (!drawer.querySelector("#ytm-album-motion-preset-wrap")) {
      const wrap = document.createElement("div");
      wrap.id = "ytm-album-motion-preset-wrap";
      Object.assign(wrap.style, {
        display: "flex",
        flexDirection: "column",
        gap: "5px",
        padding: "7px 10px",
        marginTop: "4px",
        marginBottom: "4px",
        borderRadius: "8px",
        background: "rgba(255, 255, 255, 0.045)",
        border: "1px solid rgba(255, 255, 255, 0.06)",
        boxSizing: "border-box",
      });

      const lbl = document.createElement("span");
      lbl.textContent = "Album Animation Style";
      Object.assign(lbl.style, {
        fontSize: "11px",
        fontWeight: "600",
        color: "rgba(255, 255, 255, 0.58)",
        letterSpacing: "0.02em",
      });

      const sel = document.createElement("select");
      sel.id = "ytm-album-motion-preset-select";
      Object.assign(sel.style, {
        width: "100%",
        backgroundColor: "rgba(255, 255, 255, 0.07)",
        border: "1px solid rgba(255, 255, 255, 0.14)",
        borderRadius: "7px",
        color: "#f1f1f1",
        fontSize: "12.5px",
        fontWeight: "500",
        padding: "7px 10px",
        cursor: "pointer",
        outline: "none",
      });

      const presets = window.__YTM_ALBUM_PRESETS || [
        { id: "flip3d", label: "1. 3D Card Flip (180°)" },
        { id: "prism", label: "2. Holographic Prism Sweep" },
        { id: "iris", label: "3. Iris Aperture Reveal" },
        { id: "unfold", label: "4. 3D Hinged Unfold" },
        { id: "glitch", label: "5. Real Digital Glitch (RGB Slice)" },
        { id: "zoom", label: "6. Deep Exponential Zoom" },
      ];

      let savedPreset = getActivePreset();
      if (!presets.some((p) => p.id === savedPreset)) {
        savedPreset = "flip3d";
      }

      presets.forEach((p) => {
        const opt = document.createElement("option");
        opt.value = p.id;
        opt.textContent = p.label;
        opt.style.backgroundColor = "#141418";
        opt.style.color = "#f1f1f1";
        if (p.id === savedPreset) opt.selected = true;
        sel.appendChild(opt);
      });

      sel.addEventListener("change", async function () {
        const chosen = sel.value;
        try {
          window.localStorage.setItem(PRESET_KEY, chosen);
        } catch (_) {}
        const liveCfg = window.__ytmReadCachedStudioCfg();
        if (liveCfg) {
          liveCfg.albumMotionPreset = chosen;
          if (
            window.ytmStudio &&
            typeof window.ytmStudio.saveConfig === "function"
          ) {
            await window.ytmStudio.saveConfig(liveCfg);
          } else {
            window.__ytmWriteCachedStudioCfg(liveCfg);
          }
        }
        if (typeof window.__ytmPreviewAlbumAnimation === "function") {
          window.__ytmPreviewAlbumAnimation();
        }
      });

      wrap.appendChild(lbl);
      wrap.appendChild(sel);
      motionRow.insertAdjacentElement("afterend", wrap);
    }
  }

  setInterval(() => {
    if (document.hidden) return;
    cleanWatchPageStrayOverlay();
    injectMotionControlsInDrawer();
    const wrapEl = document.getElementById("ytm-album-motion-preset-wrap");
    if (wrapEl && typeof window.__ytmIsPluginEnabled === "function") {
      const on = window.__ytmIsPluginEnabled("Album-Motion-FX.js");
      wrapEl.style.display = on ? "flex" : "none";
    }
    const selEl = document.getElementById("ytm-album-motion-preset-select");
    if (selEl && document.activeElement !== selEl) {
      const expected = (typeof getActivePreset === "function") ? getActivePreset() : ((window.__ytmReadCachedStudioCfg && (window.__ytmReadCachedStudioCfg() || {}).albumMotionPreset) || window.localStorage.getItem("ytm-album-motion-preset") || "flip3d");
      if (selEl.value !== expected) {
        selEl.value = expected;
      }
    }
  }, 300);
})();
/* === YTM_ALBUM_MOTION_FX_END === */

/* === YTM_CUSTOMIZER_TOAST_START === */
(function () {
  if (window.__ytmCustomizerToastInstalled) return;
  window.__ytmCustomizerToastInstalled = true;

  const SVG_NS = "http://www.w3.org/2000/svg";
  let hideTimer = null;

  function showStudioToast(titleText, subtitleText, isEnabledState) {
    const host = document.body || document.documentElement;
    if (!host) return;

    let toast = document.getElementById("ytm-studio-toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "ytm-studio-toast";
      Object.assign(toast.style, {
        position: "fixed",
        bottom: "96px",
        left: "50%",
        transform: "translate(-50%, 14px) scale(0.96)",
        opacity: "0",
        zIndex: "2147483647",
        display: "flex",
        alignItems: "center",
        gap: "10px",
        padding: "9px 16px",
        borderRadius: "999px",
        background: "rgba(18, 18, 24, 0.94)",
        backdropFilter: "blur(20px) saturate(160%)",
        border: "1px solid rgba(255, 255, 255, 0.14)",
        boxShadow: "0 14px 36px rgba(0, 0, 0, 0.65)",
        fontFamily: '"Roboto", "YouTube Sans", sans-serif',
        color: "#f5f5f7",
        pointerEvents: "none",
        transition:
          "opacity 0.24s cubic-bezier(0.16, 1, 0.3, 1), transform 0.24s cubic-bezier(0.16, 1, 0.3, 1)",
      });
      host.appendChild(toast);
    }

    while (toast.firstChild) toast.removeChild(toast.firstChild);

    const badge = document.createElement("span");
    const activeColor = isEnabledState === false ? "#ff4d73" : "#2ea043";
    Object.assign(badge.style, {
      width: "20px",
      height: "20px",
      borderRadius: "50%",
      background:
        isEnabledState === false
          ? "rgba(255, 77, 115, 0.18)"
          : "rgba(46, 160, 67, 0.2)",
      border: "1px solid " + activeColor,
      display: "grid",
      placeItems: "center",
      flexShrink: "0",
    });

    const icon = document.createElementNS(SVG_NS, "svg");
    icon.setAttribute("viewBox", "0 0 24 24");
    icon.setAttribute("width", "12");
    icon.setAttribute("height", "12");
    icon.setAttribute("fill", "none");
    icon.setAttribute("stroke", activeColor);
    icon.setAttribute("stroke-width", "2.8");
    icon.setAttribute("stroke-linecap", "round");
    icon.setAttribute("stroke-linejoin", "round");

    const path = document.createElementNS(SVG_NS, "path");
    path.setAttribute(
      "d",
      isEnabledState === false ? "M18 6L6 18M6 6l12 12" : "M20 6L9 17l-5-5",
    );
    icon.appendChild(path);
    badge.appendChild(icon);

    const textWrap = document.createElement("div");
    Object.assign(textWrap.style, {
      display: "flex",
      alignItems: "center",
      gap: "6px",
      fontSize: "12.5px",
      lineHeight: "1.2",
    });

    const mainLbl = document.createElement("span");
    mainLbl.textContent = titleText;
    mainLbl.style.fontWeight = "600";
    mainLbl.style.color = "#ffffff";

    const dot = document.createElement("span");
    dot.textContent = "•";
    dot.style.color = "rgba(255, 255, 255, 0.35)";

    const subLbl = document.createElement("span");
    subLbl.textContent = subtitleText || "Changes applied";
    subLbl.style.fontWeight = "400";
    subLbl.style.color = "rgba(255, 255, 255, 0.72)";

    textWrap.appendChild(mainLbl);
    textWrap.appendChild(dot);
    textWrap.appendChild(subLbl);

    toast.appendChild(badge);
    toast.appendChild(textWrap);

    if (hideTimer) clearTimeout(hideTimer);
    requestAnimationFrame(() => {
      toast.style.opacity = "1";
      toast.style.transform = "translate(-50%, 0px) scale(1)";
    });

    hideTimer = setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transform = "translate(-50%, 10px) scale(0.97)";
    }, 2200);
  }

  document.addEventListener(
    "change",
    function (e) {
      const target = e.target;
      if (!target || !target.closest || !target.closest("#ytm-studio-drawer"))
        return;

      if (target.type === "checkbox") {
        const row = target.closest("label") || target.parentElement;
        const labelText = row
          ? (row.textContent || "").trim().replace(/\s+/g, " ")
          : "Option";
        const stateLabel = target.checked ? "Enabled" : "Disabled";
        showStudioToast(
          labelText + " (" + stateLabel + ")",
          "Changes applied",
          target.checked,
        );
        return;
      }

      if (target.tagName === "SELECT") {
        const opt =
          target.options && target.selectedIndex >= 0
            ? target.options[target.selectedIndex]
            : null;
        const optLabel = opt
          ? opt.querySelector && opt.querySelector(".ytm-row-title")
            ? opt.querySelector(".ytm-row-title").textContent.trim()
            : opt.textContent.trim()
          : target.value;
        const prefix =
          target.id === "ytm-album-motion-preset-select"
            ? "Animation: "
            : "Theme: ";
        showStudioToast(prefix + optLabel, "Changes applied", true);
        return;
      }

      if (target.type === "range") {
        showStudioToast(
          "UI Scale: " + target.value + "%",
          "Changes applied",
          true,
        );
      }
    },
    true,
  );

  document.addEventListener(
    "click",
    function (e) {
      const btn =
        e.target && e.target.closest
          ? e.target.closest("#ytm-studio-drawer button")
          : null;
      if (!btn) return;
      const txt = (btn.textContent || "").trim();
      if (txt === "-" || txt === "+" || txt.toLowerCase() === "reset") {
        setTimeout(() => {
          const slider = document.querySelector(
            '#ytm-studio-drawer input[type="range"]',
          );
          if (slider) {
            showStudioToast(
              "UI Scale: " + slider.value + "%",
              "Changes applied",
              true,
            );
          }
        }, 40);
      }
    },
    true,
  );
})();
/* === YTM_CUSTOMIZER_TOAST_END === */

/* === YTM_FLOATING_RAIL_START === */
(function () {
  if (window.__ytmFloatingPrecisionRailInstalled) return;
  window.__ytmFloatingPrecisionRailInstalled = true;

  const CORNER_INSET = 12;

  function getActiveAccentColor() {
    const styles = document.querySelectorAll("style");
    for (let i = 0; i < styles.length; i++) {
      const txt = styles[i].textContent || "";
      const m = txt.match(
        /#primaryProgress\s*\{\s*background:\s*(rgb\([^)]+\))/,
      );
      if (m && m[1]) return m[1];
    }
    return "#ff0033";
  }

  function ensurePrecisionRail(bar) {
    let rail = document.getElementById("ytm-floating-progress-rail");
    if (!rail) {
      rail = document.createElement("div");
      rail.id = "ytm-floating-progress-rail";
      Object.assign(rail.style, {
        position: "absolute",
        top: "0px",
        left: CORNER_INSET + "px",
        right: CORNER_INSET + "px",
        height: "2.5px",
        borderRadius: "999px",
        background: "rgba(255, 255, 255, 0.16)",
        overflow: "visible",
        pointerEvents: "none",
        zIndex: "6",
        transition: "height 0.14s ease, background 0.14s ease",
      });

      const buf = document.createElement("div");
      buf.id = "ytm-floating-progress-buf";
      Object.assign(buf.style, {
        position: "absolute",
        top: "0",
        left: "0",
        bottom: "0",
        width: "0%",
        borderRadius: "999px",
        background: "rgba(255, 255, 255, 0.24)",
        pointerEvents: "none",
      });

      const fill = document.createElement("div");
      fill.id = "ytm-floating-progress-fill";
      Object.assign(fill.style, {
        position: "absolute",
        top: "0",
        left: "0",
        bottom: "0",
        width: "0%",
        borderRadius: "999px",
        background: "#ff0033",
        pointerEvents: "none",
      });

      const thumb = document.createElement("div");
      thumb.id = "ytm-floating-progress-thumb";
      Object.assign(thumb.style, {
        position: "absolute",
        right: "-6px",
        top: "50%",
        width: "12px",
        height: "12px",
        borderRadius: "50%",
        background: "#ff0033",
        boxShadow: "0 0 8px rgba(0,0,0,0.45)",
        transform: "translateY(-50%) scale(0)",
        transition: "transform 0.14s ease",
        pointerEvents: "none",
      });

      fill.appendChild(thumb);
      rail.appendChild(buf);
      rail.appendChild(fill);
      bar.appendChild(rail);
    }
    return rail;
  }

  function syncPrecisionFloatingBar() {
    const bar = document.querySelector("ytmusic-player-bar");
    const pb = bar ? bar.querySelector("#progress-bar") : null;
    if (!bar || !pb) return;

    const isFloating =
      parseFloat(getComputedStyle(bar).borderTopLeftRadius) > 4;
    const rail = ensurePrecisionRail(bar);
    const bufEl = document.getElementById("ytm-floating-progress-buf");
    const fillEl = document.getElementById("ytm-floating-progress-fill");
    const thumbEl = document.getElementById("ytm-floating-progress-thumb");
    const sliderCont = pb.shadowRoot
      ? pb.shadowRoot.getElementById("sliderContainer")
      : null;

    if (!isFloating) {
      rail.style.display = "none";
      [
        "top",
        "left",
        "right",
        "width",
        "max-width",
        "margin",
        "padding",
        "opacity",
      ].forEach((p) => pb.style.removeProperty(p));
      if (sliderCont) {
        ["margin-left", "margin-right", "width", "max-width"].forEach((p) =>
          sliderCont.style.removeProperty(p),
        );
      }
      return;
    }

    rail.style.display = "block";

    // Sembunyikan visual slider bawaan (opacity: 0) namun pertahankan area klik & gesernya
    pb.style.setProperty("position", "absolute", "important");
    pb.style.setProperty("top", "-14px", "important");
    pb.style.setProperty("left", CORNER_INSET + "px", "important");
    pb.style.setProperty("right", CORNER_INSET + "px", "important");
    pb.style.setProperty(
      "width",
      "calc(100% - " + CORNER_INSET * 2 + "px)",
      "important",
    );
    pb.style.setProperty(
      "max-width",
      "calc(100% - " + CORNER_INSET * 2 + "px)",
      "important",
    );
    pb.style.setProperty("margin", "0px", "important");
    pb.style.setProperty("padding", "0px", "important");
    pb.style.setProperty("opacity", "0", "important");

    if (sliderCont) {
      sliderCont.style.setProperty("margin-left", "0px", "important");
      sliderCont.style.setProperty("margin-right", "0px", "important");
      sliderCont.style.setProperty("width", "100%", "important");
      sliderCont.style.setProperty("max-width", "100%", "important");
    }

    const isHovering =
      pb.matches(":hover") ||
      pb.hasAttribute("dragging") ||
      pb.hasAttribute("pressed");
    rail.style.height = isHovering ? "4px" : "2.5px";
    rail.style.background = isHovering
      ? "rgba(255, 255, 255, 0.24)"
      : "rgba(255, 255, 255, 0.16)";

    const maxVal = Number(pb.max || pb.getAttribute("aria-valuemax")) || 0;
    const curVal = Number(pb.value || pb.getAttribute("aria-valuenow")) || 0;
    const secVal = Number(pb.secondaryProgress) || 0;

    const pct =
      maxVal > 0 ? Math.max(0, Math.min(100, (curVal / maxVal) * 100)) : 0;
    const bufPct =
      maxVal > 0 ? Math.max(pct, Math.min(100, (secVal / maxVal) * 100)) : 0;
    const accent = getActiveAccentColor();

    if (fillEl) {
      fillEl.style.width = pct.toFixed(3) + "%";
      fillEl.style.background = accent;
    }
    if (bufEl) {
      bufEl.style.width = bufPct.toFixed(3) + "%";
    }
    if (thumbEl) {
      thumbEl.style.background = accent;
      thumbEl.style.transform = isHovering
        ? "translateY(-50%) scale(1)"
        : "translateY(-50%) scale(0)";
    }
  }

  setInterval(() => {
    if (!document.hidden) syncPrecisionFloatingBar();
  }, 120);
  document.addEventListener(
    "pointermove",
    (e) => {
      if (
        !document.hidden &&
        e.target &&
        e.target.closest &&
        e.target.closest("ytmusic-player-bar")
      ) {
        syncPrecisionFloatingBar();
      }
    },
    { passive: true },
  );
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) syncPrecisionFloatingBar();
  });
})();
/* === YTM_FLOATING_RAIL_END === */

/* === YTM_DRAWER_POLISH_START === */
(function () {
  if (window.__ytmDrawerPolishInstalled) return;
  window.__ytmDrawerPolishInstalled = true;

  function ensureDrawerPolishCss() {
    const host = document.head || document.documentElement;
    if (!host) return;
    let st = document.getElementById("ytm-drawer-polish-css");
    if (!st) {
      st = document.createElement("style");
      st.id = "ytm-drawer-polish-css";
      st.textContent = [
        "#ytm-studio-drawer::-webkit-scrollbar { width: 4px !important; }",
        "#ytm-studio-drawer::-webkit-scrollbar-track { background: transparent !important; }",
        "#ytm-studio-drawer::-webkit-scrollbar-thumb { background: rgba(255, 255, 255, 0.16) !important; border-radius: 99px !important; }",
        "#ytm-studio-drawer::-webkit-scrollbar-thumb:hover { background: rgba(255, 255, 255, 0.30) !important; }",
        "#ytm-studio-drawer .ytm-drawer-close:hover { background: rgba(255, 255, 255, 0.14) !important; color: #ffffff !important; }",
        "#ytm-studio-drawer .ytm-drawer-row:hover { background: rgba(255, 255, 255, 0.08) !important; border-color: rgba(255, 255, 255, 0.12) !important; }",
        '#ytm-studio-drawer input[type="checkbox"] {',
        "  -webkit-appearance: none !important;",
        "  appearance: none !important;",
        "  width: 15px !important;",
        "  height: 15px !important;",
        "  min-width: 15px !important;",
        "  min-height: 15px !important;",
        "  margin: 0 !important;",
        "  padding: 0 !important;",
        "  border-radius: 4px !important;",
        "  border: 1.5px solid rgba(255, 255, 255, 0.32) !important;",
        "  background: rgba(255, 255, 255, 0.06) !important;",
        "  display: inline-grid !important;",
        "  place-content: center !important;",
        "  cursor: pointer !important;",
        "  flex-shrink: 0 !important;",
        "  transition: background-color 0.15s ease, border-color 0.15s ease !important;",
        "}",
        '#ytm-studio-drawer input[type="checkbox"]:hover {',
        "  border-color: #ff2a6d !important;",
        "}",
        '#ytm-studio-drawer input[type="checkbox"]:checked {',
        "  background: #ff2a6d !important;",
        "  border-color: #ff2a6d !important;",
        "}",
        '#ytm-studio-drawer input[type="checkbox"]:checked::after {',
        '  content: "" !important;',
        "  width: 4px !important;",
        "  height: 7.5px !important;",
        "  border: solid #ffffff !important;",
        "  border-width: 0 2px 2px 0 !important;",
        "  transform: rotate(45deg) translate(-0.5px, -0.5px) !important;",
        "}",
        "#ytm-studio-drawer .ytm-motion-group {",
        "  background: rgba(255, 255, 255, 0.045) !important;",
        "  border: 1px solid rgba(255, 255, 255, 0.06) !important;",
        "  border-radius: 8px !important;",
        "  padding: 6px 10px 8px 10px !important;",
        "  margin-top: 2px !important;",
        "  box-sizing: border-box !important;",
        "}",
        "#ytm-studio-drawer .ytm-motion-group > label,",
        "#ytm-studio-drawer .ytm-motion-group > div:first-child {",
        "  display: flex !important;",
        "  align-items: center !important;",
        "  justify-content: space-between !important;",
        "  width: 100% !important;",
        "  padding: 0 !important;",
        "  margin: 0 !important;",
        "  background: transparent !important;",
        "  border: none !important;",
        "  font-size: 12px !important;",
        "}",
        "#ytm-studio-drawer .ytm-motion-group select {",
        "  width: 100% !important;",
        "  padding: 5px 8px !important;",
        "  margin-top: 5px !important;",
        "  font-size: 11.5px !important;",
        "  border-radius: 6px !important;",
        "  background: rgba(255, 255, 255, 0.07) !important;",
        "  border: 1px solid rgba(255, 255, 255, 0.14) !important;",
        "  color: #ffffff !important;",
        "}",
      ].join("\n");
      host.appendChild(st);
    }
  }

  function syncDrawerElements() {
    ensureDrawerPolishCss();
    const drawer = document.getElementById("ytm-studio-drawer");
    if (!drawer) return;

    const allDivs = drawer.querySelectorAll("div");
    for (let i = 0; i < allDivs.length; i++) {
      const d = allDivs[i];
      if (
        d.parentElement === drawer &&
        (d.textContent || "").includes("Album-Motion-FX") &&
        (d.textContent || "").includes("Album Animation Style")
      ) {
        if (!d.classList.contains("ytm-motion-group")) {
          d.classList.add("ytm-motion-group");
        }
      }
    }

    drawer.querySelectorAll('input[type="checkbox"]').forEach((cb) => {
      cb.style.removeProperty("accent-color");
      if (cb.checked) {
        cb.style.setProperty("background", "#ff2a6d", "important");
        cb.style.setProperty("border-color", "#ff2a6d", "important");
      } else {
        cb.style.setProperty(
          "background",
          "rgba(255, 255, 255, 0.06)",
          "important",
        );
        cb.style.setProperty(
          "border-color",
          "rgba(255, 255, 255, 0.32)",
          "important",
        );
      }
    });
  }

  setTimeout(syncDrawerElements, 400);
  setInterval(() => {
    if (document.hidden) return;
    const d = document.getElementById("ytm-studio-drawer");
    if (d && d.style.right === "0px") syncDrawerElements();
  }, 450);
})();
/* === YTM_DRAWER_POLISH_END === */

/* === YTM_PRECISION_LYRICS_START === */
(function () {
  try {
    if (window.top !== window.self) return;
    if (window.__ytmLyricsStageV32Installed) return;
    window.__ytmLyricsStageV32Installed = true;

    const SVG_NS = "http://www.w3.org/2000/svg";
    const VARIANTS_STORAGE_KEY = "ytm_lrc_track_variants_v1";
    const lyricsCache = new Map();

    let savedVariantPrefs = {};
    try {
      savedVariantPrefs =
        JSON.parse(window.localStorage.getItem(VARIANTS_STORAGE_KEY) || "{}") ||
        {};
    } catch (_) {
      savedVariantPrefs = {};
    }

    let currentTrackKey = "";
    let inFlightTrackKey = "";
    let pendingTrackKey = "";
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

    ["pointerdown", "mousedown", "pointerup", "mouseup", "click"].forEach(
      (evtName) => {
        window.addEventListener(
          evtName,
          (e) => {
            if (lastClosedAt > 0 && Date.now() - lastClosedAt < 350) {
              e.preventDefault();
              e.stopPropagation();
              e.stopImmediatePropagation();
            }
          },
          true,
        );
      },
    );

    function syncStageZoom() {
      const stage = document.getElementById("ytm-lrc-stage");
      if (!stage || !isStageOpen) return;

      let targetZoom = 1;
      try {
        const htmlZoom = parseFloat(
          getComputedStyle(document.documentElement).zoom,
        );
        if (Number.isFinite(htmlZoom) && htmlZoom > 0.05) {
          targetZoom = 1 / htmlZoom;
        }
      } catch (_) {}

      stage.style.setProperty("zoom", targetZoom.toFixed(6), "important");

      const rect = stage.getBoundingClientRect();
      const vpW =
        window.innerWidth || document.documentElement.clientWidth || 0;
      if (rect.width > 0 && vpW > 0 && Math.abs(rect.width - vpW) > 2) {
        const calibrated = targetZoom * (vpW / rect.width);
        if (
          Number.isFinite(calibrated) &&
          calibrated > 0.1 &&
          calibrated < 10
        ) {
          stage.style.setProperty("zoom", calibrated.toFixed(6), "important");
        }
      }
    }

    window.addEventListener("resize", syncStageZoom);

    function getTauriWindow() {
      try {
        const tauriObj = window.__TAURI__;
        if (
          tauriObj &&
          tauriObj.window &&
          typeof tauriObj.window.getCurrentWindow === "function"
        ) {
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
            const alreadyFs =
              typeof winApi.isFullscreen === "function"
                ? await winApi.isFullscreen()
                : false;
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
          if (
            !document.fullscreenElement &&
            document.documentElement.requestFullscreen
          ) {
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
        if (
          typeof el.hasPointerCapture === "function" &&
          el.hasPointerCapture(pointerId)
        ) {
          el.releasePointerCapture(pointerId);
        }
      } catch (_) {}
    }

    function triggerVolumeActivity() {
      const volCol = document.getElementById("ytm-lrc-vol-col");
      if (!volCol) return;
      volCol.classList.add("is-active-vol");
      if (volActivityTimer) clearTimeout(volActivityTimer);
      volActivityTimer = setTimeout(() => {
        const col = document.getElementById("ytm-lrc-vol-col");
        if (col && !isDraggingVolume) {
          col.classList.remove("is-active-vol");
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
        window.localStorage.setItem(
          VARIANTS_STORAGE_KEY,
          JSON.stringify(savedVariantPrefs),
        );
      } catch (_) {}
    }

    function createSvgIcon(viewBox, size, pathData, fillMode, strokeWidth) {
      const svg = document.createElementNS(SVG_NS, "svg");
      svg.setAttribute("viewBox", viewBox);
      svg.setAttribute("width", String(size));
      svg.setAttribute("height", String(size));
      svg.style.pointerEvents = "none";
      svg.style.flexShrink = "0";
      svg.style.display = "block";
      const p = document.createElementNS(SVG_NS, "path");
      p.setAttribute("d", pathData);
      if (fillMode === "stroke") {
        svg.setAttribute("fill", "none");
        svg.setAttribute("stroke", "currentColor");
        svg.setAttribute("stroke-width", String(strokeWidth || 2.1));
        svg.setAttribute("stroke-linecap", "round");
        svg.setAttribute("stroke-linejoin", "round");
      } else {
        svg.setAttribute("fill", "currentColor");
      }
      svg.appendChild(p);
      return svg;
    }

    function formatDuration(sec) {
      if (!Number.isFinite(sec) || sec < 0) return "0:00";
      const total = Math.floor(sec);
      const m = Math.floor(total / 60);
      const s = total % 60;
      return m + ":" + String(s).padStart(2, "0");
    }

    function cleanTrackTitle(raw) {
      return (raw || "")
        .replace(
          /\s*[\(\[](official\s*(music\s*)?video|official\s*audio|lyric\s*video|lyrics?|audio|mv|hd|4k|remastered.*?|live.*?)[\)\]]/gi,
          "",
        )
        .replace(/\s+-\s+(official|lyric|audio|mv).*$/i, "")
        .replace(/\s+/g, " ")
        .trim();
    }

    function cleanArtistName(raw) {
      return (raw || "")
        .replace(/\s*-\s*Topic$/i, "")
        .split(/[•·,&]/)[0]
        .replace(/\s+(feat\.?|ft\.?)\s+.*$/i, "")
        .replace(/\s+/g, " ")
        .trim();
    }

    function getCoverUrl() {
      if (
        navigator.mediaSession &&
        navigator.mediaSession.metadata &&
        Array.isArray(navigator.mediaSession.metadata.artwork)
      ) {
        const arts = navigator.mediaSession.metadata.artwork;
        for (let i = arts.length - 1; i >= 0; i--) {
          if (
            arts[i] &&
            arts[i].src &&
            !arts[i].src.startsWith("data:image/gif")
          ) {
            return arts[i].src;
          }
        }
      }
      const barImg = document.querySelector(
        "ytmusic-player-bar .thumbnail-image-wrapper img, ytmusic-player-bar img.image, ytmusic-player-bar img",
      );
      if (barImg) {
        const src = barImg.currentSrc || barImg.src || "";
        if (src && !src.startsWith("data:image/gif")) {
          return src.replace(/=w\d+-h\d+/i, "=w800-h800");
        }
      }
      return "";
    }

    function getPrimaryPlayerVideo() {
      const mainVid = document.querySelector(
        "#movie_player video.html5-main-video, #movie_player video",
      );
      if (
        mainVid &&
        Number.isFinite(mainVid.duration) &&
        mainVid.duration > 0
      ) {
        return mainVid;
      }
      const allVideos = document.querySelectorAll("video");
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
        if (Number.isFinite(video.duration) && video.duration > 0)
          dur = video.duration;
      }

      if (dur <= 0) {
        const mp = document.getElementById("movie_player");
        if (mp) {
          try {
            if (typeof mp.getCurrentTime === "function")
              cur = mp.getCurrentTime() || cur;
            if (typeof mp.getDuration === "function")
              dur = mp.getDuration() || dur;
          } catch (_) {}
        }
      }

      return { video, cur, dur };
    }

    function getEffectiveVolume() {
      const moviePlayer = document.getElementById("movie_player");
      if (
        moviePlayer &&
        typeof moviePlayer.getVolume === "function" &&
        typeof moviePlayer.isMuted === "function"
      ) {
        if (moviePlayer.isMuted()) return 0;
        const v = moviePlayer.getVolume();
        if (Number.isFinite(v)) return Math.max(0, Math.min(1, v / 100));
      }
      const video = getPrimaryPlayerVideo();
      if (video) {
        if (video.muted) return 0;
        if (Number.isFinite(video.volume))
          return Math.max(0, Math.min(1, video.volume));
      }
      return 1;
    }

    function applyPlayerVolume(volNorm) {
      const clamped = Math.max(0, Math.min(1, volNorm));
      if (clamped > 0.01) {
        lastNonZeroVolume = clamped;
      }

      const pct = Math.round(clamped * 100);
      const moviePlayer = document.getElementById("movie_player");
      if (moviePlayer) {
        try {
          if (pct === 0) {
            if (typeof moviePlayer.setVolume === "function")
              moviePlayer.setVolume(0);
            if (typeof moviePlayer.mute === "function") moviePlayer.mute();
          } else {
            if (typeof moviePlayer.unMute === "function") moviePlayer.unMute();
            if (typeof moviePlayer.setVolume === "function")
              moviePlayer.setVolume(pct);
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
      let title = "";
      let artist = "";
      let album = "";

      const barTitle = document.querySelector("ytmusic-player-bar .title");
      const bylineLinks = document.querySelectorAll(
        "ytmusic-player-bar .byline a",
      );
      const barByline = document.querySelector("ytmusic-player-bar .byline");

      if (barTitle && (barTitle.textContent || "").trim()) {
        title = cleanTrackTitle(barTitle.textContent);
      }
      if (bylineLinks.length > 0 && (bylineLinks[0].textContent || "").trim()) {
        artist = cleanArtistName(bylineLinks[0].textContent);
      } else if (barByline && (barByline.textContent || "").trim()) {
        artist = cleanArtistName(barByline.textContent);
      }
      if (bylineLinks.length > 1 && (bylineLinks[1].textContent || "").trim()) {
        album = (bylineLinks[1].textContent || "").trim();
      }

      if (
        (!title || !artist) &&
        navigator.mediaSession &&
        navigator.mediaSession.metadata
      ) {
        const md = navigator.mediaSession.metadata;
        if (!title && md.title) title = cleanTrackTitle(md.title);
        if (!artist && md.artist) artist = cleanArtistName(md.artist);
        if (!album && md.album) album = md.album.trim();
      }

      const video = getPrimaryPlayerVideo();
      const ready = Boolean(
        video &&
        video.readyState >= 1 &&
        Number.isFinite(video.duration) &&
        video.duration > 0,
      );
      const duration = ready ? Math.round(video.duration) : 0;

      return {
        title,
        artist,
        album,
        duration,
        ready,
        key: (
          artist.toLowerCase() +
          "::" +
          title.toLowerCase() +
          "::" +
          duration
        ).trim(),
      };
    }

    function isSectionHeaderLine(text) {
      const t = (text || "").trim();
      if (!t) return true;
      return /^\[(verse|chorus|pre-chorus|post-chorus|bridge|intro|outro|hook|refrain|instrumental|interlude|solo|break).*?\]$/i.test(
        t,
      );
    }

    function parseLrcText(lrcRaw) {
      const rows = (lrcRaw || "").split(/\r?\n/);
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

        const lyricText = line.replace(timeTagRegex, "").trim();
        if (!lyricText || isSectionHeaderLine(lyricText)) continue;

        for (let m = 0; m < matches.length; m++) {
          const min = parseInt(matches[m][1], 10) || 0;
          const sec = parseInt(matches[m][2], 10) || 0;
          const fracStr = matches[m][3] || "0";
          const frac =
            fracStr.length === 3
              ? parseInt(fracStr, 10) / 1000
              : fracStr.length === 2
                ? parseInt(fracStr, 10) / 100
                : parseInt(fracStr, 10) / 10;
          const adjustedTime = Math.max(
            0,
            min * 60 + sec + frac - offsetSeconds,
          );
          parsed.push({
            time: adjustedTime,
            text: lyricText,
          });
        }
      }

      parsed.sort((a, b) => a.time - b.time);
      return parsed;
    }

    function parsePlainText(plainRaw) {
      return (plainRaw || "")
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter((l) => l.length > 0 && !isSectionHeaderLine(l))
        .map((text) => ({ time: null, text }));
    }

    function scoreLrcCandidate(item, info) {
      let score = 0;
      const itemTitle = cleanTrackTitle(
        item.trackName || item.name || "",
      ).toLowerCase();
      const itemArtist = cleanArtistName(item.artistName || "").toLowerCase();
      const itemAlbum = (item.albumName || "").toLowerCase();
      const targetTitle = info.title.toLowerCase();
      const targetArtist = info.artist.toLowerCase();
      const targetAlbum = (info.album || "").toLowerCase();

      if (itemTitle === targetTitle) score += 120;
      else if (
        itemTitle.includes(targetTitle) ||
        targetTitle.includes(itemTitle)
      )
        score += 60;

      if (
        targetArtist &&
        (itemArtist === targetArtist ||
          itemArtist.includes(targetArtist) ||
          targetArtist.includes(itemArtist))
      ) {
        score += 90;
      }

      if (
        targetAlbum &&
        itemAlbum &&
        (itemAlbum === targetAlbum ||
          itemAlbum.includes(targetAlbum) ||
          targetAlbum.includes(itemAlbum))
      ) {
        score += 45;
      }

      if (
        info.duration > 0 &&
        Number.isFinite(item.duration) &&
        item.duration > 0
      ) {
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
      const ctrl =
        typeof AbortController !== "undefined" ? new AbortController() : null;
      const timer = setTimeout(() => {
        if (ctrl) ctrl.abort();
      }, ms || 4000);
      try {
        return await fetch(url, ctrl ? { signal: ctrl.signal } : undefined);
      } finally {
        clearTimeout(timer);
      }
    }

    window.__dmusicLyricsEngine = {
      fetchVariants: (...args) => fetchSyncedLyricsForTrack(...args),
      parseLrc: (...args) => parseLrcText(...args),
    };

    async function fetchSyncedLyricsForTrack(info) {
      if (!info.title) return [];
      /* DMUSIC_SHARED_LYRICS_FETCH_START */
      if (window.__dmusicSharedLyrics && typeof window.__dmusicSharedLyrics.getOrFetch === "function") {
        const __dmSharedRes = await window.__dmusicSharedLyrics.getOrFetch(info);
        if (__dmSharedRes && __dmSharedRes.ok !== false && Array.isArray(__dmSharedRes.variants)) {
          return __dmSharedRes.variants.map((v) => __dmusicMapSharedVariantToFs(v));
        }
      }
      /* DMUSIC_SHARED_LYRICS_FETCH_END */
      if (lyricsCache.has(info.key)) {
        return lyricsCache.get(info.key);
      }

      const rawCandidates = [];
      let fallbackPlain = "";

      try {
        const params = new URLSearchParams({
          track_name: info.title,
          artist_name: info.artist,
        });
        if (info.album) params.set("album_name", info.album);
        if (info.duration > 0) params.set("duration", String(info.duration));

        const res = await fetchWithTimeout(
          "https://lrclib.net/api/get?" + params.toString(),
          4000,
        );
        if (res.ok) {
          const data = await res.json();
          if (
            data &&
            typeof data.syncedLyrics === "string" &&
            data.syncedLyrics.trim()
          ) {
            rawCandidates.push(data);
          }
          if (
            data &&
            typeof data.plainLyrics === "string" &&
            data.plainLyrics.trim()
          ) {
            fallbackPlain = data.plainLyrics;
          }
        }
      } catch (_) {}

      try {
        const sParams = new URLSearchParams({
          track_name: info.title,
          artist_name: info.artist,
        });
        const sRes = await fetchWithTimeout(
          "https://lrclib.net/api/search?" + sParams.toString(),
          4000,
        );
        if (sRes.ok) {
          const list = await sRes.json();
          if (Array.isArray(list)) {
            for (let i = 0; i < list.length; i++) {
              const item = list[i];
              if (
                item &&
                typeof item.syncedLyrics === "string" &&
                item.syncedLyrics.trim()
              ) {
                rawCandidates.push(item);
              } else if (
                !fallbackPlain &&
                item &&
                typeof item.plainLyrics === "string" &&
                item.plainLyrics.trim()
              ) {
                fallbackPlain = item.plainLyrics;
              }
            }
          }
        }
      } catch (_) {}

      const variants = [];
      const seenSignatures = new Set();

      if (rawCandidates.length > 0) {
        rawCandidates.sort(
          (a, b) => scoreLrcCandidate(b, info) - scoreLrcCandidate(a, info),
        );

        for (let i = 0; i < rawCandidates.length; i++) {
          const item = rawCandidates[i];
          const parsed = parseLrcText(item.syncedLyrics);
          if (parsed.length < 3) continue;

          const sig =
            parsed.length +
            ":" +
            Math.round(parsed[0].time * 10) +
            ":" +
            Math.round(parsed[parsed.length - 1].time * 10);
          if (seenSignatures.has(sig)) continue;
          seenSignatures.add(sig);

          variants.push({
            synced: true,
            lines: parsed,
            duration: item.duration || 0,
          });
        }
      }

      if (variants.length === 0 && !fallbackPlain) {
        try {
          const tauriCore =
            window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__);
          if (tauriCore && typeof tauriCore.invoke === "function") {
            const rawRes = await tauriCore.invoke("fetch_lyrics", {
              artist: info.artist || "",
              track: info.title || "",
            });
            if (typeof rawRes === "string" && rawRes.trim()) {
              const parsedRust = parseLrcText(rawRes);
              if (parsedRust.length >= 3) {
                variants.push({
                  synced: true,
                  lines: parsedRust,
                  duration: info.duration || 0,
                });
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
          duration: 0,
        });
      }

      lyricsCache.set(info.key, variants);
      return variants;
    }

    function ensureStageCss() {
      const host = document.head || document.documentElement;
      if (!host) return;
      let style = document.getElementById("ytm-lrc-stage-css");
      if (!style) {
        style = document.createElement("style");
        style.id = "ytm-lrc-stage-css";
        style.appendChild(
          document.createTextNode(
            [
              "html.ytm-stage-active > *:not(#ytm-lrc-stage):not(body),",
              "html.ytm-stage-active body > *:not(#ytm-lrc-stage) {",
              "  pointer-events: none !important;",
              "}",
              "html.ytm-stage-active #ytm-studio-drawer,",
              "html.ytm-stage-active #ytm-titlebar,",
              "html.ytm-stage-active .ytm-titlebar {",
              "  display: none !important;",
              "}",
              "#ytm-fullscreen-lyrics-btn {",
              "  -webkit-app-region: no-drag !important;",
              "  pointer-events: auto !important;",
              "  cursor: pointer !important;",
              "}",
              "#ytm-lrc-stage {",
              "  position: fixed !important;",
              "  top: 0px !important;",
              "  left: 0px !important;",
              "  right: 0px !important;",
              "  bottom: 0px !important;",
              "  width: 100vw !important;",
              "  height: 100vh !important;",
              "  max-width: none !important;",
              "  max-height: none !important;",
              "  margin: 0 !important;",
              "  padding: 0 !important;",
              "  box-sizing: border-box !important;",
              "  z-index: 2147483647 !important;",
              "  align-items: center !important;",
              "  justify-content: center !important;",
              "  background: #101014 !important;",
              '  font-family: "Roboto", "YouTube Sans", sans-serif !important;',
              "  color: #ffffff !important;",
              "  overflow: hidden !important;",
              "  pointer-events: auto !important;",
              "  -webkit-app-region: no-drag !important;",
              "}",
              "#ytm-lrc-stage-bg {",
              "  position: absolute !important;",
              "  inset: -48px !important;",
              "  background-size: cover !important;",
              "  background-position: center !important;",
              "  filter: blur(80px) brightness(0.28) saturate(160%) !important;",
              "  transform: scale(1.2) !important;",
              "  pointer-events: none !important;",
              "  z-index: 0 !important;",
              "}",
              "#ytm-lrc-stage-close {",
              "  position: absolute !important;",
              "  top: 22px !important;",
              "  right: 24px !important;",
              "  width: 30px !important;",
              "  height: 30px !important;",
              "  padding: 0 !important;",
              "  border-radius: 50% !important;",
              "  border: 1px solid rgba(255, 255, 255, 0.12) !important;",
              "  background: rgba(255, 255, 255, 0.05) !important;",
              "  color: rgba(255, 255, 255, 0.8) !important;",
              "  display: grid !important;",
              "  place-items: center !important;",
              "  cursor: pointer !important;",
              "  pointer-events: auto !important;",
              "  -webkit-app-region: no-drag !important;",
              "  z-index: 50 !important;",
              "  opacity: 0.35 !important;",
              "  transition: opacity 0.22s ease, background 0.2s ease, border-color 0.2s ease, color 0.2s ease, transform 0.18s ease !important;",
              "}",
              "#ytm-lrc-stage-close:hover {",
              "  opacity: 1 !important;",
              "  background: rgba(255, 255, 255, 0.16) !important;",
              "  border-color: rgba(255, 255, 255, 0.28) !important;",
              "  color: #ffffff !important;",
              "  transform: scale(1.08) !important;",
              "}",
              "#ytm-lrc-stage-grid {",
              "  position: relative !important;",
              "  z-index: 2 !important;",
              "  width: min(1240px, 92%) !important;",
              "  height: 88% !important;",
              "  display: grid !important;",
              "  grid-template-columns: auto 1fr !important;",
              "  gap: clamp(44px, 5.2%, 78px) !important;",
              "  align-items: center !important;",
              "}",
              "#ytm-lrc-stage-left {",
              "  display: grid !important;",
              "  grid-template-columns: 30px clamp(290px, 32vw, 415px) !important;",
              "  grid-template-rows: clamp(290px, 32vw, 415px) auto !important;",
              "  column-gap: 18px !important;",
              "  row-gap: 20px !important;",
              "  align-items: start !important;",
              "  min-width: 0 !important;",
              "}",
              "#ytm-lrc-vol-col {",
              "  grid-column: 1 !important;",
              "  grid-row: 1 !important;",
              "  height: clamp(290px, 32vw, 415px) !important;",
              "  display: flex !important;",
              "  flex-direction: column !important;",
              "  align-items: center !important;",
              "  justify-content: space-between !important;",
              "  padding: 4px 0 !important;",
              "  box-sizing: border-box !important;",
              "  user-select: none !important;",
              "  opacity: 0.16 !important;",
              "  transition: opacity 0.32s ease !important;",
              "}",
              "#ytm-lrc-vol-col:hover,",
              "#ytm-lrc-vol-col.is-dragging,",
              "#ytm-lrc-vol-col.is-active-vol {",
              "  opacity: 1 !important;",
              "}",
              "#ytm-lrc-vol-pct {",
              "  font-size: 10px !important;",
              "  font-weight: 600 !important;",
              "  font-variant-numeric: tabular-nums !important;",
              "  color: rgba(255, 255, 255, 0.85) !important;",
              "  text-shadow: 0 0 10px rgba(255, 255, 255, 0.55) !important;",
              "  margin-bottom: 8px !important;",
              "  opacity: 0 !important;",
              "  transform: translateY(3px) !important;",
              "  transition: opacity 0.2s ease, transform 0.2s ease !important;",
              "  pointer-events: none !important;",
              "}",
              "#ytm-lrc-vol-col:hover #ytm-lrc-vol-pct,",
              "#ytm-lrc-vol-col.is-dragging #ytm-lrc-vol-pct,",
              "#ytm-lrc-vol-col.is-active-vol #ytm-lrc-vol-pct {",
              "  opacity: 1 !important;",
              "  transform: translateY(0) !important;",
              "}",
              "#ytm-lrc-vol-hit {",
              "  position: relative !important;",
              "  flex: 1 1 auto !important;",
              "  width: 24px !important;",
              "  display: flex !important;",
              "  align-items: center !important;",
              "  justify-content: center !important;",
              "  cursor: pointer !important;",
              "  touch-action: none !important;",
              "}",
              "#ytm-lrc-vol-track {",
              "  position: relative !important;",
              "  width: 3px !important;",
              "  height: 100% !important;",
              "  border-radius: 999px !important;",
              "  background: rgba(255, 255, 255, 0.18) !important;",
              "  overflow: hidden !important;",
              "  transition: width 0.16s ease, background 0.16s ease !important;",
              "}",
              "#ytm-lrc-vol-hit:hover #ytm-lrc-vol-track,",
              "#ytm-lrc-vol-col.is-dragging #ytm-lrc-vol-track,",
              "#ytm-lrc-vol-col.is-active-vol #ytm-lrc-vol-track {",
              "  width: 4px !important;",
              "  background: rgba(255, 255, 255, 0.26) !important;",
              "}",
              "#ytm-lrc-vol-fill {",
              "  position: absolute !important;",
              "  left: 0 !important;",
              "  right: 0 !important;",
              "  bottom: 0 !important;",
              "  height: 80%;",
              "  border-radius: 999px !important;",
              "  background: #ffffff !important;",
              "  box-shadow: 0 0 8px rgba(255, 255, 255, 0.72), 0 0 18px rgba(255, 255, 255, 0.35) !important;",
              "  pointer-events: none !important;",
              "}",
              "#ytm-lrc-vol-btn {",
              "  margin-top: 10px !important;",
              "  width: 28px !important;",
              "  height: 28px !important;",
              "  padding: 0 !important;",
              "  border-radius: 50% !important;",
              "  border: none !important;",
              "  background: transparent !important;",
              "  color: rgba(255, 255, 255, 0.85) !important;",
              "  display: grid !important;",
              "  place-items: center !important;",
              "  cursor: pointer !important;",
              "  opacity: 0 !important;",
              "  pointer-events: none !important;",
              "  transform: translateY(-4px) !important;",
              "  transition: opacity 0.2s ease, transform 0.2s ease, color 0.16s ease, background 0.16s ease !important;",
              "}",
              "#ytm-lrc-vol-col:hover #ytm-lrc-vol-btn,",
              "#ytm-lrc-vol-col.is-dragging #ytm-lrc-vol-btn,",
              "#ytm-lrc-vol-col.is-active-vol #ytm-lrc-vol-btn {",
              "  opacity: 1 !important;",
              "  pointer-events: auto !important;",
              "  transform: translateY(0) !important;",
              "}",
              "#ytm-lrc-vol-btn:hover {",
              "  background: rgba(255, 255, 255, 0.14) !important;",
              "  color: #ffffff !important;",
              "}",
              "#ytm-lrc-stage-art-box {",
              "  grid-column: 2 !important;",
              "  grid-row: 1 !important;",
              "  width: clamp(290px, 32vw, 415px) !important;",
              "  height: clamp(290px, 32vw, 415px) !important;",
              "  border-radius: 18px !important;",
              "  overflow: hidden !important;",
              "  background: rgba(255, 255, 255, 0.06) !important;",
              "  box-shadow: 0 28px 68px rgba(0, 0, 0, 0.68) !important;",
              "}",
              "#ytm-lrc-stage-art {",
              "  width: 100% !important;",
              "  height: 100% !important;",
              "  object-fit: cover !important;",
              "  display: block !important;",
              "}",
              "#ytm-lrc-stage-meta-col {",
              "  grid-column: 2 !important;",
              "  grid-row: 2 !important;",
              "  display: flex !important;",
              "  flex-direction: column !important;",
              "  align-items: stretch !important;",
              "  min-width: 0 !important;",
              "}",
              "#ytm-lrc-stage-title {",
              "  font-size: 24px !important;",
              "  font-weight: 700 !important;",
              "  color: #ffffff !important;",
              "  line-height: 31px !important;",
              "  height: 31px !important;",
              "  margin-bottom: 4px !important;",
              "  white-space: nowrap !important;",
              "  overflow: hidden !important;",
              "  text-overflow: ellipsis !important;",
              "}",
              "#ytm-lrc-stage-artist {",
              "  font-size: 15px !important;",
              "  font-weight: 400 !important;",
              "  color: rgba(255, 255, 255, 0.68) !important;",
              "  line-height: 20px !important;",
              "  height: 20px !important;",
              "  margin-bottom: 16px !important;",
              "  white-space: nowrap !important;",
              "  overflow: hidden !important;",
              "  text-overflow: ellipsis !important;",
              "}",
              "#ytm-lrc-seek-hit {",
              "  position: relative !important;",
              "  width: 100% !important;",
              "  height: 20px !important;",
              "  display: flex !important;",
              "  align-items: center !important;",
              "  cursor: pointer !important;",
              "  touch-action: none !important;",
              "  user-select: none !important;",
              "}",
              "#ytm-lrc-seek-track {",
              "  position: relative !important;",
              "  width: 100% !important;",
              "  height: 4px !important;",
              "  border-radius: 999px !important;",
              "  background: rgba(255, 255, 255, 0.16) !important;",
              "  overflow: visible !important;",
              "  transition: height 0.16s ease, background 0.16s ease !important;",
              "}",
              "#ytm-lrc-seek-hit:hover #ytm-lrc-seek-track,",
              "#ytm-lrc-seek-hit.is-seeking #ytm-lrc-seek-track {",
              "  height: 6px !important;",
              "  background: rgba(255, 255, 255, 0.25) !important;",
              "}",
              "#ytm-lrc-seek-fill {",
              "  position: absolute !important;",
              "  left: 0 !important;",
              "  top: 0 !important;",
              "  bottom: 0 !important;",
              "  width: 0%;",
              "  border-radius: 999px !important;",
              "  background: #ffffff !important;",
              "  box-shadow: 0 0 10px rgba(255, 255, 255, 0.8), 0 0 22px rgba(255, 255, 255, 0.38) !important;",
              "  pointer-events: none !important;",
              "}",
              "#ytm-lrc-seek-thumb {",
              "  position: absolute !important;",
              "  top: 50% !important;",
              "  left: 0%;",
              "  width: 11px !important;",
              "  height: 11px !important;",
              "  border-radius: 50% !important;",
              "  background: #ffffff !important;",
              "  transform: translate(-50%, -50%) scale(0.9) !important;",
              "  box-shadow: 0 0 12px rgba(255, 255, 255, 0.95), 0 0 24px rgba(255, 255, 255, 0.5) !important;",
              "  transition: transform 0.16s ease !important;",
              "  pointer-events: none !important;",
              "}",
              "#ytm-lrc-seek-hit:hover #ytm-lrc-seek-thumb,",
              "#ytm-lrc-seek-hit.is-seeking #ytm-lrc-seek-thumb {",
              "  transform: translate(-50%, -50%) scale(1.2) !important;",
              "}",
              "#ytm-lrc-seek-tip {",
              "  position: absolute !important;",
              "  bottom: 22px !important;",
              "  left: 0%;",
              "  transform: translateX(-50%) !important;",
              "  padding: 2px 7px !important;",
              "  border-radius: 6px !important;",
              "  background: rgba(16, 16, 22, 0.85) !important;",
              "  border: 1px solid rgba(255, 255, 255, 0.16) !important;",
              "  color: #ffffff !important;",
              "  font-size: 10.5px !important;",
              "  font-weight: 600 !important;",
              "  font-variant-numeric: tabular-nums !important;",
              "  pointer-events: none !important;",
              "  opacity: 0 !important;",
              "  transition: opacity 0.14s ease !important;",
              "}",
              "#ytm-lrc-seek-hit:hover #ytm-lrc-seek-tip,",
              "#ytm-lrc-seek-hit.is-seeking #ytm-lrc-seek-tip {",
              "  opacity: 1 !important;",
              "}",
              "#ytm-lrc-stage-times {",
              "  display: flex !important;",
              "  justify-content: space-between !important;",
              "  font-size: 11.5px !important;",
              "  line-height: 15px !important;",
              "  height: 15px !important;",
              "  color: rgba(255, 255, 255, 0.6) !important;",
              "  font-variant-numeric: tabular-nums !important;",
              "  margin: 2px 0 16px 0 !important;",
              "}",
              "#ytm-lrc-stage-ctrls {",
              "  display: flex !important;",
              "  align-items: center !important;",
              "  justify-content: center !important;",
              "  height: 56px !important;",
              "  gap: 30px !important;",
              "}",
              ".ytm-lrc-stage-nav {",
              "  background: transparent !important;",
              "  border: none !important;",
              "  color: rgba(255, 255, 255, 0.85) !important;",
              "  cursor: pointer !important;",
              "  display: grid !important;",
              "  place-items: center !important;",
              "  padding: 6px !important;",
              "  transition: transform 0.16s ease, color 0.16s ease !important;",
              "}",
              ".ytm-lrc-stage-nav:hover {",
              "  color: #ffffff !important;",
              "  transform: scale(1.1) !important;",
              "}",
              "#ytm-lrc-stage-play {",
              "  width: 56px !important;",
              "  height: 56px !important;",
              "  border-radius: 50% !important;",
              "  border: none !important;",
              "  background: #ffffff !important;",
              "  color: #111115 !important;",
              "  display: grid !important;",
              "  place-items: center !important;",
              "  cursor: pointer !important;",
              "  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.45) !important;",
              "  transition: transform 0.16s ease !important;",
              "}",
              "#ytm-lrc-stage-play:hover {",
              "  transform: scale(1.06) !important;",
              "}",
              "#ytm-lrc-variant-slot {",
              "  height: 42px !important;",
              "  min-height: 42px !important;",
              "  max-height: 42px !important;",
              "  display: flex !important;",
              "  align-items: flex-end !important;",
              "  justify-content: center !important;",
              "  flex-shrink: 0 !important;",
              "}",
              "#ytm-lrc-variant-btn {",
              "  width: 28px !important;",
              "  height: 28px !important;",
              "  padding: 0 !important;",
              "  border-radius: 50% !important;",
              "  border: 1px solid rgba(255, 255, 255, 0.1) !important;",
              "  background: rgba(255, 255, 255, 0.04) !important;",
              "  color: rgba(255, 255, 255, 0.78) !important;",
              "  display: grid !important;",
              "  place-items: center !important;",
              "  cursor: pointer !important;",
              "  opacity: 0.22 !important;",
              "  transition: opacity 0.22s ease, background 0.2s ease, border-color 0.2s ease, color 0.2s ease, transform 0.18s ease !important;",
              "}",
              "#ytm-lrc-stage-meta-col:hover #ytm-lrc-variant-btn {",
              "  opacity: 0.55 !important;",
              "}",
              "#ytm-lrc-variant-btn:hover {",
              "  opacity: 1 !important;",
              "  background: rgba(255, 255, 255, 0.14) !important;",
              "  border-color: rgba(255, 255, 255, 0.26) !important;",
              "  color: #ffffff !important;",
              "  transform: scale(1.08) !important;",
              "}",
              "#ytm-lrc-stage-right {",
              "  position: relative !important;",
              "  height: 100% !important;",
              "  min-width: 0 !important;",
              "  display: flex !important;",
              "  flex-direction: column !important;",
              "  overflow: hidden !important;",
              "}",
              "#ytm-lrc-stage-scroll {",
              "  flex: 1 1 auto !important;",
              "  width: 100% !important;",
              "  overflow-y: auto !important;",
              "  padding: 32% 14px 38% 4px !important;",
              "  scrollbar-width: none !important;",
              "  mask-image: linear-gradient(to bottom, transparent 0%, black 14%, black 86%, transparent 100%) !important;",
              "  -webkit-mask-image: linear-gradient(to bottom, transparent 0%, black 14%, black 86%, transparent 100%) !important;",
              "}",
              "#ytm-lrc-stage-scroll::-webkit-scrollbar {",
              "  display: none !important;",
              "}",
              ".ytm-lrc-stage-line {",
              "  font-size: 25px !important;",
              "  font-weight: 700 !important;",
              "  line-height: 1.5 !important;",
              "  margin: 16px 0 !important;",
              "  color: rgba(255, 255, 255, 0.28) !important;",
              "  transform-origin: left center !important;",
              "  transform: scale(0.97) !important;",
              "  transition: color 0.14s ease, transform 0.18s cubic-bezier(0.22, 1, 0.36, 1), text-shadow 0.14s ease !important;",
              "  cursor: pointer !important;",
              "  user-select: none !important;",
              "}",
              ".ytm-lrc-stage-line:hover {",
              "  color: rgba(255, 255, 255, 0.65) !important;",
              "}",
              ".ytm-lrc-stage-line.is-past {",
              "  color: rgba(255, 255, 255, 0.36) !important;",
              "}",
              ".ytm-lrc-stage-line.is-active {",
              "  color: #ffffff !important;",
              "  transform: scale(1.03) !important;",
              "  text-shadow: 0 0 22px rgba(255, 255, 255, 0.55) !important;",
              "}",
              ".ytm-lrc-stage-line.is-static {",
              "  color: rgba(255, 255, 255, 0.86) !important;",
              "  transform: none !important;",
              "  cursor: default !important;",
              "}",
            ].join("\n"),
          ),
        );
      }
      if (host.lastElementChild !== style) {
        host.appendChild(style);
      }
    }

    function setStageMessage(scrollBox, msgText) {
      if (!scrollBox) return;
      while (scrollBox.firstChild) scrollBox.removeChild(scrollBox.firstChild);
      const div = document.createElement("div");
      div.className = "ytm-lrc-stage-line is-active";
      div.textContent = msgText;
      scrollBox.appendChild(div);
    }

    function syncVolumeUi(volNorm) {
      const vol = typeof volNorm === "number" ? volNorm : getEffectiveVolume();
      const pct = Math.round(vol * 100);

      const pctEl = document.getElementById("ytm-lrc-vol-pct");
      const fillEl = document.getElementById("ytm-lrc-vol-fill");
      const btnEl = document.getElementById("ytm-lrc-vol-btn");

      if (pctEl && pctEl.textContent !== pct + "%")
        pctEl.textContent = pct + "%";
      if (fillEl && fillEl.dataset.volPct !== String(pct)) {
        fillEl.dataset.volPct = String(pct);
        fillEl.style.setProperty("height", pct + "%", "important");
      }

      if (btnEl) {
        const iconKey = pct === 0 ? "mute" : pct < 50 ? "low" : "high";
        if (btnEl.dataset.volIcon !== iconKey) {
          btnEl.dataset.volIcon = iconKey;
          while (btnEl.firstChild) btnEl.removeChild(btnEl.firstChild);
          if (iconKey === "mute") {
            btnEl.appendChild(
              createSvgIcon(
                "0 0 24 24",
                15,
                "M11 5L6 9H2v6h4l5 4V5zM23 9l-6 6M17 9l6 6",
                "stroke",
              ),
            );
          } else if (iconKey === "low") {
            btnEl.appendChild(
              createSvgIcon(
                "0 0 24 24",
                15,
                "M11 5L6 9H2v6h4l5 4V5zM15.54 8.46a5 5 0 0 1 0 7.07",
                "stroke",
              ),
            );
          } else {
            btnEl.appendChild(
              createSvgIcon(
                "0 0 24 24",
                15,
                "M11 5L6 9H2v6h4l5 4V5zM15.54 8.46a5 5 0 0 1 0 7.07M19.07 4.93a10 10 0 0 1 0 14.14",
                "stroke",
              ),
            );
          }
        }
        btnEl.title = pct === 0 ? "Unmute" : "Mute (" + pct + "%)";
      }
    }

    function syncSeekBarUi(curSec, durSec) {
      const fillEl = document.getElementById("ytm-lrc-seek-fill");
      const thumbEl = document.getElementById("ytm-lrc-seek-thumb");
      const ratio = durSec > 0 ? Math.max(0, Math.min(1, curSec / durSec)) : 0;
      const pctStr = (ratio * 100).toFixed(2) + "%";
      if (fillEl && fillEl.dataset.seekPct !== pctStr) {
        fillEl.dataset.seekPct = pctStr;
        fillEl.style.setProperty("width", pctStr, "important");
      }
      if (thumbEl && thumbEl.dataset.seekPct !== pctStr) {
        thumbEl.dataset.seekPct = pctStr;
        thumbEl.style.setProperty("left", pctStr, "important");
      }
    }

    function updateVariantButtonUi() {
      const variantBtn = document.getElementById("ytm-lrc-variant-btn");
      if (!variantBtn) return;

      if (currentIsSynced && currentVariants.length > 1) {
        const tip =
          "Lyrics out of sync? Click to switch timing source (" +
          (currentVariantIdx + 1) +
          " of " +
          currentVariants.length +
          ")";
        variantBtn.title = tip;
        variantBtn.setAttribute("aria-label", tip);
        variantBtn.style.setProperty("visibility", "visible", "important");
        variantBtn.style.setProperty("pointer-events", "auto", "important");
      } else {
        variantBtn.style.setProperty("visibility", "hidden", "important");
        variantBtn.style.setProperty("pointer-events", "none", "important");
      }
    }

    /* DMUSIC_SHARED_FS_BRIDGE_START */
    function __dmusicMapSharedVariantToFs(v) {
      const rawLrc =
        v && typeof v.syncedLrc === "string" ? v.syncedLrc
        : v && typeof v.syncedLyrics === "string" ? v.syncedLyrics
        : v && typeof v.lrc === "string" ? v.lrc
        : "";
      const hasLines = v && Array.isArray(v.lines) && v.lines.length > 0;
      const isPlainObj = v && v.synced === false && !rawLrc;
      let timeKey = "time";
      try {
        const sample = typeof parseLrcText === "function" ? parseLrcText("[00:01.00]x") : [];
        if (Array.isArray(sample) && sample[0] && typeof sample[0] === "object") {
          if ("time" in sample[0]) timeKey = "time";
          else if ("startTime" in sample[0]) timeKey = "startTime";
          else if ("sec" in sample[0]) timeKey = "sec";
          else if ("t" in sample[0]) timeKey = "t";
        }
      } catch (_) {}
      const hasTimeArr =
        !isPlainObj && hasLines && typeof v.lines[0] === "object" && v.lines[0] !== null &&
        ("time" in v.lines[0] || "startTime" in v.lines[0] || "sec" in v.lines[0] || "t" in v.lines[0]);
      if (rawLrc || hasTimeArr) {
        let parsed = [];
        if (rawLrc && typeof parseLrcText === "function") {
          try { parsed = parseLrcText(rawLrc) || []; } catch (_) { parsed = []; }
        }
        if ((!parsed || !parsed.length) && hasTimeArr) {
          parsed = v.lines.map((ln) => ({
            [timeKey]: Number(ln.time ?? ln.startTime ?? ln.sec ?? ln.t ?? 0),
            text: String(ln.text || ""),
          }));
        }
        return {
          synced: parsed.length > 0,
          lines: parsed,
          source: (v && v.source) || "LRCLIB",
          duration: (v && v.duration) || 0,
          matchedTitle: (v && v.matchedTitle) || "",
          matchedArtist: (v && v.matchedArtist) || "",
        };
      }
      const fallbackStr = String((v && (v.plainLyrics || v.plain)) || "");
      const plainArr = fallbackStr
        ? fallbackStr.split(/\r?\n/).map((s) => s.trim()).filter(Boolean)
        : hasLines
        ? v.lines.map((x) => (typeof x === "string" ? x : String((x && x.text) || ""))).map((s) => s.trim()).filter(Boolean)
        : [];
      const plainMode = "strings";
      const plainLines =
        plainMode === "objects" ? plainArr.map((text) => ({ [timeKey]: 0, text }))
        : plainMode === "objects-text" ? plainArr.map((text) => ({ text }))
        : plainArr;
      return {
        synced: false,
        lines: plainLines,
        source: (v && v.source) || "LRCLIB (Plain)",
        duration: (v && v.duration) || 0,
        matchedTitle: (v && v.matchedTitle) || "",
        matchedArtist: (v && v.matchedArtist) || "",
      };
    }
    function __dmusicRegisterFsLyricsBridge() {
      if (window.__dmusicFsLyricsSubscribed) return;
      if (!window.__dmusicSharedLyrics || typeof window.__dmusicSharedLyrics.subscribe !== "function") {
        setTimeout(__dmusicRegisterFsLyricsBridge, 150);
        return;
      }
      window.__dmusicFsLyricsSubscribed = true;
      window.__dmusicSharedLyrics.subscribe((evt) => {
        if (!evt || evt.origin === "fullscreen") return;
        const matches =
          (evt.fsKey && currentTrackKey && evt.fsKey === currentTrackKey) ||
          (typeof window.__dmusicSharedLyrics.keysMatch === "function" &&
            window.__dmusicSharedLyrics.keysMatch(evt, currentTrackKey));
        if (!matches) return;
        if (evt.type === "variants" && Array.isArray(evt.variants)) {
          currentVariants = evt.variants.map((v) => __dmusicMapSharedVariantToFs(v));
          if (currentVariants.length > 0) {
            const targetIdx = Math.max(0, Math.min(evt.variantIdx || 0, currentVariants.length - 1));
            applyVariant(targetIdx, false);
          } else {
            currentVariantIdx = 0;
            currentIsSynced = false;
            renderLyricLines([], false);
            updateVariantButtonUi();
          }
        } else if (evt.type === "variant" && currentVariants.length > 0) {
          const targetIdx = Math.max(0, Math.min(evt.variantIdx || 0, currentVariants.length - 1));
          if (targetIdx !== currentVariantIdx) applyVariant(targetIdx, false);
        }
      });
    }
    __dmusicRegisterFsLyricsBridge();
    /* DMUSIC_SHARED_FS_BRIDGE_END */

    function applyVariant(idx, shouldPersist) {
      if (!Array.isArray(currentVariants) || currentVariants.length === 0)
        return;
      currentVariantIdx =
        ((idx % currentVariants.length) + currentVariants.length) %
        currentVariants.length;
      if (shouldPersist) {
        persistVariantChoice(currentTrackKey, currentVariantIdx);
        /* DMUSIC_SHARED_APPLY_START */
        if (window.__dmusicSharedLyrics && typeof window.__dmusicSharedLyrics.setVariant === "function") {
          window.__dmusicSharedLyrics.setVariant(currentVariantIdx, "fullscreen", currentTrackKey);
        }
        /* DMUSIC_SHARED_APPLY_END */
      }
      const chosen = currentVariants[currentVariantIdx];
      renderLyricLines(chosen.lines, chosen.synced);
      updateVariantButtonUi();
      syncLyricsHighlight(true);
    }

    function buildStageDom(stage) {
      while (stage.firstChild) stage.removeChild(stage.firstChild);

      const bgBlur = document.createElement("div");
      bgBlur.id = "ytm-lrc-stage-bg";
      stage.appendChild(bgBlur);

      const closeBtn = document.createElement("button");
      closeBtn.id = "ytm-lrc-stage-close";
      closeBtn.type = "button";
      closeBtn.title = "Exit Fullscreen Lyrics (Esc)";
      closeBtn.appendChild(
        createSvgIcon("0 0 24 24", 14, "M18 6L6 18M6 6l12 12", "stroke"),
      );

      const onCloseTrigger = (e) => {
        if (e.type === "pointerdown" && e.button !== 0) return;
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        closeLyricsStage();
      };
      closeBtn.addEventListener("pointerdown", onCloseTrigger, true);
      closeBtn.addEventListener("click", onCloseTrigger, true);
      stage.appendChild(closeBtn);

      const grid = document.createElement("div");
      grid.id = "ytm-lrc-stage-grid";

      const leftCol = document.createElement("div");
      leftCol.id = "ytm-lrc-stage-left";

      const volCol = document.createElement("div");
      volCol.id = "ytm-lrc-vol-col";

      const volPct = document.createElement("div");
      volPct.id = "ytm-lrc-vol-pct";
      volPct.textContent = "100%";
      volCol.appendChild(volPct);

      const volHit = document.createElement("div");
      volHit.id = "ytm-lrc-vol-hit";
      volHit.title = "Volume (Drag or Scroll)";

      const volTrack = document.createElement("div");
      volTrack.id = "ytm-lrc-vol-track";

      const volFill = document.createElement("div");
      volFill.id = "ytm-lrc-vol-fill";

      volTrack.appendChild(volFill);
      volHit.appendChild(volTrack);

      const updateVolFromPointer = (clientY) => {
        const rect = volTrack.getBoundingClientRect();
        if (rect.height <= 0) return;
        const ratio = 1 - (clientY - rect.top) / rect.height;
        applyPlayerVolume(ratio);
      };

      volHit.addEventListener("pointerdown", (e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        isDraggingVolume = true;
        volCol.classList.add("is-dragging");
        try {
          volHit.setPointerCapture(e.pointerId);
        } catch (_) {}
        updateVolFromPointer(e.clientY);
      });
      volHit.addEventListener("pointermove", (e) => {
        if (!isDraggingVolume) return;
        updateVolFromPointer(e.clientY);
      });
      const stopVolDrag = (e) => {
        safeReleasePointerCapture(volHit, e && e.pointerId);
        if (!isDraggingVolume) return;
        isDraggingVolume = false;
        volCol.classList.remove("is-dragging");
        triggerVolumeActivity();
      };
      volHit.addEventListener("pointerup", stopVolDrag);
      volHit.addEventListener("pointercancel", stopVolDrag);

      volCol.addEventListener(
        "wheel",
        (e) => {
          e.preventDefault();
          const step = e.deltaY < 0 ? 0.05 : -0.05;
          applyPlayerVolume(getEffectiveVolume() + step);
        },
        { passive: false },
      );

      volCol.appendChild(volHit);

      const volBtn = document.createElement("button");
      volBtn.id = "ytm-lrc-vol-btn";
      volBtn.type = "button";
      volBtn.title = "Mute / Unmute";
      volBtn.appendChild(
        createSvgIcon(
          "0 0 24 24",
          15,
          "M11 5L6 9H2v6h4l5 4V5zM15.54 8.46a5 5 0 0 1 0 7.07M19.07 4.93a10 10 0 0 1 0 14.14",
          "stroke",
        ),
      );
      volBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const cur = getEffectiveVolume();
        if (cur > 0.01) {
          lastNonZeroVolume = cur;
          applyPlayerVolume(0);
        } else {
          applyPlayerVolume(
            lastNonZeroVolume > 0.05 ? lastNonZeroVolume : 0.75,
          );
        }
      });
      volCol.appendChild(volBtn);

      leftCol.appendChild(volCol);

      const artBox = document.createElement("div");
      artBox.id = "ytm-lrc-stage-art-box";
      Object.assign(artBox.style, {
        background: "rgba(255, 255, 255, 0.05)",
        border: "1px solid rgba(255, 255, 255, 0.08)",
      });
      const artImg = document.createElement("img");
      artImg.id = "ytm-lrc-stage-art";
      artImg.alt = "Album Cover";
      artImg.style.setProperty("display", "none", "important");
      artBox.appendChild(artImg);
      leftCol.appendChild(artBox);

      const metaCol = document.createElement("div");
      metaCol.id = "ytm-lrc-stage-meta-col";

      const titleEl = document.createElement("div");
      titleEl.id = "ytm-lrc-stage-title";
      titleEl.textContent = "No song playing";
      metaCol.appendChild(titleEl);

      const artistEl = document.createElement("div");
      artistEl.id = "ytm-lrc-stage-artist";
      artistEl.textContent = "D-Music Desktop Player";
      metaCol.appendChild(artistEl);

      const seekHit = document.createElement("div");
      seekHit.id = "ytm-lrc-seek-hit";

      const seekTrack = document.createElement("div");
      seekTrack.id = "ytm-lrc-seek-track";

      const seekFill = document.createElement("div");
      seekFill.id = "ytm-lrc-seek-fill";

      const seekThumb = document.createElement("div");
      seekThumb.id = "ytm-lrc-seek-thumb";

      const seekTip = document.createElement("div");
      seekTip.id = "ytm-lrc-seek-tip";
      seekTip.textContent = "0:00";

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
        seekTip.style.setProperty(
          "left",
          (ratio * 100).toFixed(2) + "%",
          "important",
        );
        seekTip.textContent = formatDuration(ratio * dur);
        return { video, dur, ratio };
      };

      seekHit.addEventListener("pointerdown", (e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        isSeekingSlider = true;
        seekHit.classList.add("is-seeking");
        try {
          seekHit.setPointerCapture(e.pointerId);
        } catch (_) {}
        const { video, dur, ratio } = previewSeekAt(e.clientX);
        if (video && dur > 0) {
          const nextTime = ratio * dur;
          video.currentTime = nextTime;
          syncSeekBarUi(nextTime, dur);
          const curTimeEl = document.getElementById("ytm-lrc-stage-cur");
          if (curTimeEl) curTimeEl.textContent = formatDuration(nextTime);
          syncLyricsHighlight(true);
        }
      });

      seekHit.addEventListener("pointermove", (e) => {
        const { video, dur, ratio } = previewSeekAt(e.clientX);
        if (isSeekingSlider && video && dur > 0) {
          const nextTime = ratio * dur;
          video.currentTime = nextTime;
          syncSeekBarUi(nextTime, dur);
          const curTimeEl = document.getElementById("ytm-lrc-stage-cur");
          if (curTimeEl) curTimeEl.textContent = formatDuration(nextTime);
          syncLyricsHighlight(true);
        }
      });

      const stopSeeking = (e) => {
        safeReleasePointerCapture(seekHit, e && e.pointerId);
        if (!isSeekingSlider) return;
        isSeekingSlider = false;
        seekHit.classList.remove("is-seeking");
      };
      seekHit.addEventListener("pointerup", stopSeeking);
      seekHit.addEventListener("pointercancel", stopSeeking);

      metaCol.appendChild(seekHit);

      const timeRow = document.createElement("div");
      timeRow.id = "ytm-lrc-stage-times";
      const curTimeEl = document.createElement("span");
      curTimeEl.id = "ytm-lrc-stage-cur";
      curTimeEl.textContent = "0:00";
      const totTimeEl = document.createElement("span");
      totTimeEl.id = "ytm-lrc-stage-tot";
      totTimeEl.textContent = "0:00";
      timeRow.appendChild(curTimeEl);
      timeRow.appendChild(totTimeEl);
      metaCol.appendChild(timeRow);

      const controlsRow = document.createElement("div");
      controlsRow.id = "ytm-lrc-stage-ctrls";

      const prevBtn = document.createElement("button");
      prevBtn.type = "button";
      prevBtn.className = "ytm-lrc-stage-nav";
      prevBtn.title = "Previous";
      prevBtn.appendChild(
        createSvgIcon("0 0 24 24", 22, "M6 6h2v12H6zm3.5 6l8.5 6V6z", "fill"),
      );
      prevBtn.addEventListener("click", () => {
        const btn = document.querySelector(
          "ytmusic-player-bar .previous-button",
        );
        if (btn) btn.click();
      });

      const playBtn = document.createElement("button");
      playBtn.id = "ytm-lrc-stage-play";
      playBtn.type = "button";
      playBtn.title = "Play / Pause";
      playBtn.appendChild(
        createSvgIcon("0 0 24 24", 24, "M6 5h4v14H6zm8 0h4v14h-4z", "fill"),
      );
      playBtn.addEventListener("click", () => {
        const btn = document.querySelector(
          "ytmusic-player-bar #play-pause-button, ytmusic-player-bar .play-pause-button",
        );
        if (btn) btn.click();
      });

      const nextBtn = document.createElement("button");
      nextBtn.type = "button";
      nextBtn.className = "ytm-lrc-stage-nav";
      nextBtn.title = "Next";
      nextBtn.appendChild(
        createSvgIcon(
          "0 0 24 24",
          22,
          "M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z",
          "fill",
        ),
      );
      nextBtn.addEventListener("click", () => {
        const btn = document.querySelector("ytmusic-player-bar .next-button");
        if (btn) btn.click();
      });

      controlsRow.appendChild(prevBtn);
      controlsRow.appendChild(playBtn);
      controlsRow.appendChild(nextBtn);
      metaCol.appendChild(controlsRow);

      const variantSlot = document.createElement("div");
      variantSlot.id = "ytm-lrc-variant-slot";

      const variantBtn = document.createElement("button");
      variantBtn.id = "ytm-lrc-variant-btn";
      variantBtn.type = "button";
      variantBtn.style.setProperty("visibility", "hidden", "important");
      variantBtn.style.setProperty("pointer-events", "none", "important");
      variantBtn.appendChild(
        createSvgIcon(
          "0 0 24 24",
          13,
          "M3 12a9 9 0 0 1 15-6.7L21 8M21 3v5h-5M21 12a9 9 0 0 1-15 6.7L3 16M3 21v-5h5",
          "stroke",
        ),
      );
      variantBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        applyVariant(currentVariantIdx + 1, true);
      });
      variantSlot.appendChild(variantBtn);
      metaCol.appendChild(variantSlot);

      leftCol.appendChild(metaCol);

      const rightCol = document.createElement("div");
      rightCol.id = "ytm-lrc-stage-right";

      const scrollBox = document.createElement("div");
      scrollBox.id = "ytm-lrc-stage-scroll";
      scrollBox.addEventListener(
        "wheel",
        () => {
          userManualScrollUntil = Date.now() + 3200;
        },
        { passive: true },
      );
      rightCol.appendChild(scrollBox);

      grid.appendChild(leftCol);
      grid.appendChild(rightCol);
      stage.appendChild(grid);
      stage.dataset.stageReady = "1";
    }

    function ensureLyricsStage() {
      ensureStageCss();
      const host = document.body || document.documentElement;
      if (!host) return null;

      let stage = document.getElementById("ytm-lrc-stage");
      if (!stage) {
        stage = document.createElement("div");
        stage.id = "ytm-lrc-stage";
        stage.style.setProperty(
          "display",
          isStageOpen ? "flex" : "none",
          "important",
        );
        host.appendChild(stage);
      } else if (
        stage.parentElement !== host ||
        (isStageOpen && host.lastElementChild !== stage)
      ) {
        host.appendChild(stage);
      }

      if (
        stage.dataset.stageReady !== "1" ||
        !document.getElementById("ytm-lrc-stage-grid")
      ) {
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
      document.documentElement.classList.add("ytm-stage-active");
      const stageHost = document.body || document.documentElement;
      if (stageHost && stageHost.lastElementChild !== stage) {
        stageHost.appendChild(stage);
      }
      stage.style.setProperty("display", "flex", "important");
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
      const stage = document.getElementById("ytm-lrc-stage");
      if (stage) {
        stage.style.setProperty("display", "none", "important");
      }
      document.documentElement.classList.remove("ytm-stage-active");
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
      const scrollBox = document.getElementById("ytm-lrc-stage-scroll");
      if (!scrollBox) return;
      while (scrollBox.firstChild) scrollBox.removeChild(scrollBox.firstChild);

      if (currentLines.length === 0) {
        setStageMessage(scrollBox, "Lyrics not found for this track.");
        return;
      }

      const frag = document.createDocumentFragment();
      currentLines.forEach((item, idx) => {
        const lineEl = document.createElement("div");
        lineEl.className = currentIsSynced
          ? "ytm-lrc-stage-line"
          : "ytm-lrc-stage-line is-static";
        lineEl.dataset.lineIdx = String(idx);
        lineEl.textContent = item.text;

        if (currentIsSynced && typeof item.time === "number") {
          lineEl.title = "Jump to " + formatDuration(item.time);
          lineEl.addEventListener("click", () => {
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

      const stage = document.getElementById("ytm-lrc-stage");
      if (stage) {
        if (stage.style.display !== "flex") {
          stage.style.setProperty("display", "flex", "important");
        }
        const stageHost = document.body || document.documentElement;
        if (stageHost && stageHost.lastElementChild !== stage) {
          stageHost.appendChild(stage);
        }
      }

      syncStageZoom();

      const info = getCurrentSongInfo();
      const titleEl = document.getElementById("ytm-lrc-stage-title");
      const artistEl = document.getElementById("ytm-lrc-stage-artist");
      if (titleEl && info.title && titleEl.textContent !== info.title)
        titleEl.textContent = info.title;
      if (artistEl && info.artist && artistEl.textContent !== info.artist)
        artistEl.textContent = info.artist;

      const coverUrl = getCoverUrl();
      const hasRealCover = Boolean(
        coverUrl && !coverUrl.startsWith("data:image/gif"),
      );
      const coverImg = document.getElementById("ytm-lrc-stage-art");
      const bgBlur = document.getElementById("ytm-lrc-stage-bg");
      if (hasRealCover) {
        if (coverImg) {
          coverImg.style.setProperty("display", "block", "important");
          if (coverImg.dataset.src !== coverUrl) {
            coverImg.dataset.src = coverUrl;
            coverImg.src = coverUrl;
          }
        }
        if (bgBlur && bgBlur.dataset.src !== coverUrl) {
          bgBlur.dataset.src = coverUrl;
          bgBlur.style.backgroundImage =
            'url("' + coverUrl.replace(/"/g, "%22") + '")';
        }
      } else {
        if (titleEl && !info.title) titleEl.textContent = "No song playing";
        if (artistEl && !info.artist)
          artistEl.textContent = "D-Music Desktop Player";
        if (coverImg) {
          coverImg.dataset.src = "";
          coverImg.removeAttribute("src");
          coverImg.style.setProperty("display", "none", "important");
        }
        if (bgBlur) {
          bgBlur.dataset.src = "";
          bgBlur.style.backgroundImage = "none";
        }
        const scrollBoxIdle = document.getElementById("ytm-lrc-stage-scroll");
        if (
          scrollBoxIdle &&
          !info.title &&
          scrollBoxIdle.children.length === 0
        ) {
          setStageMessage(scrollBoxIdle, "Play a song to view synced lyrics.");
        }
      }

      if (!isDraggingVolume) {
        syncVolumeUi();
      }

      const { video, cur, dur } = getPlaybackTimes();
      const curTimeEl = document.getElementById("ytm-lrc-stage-cur");
      const totTimeEl = document.getElementById("ytm-lrc-stage-tot");
      const playBtn = document.getElementById("ytm-lrc-stage-play");

      if (!isSeekingSlider) {
        const curText = formatDuration(cur);
        if (curTimeEl && curTimeEl.textContent !== curText)
          curTimeEl.textContent = curText;
        syncSeekBarUi(cur, dur);
      }
      const totText = formatDuration(dur);
      if (totTimeEl && totTimeEl.textContent !== totText)
        totTimeEl.textContent = totText;

      if (video && playBtn) {
        const wantPausedIcon = !video.paused && !video.ended;
        const stateKey = wantPausedIcon ? "pause" : "play";
        if (playBtn.dataset.iconState !== stateKey) {
          playBtn.dataset.iconState = stateKey;
          while (playBtn.firstChild) playBtn.removeChild(playBtn.firstChild);
          playBtn.appendChild(
            createSvgIcon(
              "0 0 24 24",
              24,
              wantPausedIcon ? "M6 5h4v14H6zm8 0h4v14h-4z" : "M8 5v14l11-7z",
              "fill",
            ),
          );
        }
      }
    }

    function syncLyricsHighlight(forceScroll) {
      if (!isStageOpen) return;

      syncLeftCardMetadataAndPlayback();

      if (!currentIsSynced || currentLines.length === 0) return;

      const scrollBox = document.getElementById("ytm-lrc-stage-scroll");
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

      const lineNodes = scrollBox.querySelectorAll(".ytm-lrc-stage-line");
      let activeNode = null;

      for (let i = 0; i < lineNodes.length; i++) {
        const node = lineNodes[i];
        node.classList.toggle("is-active", i === activeLineIndex);
        node.classList.toggle(
          "is-past",
          activeLineIndex >= 0 && i < activeLineIndex,
        );
        if (i === activeLineIndex) activeNode = node;
      }

      if (activeNode && (forceScroll || Date.now() > userManualScrollUntil)) {
        const targetTop =
          activeNode.offsetTop -
          scrollBox.clientHeight * 0.42 +
          activeNode.clientHeight * 0.5;
        scrollBox.scrollTo({
          top: Math.max(0, targetTop),
          behavior: "smooth",
        });
      }
    }

    function bindVideoEvents() {
      const video = getPrimaryPlayerVideo();
      if (!video || video === boundVideoEl) return;
      boundVideoEl = video;
      ["timeupdate", "seeking", "seeked", "playing"].forEach((evt) => {
        video.addEventListener(evt, () =>
          syncLyricsHighlight(evt !== "timeupdate"),
        );
      });
      video.addEventListener("volumechange", () => {
        if (!isDraggingVolume) {
          syncVolumeUi();
          triggerVolumeActivity();
        }
      });
    }

    function bindNavbarLyricsButton() {
      const cluster = document.getElementById("ytm-custom-nav-cluster");
      if (!cluster) return;
      cluster.style.setProperty("-webkit-app-region", "no-drag", "important");
      cluster.style.setProperty("pointer-events", "auto", "important");

      const btn =
        document.getElementById("ytm-fullscreen-lyrics-btn") ||
        cluster.firstElementChild;
      if (btn && btn.dataset.stageBound !== "1") {
        btn.dataset.stageBound = "1";
        btn.style.setProperty("-webkit-app-region", "no-drag", "important");
        btn.style.setProperty("pointer-events", "auto", "important");
        btn.style.setProperty("cursor", "pointer", "important");
        btn.addEventListener(
          "click",
          (e) => {
            e.preventDefault();
            e.stopImmediatePropagation();
            toggleLyricsStage();
          },
          true,
        );
      }
    }

    window.addEventListener(
      "keydown",
      function (e) {
        if (e.key === "Escape" && isStageOpen) {
          e.preventDefault();
          e.stopPropagation();
          closeLyricsStage();
        } else if (e.altKey && (e.key === "l" || e.key === "L")) {
          e.preventDefault();
          toggleLyricsStage();
        } else if (isStageOpen) {
          if (e.key === "ArrowUp" && !e.altKey && !e.ctrlKey && !e.metaKey) {
            e.preventDefault();
            applyPlayerVolume(getEffectiveVolume() + 0.05);
          } else if (
            e.key === "ArrowDown" &&
            !e.altKey &&
            !e.ctrlKey &&
            !e.metaKey
          ) {
            e.preventDefault();
            applyPlayerVolume(getEffectiveVolume() - 0.05);
          } else if (
            e.key === "AudioVolumeUp" ||
            e.key === "AudioVolumeDown" ||
            e.key === "AudioVolumeMute"
          ) {
            triggerVolumeActivity();
          }
        }
      },
      true,
    );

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

        const scrollBox = document.getElementById("ytm-lrc-stage-scroll");
        setStageMessage(scrollBox, "Loading synced lyrics...");

        try {
          const variants = await fetchSyncedLyricsForTrack(info);
          if (myTicket !== fetchTicket) return;
          currentTrackKey = info.key;
          currentVariants = variants;

          if (variants.length > 0) {
            /* DMUSIC_SHARED_PREF_START */
            const __dmSharedPref =
              window.__dmusicSharedLyrics && typeof window.__dmusicSharedLyrics.getPreferredIdx === "function"
                ? window.__dmusicSharedLyrics.getPreferredIdx(info, variants.length)
                : -1;
            const preferred =
              __dmSharedPref >= 0
                ? __dmSharedPref
                : typeof savedVariantPrefs[info.key] === "number" &&
                  savedVariantPrefs[info.key] < variants.length
                ? savedVariantPrefs[info.key]
                : 0;
            /* DMUSIC_SHARED_PREF_END */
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
            inFlightTrackKey = "";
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
    console.error("[YTM Lyrics Bridge]", err);
  }
})();
/* === YTM_PRECISION_LYRICS_END === */

/* === YTM_PLAYED_HISTORY_START === */
(function () {
  if (window.__ytmPlayedHistoryInstalled) return;
  window.__ytmPlayedHistoryInstalled = true;

  const HISTORY_STORAGE_KEY = "ytm_played_history_v1";
  const MAX_HISTORY_ITEMS = 250;
  let historyItems = [];
  let historyLoaded = false;
  let lastRecordedKey = "";
  let pendingTrackKey = "";
  let pendingTrackStartAt = 0;
  let searchQuery = "";
  let confirmClearPending = false;

  function isPlayedHistoryPluginEnabled() {
    if (typeof window.__ytmIsPluginEnabled === "function") {
      return window.__ytmIsPluginEnabled("Played-History.js");
    }
    return true;
  }

  function syncPlayedHistoryPluginVisibility() {
    const enabled = isPlayedHistoryPluginEnabled();
    const btn = document.getElementById("ytm-history-btn");
    if (btn) {
      btn.style.display = enabled ? "inline-flex" : "none";
    }
    if (!enabled && typeof window.__ytmClosePlayedHistory === "function") {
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
    if (window.ytmStudio && typeof window.ytmStudio.getHistory === "function") {
      try {
        const diskList = await window.ytmStudio.getHistory();
        if (Array.isArray(diskList) && diskList.length > 0) {
          historyItems = diskList;
          try {
            window.localStorage.setItem(
              HISTORY_STORAGE_KEY,
              JSON.stringify(historyItems),
            );
          } catch (_) {}
        } else if (
          historyItems.length > 0 &&
          typeof window.ytmStudio.saveHistory === "function"
        ) {
          await window.ytmStudio.saveHistory(historyItems);
        }
      } catch (_) {}
    }
    historyLoaded = true;
    renderHistoryList();
  }

  async function persistHistory() {
    try {
      window.localStorage.setItem(
        HISTORY_STORAGE_KEY,
        JSON.stringify(historyItems),
      );
    } catch (_) {}
    if (
      window.ytmStudio &&
      typeof window.ytmStudio.saveHistory === "function"
    ) {
      await window.ytmStudio.saveHistory(historyItems);
    }
  }

  function extractCurrentVideoId() {
    try {
      const mp = document.getElementById("movie_player");
      if (mp && typeof mp.getVideoData === "function") {
        const vd = mp.getVideoData();
        if (vd && vd.video_id) return String(vd.video_id);
      }
    } catch (_) {}

    try {
      const u = new URL(window.location.href);
      const v = u.searchParams.get("v");
      if (v) return v;
    } catch (_) {}

    const linkSelectors = [
      'ytmusic-player-bar a.ytp-title-link[href*="watch?v="]',
      'ytmusic-player-bar .title a[href*="watch?v="]',
      'ytmusic-player-page a[href*="watch?v="]',
    ];
    for (const sel of linkSelectors) {
      const a = document.querySelector(sel);
      if (a && a.href) {
        try {
          const v = new URL(a.href).searchParams.get("v");
          if (v) return v;
        } catch (_) {}
      }
    }

    const barImg = document.querySelector("ytmusic-player-bar img");
    const src = barImg ? barImg.currentSrc || barImg.src || "" : "";
    const m = src.match(/\/vi\/([a-zA-Z0-9_-]{11})\//);
    return m ? m[1] : "";
  }

  function getNowPlayingSnapshot() {
    let title = "";
    let artist = "";
    let thumbnail = "";

    if (navigator.mediaSession && navigator.mediaSession.metadata) {
      const md = navigator.mediaSession.metadata;
      title = (md.title || "").trim();
      artist = (md.artist || "").trim();
      if (Array.isArray(md.artwork) && md.artwork.length > 0) {
        for (let i = md.artwork.length - 1; i >= 0; i--) {
          if (
            md.artwork[i] &&
            md.artwork[i].src &&
            !md.artwork[i].src.startsWith("data:image/gif")
          ) {
            thumbnail = md.artwork[i].src;
            break;
          }
        }
      }
    }

    if (!title) {
      const titleEl = document.querySelector("ytmusic-player-bar .title");
      if (titleEl) title = (titleEl.textContent || "").trim();
    }
    if (!artist) {
      const bylineEl = document.querySelector("ytmusic-player-bar .byline");
      if (bylineEl) {
        const rawByline = (bylineEl.textContent || "").trim();
        artist = rawByline.split("•")[0].trim();
      }
    }
    if (!thumbnail) {
      const imgEl = document.querySelector(
        "ytmusic-player-bar .thumbnail-image-wrapper img, ytmusic-player-bar img.image, ytmusic-player-bar img",
      );
      if (imgEl) {
        const s = imgEl.currentSrc || imgEl.src || "";
        if (s && !s.startsWith("data:image/gif")) thumbnail = s;
      }
    }

    const videoId = extractCurrentVideoId();
    return { videoId, title, artist, thumbnail };
  }

  function formatPlayedTime(ts) {
    if (!ts) return "";
    const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
    if (diffSec < 60) return "Just now";
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return diffMin + "m ago";
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return diffHr + "h ago";

    const d = new Date(ts);
    const pad = (n) => String(n).padStart(2, "0");
    return (
      pad(d.getDate()) +
      "/" +
      pad(d.getMonth() + 1) +
      " " +
      pad(d.getHours()) +
      ":" +
      pad(d.getMinutes())
    );
  }

  function recordTrackPlay(snap) {
    if (!snap || !snap.title) return;
    const identity = snap.videoId
      ? "vid:" + snap.videoId
      : "meta:" +
        snap.title.toLowerCase() +
        "||" +
        (snap.artist || "").toLowerCase();

    if (lastRecordedKey === identity) return;
    lastRecordedKey = identity;

    const existingIdx = historyItems.findIndex((item) => {
      if (snap.videoId && item.videoId) return item.videoId === snap.videoId;
      return (
        (item.title || "").toLowerCase() === snap.title.toLowerCase() &&
        (item.artist || "").toLowerCase() === (snap.artist || "").toLowerCase()
      );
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
      videoId: snap.videoId || "",
      title: snap.title,
      artist: snap.artist || "Unknown Artist",
      thumbnail: snap.thumbnail || "",
      playedAt: Date.now(),
      playCount: playCount,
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
      const targetUrl =
        "https://music.youtube.com/watch?v=" + encodeURIComponent(item.videoId);
      try {
        document.dispatchEvent(
          new CustomEvent("yt-navigate", {
            bubbles: true,
            detail: {
              endpoint: {
                watchEndpoint: {
                  videoId: item.videoId,
                },
              },
            },
          }),
        );
      } catch (_) {}

      setTimeout(() => {
        const curVid = extractCurrentVideoId();
        if (curVid !== item.videoId) {
          window.location.href = targetUrl;
        }
      }, 420);
      return;
    }

    const q = encodeURIComponent(
      (item.title + " " + (item.artist || "")).trim(),
    );
    window.location.href = "https://music.youtube.com/search?q=" + q;
  }

  function ensureHistoryDrawer() {
    let drawer = document.getElementById("ytm-history-drawer");
    if (drawer) return drawer;

    if (!document.getElementById("ytm-history-drawer-css")) {
      const st = document.createElement("style");
      st.id = "ytm-history-drawer-css";
      st.appendChild(
        document.createTextNode(
          [
            "#ytm-history-drawer::-webkit-scrollbar,",
            "#ytm-history-list::-webkit-scrollbar { width: 5px; }",
            "#ytm-history-drawer::-webkit-scrollbar-track,",
            "#ytm-history-list::-webkit-scrollbar-track { background: transparent; }",
            "#ytm-history-drawer::-webkit-scrollbar-thumb,",
            "#ytm-history-list::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.16); border-radius: 99px; }",
            ".ytm-hist-row {",
            "    display: flex;",
            "    align-items: center;",
            "    gap: 10px;",
            "    padding: 8px 10px;",
            "    border-radius: 10px;",
            "    background: rgba(255, 255, 255, 0.03);",
            "    border: 1px solid rgba(255, 255, 255, 0.05);",
            "    cursor: pointer;",
            "    transition: background 0.16s ease, border-color 0.16s ease, transform 0.12s ease;",
            "}",
            ".ytm-hist-row:hover {",
            "    background: rgba(255, 255, 255, 0.08);",
            "    border-color: rgba(255, 42, 109, 0.35);",
            "}",
            ".ytm-hist-row:active {",
            "    transform: scale(0.99);",
            "}",
          ].join("\n"),
        ),
      );
      (document.head || document.documentElement).appendChild(st);
    }

    drawer = document.createElement("div");
    drawer.id = "ytm-history-drawer";
    Object.assign(drawer.style, {
      position: "fixed",
      top: "56px",
      right: "-380px",
      width: "356px",
      height: "calc(100vh - 136px)",
      background: "rgba(18, 19, 24, 0.96)",
      backdropFilter: "blur(18px)",
      borderLeft: "1px solid rgba(255, 255, 255, 0.1)",
      borderTop: "1px solid rgba(255, 255, 255, 0.08)",
      borderBottom: "1px solid rgba(255, 255, 255, 0.08)",
      borderTopLeftRadius: "14px",
      borderBottomLeftRadius: "14px",
      color: "#f4f4f5",
      zIndex: "99998",
      display: "flex",
      flexDirection: "column",
      fontFamily: '"Segoe UI", sans-serif',
      transition: "right 0.24s cubic-bezier(0.22, 1, 0.36, 1)",
      boxShadow: "-14px 0 40px rgba(0, 0, 0, 0.72)",
      boxSizing: "border-box",
      overflow: "hidden",
    });

    // Header
    const header = document.createElement("div");
    Object.assign(header.style, {
      padding: "14px 16px 12px 16px",
      borderBottom: "1px solid rgba(255, 255, 255, 0.08)",
      display: "flex",
      flexDirection: "column",
      gap: "10px",
      flexShrink: "0",
    });

    const topBar = document.createElement("div");
    Object.assign(topBar.style, {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: "8px",
    });

    const titleWrap = document.createElement("div");
    Object.assign(titleWrap.style, {
      display: "flex",
      alignItems: "center",
      gap: "8px",
    });

    const heading = document.createElement("span");
    heading.textContent = "Played History";
    Object.assign(heading.style, {
      fontSize: "15px",
      fontWeight: "700",
      color: "#ffffff",
    });

    const countBadge = document.createElement("span");
    countBadge.id = "ytm-history-count-badge";
    countBadge.textContent = "0";
    Object.assign(countBadge.style, {
      fontSize: "11px",
      fontWeight: "700",
      padding: "2px 7px",
      borderRadius: "99px",
      background: "rgba(255, 42, 109, 0.16)",
      color: "#ff2a6d",
      border: "1px solid rgba(255, 42, 109, 0.32)",
    });

    titleWrap.appendChild(heading);
    titleWrap.appendChild(countBadge);

    const actionsWrap = document.createElement("div");
    Object.assign(actionsWrap.style, {
      display: "flex",
      alignItems: "center",
      gap: "6px",
    });

    const clearBtn = document.createElement("button");
    clearBtn.id = "ytm-history-clear-btn";
    clearBtn.type = "button";
    clearBtn.textContent = "Clear";
    Object.assign(clearBtn.style, {
      padding: "4px 9px",
      borderRadius: "7px",
      border: "1px solid rgba(255, 255, 255, 0.12)",
      background: "rgba(255, 255, 255, 0.05)",
      color: "#a1a1aa",
      fontSize: "11.5px",
      fontWeight: "600",
      cursor: "pointer",
    });
    clearBtn.onclick = () => {
      if (!historyItems.length) return;
      if (!confirmClearPending) {
        confirmClearPending = true;
        clearBtn.textContent = "Confirm?";
        clearBtn.style.background = "rgba(255, 42, 109, 0.22)";
        clearBtn.style.borderColor = "rgba(255, 42, 109, 0.45)";
        clearBtn.style.color = "#ff2a6d";
        setTimeout(() => {
          confirmClearPending = false;
          clearBtn.textContent = "Clear";
          clearBtn.style.background = "rgba(255, 255, 255, 0.05)";
          clearBtn.style.borderColor = "rgba(255, 255, 255, 0.12)";
          clearBtn.style.color = "#a1a1aa";
        }, 3000);
        return;
      }
      confirmClearPending = false;
      clearBtn.textContent = "Clear";
      clearBtn.style.background = "rgba(255, 255, 255, 0.05)";
      clearBtn.style.borderColor = "rgba(255, 255, 255, 0.12)";
      clearBtn.style.color = "#a1a1aa";
      historyItems = [];
      lastRecordedKey = "";
      persistHistory();
      renderHistoryList();
    };

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.textContent = "✕";
    Object.assign(closeBtn.style, {
      width: "26px",
      height: "26px",
      borderRadius: "50%",
      border: "none",
      background: "rgba(255, 255, 255, 0.07)",
      color: "#d4d4d8",
      fontSize: "12px",
      cursor: "pointer",
      display: "grid",
      placeItems: "center",
    });
    closeBtn.onclick = () => window.__ytmClosePlayedHistory();

    actionsWrap.appendChild(clearBtn);
    actionsWrap.appendChild(closeBtn);
    topBar.appendChild(titleWrap);
    topBar.appendChild(actionsWrap);

    // Search Input
    const searchInput = document.createElement("input");
    searchInput.id = "ytm-history-search";
    searchInput.type = "text";
    searchInput.placeholder = "Search played songs or artists...";
    Object.assign(searchInput.style, {
      width: "100%",
      padding: "7px 11px",
      borderRadius: "8px",
      border: "1px solid rgba(255, 255, 255, 0.12)",
      background: "rgba(255, 255, 255, 0.06)",
      color: "#f4f4f5",
      fontSize: "12.5px",
      outline: "none",
      boxSizing: "border-box",
    });
    searchInput.oninput = () => {
      searchQuery = (searchInput.value || "").trim().toLowerCase();
      renderHistoryList();
    };

    header.appendChild(topBar);
    header.appendChild(searchInput);

    // Scrollable list container
    const listBox = document.createElement("div");
    listBox.id = "ytm-history-list";
    Object.assign(listBox.style, {
      flex: "1",
      overflowY: "auto",
      padding: "10px 12px",
      display: "flex",
      flexDirection: "column",
      gap: "6px",
    });

    drawer.appendChild(header);
    drawer.appendChild(listBox);
    document.body.appendChild(drawer);
    return drawer;
  }

  function renderHistoryList() {
    const drawer = document.getElementById("ytm-history-drawer");
    if (!drawer) return;

    const badge = document.getElementById("ytm-history-count-badge");
    if (badge) badge.textContent = String(historyItems.length);

    const listBox = document.getElementById("ytm-history-list");
    if (!listBox) return;

    const filtered = searchQuery
      ? historyItems.filter(
          (it) =>
            (it.title || "").toLowerCase().includes(searchQuery) ||
            (it.artist || "").toLowerCase().includes(searchQuery),
        )
      : historyItems;

    while (listBox.firstChild) listBox.removeChild(listBox.firstChild);

    if (!filtered.length) {
      const empty = document.createElement("div");
      Object.assign(empty.style, {
        padding: "36px 16px",
        textAlign: "center",
        color: "#71717a",
        fontSize: "12.5px",
        lineHeight: "1.5",
      });
      empty.textContent = historyItems.length
        ? "No songs match your search."
        : "No played songs yet. Play any track to start recording history.";
      listBox.appendChild(empty);
      return;
    }

    const activeVid = extractCurrentVideoId();
    const activeSnap = getNowPlayingSnapshot();

    filtered.forEach((item) => {
      const isCurrent = Boolean(
        (activeVid && item.videoId && activeVid === item.videoId) ||
        (!activeVid &&
          activeSnap.title &&
          item.title.toLowerCase() === activeSnap.title.toLowerCase() &&
          (item.artist || "").toLowerCase() ===
            (activeSnap.artist || "").toLowerCase()),
      );

      const row = document.createElement("div");
      row.className = "ytm-hist-row";
      if (isCurrent) {
        row.style.borderColor = "rgba(255, 42, 109, 0.45)";
        row.style.background = "rgba(255, 42, 109, 0.08)";
      }

      const thumbWrap = document.createElement("div");
      Object.assign(thumbWrap.style, {
        width: "42px",
        height: "42px",
        borderRadius: "8px",
        background: "#1e2028",
        overflow: "hidden",
        flexShrink: "0",
        display: "grid",
        placeItems: "center",
        position: "relative",
      });

      if (item.thumbnail) {
        const img = document.createElement("img");
        img.src = item.thumbnail;
        img.alt = "";
        Object.assign(img.style, {
          width: "100%",
          height: "100%",
          objectFit: "cover",
          display: "block",
        });
        img.onerror = () => {
          img.style.display = "none";
        };
        thumbWrap.appendChild(img);
      } else {
        const note = document.createElement("span");
        note.textContent = "♪";
        note.style.color = "#71717a";
        note.style.fontSize = "16px";
        thumbWrap.appendChild(note);
      }

      const metaCol = document.createElement("div");
      Object.assign(metaCol.style, {
        flex: "1",
        minWidth: "0",
        display: "flex",
        flexDirection: "column",
        gap: "3px",
      });

      const titleRow = document.createElement("div");
      titleRow.textContent = item.title;
      titleRow.title = item.title;
      Object.assign(titleRow.style, {
        fontSize: "12.5px",
        fontWeight: "600",
        color: isCurrent ? "#ff2a6d" : "#f4f4f5",
        whiteSpace: "nowrap",
        overflow: "hidden",
        textOverflow: "ellipsis",
      });

      const subRow = document.createElement("div");
      Object.assign(subRow.style, {
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "6px",
        fontSize: "11px",
        color: "#a1a1aa",
      });

      const artistSpan = document.createElement("span");
      artistSpan.textContent = item.artist || "Unknown Artist";
      Object.assign(artistSpan.style, {
        whiteSpace: "nowrap",
        overflow: "hidden",
        textOverflow: "ellipsis",
        flex: "1",
        minWidth: "0",
      });

      const timeSpan = document.createElement("span");
      const countTag =
        item.playCount && item.playCount > 1
          ? " · " + item.playCount + "x"
          : "";
      timeSpan.textContent = formatPlayedTime(item.playedAt) + countTag;
      Object.assign(timeSpan.style, {
        flexShrink: "0",
        color: "#71717a",
        fontSize: "10.5px",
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
    const drawer = document.getElementById("ytm-history-drawer");
    if (drawer) drawer.style.right = "-380px";
    const btn = document.getElementById("ytm-history-btn");
    if (btn) {
      btn.style.background = "transparent";
      btn.style.color = "rgba(255, 255, 255, 0.85)";
    }
  };

  window.__ytmTogglePlayedHistory = function () {
    if (!isPlayedHistoryPluginEnabled()) return;
    const drawer = ensureHistoryDrawer();
    const opening = drawer.style.right !== "0px";
    if (opening) {
      const studioDrawer = document.getElementById("ytm-studio-drawer");
      if (studioDrawer) studioDrawer.style.right = "-360px";
      drawer.style.zIndex = "999998";
      drawer.style.right = "0px";
      try {
        renderHistoryList();
      } catch (_) {}
      const btn = document.getElementById("ytm-history-btn");
      if (btn) {
        btn.style.background = "rgba(255, 42, 109, 0.2)";
        btn.style.color = "#ff2a6d";
      }
    } else {
      window.__ytmClosePlayedHistory();
    }
  };

  document.addEventListener("keydown", (e) => {
    if (e.altKey && (e.key === "h" || e.key === "H")) {
      if (!isPlayedHistoryPluginEnabled()) return;
      e.preventDefault();
      window.__ytmTogglePlayedHistory();
    } else if (e.key === "Escape") {
      const hd = document.getElementById("ytm-history-drawer");
      if (hd && hd.style.right === "0px") {
        window.__ytmClosePlayedHistory();
      }
    }
  });

  // Pantau pemutaran lagu aktif (tetap berjalan walau aplikasi diminimize ke tray)
  setInterval(() => {
    syncPlayedHistoryPluginVisibility();
    if (!isPlayedHistoryPluginEnabled()) return;
    if (!historyLoaded) return;
    const video = document.querySelector("video");
    if (!video || video.paused || video.ended) {
      pendingTrackKey = "";
      pendingTrackStartAt = 0;
      return;
    }

    // Jangan catat saat iklan diputar
    if (document.querySelector(".ad-showing")) return;

    const snap = getNowPlayingSnapshot();
    if (!snap.title) return;

    const candidateKey = snap.videoId
      ? "vid:" + snap.videoId
      : "meta:" +
        snap.title.toLowerCase() +
        "||" +
        (snap.artist || "").toLowerCase();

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

  const STORAGE_ENABLED_KEY = "dmusic.plugin.discordRpc.enabled";
  const STORAGE_CLIENT_ID_KEY = "dmusic.plugin.discordRpc.clientId";
  const DEFAULT_CLIENT_ID = "1582225507557048322";

  let rpcEnabled = localStorage.getItem(STORAGE_ENABLED_KEY) !== "0";
  const discordClientId = DEFAULT_CLIENT_ID;
  let lastSentSig = "";
  let lastHeartbeatAt = 0;
  let statusText = rpcEnabled
    ? "Status: Ready (play a song)"
    : "Status: Disabled";
  let statusColor = "#9ca3af";

  function getInvoke() {
    if (
      window.__TAURI_INTERNALS__ &&
      typeof window.__TAURI_INTERNALS__.invoke === "function"
    ) {
      return window.__TAURI_INTERNALS__.invoke.bind(window.__TAURI_INTERNALS__);
    }
    const core =
      window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__);
    return core && typeof core.invoke === "function"
      ? core.invoke.bind(core)
      : null;
  }

  function setStatus(text, color) {
    statusText = text;
    statusColor = color;
    const el = document.getElementById("dmusic-discord-rpc-status");
    if (el) {
      el.textContent = text;
      el.style.color = color;
    }
  }

  function extractNowPlaying() {
    const bar = document.querySelector("ytmusic-player-bar");
    const titleEl = bar && bar.querySelector(".title.ytmusic-player-bar");
    const bylineEl = bar && bar.querySelector(".byline.ytmusic-player-bar");
    const imgEl = bar && bar.querySelector("img.image");
    const video = document.querySelector("video");
    const ms = navigator.mediaSession && navigator.mediaSession.metadata;

    const title = (
      (titleEl && titleEl.textContent) ||
      (ms && ms.title) ||
      ""
    ).trim();
    let artist = (ms && ms.artist ? ms.artist : "").trim();
    let album = (ms && ms.album ? ms.album : "").trim();

    if (!artist && bylineEl) {
      const parts = bylineEl.textContent
        .split("•")
        .map(function (s) {
          return s.trim();
        })
        .filter(Boolean);
      if (parts[0]) artist = parts[0];
      if (parts[1] && !/^\d{4}$/.test(parts[1])) album = parts[1];
    }

    let coverUrl = "";
    if (ms && Array.isArray(ms.artwork) && ms.artwork.length > 0) {
      coverUrl = ms.artwork[ms.artwork.length - 1].src || "";
    }
    if (!coverUrl && imgEl && imgEl.src) {
      coverUrl = imgEl.src;
    }
    if (coverUrl.includes("googleusercontent.com")) {
      coverUrl = coverUrl.replace(/=w\d+-h\d+[^&?]*/i, "=w544-h544-l90-rj");
    }

    const isPlaying = Boolean(
      video &&
      !video.paused &&
      !video.ended &&
      video.readyState >= 2 &&
      title.length > 0,
    );
    let startMs = 0;
    let endMs = 0;
    if (
      isPlaying &&
      video &&
      Number.isFinite(video.duration) &&
      video.duration > 0
    ) {
      const posMs = Math.max(0, Math.floor((video.currentTime || 0) * 1000));
      const durMs = Math.floor(video.duration * 1000);
      startMs = Date.now() - posMs;
      endMs = startMs + durMs;
    }

    return {
      title: title,
      artist: artist,
      album: album,
      coverUrl: coverUrl,
      isPlaying: isPlaying,
      startMs: startMs,
      endMs: endMs,
    };
  }

  function clearDiscordPresence() {
    const invoke = getInvoke();
    if (!invoke || !discordClientId) return;
    lastSentSig = "CLEARED";
    invoke("ytm_discord_rpc_clear", { clientId: discordClientId })
      .then(function () {
        if (rpcEnabled)
          setStatus("Status: Connected (Idle / Paused)", "#9ca3af");
        else setStatus("Status: Disabled", "#9ca3af");
      })
      .catch(function (err) {
        setStatus("Status: " + String(err), "#fbbf24");
      });
  }

  function tickDiscordPresence(force) {
    const invoke = getInvoke();
    if (!invoke) {
      setStatus("Status: Tauri IPC unavailable", "#f87171");
      return;
    }

    if (!rpcEnabled || !discordClientId) {
      if (lastSentSig !== "CLEARED") clearDiscordPresence();
      return;
    }

    const track = extractNowPlaying();
    if (!track.isPlaying || !track.title) {
      if (lastSentSig !== "CLEARED") clearDiscordPresence();
      return;
    }

    const now = Date.now();
    const quantizedStart = Math.floor(track.startMs / 3000);
    const sig =
      discordClientId +
      "|" +
      track.title +
      "|" +
      track.artist +
      "|" +
      quantizedStart;

    if (!force && sig === lastSentSig && now - lastHeartbeatAt < 15000) {
      return;
    }

    lastSentSig = sig;
    lastHeartbeatAt = now;

    invoke("ytm_discord_rpc_update", {
      payload: {
        clientId: discordClientId,
        title: track.title,
        artist: track.artist,
        album: track.album,
        coverUrl: track.coverUrl,
        isPlaying: true,
        startMs: track.startMs,
        endMs: track.endMs,
      },
    })
      .then(function () {
        setStatus("Status: Connected • " + track.title, "#4ade80");
      })
      .catch(function (err) {
        setStatus("Status: " + String(err), "#fbbf24");
      });
  }

  function bindVideoListeners() {
    const video = document.querySelector("video");
    if (!video || video.__dmusicRpcBound) return;
    video.__dmusicRpcBound = true;
    ["play", "pause", "seeked", "loadedmetadata"].forEach(function (evt) {
      video.addEventListener(evt, function () {
        tickDiscordPresence(true);
      });
    });
  }

  window.__dmusicDiscordRpc = {
    isEnabled: function () {
      return rpcEnabled;
    },
    setEnabled: function (val) {
      rpcEnabled = Boolean(val);
      localStorage.setItem(STORAGE_ENABLED_KEY, rpcEnabled ? "1" : "0");
      if (rpcEnabled) tickDiscordPresence(true);
      else clearDiscordPresence();
    },
    getClientId: function () {
      return discordClientId;
    },
    setClientId: function (val) {
      discordClientId = (val || "").trim() || DEFAULT_CLIENT_ID;
      localStorage.setItem(STORAGE_CLIENT_ID_KEY, discordClientId);
      if (rpcEnabled) tickDiscordPresence(true);
    },
    getStatusText: function () {
      return statusText;
    },
    refreshStatus: function () {
      setStatus(statusText, statusColor);
    },
  };

  setInterval(function () {
    bindVideoListeners();
    tickDiscordPresence(false);
  }, 2000);
})();

/* === YTM_LIMUSIC_SIMPMUSIC_UI_START === */
;(function modernUiBoot(APP_ICON_DATA_URI) {
  try {
    if (window.top !== window.self) return;
    if (window.__dmusicModernLayoutInstalled) return;
    window.__dmusicModernLayoutInstalled = true;

    let initialStoredTheme = "dark";
    try {
      if (
        window.localStorage &&
        localStorage.getItem("dmusic-theme") === "light"
      ) {
        initialStoredTheme = "light";
      }
    } catch (_) {}

    if (document.documentElement) {
      document.documentElement.setAttribute(
        "data-dmusic-theme",
        initialStoredTheme,
      );
    }

    const RIGHT_PANEL_W = 368;
    const RIGHT_GAP = 10;
    const TOTAL_RIGHT_RESERVE = RIGHT_PANEL_W + RIGHT_GAP;
    const NO_TRACK_GRACE_MS = 3000;

    function isGoogleAuthPage() {
      const host = (window.location && window.location.hostname) || "";
      return /(^|\.)(accounts|myaccount)\.(google|youtube)\./i.test(host);
    }

    const ICON_PATHS = {
      heart:
        '<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>',
      heartFilled:
        '<path fill="currentColor" stroke="currentColor" d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>',
      lyrics:
        '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
      queue:
        '<line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>',
      cover:
        '<rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>',
      refresh:
        '<polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>',
      fullscreen:
        '<polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/>',
      close:
        '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
      sun: '<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>',
      moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
      dPlay:
        '<path fill="#000000" stroke="none" d="M5 3h6.2a7.5 7.5 0 0 1 0 15H5V3zm3.2 3.2v8.6h3a4.3 4.3 0 0 0 0-8.6h-3z"/><polygon fill="#000000" stroke="none" points="9.8,7.6 15.2,10.5 9.8,13.4"/>',
    };

    const MASK_URI_CACHE = Object.create(null);

    function iconMaskDataUri(name) {
      if (MASK_URI_CACHE[name]) return MASK_URI_CACHE[name];
      const inner = ICON_PATHS[name] || ICON_PATHS.lyrics;
      const svg =
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000000" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">' +
        inner +
        "</svg>";
      const uri =
        'url("data:image/svg+xml;utf8,' + encodeURIComponent(svg) + '")';
      MASK_URI_CACHE[name] = uri;
      return uri;
    }

    function iconImg(name, size = 14, customColor = null) {
      const span = document.createElement("span");
      span.dataset.iconName = name;
      span.style.width = size + "px";
      span.style.height = size + "px";
      span.style.minWidth = size + "px";
      span.style.minHeight = size + "px";
      span.style.display = "inline-block";
      span.style.flexShrink = "0";
      span.style.pointerEvents = "none";
      span.style.backgroundColor = customColor || "currentColor";
      const maskVal = iconMaskDataUri(name);
      span.style.webkitMaskImage = maskVal;
      span.style.maskImage = maskVal;
      span.style.webkitMaskSize = "contain";
      span.style.maskSize = "contain";
      span.style.webkitMaskRepeat = "no-repeat";
      span.style.maskRepeat = "no-repeat";
      span.style.webkitMaskPosition = "center";
      span.style.maskPosition = "center";
      return span;
    }

    function setIconGlyph(elNode, name, customColor = null) {
      if (!elNode) return;
      const nextColor = customColor || "currentColor";
      if (elNode.dataset.iconName !== name) {
        elNode.dataset.iconName = name;
        const maskVal = iconMaskDataUri(name);
        elNode.style.webkitMaskImage = maskVal;
        elNode.style.maskImage = maskVal;
      }
      if (elNode.style.backgroundColor !== nextColor) {
        elNode.style.backgroundColor = nextColor;
      }
    }

    /* DMUSIC_SHARED_PANEL_PREFS_START */
    const VARIANT_PREFS_STORAGE_KEY = "dmusic-lyric-variant-prefs-v1";
    function loadSavedVariantPrefs() {
      try {
        const raw = localStorage.getItem(VARIANT_PREFS_STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : {};
        return parsed && typeof parsed === "object" ? parsed : {};
      } catch (_) { return {}; }
    }
    function persistVariantPref(key, idx) {
      if (!key) return;
      state.savedVariantPrefs[key] = idx;
      try {
        const keys = Object.keys(state.savedVariantPrefs);
        if (keys.length > 200) {
          for (let i = 0; i < keys.length - 200; i++) delete state.savedVariantPrefs[keys[i]];
        }
        localStorage.setItem(VARIANT_PREFS_STORAGE_KEY, JSON.stringify(state.savedVariantPrefs));
      } catch (_) {}
    }
    /* DMUSIC_SHARED_PANEL_PREFS_END */

    const state = {
      theme: initialStoredTheme,
      trackKey: "",
      fetchSeq: 0,
      fetchAbort: null,
      fetchedDuration: 0,
      noTrackSince: 0,
      title: "",
      rawTitle: "",
      artist: "",
      album: "",
      subtitle: "",
      thumb: "",
      variants: [],
      variantIdx: 0,
      lines: [],
      plainText: "",
      source: "LRCLIB",
      loading: false,
      activeIdx: -1,
      activeTab: "lyrics",
      rightPanelOpen: false,
      dockUserScrollUntil: 0,
      watchUserScrollUntil: 0,
      lastQueueHash: "",
      lastLayoutMode: "",
      lastWatchHidden: null,
      lastHeaderSig: "",
      lastLikedState: null,
      lastSignInDisplay: "",
      lastAvatarSig: "",
      lastToolsRight: -1,
      lastHistorySig: "",
      watchObserverInstalled: false,
      seekDragInstalled: false,
      resizeListenerInstalled: false,
      isSeeking: false,
      userPausedAt: 0,
      lastTrackChangeAt: 0,
      kidsResumeTimer: null,
      dockLineNodes: [],
      watchLineNodes: [],
      cachedTopBar: null,
      cachedMinBtn: null,
      cachedLogoWrap: null,
      cachedToolsSlot: null,
      cachedSignInBtn: null,
      cachedAvatarBtn: null,
      cachedHistoryPanel: null,
      boundVideo: null,
    
      /* DMUSIC_SHARED_PANEL_STATE_START */
      savedVariantPrefs: loadSavedVariantPrefs(),
      fsKeyByTrack: Object.create(null),
      sharedSubscribers: [],
      fetchPromise: null,
      /* DMUSIC_SHARED_PANEL_STATE_END */
    };

    /* DMUSIC_SHARED_PANEL_HUB_START */
    let __dmSuppressOrigin = "";
    let __dmLastVariantsRef = null;
    let __dmLastAutoPrefKey = "";

    function dmNormFallback(s) {
      return String(s || "").toLowerCase().replace(/[()[\]{}]/g, " ").replace(/[^\p{L}\p{N}\s]+/gu, " ").replace(/\s+/g, " ").trim();
    }
    function dmCleanMeta(a, t) {
      return typeof cleanMeta === "function" ? cleanMeta(a, t) : { artist: String(a || "").trim(), title: String(t || "").trim() };
    }
    function dmNormText(s) {
      return typeof normalizeLyricText === "function" ? normalizeLyricText(s) : dmNormFallback(s);
    }
    function dmCanonKey(rawArtist, rawTitle) {
      const c = dmCleanMeta(rawArtist, rawTitle);
      return (dmNormText(c.artist || rawArtist) + "::" + dmNormText(c.title || rawTitle)).trim();
    }
    function dmSameTrack(aTitle, aArtist, bTitle, bArtist) {
      const ca = dmCleanMeta(aArtist, aTitle);
      const cb = dmCleanMeta(bArtist, bTitle);
      const ta = dmNormText(ca.title || aTitle);
      const tb = dmNormText(cb.title || bTitle);
      if (!ta || !tb || ta !== tb) return false;
      const aa = dmNormText(ca.artist || aArtist);
      const ab = dmNormText(cb.artist || bArtist);
      if (!aa || !ab) return true;
      return aa === ab || aa.includes(ab) || ab.includes(aa);
    }
    async function dmWaitLoading() {
      if (state.fetchPromise && typeof state.fetchPromise.then === "function") {
        await state.fetchPromise;
      } else {
        const deadline = Date.now() + 8000;
        while (state.loading && Date.now() < deadline) {
          await new Promise((r) => setTimeout(r, 60));
        }
      }
    }
    function notifySharedSubscribers(type, origin) {
      const ck = dmCanonKey(state.artist, state.title);
      const payload = {
        type,
        origin,
        key: ck,
        fsKey: state.fsKeyByTrack[ck] || "",
        title: state.title,
        artist: state.artist,
        variants: state.variants,
        variantIdx: state.variantIdx,
      };
      for (let i = 0; i < state.sharedSubscribers.length; i++) {
        try { state.sharedSubscribers[i](payload); } catch (_) {}
      }
    }
    window.__dmusicSharedLyrics = {
      getState: () => ({ key: dmCanonKey(state.artist, state.title), variants: state.variants, variantIdx: state.variantIdx, loading: state.loading }),
      subscribe: (fn) => {
        if (typeof fn === "function" && !state.sharedSubscribers.includes(fn)) state.sharedSubscribers.push(fn);
      },
      keysMatch: (evt, fsTrackKey) => {
        if (!evt || !fsTrackKey) return false;
        if (evt.fsKey && evt.fsKey === fsTrackKey) return true;
        const nf = dmNormText(String(fsTrackKey));
        const nt = dmNormText(evt.title || "");
        const na = dmNormText(evt.artist || "");
        return Boolean(nt && nf.includes(nt) && (!na || nf.includes(na)));
      },
      getPreferredIdx: (info, variantCount) => {
        if (!variantCount || variantCount <= 0 || !info) return -1;
        if (dmSameTrack(info.title, info.artist, state.title, state.artist) && state.variants.length > 0) {
          return Math.max(0, Math.min(state.variantIdx, variantCount - 1));
        }
        const saved = state.savedVariantPrefs[dmCanonKey(info.artist, info.title)];
        return typeof saved === "number" && saved >= 0 && saved < variantCount ? saved : -1;
      },
      setVariant: (idx, origin = "fullscreen", fsKey = "") => {
        if (!Array.isArray(state.variants) || !state.variants.length) return;
        const safeIdx = ((idx % state.variants.length) + state.variants.length) % state.variants.length;
        if (state.title || state.artist) {
          const ck = dmCanonKey(state.artist, state.title);
          if (fsKey) state.fsKeyByTrack[ck] = fsKey;
          persistVariantPref(ck, safeIdx);
        }
        if (safeIdx !== state.variantIdx) {
          __dmSuppressOrigin = origin || "fullscreen";
          try {
            if (typeof applyVariant === "function") applyVariant(safeIdx, false);
            else state.variantIdx = safeIdx;
          } finally {
            __dmSuppressOrigin = "";
          }
        }
      },
      getOrFetch: async (info) => {
        if (!info || !info.title) return { ok: false, key: "", variants: [], variantIdx: 0 };
        const cKey = dmCanonKey(info.artist, info.title);
        if (info.key) state.fsKeyByTrack[cKey] = info.key;
        const sameCur = dmSameTrack(info.title, info.artist, state.title, state.artist);
        if (!state.loading && sameCur && state.fetchedOnceForKey) {
          return { ok: true, key: cKey, variants: state.variants, variantIdx: state.variantIdx };
        }
        if (state.loading && sameCur) {
          await dmWaitLoading();
          if (dmSameTrack(info.title, info.artist, state.title, state.artist)) {
            return { ok: true, key: cKey, variants: state.variants, variantIdx: state.variantIdx };
          }
        }
        if (typeof loadLyricsForCurrentSong === "function") {
          const curMeta = typeof getNowPlayingMeta === "function" ? getNowPlayingMeta() : null;
          const cleaned = dmCleanMeta(info.artist, info.title);
          const useSame = curMeta && curMeta.hasTrack && dmSameTrack(info.title, info.artist, curMeta.title, curMeta.artist);
          const mergedMeta = useSame ? curMeta : {
            hasTrack: true, rawTitle: info.title, title: cleaned.title || info.title,
            artist: cleaned.artist || info.artist || "", album: info.album || "",
            subtitle: info.artist || cleaned.artist || "",
            thumb: (curMeta && curMeta.thumb) || state.thumb || "",
            duration: Number(info.duration) || (curMeta && curMeta.duration) || 0,
          };
          const p = loadLyricsForCurrentSong(false, mergedMeta);
          if (p && typeof p.then === "function") await p;
          await dmWaitLoading();
          if (dmSameTrack(info.title, info.artist, state.title, state.artist)) {
            return { ok: true, key: cKey, variants: state.variants, variantIdx: state.variantIdx };
          }
        }
        return { ok: false, key: "", variants: [], variantIdx: 0 };
      },
    };
    /* DMUSIC_SHARED_PANEL_HUB_END */

    function clearNode(node) {
      while (node && node.firstChild) {
        node.removeChild(node.firstChild);
      }
    }

    function el(tag, styles, props, children) {
      const node = document.createElement(tag);
      if (styles) Object.assign(node.style, styles);
      if (props) {
        for (const k of Object.keys(props)) {
          if (k === "className") node.className = props[k];
          else if (k === "textContent") node.textContent = props[k];
          else if (k === "title") node.title = props[k];
          else node.setAttribute(k, props[k]);
        }
      }
      if (Array.isArray(children)) {
        children.forEach((c) => {
          if (c) node.appendChild(c);
        });
      }
      return node;
    }

    /* =========================================================================
       GOOGLE AUTH PAGE & #ytm-custom-titlebar THEME CONTROLLER
       ========================================================================= */
    function applyGoogleAuthTheme() {
      const isLight = state.theme === "light";
      const bg = isLight ? "#f4ede2" : "#09090d";
      const barBg = isLight ? "#ebe2d4" : "#0c0c12";
      const surface = isLight ? "#faf5ed" : "#15151e";
      const border = isLight
        ? "rgba(214, 28, 90, 0.30)"
        : "rgba(255, 42, 109, 0.28)";
      const accent = isLight ? "#d61c5a" : "#ff2a6d";
      const accentSoft = isLight
        ? "rgba(214, 28, 90, 0.14)"
        : "rgba(255, 42, 109, 0.18)";
      const text = isLight ? "#231d19" : "#f5f5f8";
      const mutedText = isLight ? "#5f544b" : "#a8a8b8";
      const glow = isLight
        ? "radial-gradient(ellipse 80% 55% at 50% 0%, rgba(214, 28, 90, 0.10), transparent 72%)"
        : "radial-gradient(ellipse 80% 55% at 50% 0%, rgba(255, 42, 109, 0.18), transparent 72%)";
      const cardShadow = isLight
        ? "0 20px 50px rgba(56, 42, 28, 0.14)"
        : "0 24px 64px rgba(0, 0, 0, 0.55)";

      const paintRootBg = (node) => {
        if (!node) return;
        node.style.setProperty("background-color", bg, "important");
        node.style.setProperty("background-image", glow, "important");
        node.style.setProperty("background-repeat", "no-repeat", "important");
        node.style.setProperty("background-attachment", "fixed", "important");
      };
      paintRootBg(document.documentElement);
      paintRootBg(document.body);
      if (document.body) {
        document.body.style.setProperty(
          "box-sizing",
          "border-box",
          "important",
        );
        document.body.style.setProperty("padding-top", "32px", "important");
        document.body.style.setProperty("min-height", "100vh", "important");
      }

      document
        .querySelectorAll("body > div, #yDmH0d, c-wiz, main, [role='main']")
        .forEach((node) => {
          if (
            node.id === "ytm-custom-titlebar" ||
            node.closest("#ytm-custom-titlebar")
          )
            return;
          const r = node.getBoundingClientRect();
          if (
            r.width < window.innerWidth * 0.92 ||
            r.height < window.innerHeight * 0.85
          )
            return;
          const bgc = (
            window.getComputedStyle(node).backgroundColor || ""
          ).replace(/\s+/g, "");
          if (
            bgc === "rgb(240,244,249)" ||
            bgc === "rgb(248,250,253)" ||
            bgc === "rgb(241,243,244)" ||
            bgc === "rgb(245,245,245)" ||
            bgc === "rgb(255,255,255)"
          ) {
            node.style.setProperty("background", "transparent", "important");
            node.style.setProperty(
              "background-color",
              "transparent",
              "important",
            );
          }
        });

      document
        .querySelectorAll("[data-dmusic-auth-card='1']")
        .forEach((elPrev) => {
          elPrev.removeAttribute("data-dmusic-auth-card");
        });
      document
        .querySelectorAll("main, c-wiz > div, div[role='presentation'], form")
        .forEach((box) => {
          if (
            box.id === "ytm-custom-titlebar" ||
            box.closest("#ytm-custom-titlebar")
          )
            return;
          if (
            box.parentElement &&
            box.parentElement.closest("[data-dmusic-auth-card='1']")
          )
            return;
          const r = box.getBoundingClientRect();
          if (
            r.width < 340 ||
            r.width > Math.min(1140, window.innerWidth * 0.92) ||
            r.height < 240
          )
            return;
          const bgc = (
            window.getComputedStyle(box).backgroundColor || ""
          ).replace(/\s+/g, "");
          if (bgc === "rgb(255,255,255)") {
            box.setAttribute("data-dmusic-auth-card", "1");
            box.style.setProperty("box-shadow", cardShadow, "important");
            box.style.setProperty("border", "1px solid " + border, "important");
            box.style.setProperty("border-radius", "24px", "important");
          }
        });

      document
        .querySelectorAll(
          "footer, footer a, footer button, footer span, footer div",
        )
        .forEach((fn) => {
          fn.style.setProperty("color", mutedText, "important");
          if (fn.tagName === "FOOTER") {
            fn.style.setProperty("background", "transparent", "important");
          }
        });

      const topBar =
        document.getElementById("ytm-custom-titlebar") ||
        findTopBarAndMinimizeButton(true).topBar;
      if (!topBar) return;

      topBar.style.setProperty("background", barBg, "important");
      topBar.style.setProperty(
        "border-bottom",
        "1px solid " + border,
        "important",
      );
      topBar.style.setProperty("color", text, "important");
      topBar.style.setProperty(
        "transition",
        "background 0.15s ease, border-color 0.15s ease",
        "important",
      );

      let authLogo = document.getElementById("dmusic-auth-logo");
      if (!authLogo) {
        const spans = Array.from(topBar.children).filter(
          (c) => c.tagName === "SPAN",
        );
        const dot =
          document.getElementById("ytm-titlebar-dot") ||
          spans.find(
            (s) =>
              s.children.length === 0 &&
              (s.textContent || "").trim() === "" &&
              (s.style.width === "8px" || s.style.borderRadius === "50%"),
          );
        if (dot) {
          dot.style.setProperty("display", "none", "important");
          if (APP_ICON_DATA_URI) {
            authLogo = document.createElement("img");
            authLogo.src = APP_ICON_DATA_URI;
            authLogo.alt = "D-Music";
            authLogo.style.width = "18px";
            authLogo.style.height = "18px";
            authLogo.style.borderRadius = "5px";
            authLogo.style.objectFit = "contain";
            authLogo.style.marginRight = "8px";
            authLogo.style.flexShrink = "0";
            authLogo.style.pointerEvents = "none";
          } else {
            authLogo = iconImg("dPlay", 15, accent);
            authLogo.style.marginRight = "8px";
          }
          authLogo.id = "dmusic-auth-logo";
          topBar.insertBefore(authLogo, dot);
        }
      } else if (!APP_ICON_DATA_URI) {
        setIconGlyph(authLogo, "dPlay", accent);
      }

      const backBtn = document.getElementById("ytm-titlebar-back-btn");
      if (backBtn) {
        backBtn.style.setProperty("background", surface, "important");
        backBtn.style.setProperty("border", "1px solid " + border, "important");
        backBtn.style.setProperty("color", accent, "important");
        backBtn.style.setProperty("border-radius", "999px", "important");
        backBtn.style.setProperty("padding", "0 12px", "important");
        backBtn.style.setProperty("font-weight", "600", "important");
        backBtn.style.setProperty(
          "transition",
          "background 0.12s ease, border-color 0.12s ease",
          "important",
        );
        backBtn.onmouseenter = () => {
          backBtn.style.setProperty("background", accentSoft, "important");
          backBtn.style.setProperty("border-color", accent, "important");
        };
        backBtn.onmouseleave = () => {
          backBtn.style.setProperty("background", surface, "important");
          backBtn.style.setProperty("border-color", border, "important");
        };
      }

      topBar.querySelectorAll("button").forEach((btn) => {
        if (btn === backBtn || btn.id === "ytm-titlebar-back-btn") return;
        const sig = (
          (btn.getAttribute("title") || "") +
          " " +
          (btn.getAttribute("aria-label") || "")
        ).toLowerCase();
        const isClose = sig.includes("close") || sig.includes("tutup");

        const paintShapes = (col) => {
          btn.style.setProperty("color", col, "important");
          btn
            .querySelectorAll("svg, path, line, rect, polyline, polygon")
            .forEach((shape) => {
              const fill = shape.getAttribute("fill");
              if (fill && fill !== "none")
                shape.style.setProperty("fill", col, "important");
              if (shape.getAttribute("stroke") !== "none")
                shape.style.setProperty("stroke", col, "important");
            });
        };

        btn.style.setProperty("background", "transparent", "important");
        paintShapes(accent);

        btn.onmouseenter = () => {
          btn.style.setProperty(
            "background",
            isClose ? "#e11d48" : accentSoft,
            "important",
          );
          paintShapes(isClose ? "#ffffff" : accent);
        };
        btn.onmouseleave = () => {
          btn.style.setProperty("background", "transparent", "important");
          paintShapes(accent);
        };
      });
    }

    /* =========================================================================
       SMOOTH REAL-TIME SEEK SLIDER DRAG TRACKING (rAF THROTTLED)
       ========================================================================= */
    function installSmoothSeekDrag() {
      if (state.seekDragInstalled) return;
      state.seekDragInstalled = true;

      let activeSlider = null;
      let activeRect = null;
      let pendingX = 0;
      let rafId = 0;

      function flushSliderVisual() {
        rafId = 0;
        if (!activeSlider || !activeRect || activeRect.width <= 0) return;

        const ratio = Math.max(
          0,
          Math.min(1, (pendingX - activeRect.left) / activeRect.width),
        );
        const min = Number(activeSlider.min) || 0;
        const max = Number(activeSlider.max) || 100;
        const nextVal = min + ratio * (max - min);

        try {
          if (typeof activeSlider._setImmediateValue === "function") {
            activeSlider._setImmediateValue(nextVal);
          } else {
            activeSlider.immediateValue = nextVal;
          }
        } catch (_) {}

        const knob = activeSlider.querySelector("#sliderKnob");
        const primary = activeSlider.querySelector("#primaryProgress");
        if (knob) knob.style.left = (ratio * 100).toFixed(3) + "%";
        if (primary) {
          primary.style.transformOrigin = "left center";
          primary.style.transform = "scaleX(" + ratio.toFixed(4) + ")";
        }
      }

      document.addEventListener(
        "pointerdown",
        (e) => {
          if (e.button !== 0 && e.pointerType === "mouse") return;
          const slider =
            e.target && e.target.closest
              ? e.target.closest("tp-yt-paper-slider#progress-bar")
              : null;
          if (!slider) return;
          activeSlider = slider;
          const bar = slider.querySelector("#sliderBar") || slider;
          activeRect = bar.getBoundingClientRect();
          state.isSeeking = true;
          pendingX = e.clientX;
          flushSliderVisual();
        },
        true,
      );

      document.addEventListener(
        "pointermove",
        (e) => {
          if (!state.isSeeking || !activeSlider) return;
          pendingX = e.clientX;
          if (!rafId) rafId = requestAnimationFrame(flushSliderVisual);
        },
        { capture: true, passive: true },
      );

      function endSeekDrag() {
        if (!state.isSeeking) return;
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
        state.isSeeking = false;
        activeSlider = null;
        activeRect = null;
      }

      document.addEventListener("pointerup", endSeekDrag, {
        capture: true,
        passive: true,
      });
      document.addEventListener("pointercancel", endSeekDrag, {
        capture: true,
        passive: true,
      });
    }

    /* =========================================================================
       GLOBAL THEME CONTROLLER (DARK: OBSIDIAN-MAGENTA | LIGHT: WARM CREAM)
       ========================================================================= */
    function updateThemeToggleVisuals() {
      const btn = document.getElementById("dmusic-theme-toggle-btn");
      const icon = document.getElementById("dmusic-theme-toggle-icon");
      const label = document.getElementById("dmusic-theme-toggle-label");
      const isLight = state.theme === "light";

      if (icon)
        setIconGlyph(icon, isLight ? "moon" : "sun", "var(--dm-accent)");
      if (label) {
        label.textContent = isLight ? "Light" : "Dark";
        label.style.color = "var(--dm-accent)";
      }
      if (btn) {
        btn.title = isLight
          ? "Switch to Dark Mode (Obsidian Magenta)"
          : "Switch to Light Mode (Warm Cream)";
      }

      const authBd = document.getElementById("dmusic-auth-backdrop");
      if (authBd && authBd.style.display !== "none") {
        authBd.style.background = isLight
          ? "rgba(244, 237, 226, 0.54)"
          : "rgba(9, 9, 13, 0.58)";
      }

      const drawer = document.getElementById("ytm-studio-drawer");
      if (drawer) {
        drawer.querySelectorAll('input[type="checkbox"]').forEach((box) => {
          const parentText = box.parentElement
            ? box.parentElement.textContent || ""
            : "";
          if (parentText.includes("Light Mode")) box.checked = isLight;
        });
      }
    }

    window.__dmusicSetTheme = function (themeName, persist = true) {
      const normalized = themeName === "light" ? "light" : "dark";
      state.theme = normalized;
      if (document.documentElement) {
        document.documentElement.setAttribute("data-dmusic-theme", normalized);
      }
      if (document.body) {
        document.body.setAttribute("data-dmusic-theme", normalized);
      }
      try {
        localStorage.setItem("dmusic-theme", normalized);
      } catch (_) {}

      if (persist && typeof window.__dmusicPersistTheme === "function") {
        window.__dmusicPersistTheme(normalized);
      }

      if (isGoogleAuthPage()) {
        applyGoogleAuthTheme();
        return;
      }

      updateThemeToggleVisuals();
      syncHistoryPanelTheme(true);
    };

    /* =========================================================================
       PLAYED HISTORY POPUP THEME ADAPTER
       ========================================================================= */
    function isDarkOpaqueBg(cs) {
      if (!cs || !cs.backgroundColor) return false;
      const m = cs.backgroundColor.match(
        /rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?\s*\)/i,
      );
      if (!m) return false;
      const r = parseInt(m[1], 10);
      const g = parseInt(m[2], 10);
      const b = parseInt(m[3], 10);
      const a = m[4] === undefined ? 1 : parseFloat(m[4]);
      return a > 0.18 && r < 62 && g < 62 && b < 72;
    }

    function findHistoryPanel() {
      if (state.cachedHistoryPanel && state.cachedHistoryPanel.isConnected) {
        return state.cachedHistoryPanel;
      }

      const explicit =
        document.getElementById("ytm-history-panel") ||
        document.getElementById("ytm-history-drawer") ||
        document.getElementById("ytm-history-popover") ||
        document.getElementById("ytm-history-popup") ||
        document.getElementById("dmusic-history-panel");
      if (explicit) {
        state.cachedHistoryPanel = explicit;
        return explicit;
      }

      const searchInput = document.querySelector(
        'input[placeholder*="played songs" i], input[placeholder*="songs or artists" i], input[placeholder*="history" i], input[placeholder*="riwayat" i]',
      );
      if (searchInput) {
        let cur = searchInput.parentElement;
        while (
          cur &&
          cur !== document.body &&
          cur !== document.documentElement
        ) {
          if (cur.closest("ytmusic-app")) break;
          const r = cur.getBoundingClientRect();
          const cs = window.getComputedStyle(cur);
          if (
            r.width >= 260 &&
            r.width <= 540 &&
            r.height >= 140 &&
            (cs.position === "fixed" || cs.position === "absolute")
          ) {
            state.cachedHistoryPanel = cur;
            return cur;
          }
          if (
            r.width >= 260 &&
            r.width <= 540 &&
            cur.textContent &&
            /played history/i.test(cur.textContent)
          ) {
            state.cachedHistoryPanel = cur;
            return cur;
          }
          cur = cur.parentElement;
        }
      }
      return null;
    }

    function resolveHistoryRowFromImg(img, panel) {
      const existing = img.closest(".dmusic-history-item");
      if (existing && panel.contains(existing)) return existing;

      let best = null;
      let cur = img.parentElement;
      for (let step = 0; step < 4 && cur && cur !== panel; step++) {
        const r = cur.getBoundingClientRect();
        if (r.width >= 200 && r.height >= 42 && r.height <= 115) {
          const rawStyle = (cur.getAttribute("style") || "").toLowerCase();
          const cs = window.getComputedStyle(cur);
          const hasCardLook =
            rawStyle.includes("border") ||
            rawStyle.includes("background") ||
            parseFloat(cs.borderTopWidth) > 0 ||
            (cs.backgroundColor &&
              cs.backgroundColor !== "rgba(0, 0, 0, 0)" &&
              cs.backgroundColor !== "transparent");
          if (hasCardLook) return cur;
          best = cur;
        }
        cur = cur.parentElement;
      }
      return best;
    }

    function syncHistoryPanelTheme(force = false) {
      const panel = findHistoryPanel();
      if (!panel) return;

      const panelRect = panel.getBoundingClientRect();
      if (panelRect.width <= 0 || panelRect.height <= 0) return;

      const imgs = panel.querySelectorAll("img");
      const sig =
        state.theme +
        "|" +
        state.title +
        "|" +
        imgs.length +
        "|" +
        Math.round(panelRect.height);
      if (!force && sig === state.lastHistorySig) return;
      state.lastHistorySig = sig;

      panel.classList.add("dmusic-history-panel");

      panel.querySelectorAll("input").forEach((inp) => {
        inp.classList.add("dmusic-history-input");
      });

      panel.querySelectorAll("button").forEach((btn) => {
        if (!btn.closest(".dmusic-history-item")) {
          btn.classList.add("dmusic-history-btn");
        }
      });

      const badgeSet = new Set();
      panel
        .querySelectorAll("span, div, h1, h2, h3, strong")
        .forEach((node) => {
          if (node.closest("button") || node.closest("img")) return;
          if (node.children.length !== 0) return;
          const txt = (node.textContent || "").trim();
          if (/^played history$/i.test(txt) || /^riwayat/i.test(txt)) {
            node.classList.add("dmusic-history-heading");
          } else if (
            /^\d{1,5}$/.test(txt) &&
            node.getBoundingClientRect().top - panelRect.top < 70
          ) {
            node.classList.add("dmusic-history-badge");
            badgeSet.add(node);
          } else if (
            /no played|kosong|no history|empty/i.test(txt) &&
            !node.closest(".dmusic-history-item")
          ) {
            node.classList.add("dmusic-history-empty");
          }
        });

      imgs.forEach((img) => {
        const row = resolveHistoryRowFromImg(img, panel);
        if (!row) return;
        row.classList.add("dmusic-history-item");

        const rawStyle = (row.getAttribute("style") || "").toLowerCase();
        const cls = String(row.className || "").toLowerCase();
        const magentaStyleRe =
          /(?:255\s*,\s*42\s*,\s*109|225\s*,\s*29\s*,\s*72|214\s*,\s*28\s*,\s*90|236\s*,\s*72\s*,\s*153|244\s*,\s*63\s*,\s*94|ff2a6d|e11d48|d61c5a|ec4899|f43f5e)/i;
        let isActive =
          magentaStyleRe.test(rawStyle) ||
          /\b(active|playing|current|selected|is-playing|is-active)\b/.test(
            cls,
          );

        const rowRect = row.getBoundingClientRect();
        const leaves = Array.from(
          row.querySelectorAll("span, div, a, p"),
        ).filter(
          (n) =>
            n.children.length === 0 && (n.textContent || "").trim().length > 0,
        );

        let titleNode = null;
        leaves.forEach((leaf) => {
          const t = (leaf.textContent || "").trim();
          const leafRect = leaf.getBoundingClientRect();
          const isTime =
            /(?:just now|barusan|\d+\s*[smhdwy]\s*ago|ago|menit|jam|hari|kemarin|\b\d+x\b)/i.test(
              t,
            ) ||
            (leafRect.left > rowRect.left + rowRect.width * 0.65 &&
              leafRect.width < 110);

          if (isTime) {
            leaf.classList.remove("dmusic-history-title", "dmusic-history-sub");
            leaf.classList.add("dmusic-history-time");
          } else if (!titleNode) {
            titleNode = leaf;
            leaf.classList.remove("dmusic-history-sub", "dmusic-history-time");
            leaf.classList.add("dmusic-history-title");
          } else {
            leaf.classList.remove(
              "dmusic-history-title",
              "dmusic-history-time",
            );
            leaf.classList.add("dmusic-history-sub");
          }
        });

        if (
          !isActive &&
          state.title &&
          titleNode &&
          (titleNode.textContent || "").trim().toLowerCase() ===
            state.title.trim().toLowerCase() &&
          /just now|barusan/i.test(row.textContent || "")
        ) {
          isActive = true;
        }

        row.classList.toggle("dmusic-history-item-active", isActive);
      });

      panel.querySelectorAll("div, section, ul, header").forEach((box) => {
        if (box === panel || box.dataset.dmHistChecked === "1") return;
        box.dataset.dmHistChecked = "1";
        if (
          box.classList.contains("dmusic-history-item") ||
          box.closest(".dmusic-history-item")
        )
          return;
        if (
          box.classList.contains("dmusic-history-btn") ||
          box.closest("button")
        )
          return;
        if (
          box.classList.contains("dmusic-history-input") ||
          box.tagName === "INPUT"
        )
          return;
        if (badgeSet.has(box)) return;

        const cs = window.getComputedStyle(box);
        if (isDarkOpaqueBg(cs)) {
          box.classList.add("dmusic-history-surface-clear");
        }
      });
    }

    /* =========================================================================
       TITLEBAR HELPERS (CACHED — MATCHES #ytm-custom-titlebar FIRST)
       ========================================================================= */
    function hasVisibleIcon(btn) {
      if (!btn) return false;
      const svg = btn.querySelector("svg");
      if (svg) {
        return Boolean(
          svg.querySelector(
            "path, circle, rect, line, polygon, polyline, ellipse, use",
          ),
        );
      }
      if (btn.querySelector("img, yt-icon")) return true;
      return (btn.textContent || "").trim().length > 0;
    }

    function isHistoryButton(node) {
      if (!node) return false;
      const sig = (
        (node.id || "") +
        " " +
        (node.getAttribute("title") || "") +
        " " +
        (node.getAttribute("aria-label") || "") +
        " " +
        (node.getAttribute("data-tooltip") || "")
      ).toLowerCase();
      return (
        sig.includes("history") ||
        sig.includes("riwayat") ||
        sig.includes("recent") ||
        sig.includes("terakhir")
      );
    }

    function isWindowControlButton(node, minLeftX) {
      if (!node) return false;
      const sig = (
        (node.id || "") +
        " " +
        (node.className || "") +
        " " +
        (node.getAttribute("title") || "") +
        " " +
        (node.getAttribute("aria-label") || "")
      ).toLowerCase();
      if (
        /(minimize|maximize|restore|perkecil|perbesar|tutup|win-min|win-max|win-close|close-btn)/i.test(
          sig,
        )
      ) {
        return true;
      }
      if (minLeftX > 0 && node.getBoundingClientRect().left >= minLeftX - 2) {
        return true;
      }
      return false;
    }

    function isMovableTopToolButton(node, minLeftX = 0) {
      if (!node || !node.id) return false;
      if (!node.id.startsWith("ytm-")) return false;
      if (
        node.id === "ytm-studio-drawer" ||
        node.id === "ytm-custom-titlebar" ||
        node.id === "ytm-titlebar" ||
        node.id === "ytm-titlebar-back-btn" ||
        node.id === "dmusic-theme-toggle-btn" ||
        node.id === "dmusic-titlebar-signin-btn" ||
        node.id === "dmusic-titlebar-avatar-btn"
      ) {
        return false;
      }
      if (isHistoryButton(node) || isWindowControlButton(node, minLeftX))
        return false;
      if (node.tagName !== "BUTTON" && node.getAttribute("role") !== "button")
        return false;
      if (node.querySelector("[id^='ytm-']")) return false;
      const cs = window.getComputedStyle(node);
      if (cs.display === "none" || cs.visibility === "hidden") return false;
      if (!hasVisibleIcon(node)) return false;
      return true;
    }

    function findTopBarAndMinimizeButton(force = false) {
      if (!force && state.cachedTopBar && state.cachedTopBar.isConnected) {
        const validMin =
          state.cachedMinBtn && state.cachedMinBtn.isConnected
            ? state.cachedMinBtn
            : null;
        if (validMin) return { topBar: state.cachedTopBar, minBtn: validMin };
      }

      let topBar =
        document.getElementById("ytm-custom-titlebar") ||
        document.getElementById("dmusic-titlebar") ||
        document.getElementById("ytm-titlebar") ||
        document.getElementById("titlebar") ||
        null;

      if (!topBar) {
        const dragEl = document.querySelector("[data-tauri-drag-region]");
        if (dragEl) {
          let cur = dragEl;
          while (
            cur &&
            cur !== document.body &&
            cur !== document.documentElement
          ) {
            const r = cur.getBoundingClientRect();
            if (
              r.top >= -2 &&
              r.top <= 4 &&
              r.height >= 22 &&
              r.height <= 48 &&
              r.width >= window.innerWidth * 0.72
            ) {
              topBar = cur;
              break;
            }
            cur = cur.parentElement;
          }
        }
      }

      if (!topBar) return { topBar: null, minBtn: null };

      const allBtns = Array.from(topBar.querySelectorAll("button")).filter(
        (b) =>
          !b.closest("#dmusic-titlebar-tools") &&
          b.id !== "ytm-titlebar-back-btn",
      );

      let minBtn = allBtns.find((b) => {
        const sig = (
          (b.id || "") +
          " " +
          (b.className || "") +
          " " +
          (b.getAttribute("title") || "") +
          " " +
          (b.getAttribute("aria-label") || "")
        ).toLowerCase();
        return sig.includes("min") || sig.includes("perkecil");
      });

      if (!minBtn && allBtns.length >= 3) {
        const sortedByX = allBtns
          .map((b) => ({ b, rect: b.getBoundingClientRect() }))
          .filter(
            (x) => x.rect.width > 0 && x.rect.right >= window.innerWidth - 180,
          )
          .sort((a, b) => a.rect.left - b.rect.left);
        if (sortedByX.length >= 3) minBtn = sortedByX[sortedByX.length - 3].b;
        else if (sortedByX.length > 0) minBtn = sortedByX[0].b;
      }

      state.cachedTopBar = topBar;
      state.cachedMinBtn = minBtn || null;
      return { topBar, minBtn: minBtn || null };
    }

    function hideOriginalTitlebarLeftBrand(
      topBar,
      minBtn,
      logoWrap,
      toolsSlot,
    ) {
      if (!topBar) return;
      Array.from(topBar.childNodes).forEach((n) => {
        if (n.nodeType === 3 && /d-?\s*music/i.test(n.textContent || "")) {
          n.textContent = "";
        }
      });

      Array.from(topBar.children).forEach((child) => {
        if (child === logoWrap || child === toolsSlot) return;
        if (
          child.id === "dmusic-titlebar-tools" ||
          child.id === "dmusic-titlebar-logo" ||
          child.id === "ytm-titlebar-back-btn"
        )
          return;
        if (
          (logoWrap && child.contains(logoWrap)) ||
          (toolsSlot && child.contains(toolsSlot))
        )
          return;
        if (minBtn && (child === minBtn || child.contains(minBtn))) return;
        if (child.dataset.dmBrandHidden === "1") return;

        const hasRightBtn = Array.from(child.querySelectorAll("button")).some(
          (b) => b.getBoundingClientRect().right > window.innerWidth - 200,
        );
        if (hasRightBtn) return;

        const rect = child.getBoundingClientRect();
        if (rect.width > 0 && rect.left < window.innerWidth * 0.45) {
          const txt = (child.textContent || "").trim().toLowerCase();
          if (
            txt.includes("d-music") ||
            txt.includes("dmusic") ||
            rect.width <= 180
          ) {
            child.dataset.dmBrandHidden = "1";
            child.style.setProperty("visibility", "hidden", "important");
            child.style.setProperty("opacity", "0", "important");
            child.style.setProperty("pointer-events", "none", "important");
          }
        }
      });
    }

    function syncTitlebarOverlayPositions(
      topBar,
      minBtn,
      logoWrap,
      toolsSlot,
      forcePos = false,
    ) {
      if (!topBar) return;
      topBar.classList.add("dmusic-window-bar");

      if (window.getComputedStyle(topBar).position === "static") {
        topBar.style.position = "relative";
      }

      if (logoWrap && logoWrap.parentElement !== topBar) {
        topBar.appendChild(logoWrap);
      }
      if (toolsSlot && toolsSlot.parentElement !== topBar) {
        topBar.appendChild(toolsSlot);
      }

      if (forcePos || state.lastToolsRight < 0) {
        hideOriginalTitlebarLeftBrand(topBar, minBtn, logoWrap, toolsSlot);
        const barRect = topBar.getBoundingClientRect();
        let rightPx = 140;
        if (minBtn) {
          const minRect = minBtn.getBoundingClientRect();
          if (minRect.width > 0 && minRect.left > window.innerWidth * 0.5) {
            rightPx = Math.max(
              92,
              Math.min(260, Math.round(barRect.right - minRect.left) + 8),
            );
          }
        }
        if (toolsSlot && Math.abs(rightPx - state.lastToolsRight) > 1) {
          state.lastToolsRight = rightPx;
          toolsSlot.style.setProperty("right", rightPx + "px", "important");
        }
      }
    }

    function moveIntoToolsSlot(btn, toolsSlot, signInProxyBtn) {
      btn.classList.remove("dmusic-nav-history-btn");
      btn.classList.add("dmusic-top-tool-btn");
      btn.style.setProperty("width", "24px", "important");
      btn.style.setProperty("height", "24px", "important");
      btn.style.setProperty("min-width", "24px", "important");
      btn.style.setProperty("max-width", "24px", "important");
      btn.style.setProperty("flex", "0 0 24px", "important");
      btn.style.setProperty("padding", "0", "important");
      btn.style.setProperty("margin", "0", "important");
      btn.style.setProperty("border-radius", "6px", "important");
      btn.style.setProperty("display", "inline-flex", "important");
      btn.style.setProperty("visibility", "visible", "important");
      btn.style.setProperty("opacity", "1", "important");
      btn.style.setProperty("align-items", "center", "important");
      btn.style.setProperty("justify-content", "center", "important");
      btn.style.setProperty("color", "var(--dm-accent)", "important");
      btn.style.setProperty("overflow", "hidden", "important");
      btn.style.setProperty("-webkit-app-region", "no-drag");
      btn.style.setProperty("app-region", "no-drag");
      toolsSlot.insertBefore(btn, signInProxyBtn);
    }

    function bindHistoryQuickThemeSync(btn) {
      if (!btn || btn.dataset.dmHistoryBound === "1") return;
      btn.dataset.dmHistoryBound = "1";
      btn.addEventListener("click", () => {
        requestAnimationFrame(() => syncHistoryPanelTheme(true));
        setTimeout(() => syncHistoryPanelTheme(true), 80);
      });
    }

    /* =========================================================================
       TAURI AUTH POPUP HELPERS (BLURRED BACKDROP + ERROR PILL)
       ========================================================================= */
    function getTauriInvoke() {
      if (
        window.__TAURI_INTERNALS__ &&
        typeof window.__TAURI_INTERNALS__.invoke === "function"
      ) {
        return window.__TAURI_INTERNALS__.invoke;
      }
      if (
        window.__TAURI__ &&
        window.__TAURI__.core &&
        typeof window.__TAURI__.core.invoke === "function"
      ) {
        return window.__TAURI__.core.invoke;
      }
      return null;
    }

    function hideAuthBackdrop() {
      const bd = document.getElementById("dmusic-auth-backdrop");
      if (!bd) return;
      bd.style.opacity = "0";
      setTimeout(() => {
        if (bd.style.opacity === "0") bd.style.display = "none";
      }, 170);
    }

    function showAuthBackdrop() {
      const bgVal =
        state.theme === "light"
          ? "rgba(244, 237, 226, 0.54)"
          : "rgba(9, 9, 13, 0.58)";
      let bd = document.getElementById("dmusic-auth-backdrop");
      if (!bd) {
        const msgEl = el(
          "span",
          {
            fontSize: "12.5px",
            fontWeight: "600",
            color: "var(--dm-text)",
            whiteSpace: "nowrap",
          },
          {
            id: "dmusic-auth-backdrop-msg",
            textContent: "Complete sign-in in the Google window",
          },
        );
        const cancelBtn = el(
          "button",
          {
            height: "24px",
            padding: "0 11px",
            borderRadius: "999px",
            border: "1px solid var(--dm-border)",
            background: "var(--dm-accent-soft)",
            color: "var(--dm-accent)",
            fontSize: "11px",
            fontWeight: "700",
            cursor: "pointer",
            whiteSpace: "nowrap",
          },
          { type: "button", textContent: "Cancel" },
        );
        cancelBtn.onclick = (ev) => {
          ev.stopPropagation();
          const inv = getTauriInvoke();
          if (inv) inv("close_auth_popup").catch(() => {});
          hideAuthBackdrop();
        };
        const pill = el(
          "div",
          {
            display: "flex",
            alignItems: "center",
            gap: "12px",
            padding: "9px 14px",
            borderRadius: "999px",
            background: "var(--dm-glass-strong)",
            border: "1px solid var(--dm-border)",
            boxShadow: "var(--dm-shadow)",
            marginBottom: "26px",
          },
          null,
          [iconImg("dPlay", 15, "var(--dm-accent)"), msgEl, cancelBtn],
        );
        bd = el(
          "div",
          {
            position: "fixed",
            top: "32px",
            left: "0",
            right: "0",
            bottom: "0",
            zIndex: "999990",
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "center",
            background: bgVal,
            backdropFilter: "blur(10px) saturate(120%)",
            WebkitBackdropFilter: "blur(10px) saturate(120%)",
            cursor: "pointer",
            opacity: "0",
            transition: "opacity 0.16s ease",
          },
          { id: "dmusic-auth-backdrop" },
          [pill],
        );
        bd.onclick = () => {
          const inv = getTauriInvoke();
          if (inv) inv("focus_auth_popup").catch(() => {});
        };
        (document.body || document.documentElement).appendChild(bd);
        requestAnimationFrame(() => {
          bd.style.opacity = "1";
        });
      } else {
        bd.style.background = bgVal;
        const msgEl = document.getElementById("dmusic-auth-backdrop-msg");
        if (msgEl) msgEl.textContent = "Complete sign-in in the Google window";
        bd.style.display = "flex";
        requestAnimationFrame(() => {
          bd.style.opacity = "1";
        });
      }
    }

    window.__dmusicShowAuthBackdrop = showAuthBackdrop;

    window.__dmusicOnAuthError = (msg) => {
      console.error("[D-Music Auth Popup Error]", msg);
      showAuthBackdrop();
      const msgEl = document.getElementById("dmusic-auth-backdrop-msg");
      if (msgEl) msgEl.textContent = "Sign-in popup failed: " + msg;
    };

    window.__dmusicOnAuthClosed = () => {
      hideAuthBackdrop();
    };

    window.__dmusicOnAuthSuccess = () => {
      const msgEl = document.getElementById("dmusic-auth-backdrop-msg");
      if (msgEl) msgEl.textContent = "Signed in! Reloading D-Music...";
      setTimeout(() => {
        window.location.assign("https://music.youtube.com");
      }, 220);
    };

    function ensureBrandAndThemeControls(forcePos = false) {
      const navBar = document.querySelector("ytmusic-nav-bar");
      if (!navBar) return;

      const { topBar, minBtn } = findTopBarAndMinimizeButton(forcePos);
      if (!topBar) return;

      let logoWrap =
        state.cachedLogoWrap && state.cachedLogoWrap.isConnected
          ? state.cachedLogoWrap
          : document.getElementById("dmusic-titlebar-logo");
      if (!logoWrap) {
        let logoGraphic;
        if (APP_ICON_DATA_URI) {
          logoGraphic = el(
            "img",
            {
              width: "22px",
              height: "22px",
              borderRadius: "6px",
              objectFit: "contain",
              display: "block",
              flexShrink: "0",
            },
            { src: APP_ICON_DATA_URI, alt: "D-Music" },
          );
        } else {
          logoGraphic = el(
            "div",
            {
              width: "22px",
              height: "22px",
              borderRadius: "6px",
              background: "linear-gradient(135deg, #e11d48 0%, #ff2a6d 100%)",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: "0",
            },
            null,
            [iconImg("dPlay", 14, "#ffffff")],
          );
        }

        logoWrap = el(
          "div",
          null,
          { id: "dmusic-titlebar-logo", title: "D-Music" },
          [logoGraphic],
        );
      }
      state.cachedLogoWrap = logoWrap;

      let toolsSlot =
        state.cachedToolsSlot && state.cachedToolsSlot.isConnected
          ? state.cachedToolsSlot
          : document.getElementById("dmusic-titlebar-tools");
      if (!toolsSlot) {
        toolsSlot = el("div", null, { id: "dmusic-titlebar-tools" });
        toolsSlot.style.setProperty("-webkit-app-region", "no-drag");
        toolsSlot.style.setProperty("app-region", "no-drag");
      }
      state.cachedToolsSlot = toolsSlot;

      let toggleBtn = document.getElementById("dmusic-theme-toggle-btn");
      if (!toggleBtn) {
        const isLight = state.theme === "light";
        const iconEl = iconImg(
          isLight ? "moon" : "sun",
          12,
          "var(--dm-accent)",
        );
        iconEl.id = "dmusic-theme-toggle-icon";

        const labelEl = el(
          "span",
          {
            fontSize: "10.5px",
            fontWeight: "700",
            color: "var(--dm-accent)",
            letterSpacing: "0.2px",
            lineHeight: "1",
          },
          {
            id: "dmusic-theme-toggle-label",
            textContent: isLight ? "Light" : "Dark",
          },
        );

        toggleBtn = el(
          "button",
          null,
          {
            id: "dmusic-theme-toggle-btn",
            type: "button",
            title: isLight
              ? "Switch to Dark Mode (Obsidian Magenta)"
              : "Switch to Light Mode (Warm Cream)",
          },
          [iconEl, labelEl],
        );
        toggleBtn.onclick = (e) => {
          e.preventDefault();
          e.stopPropagation();
          window.__dmusicSetTheme(
            state.theme === "dark" ? "light" : "dark",
            true,
          );
        };
        toolsSlot.insertBefore(toggleBtn, toolsSlot.firstChild);
      }

      let signInProxyBtn =
        state.cachedSignInBtn && state.cachedSignInBtn.isConnected
          ? state.cachedSignInBtn
          : document.getElementById("dmusic-titlebar-signin-btn");
      if (!signInProxyBtn) {
        signInProxyBtn = el("button", null, {
          id: "dmusic-titlebar-signin-btn",
          type: "button",
          title: "Sign in to YouTube Music",
          textContent: "Sign in",
        });
        signInProxyBtn.onclick = (e) => {
          e.preventDefault();
          e.stopPropagation();
          const inv = getTauriInvoke();
          if (!inv) {
            window.__dmusicOnAuthError(
              "Tauri invoke API tidak tersedia di halaman ini",
            );
            return;
          }
          showAuthBackdrop();
          const authUrl =
            "https://accounts.google.com/ServiceLogin?service=youtube&uilel=3&passive=true&continue=" +
            encodeURIComponent(
              "https://music.youtube.com/?__dmusic_auth_done=1",
            ) +
            "&hl=en";
          inv("open_auth_popup", { theme: state.theme, url: authUrl }).catch(
            (err) => {
              window.__dmusicOnAuthError(String(err));
            },
          );
        };
        toolsSlot.appendChild(signInProxyBtn);
      }
      state.cachedSignInBtn = signInProxyBtn;

      let avatarProxyBtn =
        state.cachedAvatarBtn && state.cachedAvatarBtn.isConnected
          ? state.cachedAvatarBtn
          : document.getElementById("dmusic-titlebar-avatar-btn");
      if (!avatarProxyBtn) {
        const avImg = el("img", null, {
          id: "dmusic-titlebar-avatar-img",
          alt: "Account",
        });
        avatarProxyBtn = el(
          "button",
          null,
          {
            id: "dmusic-titlebar-avatar-btn",
            type: "button",
            title: "Account Menu",
          },
          [avImg],
        );
        avatarProxyBtn.onclick = (e) => {
          e.preventDefault();
          e.stopPropagation();
          const settingsBtn = document.querySelector(
            "ytmusic-nav-bar ytmusic-settings-button",
          );
          if (!settingsBtn) return;
          settingsBtn.style.setProperty("top", "0px", "important");
          settingsBtn.style.setProperty("left", "0px", "important");
          const baseRect = settingsBtn.getBoundingClientRect();
          const targetRect = avatarProxyBtn.getBoundingClientRect();
          settingsBtn.style.setProperty(
            "top",
            Math.round(targetRect.top - baseRect.top + 6) + "px",
            "important",
          );
          settingsBtn.style.setProperty(
            "left",
            Math.round(targetRect.left - baseRect.left) + "px",
            "important",
          );
          const clickTarget =
            settingsBtn.querySelector(
              "tp-yt-paper-icon-button, button, [role='button']",
            ) || settingsBtn;
          clickTarget.click();
        };
        toolsSlot.appendChild(avatarProxyBtn);
      }
      state.cachedAvatarBtn = avatarProxyBtn;

      const nativeSignIn = document.querySelector(
        "ytmusic-nav-bar .sign-in-link",
      );
      const wantSignIn = nativeSignIn ? "inline-flex" : "none";
      if (state.lastSignInDisplay !== wantSignIn) {
        state.lastSignInDisplay = wantSignIn;
        signInProxyBtn.style.display = wantSignIn;
      }

      const settingsBtnEl = document.querySelector(
        "ytmusic-nav-bar ytmusic-settings-button",
      );
      const nativeAvImg = settingsBtnEl
        ? settingsBtnEl.querySelector(
            "yt-img-shadow img#img, yt-img-shadow img, img.yt-img-shadow, img",
          )
        : null;
      const avatarSrc =
        nativeAvImg &&
        nativeAvImg.src &&
        /^(https?:|data:image\/(png|jpeg|webp))/i.test(nativeAvImg.src)
          ? nativeAvImg.src
          : "";
      const hasAvatar = Boolean(settingsBtnEl && avatarSrc && !nativeSignIn);
      const avatarSig = (hasAvatar ? "1|" : "0|") + avatarSrc;

      if (state.lastAvatarSig !== avatarSig) {
        state.lastAvatarSig = avatarSig;
        document.documentElement.classList.toggle(
          "dmusic-has-avatar-proxy",
          hasAvatar,
        );
        if (hasAvatar) {
          const avImg = document.getElementById("dmusic-titlebar-avatar-img");
          if (avImg && avImg.src !== avatarSrc) avImg.src = avatarSrc;
          avatarProxyBtn.style.display = "inline-flex";
          signInProxyBtn.style.display = "none";
          state.lastSignInDisplay = "none";
        } else {
          avatarProxyBtn.style.display = "none";
        }
      }

      const rightContent = navBar.querySelector(".right-content");
      const needsButtonScan =
        forcePos ||
        (rightContent &&
          rightContent.querySelector(
            "button[id^='ytm-']:not(.dmusic-nav-history-btn), [role='button'][id^='ytm-']:not(.dmusic-nav-history-btn)",
          )) ||
        topBar.querySelector(
          ":scope > button[id^='ytm-'], :scope > div > button[id^='ytm-']",
        );

      if (needsButtonScan) {
        const minLeftX = minBtn ? minBtn.getBoundingClientRect().left : 0;

        if (rightContent) {
          Array.from(
            toolsSlot.querySelectorAll(".dmusic-top-tool-btn"),
          ).forEach((existingBtn) => {
            if (isHistoryButton(existingBtn)) {
              existingBtn.classList.remove("dmusic-top-tool-btn");
              existingBtn.classList.add("dmusic-nav-history-btn");
              existingBtn.style.cssText = "";
              rightContent.appendChild(existingBtn);
              bindHistoryQuickThemeSync(existingBtn);
            } else if (!hasVisibleIcon(existingBtn)) {
              existingBtn.style.setProperty("display", "none", "important");
            }
          });

          rightContent
            .querySelectorAll("button[id^='ytm-'], [role='button'][id^='ytm-']")
            .forEach((btn) => {
              if (isHistoryButton(btn)) {
                if (!btn.classList.contains("dmusic-nav-history-btn")) {
                  btn.classList.remove("dmusic-top-tool-btn");
                  btn.classList.add("dmusic-nav-history-btn");
                  btn.style.cssText = "";
                }
                if (rightContent.lastElementChild !== btn) {
                  rightContent.appendChild(btn);
                }
                bindHistoryQuickThemeSync(btn);
                return;
              }
              if (!isMovableTopToolButton(btn, minLeftX)) return;
              if (btn.parentElement === toolsSlot) return;
              moveIntoToolsSlot(btn, toolsSlot, signInProxyBtn);
            });
        }

        topBar
          .querySelectorAll("button[id^='ytm-'], [role='button'][id^='ytm-']")
          .forEach((btn) => {
            if (btn.closest("#dmusic-titlebar-tools")) return;
            if (isHistoryButton(btn) && rightContent) {
              btn.classList.remove("dmusic-top-tool-btn");
              btn.classList.add("dmusic-nav-history-btn");
              btn.style.cssText = "";
              rightContent.appendChild(btn);
              bindHistoryQuickThemeSync(btn);
              return;
            }
            if (!isMovableTopToolButton(btn, minLeftX)) return;
            moveIntoToolsSlot(btn, toolsSlot, signInProxyBtn);
          });
      }

      if (toolsSlot.lastElementChild !== avatarProxyBtn) {
        if (signInProxyBtn.parentElement === toolsSlot) {
          toolsSlot.appendChild(signInProxyBtn);
        }
        toolsSlot.appendChild(avatarProxyBtn);
      }

      syncTitlebarOverlayPositions(
        topBar,
        minBtn,
        logoWrap,
        toolsSlot,
        forcePos,
      );

      if (!state.resizeListenerInstalled) {
        state.resizeListenerInstalled = true;
        let resizeRaf = 0;
        window.addEventListener(
          "resize",
          () => {
            if (resizeRaf) return;
            resizeRaf = requestAnimationFrame(() => {
              resizeRaf = 0;
              state.lastToolsRight = -1;
              const found = findTopBarAndMinimizeButton(true);
              syncTitlebarOverlayPositions(
                found.topBar,
                found.minBtn,
                state.cachedLogoWrap,
                state.cachedToolsSlot,
                true,
              );
            });
          },
          { passive: true },
        );
      }
    }

    /* =========================================================================
       GLOBAL D-MUSIC THEME STYLESHEET
       ========================================================================= */
    function injectGlobalDMusicTheme() {
      if (document.getElementById("dmusic-global-theme-css")) return;
      const style = document.createElement("style");
      style.id = "dmusic-global-theme-css";
      style.appendChild(
        document.createTextNode(
          [
            ':root[data-dmusic-theme="dark"], html[data-dmusic-theme="dark"], body[data-dmusic-theme="dark"] {',
            "  color-scheme: dark;",
            "  --dm-bg: #09090d;",
            "  --dm-bg-2: #0f0f15;",
            "  --dm-surface: #15151e;",
            "  --dm-surface-elevated: #1b1b26;",
            "  --dm-surface-hover: #222230;",
            "  --dm-glass: rgba(16, 16, 23, 0.94);",
            "  --dm-glass-strong: rgba(14, 14, 20, 0.98);",
            "  --dm-history-bg: rgba(16, 16, 23, 0.97);",
            "  --dm-history-card: #1c1c27;",
            "  --dm-history-card-hover: #252536;",
            "  --dm-history-input: #0e0e14;",
            "  --dm-history-active-bg: rgba(255, 42, 109, 0.16);",
            "  --dm-border: rgba(255, 42, 109, 0.26);",
            "  --dm-border-subtle: rgba(255, 255, 255, 0.09);",
            "  --dm-slider-rail: rgba(255, 255, 255, 0.16);",
            "  --dm-text: #f5f5f8;",
            "  --dm-text-muted: #9898a8;",
            "  --dm-text-dim: #666676;",
            "  --dm-accent: #ff2a6d;",
            "  --dm-accent-hover: #ff4782;",
            "  --dm-accent-deep: #e11d48;",
            "  --dm-accent-soft: rgba(255, 42, 109, 0.16);",
            "  --dm-accent-glow: rgba(255, 42, 109, 0.34);",
            "  --dm-lyric-active: #ffffff;",
            "  --dm-shadow: 0 10px 28px rgba(0, 0, 0, 0.56);",
            "  --dm-hero-glow: radial-gradient(ellipse 85% 42% at 48% 0%, rgba(255, 42, 109, 0.15) 0%, rgba(225, 29, 72, 0.05) 45%, transparent 78%);",
            "}",

            ':root[data-dmusic-theme="light"], html[data-dmusic-theme="light"], body[data-dmusic-theme="light"] {',
            "  color-scheme: light;",
            "  --dm-bg: #f4ede2;",
            "  --dm-bg-2: #ebe2d4;",
            "  --dm-surface: #faf5ed;",
            "  --dm-surface-elevated: #fcf8f2;",
            "  --dm-surface-hover: #efe5d6;",
            "  --dm-glass: rgba(250, 245, 237, 0.95);",
            "  --dm-glass-strong: rgba(250, 245, 237, 0.99);",
            "  --dm-history-bg: rgba(250, 245, 237, 0.98);",
            "  --dm-history-card: #f2e9dc;",
            "  --dm-history-card-hover: #e8dcc8;",
            "  --dm-history-input: #f6f0e6;",
            "  --dm-history-active-bg: rgba(214, 28, 90, 0.12);",
            "  --dm-border: rgba(214, 28, 90, 0.28);",
            "  --dm-border-subtle: rgba(65, 48, 36, 0.13);",
            "  --dm-slider-rail: rgba(65, 48, 36, 0.22);",
            "  --dm-text: #231d19;",
            "  --dm-text-muted: #695e56;",
            "  --dm-text-dim: #8c7f75;",
            "  --dm-accent: #d61c5a;",
            "  --dm-accent-hover: #be144d;",
            "  --dm-accent-deep: #b01045;",
            "  --dm-accent-soft: rgba(214, 28, 90, 0.13);",
            "  --dm-accent-glow: rgba(214, 28, 90, 0.24);",
            "  --dm-lyric-active: #d61c5a;",
            "  --dm-shadow: 0 10px 26px rgba(56, 42, 28, 0.14);",
            "  --dm-hero-glow: radial-gradient(ellipse 85% 42% at 48% 0%, rgba(214, 28, 90, 0.08) 0%, rgba(218, 175, 125, 0.09) 48%, transparent 80%);",
            "}",

            ":root, html, body, ytmusic-app, ytmusic-app-layout, [dark], [light] {",
            "  --yt-spec-base-background: var(--dm-bg) !important;",
            "  --yt-spec-raised-background: var(--dm-surface) !important;",
            "  --yt-spec-menu-background: var(--dm-surface-elevated) !important;",
            "  --yt-spec-general-background-a: var(--dm-bg) !important;",
            "  --yt-spec-general-background-b: var(--dm-bg-2) !important;",
            "  --yt-spec-general-background-c: var(--dm-surface) !important;",
            "  --yt-spec-brand-background-solid: var(--dm-bg) !important;",
            "  --yt-spec-brand-background-primary: var(--dm-bg) !important;",
            "  --yt-spec-brand-background-secondary: var(--dm-surface) !important;",
            "  --yt-spec-text-primary: var(--dm-text) !important;",
            "  --yt-spec-text-primary-inverse: #ffffff !important;",
            "  --yt-spec-text-secondary: var(--dm-text-muted) !important;",
            "  --yt-spec-text-disabled: var(--dm-text-dim) !important;",
            "  --yt-spec-icon-active-other: var(--dm-text) !important;",
            "  --yt-spec-icon-inactive: var(--dm-text-muted) !important;",
            "  --yt-spec-icon-disabled: var(--dm-text-dim) !important;",
            "  --yt-spec-badge-chip-background: var(--dm-surface) !important;",
            "  --yt-spec-10-percent-layer: var(--dm-surface-hover) !important;",
            "  --yt-spec-outline: var(--dm-border-subtle) !important;",
            "  --yt-spec-call-to-action: var(--dm-accent) !important;",
            "  --yt-spec-static-brand-red: var(--dm-accent) !important;",
            "  --yt-spec-brand-button-background: var(--dm-accent) !important;",
            "  --ytmusic-color-white1: var(--dm-text) !important;",
            "  --ytmusic-color-white1-alpha10: var(--dm-surface-hover) !important;",
            "  --ytmusic-color-white1-alpha15: var(--dm-surface-hover) !important;",
            "  --ytmusic-color-white1-alpha20: var(--dm-border) !important;",
            "  --ytmusic-color-white1-alpha30: var(--dm-text-dim) !important;",
            "  --ytmusic-color-white1-alpha50: var(--dm-text-muted) !important;",
            "  --ytmusic-color-white1-alpha70: var(--dm-text-muted) !important;",
            "  --ytmusic-color-black1: var(--dm-bg) !important;",
            "  --ytmusic-color-black4: var(--dm-surface) !important;",
            "  --ytmusic-nav-bar-background: var(--dm-glass) !important;",
            "  --ytmusic-search-background: var(--dm-surface) !important;",
            "}",

            "ytmusic-cast-button, #cast-button, .cast-button, tp-yt-paper-icon-button.cast-button {",
            "  display: none !important;",
            "  visibility: hidden !important;",
            "  width: 0 !important;",
            "  height: 0 !important;",
            "  margin: 0 !important;",
            "  padding: 0 !important;",
            "  pointer-events: none !important;",
            "}",
            "ytmusic-nav-bar .left-content a, #dmusic-brand-badge { display: none !important; }",
            "ytmusic-nav-bar .left-content { min-width: auto !important; width: auto !important; padding-right: 4px !important; }",
            "ytmusic-nav-bar .sign-in-link, ytmusic-nav-bar a.sign-in-link { display: none !important; }",
            "html.dmusic-has-avatar-proxy ytmusic-nav-bar ytmusic-settings-button { position: fixed !important; right: auto !important; bottom: auto !important; opacity: 0 !important; pointer-events: none !important; width: 24px !important; height: 24px !important; margin: 0 !important; padding: 0 !important; overflow: hidden !important; z-index: 1 !important; }",
            "html.dmusic-has-avatar-proxy ytmusic-nav-bar ytmusic-settings-button tp-yt-paper-icon-button, html.dmusic-has-avatar-proxy ytmusic-nav-bar ytmusic-settings-button button { width: 24px !important; height: 24px !important; margin: 0 !important; padding: 0 !important; }",
            "#dmusic-titlebar-avatar-btn { width: 24px; height: 24px; min-width: 24px; max-width: 24px; padding: 0; margin: 0 0 0 2px; border-radius: 50%; border: 1.5px solid var(--dm-border); background: var(--dm-surface); display: none; align-items: center; justify-content: center; overflow: hidden; cursor: pointer; flex-shrink: 0; box-shadow: 0 1px 4px rgba(0, 0, 0, 0.25); transition: border-color 0.12s ease, box-shadow 0.12s ease, transform 0.08s ease; }",
            "#dmusic-titlebar-avatar-btn:hover { border-color: var(--dm-accent); box-shadow: 0 0 0 2px var(--dm-accent-soft); }",
            "#dmusic-titlebar-avatar-btn:active { transform: scale(0.92); }",
            "#dmusic-titlebar-avatar-btn img { width: 100%; height: 100%; object-fit: cover; border-radius: 50%; display: block; pointer-events: none; }",

            "html, body, ytmusic-app { background: var(--dm-bg) !important; color: var(--dm-text) !important; }",
            "ytmusic-app-layout {",
            "  background-color: var(--dm-bg) !important;",
            "  background-image: var(--dm-hero-glow) !important;",
            "  background-repeat: no-repeat !important;",
            "}",
            "ytmusic-browse-response #background,",
            "ytmusic-browse-response .background-gradient,",
            "ytmusic-fullbleed-thumbnail-renderer,",
            "ytmusic-fullbleed-thumbnail-renderer .image,",
            "ytmusic-immersion-header-renderer .background-gradient,",
            "ytmusic-detail-header-renderer,",
            "ytmusic-responsive-header-renderer,",
            "#header-background { background: transparent !important; background-image: none !important; }",
            "ytmusic-fullbleed-thumbnail-renderer { opacity: 0 !important; pointer-events: none !important; }",

            "button, [role='button'], ytmusic-responsive-list-item-renderer, ytmusic-chip-cloud-chip-renderer a { touch-action: manipulation; }",

            "#ytm-custom-titlebar, #dmusic-titlebar, #ytm-titlebar, .dmusic-window-bar {",
            "  background: var(--dm-bg) !important;",
            "  color: var(--dm-accent) !important;",
            "  border-bottom: 1px solid var(--dm-border-subtle) !important;",
            "}",
            "#ytm-custom-titlebar button, #dmusic-titlebar button, #ytm-titlebar button, .dmusic-window-bar button {",
            "  color: var(--dm-accent) !important;",
            "}",
            "#ytm-custom-titlebar button svg, #dmusic-titlebar button svg, #ytm-titlebar button svg, .dmusic-window-bar button svg {",
            "  color: var(--dm-accent) !important;",
            "  stroke: var(--dm-accent) !important;",
            "}",
            "#ytm-custom-titlebar #ytm-titlebar-back-btn {",
            "  background: var(--dm-surface) !important;",
            "  border: 1px solid var(--dm-border) !important;",
            "  color: var(--dm-accent) !important;",
            "  border-radius: 999px !important;",
            "  padding: 0 12px !important;",
            "}",
            "#ytm-custom-titlebar #ytm-titlebar-back-btn:hover {",
            "  background: var(--dm-accent-soft) !important;",
            "  border-color: var(--dm-accent) !important;",
            "}",
            "#dmusic-titlebar-logo {",
            "  position: absolute !important;",
            "  left: 12px !important;",
            "  top: 50% !important;",
            "  transform: translateY(-50%) !important;",
            "  height: 22px !important;",
            "  display: flex !important;",
            "  align-items: center !important;",
            "  justify-content: center !important;",
            "  visibility: visible !important;",
            "  opacity: 1 !important;",
            "  pointer-events: none !important;",
            "  user-select: none !important;",
            "  z-index: 2147483647 !important;",
            "}",
            "#dmusic-titlebar-tools {",
            "  position: absolute !important;",
            "  top: 50% !important;",
            "  transform: translateY(-50%) !important;",
            "  right: 140px;",
            "  height: 26px !important;",
            "  display: flex !important;",
            "  flex-direction: row !important;",
            "  align-items: center !important;",
            "  justify-content: flex-end !important;",
            "  gap: 6px !important;",
            "  flex-wrap: nowrap !important;",
            "  visibility: visible !important;",
            "  opacity: 1 !important;",
            "  pointer-events: auto !important;",
            "  z-index: 2147483647 !important;",
            "}",
            "#dmusic-titlebar-tools, #dmusic-titlebar-tools * { animation: none !important; box-sizing: border-box !important; }",
            "#dmusic-theme-toggle-btn {",
            "  height: 22px !important;",
            "  padding: 0 9px !important;",
            "  border-radius: 999px !important;",
            "  border: 1px solid var(--dm-border) !important;",
            "  background: var(--dm-surface) !important;",
            "  color: var(--dm-accent) !important;",
            "  display: inline-flex !important;",
            "  align-items: center !important;",
            "  gap: 5px !important;",
            "  cursor: pointer !important;",
            "  flex-shrink: 0 !important;",
            "  white-space: nowrap !important;",
            "  transition: background-color 0.1s ease, border-color 0.1s ease, transform 0.08s ease !important;",
            "}",
            "#dmusic-theme-toggle-btn:hover { background: var(--dm-accent-soft) !important; border-color: var(--dm-accent) !important; }",
            "#dmusic-theme-toggle-btn:active { transform: scale(0.95) !important; }",
            "#dmusic-titlebar-tools .dmusic-top-tool-btn {",
            "  background: transparent !important;",
            "  border: 1px solid transparent !important;",
            "  color: var(--dm-accent) !important;",
            "  width: 24px !important;",
            "  height: 24px !important;",
            "  min-width: 24px !important;",
            "  max-width: 24px !important;",
            "  flex: 0 0 24px !important;",
            "  padding: 0 !important;",
            "  margin: 0 !important;",
            "  border-radius: 6px !important;",
            "  display: inline-flex !important;",
            "  visibility: visible !important;",
            "  opacity: 1 !important;",
            "  cursor: pointer !important;",
            "  transition: background-color 0.1s ease, border-color 0.1s ease, transform 0.08s ease !important;",
            "}",
            "#dmusic-titlebar-tools .dmusic-top-tool-btn:empty { display: none !important; width: 0 !important; height: 0 !important; border: none !important; }",
            "#dmusic-titlebar-tools .dmusic-top-tool-btn:hover { background: var(--dm-accent-soft) !important; border-color: var(--dm-border) !important; }",
            "#dmusic-titlebar-tools .dmusic-top-tool-btn:active { transform: scale(0.92) !important; }",
            "#dmusic-titlebar-tools .dmusic-top-tool-btn svg {",
            "  width: 14px !important;",
            "  height: 14px !important;",
            "  display: block !important;",
            "  visibility: visible !important;",
            "  opacity: 1 !important;",
            "  stroke: var(--dm-accent) !important;",
            "  color: var(--dm-accent) !important;",
            "  flex-shrink: 0 !important;",
            "}",
            ".dmusic-window-bar #dmusic-titlebar-tools #dmusic-titlebar-signin-btn {",
            "  height: 22px !important;",
            "  padding: 0 10px !important;",
            "  border-radius: 999px !important;",
            "  color: #ffffff !important;",
            "  background: var(--dm-accent) !important;",
            "  border: none !important;",
            "  font-size: 10.5px !important;",
            "  font-weight: 700 !important;",
            "  letter-spacing: 0.2px !important;",
            "  line-height: 1 !important;",
            "  align-items: center !important;",
            "  justify-content: center !important;",
            "  cursor: pointer !important;",
            "  flex-shrink: 0 !important;",
            "  white-space: nowrap !important;",
            "  box-shadow: 0 2px 6px var(--dm-accent-glow) !important;",
            "  transition: background-color 0.1s ease, transform 0.08s ease !important;",
            "}",
            ".dmusic-window-bar #dmusic-titlebar-tools #dmusic-titlebar-signin-btn:hover { background: var(--dm-accent-hover) !important; }",
            ".dmusic-window-bar #dmusic-titlebar-tools #dmusic-titlebar-signin-btn:active { transform: scale(0.95) !important; }",

            ".dmusic-nav-history-btn {",
            "  width: 36px !important;",
            "  height: 36px !important;",
            "  min-width: 36px !important;",
            "  padding: 0 !important;",
            "  margin: 0 0 0 6px !important;",
            "  border-radius: 50% !important;",
            "  background: var(--dm-surface) !important;",
            "  border: 1px solid var(--dm-border) !important;",
            "  color: var(--dm-accent) !important;",
            "  display: inline-flex !important;",
            "  align-items: center !important;",
            "  justify-content: center !important;",
            "  cursor: pointer !important;",
            "  flex-shrink: 0 !important;",
            "  transition: background-color 0.1s ease, border-color 0.1s ease, transform 0.08s ease !important;",
            "}",
            ".dmusic-nav-history-btn:hover { background: var(--dm-accent-soft) !important; border-color: var(--dm-accent) !important; }",
            ".dmusic-nav-history-btn:active { transform: scale(0.92) !important; }",
            ".dmusic-nav-history-btn svg { width: 18px !important; height: 18px !important; stroke: var(--dm-accent) !important; color: var(--dm-accent) !important; }",

            ".dmusic-history-panel {",
            "  background: var(--dm-history-bg) !important;",
            "  backdrop-filter: blur(12px) saturate(135%) !important;",
            "  color: var(--dm-text) !important;",
            "  border: 1px solid var(--dm-border) !important;",
            "  box-shadow: var(--dm-shadow) !important;",
            "  contain: layout style;",
            "}",
            ".dmusic-history-panel .dmusic-history-surface-clear { background: transparent !important; border-color: var(--dm-border-subtle) !important; }",
            ".dmusic-history-panel .dmusic-history-heading { color: var(--dm-text) !important; }",
            ".dmusic-history-panel .dmusic-history-badge { background: var(--dm-accent-soft) !important; color: var(--dm-accent) !important; border: 1px solid var(--dm-border) !important; }",
            ".dmusic-history-panel .dmusic-history-btn {",
            "  background: var(--dm-surface-elevated) !important;",
            "  color: var(--dm-text) !important;",
            "  border: 1px solid var(--dm-border-subtle) !important;",
            "  transition: background-color 0.1s ease, border-color 0.1s ease, color 0.1s ease, transform 0.08s ease !important;",
            "}",
            ".dmusic-history-panel .dmusic-history-btn:hover { background: var(--dm-accent-soft) !important; color: var(--dm-accent) !important; border-color: var(--dm-accent) !important; }",
            ".dmusic-history-panel .dmusic-history-btn:active { transform: scale(0.94) !important; }",
            ".dmusic-history-panel .dmusic-history-btn svg { color: currentColor !important; stroke: currentColor !important; }",
            ".dmusic-history-panel .dmusic-history-input { background: var(--dm-history-input) !important; color: var(--dm-text) !important; border: 1px solid var(--dm-border-subtle) !important; }",
            ".dmusic-history-panel .dmusic-history-input::placeholder { color: var(--dm-text-muted) !important; }",
            ".dmusic-history-panel .dmusic-history-input:focus { border-color: var(--dm-accent) !important; box-shadow: 0 0 0 2px var(--dm-accent-soft) !important; outline: none !important; }",
            ".dmusic-history-panel .dmusic-history-item { background: var(--dm-history-card) !important; border: 1px solid var(--dm-border-subtle) !important; transition: background-color 0.1s ease, border-color 0.1s ease !important; }",
            ".dmusic-history-panel .dmusic-history-item:hover { background: var(--dm-history-card-hover) !important; border-color: var(--dm-border) !important; }",
            ".dmusic-history-panel .dmusic-history-item.dmusic-history-item-active { background: var(--dm-history-active-bg) !important; border: 1px solid var(--dm-accent) !important; }",
            ".dmusic-history-panel .dmusic-history-title { color: var(--dm-text) !important; }",
            ".dmusic-history-panel .dmusic-history-item.dmusic-history-item-active .dmusic-history-title { color: var(--dm-accent) !important; }",
            ".dmusic-history-panel .dmusic-history-sub { color: var(--dm-text-muted) !important; }",
            ".dmusic-history-panel .dmusic-history-time { color: var(--dm-text-dim) !important; }",
            ".dmusic-history-panel .dmusic-history-empty { color: var(--dm-text-muted) !important; }",
            ".dmusic-history-panel ::-webkit-scrollbar-thumb { background: var(--dm-border) !important; }",
            ".dmusic-history-panel ::-webkit-scrollbar-thumb:hover { background: var(--dm-accent) !important; }",

            "ytmusic-nav-bar, #nav-bar-background { background: var(--dm-glass) !important; backdrop-filter: blur(12px) saturate(135%) !important; border-bottom: 1px solid var(--dm-border-subtle) !important; }",
            "ytmusic-nav-bar yt-icon, ytmusic-nav-bar tp-yt-paper-icon-button, ytmusic-nav-bar button:not(.dmusic-nav-history-btn) { color: var(--dm-text) !important; fill: currentColor !important; }",
            "ytmusic-search-box { --ytmusic-search-box-background: var(--dm-surface) !important; }",
            "ytmusic-search-box .search-box { background: var(--dm-surface) !important; border: 1px solid var(--dm-border-subtle) !important; border-radius: 12px !important; box-shadow: none !important; transition: border-color 0.12s ease, box-shadow 0.12s ease !important; }",
            "ytmusic-search-box[has-focus] .search-box, ytmusic-search-box .search-box:focus-within { border-color: var(--dm-accent) !important; box-shadow: 0 0 0 3px var(--dm-accent-soft) !important; }",
            "ytmusic-search-box input { color: var(--dm-text) !important; }",
            "ytmusic-search-box input::placeholder { color: var(--dm-text-muted) !important; }",
            "ytmusic-search-box #suggestion-list, ytmusic-search-suggestions-section { background: var(--dm-surface-elevated) !important; border: 1px solid var(--dm-border) !important; border-radius: 12px !important; box-shadow: var(--dm-shadow) !important; }",
            "ytmusic-search-suggestion { color: var(--dm-text) !important; }",
            "ytmusic-search-suggestion:hover, ytmusic-search-suggestion[selected] { background: var(--dm-accent-soft) !important; }",

            "#guide, #guide-wrapper, ytmusic-guide-renderer, #mini-guide, ytmusic-guide-section-renderer { background: var(--dm-bg-2) !important; border-right: 1px solid var(--dm-border-subtle) !important; }",
            "#guide yt-icon, #mini-guide yt-icon { color: var(--dm-text-muted) !important; fill: currentColor !important; }",
            "ytmusic-guide-entry-renderer tp-yt-paper-item { border-radius: 12px !important; color: var(--dm-text-muted) !important; transition: background-color 0.1s ease, color 0.1s ease !important; }",
            "ytmusic-guide-entry-renderer tp-yt-paper-item:hover { background: var(--dm-surface-hover) !important; color: var(--dm-text) !important; }",
            "ytmusic-guide-entry-renderer[active] tp-yt-paper-item { background: var(--dm-accent-soft) !important; color: var(--dm-accent) !important; font-weight: 700 !important; }",
            "ytmusic-guide-entry-renderer[active] yt-icon { color: var(--dm-accent) !important; }",
            "ytmusic-guide-signin-promo-renderer { background: var(--dm-surface) !important; border: 1px solid var(--dm-border-subtle) !important; border-radius: 14px !important; }",

            "ytmusic-chip-cloud-chip-renderer a.ytmusic-chip-cloud-chip-renderer { background: var(--dm-surface) !important; border: 1px solid var(--dm-border-subtle) !important; color: var(--dm-text) !important; border-radius: 999px !important; transition: background-color 0.1s ease, border-color 0.1s ease, transform 0.08s ease !important; }",
            "ytmusic-chip-cloud-chip-renderer a.ytmusic-chip-cloud-chip-renderer:hover { background: var(--dm-accent-soft) !important; border-color: var(--dm-accent) !important; }",
            "ytmusic-chip-cloud-chip-renderer a.ytmusic-chip-cloud-chip-renderer:active { transform: scale(0.95) !important; }",
            "ytmusic-chip-cloud-chip-renderer[is-selected] a.ytmusic-chip-cloud-chip-renderer { background: var(--dm-accent) !important; border-color: var(--dm-accent) !important; color: #ffffff !important; font-weight: 700 !important; box-shadow: 0 3px 10px var(--dm-accent-glow) !important; }",

            "ytmusic-carousel-shelf-basic-header-renderer .title, ytmusic-shelf-renderer .title, ytmusic-two-row-item-renderer .title, ytmusic-responsive-list-item-renderer .title { color: var(--dm-text) !important; }",
            "ytmusic-carousel-shelf-basic-header-renderer .strapline, ytmusic-two-row-item-renderer .subtitle, ytmusic-responsive-list-item-renderer .secondary-flex-columns { color: var(--dm-text-muted) !important; }",
            "ytmusic-responsive-list-item-renderer { border-radius: 10px !important; transition: background-color 0.1s ease, transform 0.08s ease !important; }",
            "ytmusic-responsive-list-item-renderer:hover { background: var(--dm-surface-hover) !important; }",
            "ytmusic-responsive-list-item-renderer:active { transform: scale(0.992) !important; }",
            "ytmusic-responsive-list-item-renderer[play-button-state='playing'], ytmusic-responsive-list-item-renderer[play-button-state='paused'] { background: var(--dm-accent-soft) !important; }",
            "ytmusic-responsive-list-item-renderer[play-button-state='playing'] .title { color: var(--dm-accent) !important; }",

            "yt-button-renderer button, button.yt-spec-button-shape-next { border-radius: 999px !important; border-color: var(--dm-border) !important; color: var(--dm-text) !important; transition: background-color 0.1s ease, border-color 0.1s ease, transform 0.08s ease !important; }",
            "yt-button-renderer button:hover, button.yt-spec-button-shape-next:hover { background: var(--dm-accent-soft) !important; border-color: var(--dm-accent) !important; }",
            "yt-button-renderer button:active, button.yt-spec-button-shape-next:active { transform: scale(0.95) !important; }",

            "ytmusic-player-bar yt-icon, ytmusic-player-bar tp-yt-paper-icon-button, ytmusic-player-bar button { color: var(--dm-text) !important; fill: currentColor !important; }",
            "ytmusic-player-bar #play-pause-button { background: var(--dm-accent-soft) !important; border-radius: 50% !important; color: var(--dm-accent) !important; transition: background-color 0.1s ease, color 0.1s ease, transform 0.08s ease !important; }",
            "ytmusic-player-bar #play-pause-button:hover { background: var(--dm-accent) !important; color: #ffffff !important; }",
            "ytmusic-player-bar #play-pause-button:active { transform: scale(0.92) !important; }",
            "ytmusic-player-bar ytmusic-like-button-renderer #button-shape-like button[aria-pressed='true'] { color: var(--dm-accent) !important; }",
            "ytmusic-player-bar .time-info { color: var(--dm-text-muted) !important; }",

            "tp-yt-paper-slider#progress-bar {",
            "  --paper-slider-height: 4px !important;",
            "  --paper-slider-active-color: var(--dm-accent) !important;",
            "  --paper-slider-secondary-color: var(--dm-accent-soft) !important;",
            "  --paper-slider-knob-color: var(--dm-accent) !important;",
            "  --paper-slider-knob-start-color: var(--dm-accent) !important;",
            "  --paper-slider-knob-start-border-color: #ffffff !important;",
            "  --paper-slider-container-color: var(--dm-slider-rail) !important;",
            "  overflow: visible !important;",
            "  cursor: pointer !important;",
            "}",
            "tp-yt-paper-slider#progress-bar:hover, tp-yt-paper-slider#progress-bar[dragging] { --paper-slider-height: 6px !important; }",
            "tp-yt-paper-slider#progress-bar #sliderContainer { height: 20px !important; margin: 0 !important; cursor: pointer !important; }",
            "tp-yt-paper-slider#progress-bar #sliderBar { left: 0 !important; right: 0 !important; width: 100% !important; top: 8px !important; height: 4px !important; border-radius: 999px !important; background: var(--dm-slider-rail) !important; transition: height 0.1s ease, top 0.1s ease !important; }",
            "tp-yt-paper-slider#progress-bar:hover #sliderBar, tp-yt-paper-slider#progress-bar[dragging] #sliderBar { top: 7px !important; height: 6px !important; }",
            "tp-yt-paper-slider#progress-bar #primaryProgress { background: linear-gradient(90deg, var(--dm-accent-deep), var(--dm-accent)) !important; border-radius: 999px !important; }",
            "tp-yt-paper-slider#progress-bar #sliderKnob { width: 28px !important; height: 28px !important; top: -4px !important; margin-left: -14px !important; display: flex !important; align-items: center !important; justify-content: center !important; background: transparent !important; opacity: 1 !important; visibility: visible !important; cursor: grab !important; z-index: 30 !important; }",
            "tp-yt-paper-slider#progress-bar[dragging] #sliderKnob { cursor: grabbing !important; }",
            "tp-yt-paper-slider#progress-bar .slider-knob-inner { width: 14px !important; height: 14px !important; border-radius: 50% !important; background: var(--dm-accent) !important; border: 2px solid #ffffff !important; box-shadow: 0 2px 6px var(--dm-accent-glow) !important; box-sizing: border-box !important; transition: transform 0.1s ease !important; }",
            "tp-yt-paper-slider#progress-bar:hover .slider-knob-inner, tp-yt-paper-slider#progress-bar[dragging] .slider-knob-inner { transform: scale(1.22) !important; }",
            "ytmusic-player-bar #hover-time-info { background: var(--dm-surface-elevated) !important; color: var(--dm-text) !important; border: 1px solid var(--dm-border) !important; border-radius: 6px !important; padding: 2px 7px !important; font-size: 11px !important; font-weight: 700 !important; box-shadow: var(--dm-shadow) !important; top: -28px !important; }",

            "ytmusic-popup-container { z-index: 10000 !important; }",
            "ytmusic-popup-container, tp-yt-iron-dropdown, ytd-multi-page-menu-renderer, ytmusic-multi-page-menu-renderer { --yt-spec-menu-background: var(--dm-glass-strong) !important; --yt-spec-raised-background: var(--dm-surface) !important; --yt-spec-text-primary: var(--dm-text) !important; --yt-spec-text-secondary: var(--dm-text-muted) !important; --yt-spec-call-to-action: var(--dm-accent) !important; --yt-spec-themed-blue: var(--dm-accent) !important; --yt-spec-10-percent-layer: var(--dm-accent-soft) !important; --yt-spec-outline: var(--dm-border-subtle) !important; --ytd-multi-page-menu-background-color: transparent !important; --iron-dropdown-background: transparent !important; }",
            "tp-yt-paper-listbox, ytmusic-menu-popup-renderer, tp-yt-iron-dropdown { background: var(--dm-glass-strong) !important; backdrop-filter: blur(12px) saturate(135%) !important; color: var(--dm-text) !important; border: 1px solid var(--dm-border) !important; border-radius: 12px !important; box-shadow: var(--dm-shadow) !important; overflow: hidden !important; }",
            "tp-yt-iron-dropdown ytmusic-menu-popup-renderer, tp-yt-iron-dropdown tp-yt-paper-listbox { background: transparent !important; border: none !important; box-shadow: none !important; }",
            "ytd-multi-page-menu-renderer, ytd-multi-page-menu-renderer #container, ytd-multi-page-menu-renderer #header, ytd-multi-page-menu-renderer #sections, ytd-multi-page-menu-renderer #submenu, ytd-multi-page-menu-renderer #submenu-container, ytmusic-multi-page-menu-renderer { background: transparent !important; color: var(--dm-text) !important; }",
            "ytd-active-account-header-renderer, ytd-simple-menu-header-renderer, ytd-account-item-section-header-renderer { background: var(--dm-surface) !important; border-bottom: 1px solid var(--dm-border-subtle) !important; color: var(--dm-text) !important; }",
            "ytd-active-account-header-renderer #account-name, ytd-simple-menu-header-renderer #title { color: var(--dm-text) !important; }",
            "ytd-active-account-header-renderer #channel-handle, ytd-active-account-header-renderer #email, ytd-account-item-renderer #secondary-text { color: var(--dm-text-muted) !important; }",
            "ytd-active-account-header-renderer a, ytd-active-account-header-renderer #manage-account a, ytd-active-account-header-renderer #manage-account { color: var(--dm-accent) !important; }",
            "ytd-active-account-header-renderer a:hover, ytd-active-account-header-renderer #manage-account a:hover { color: var(--dm-accent-hover) !important; }",
            "yt-multi-page-menu-section-renderer, ytd-account-section-list-renderer, ytd-account-item-section-renderer { background: transparent !important; border-top: 1px solid var(--dm-border-subtle) !important; border-bottom: none !important; }",
            "yt-multi-page-menu-section-renderer:first-child { border-top: none !important; }",
            "ytd-compact-link-renderer, ytd-compact-link-renderer a#endpoint, ytd-compact-link-renderer tp-yt-paper-item, ytd-toggle-theme-compact-link-renderer, ytd-account-item-renderer, ytd-account-item-renderer tp-yt-paper-icon-item, ytmusic-menu-service-item-renderer, ytmusic-menu-navigation-item-renderer { color: var(--dm-text) !important; background: transparent !important; border-radius: 8px !important; transition: background-color 0.1s ease, color 0.1s ease !important; }",
            "ytd-compact-link-renderer a#endpoint:hover, ytd-compact-link-renderer tp-yt-paper-item:hover, ytd-compact-link-renderer:hover, ytd-toggle-theme-compact-link-renderer:hover, ytd-account-item-renderer:hover, ytd-account-item-renderer tp-yt-paper-icon-item:hover, ytmusic-menu-service-item-renderer:hover, ytmusic-menu-navigation-item-renderer:hover { background: var(--dm-accent-soft) !important; color: var(--dm-accent) !important; }",
            "ytd-compact-link-renderer #label, ytd-compact-link-renderer yt-formatted-string, ytd-account-item-renderer #title, ytd-toggle-theme-compact-link-renderer #label { color: inherit !important; }",
            "ytd-compact-link-renderer yt-icon, ytd-compact-link-renderer #right-icon, ytd-simple-menu-header-renderer tp-yt-paper-icon-button, ytd-simple-menu-header-renderer yt-icon, ytmusic-menu-service-item-renderer yt-icon, ytmusic-menu-navigation-item-renderer yt-icon { color: var(--dm-text-muted) !important; fill: currentColor !important; }",
            "ytd-compact-link-renderer:hover yt-icon, ytd-compact-link-renderer:hover #right-icon, ytd-compact-link-renderer a#endpoint:hover yt-icon, ytd-compact-link-renderer tp-yt-paper-item:hover yt-icon { color: var(--dm-accent) !important; }",

            "#ytm-studio-drawer { background: var(--dm-glass-strong) !important; color: var(--dm-text) !important; border-left: 1px solid var(--dm-border) !important; }",
            "#ytm-studio-drawer h2, #ytm-studio-drawer h3, #ytm-studio-drawer label, #ytm-studio-drawer span { color: var(--dm-text) !important; }",
            "#ytm-studio-drawer input[type='checkbox'] { accent-color: var(--dm-accent) !important; }",

            "::-webkit-scrollbar { width: 7px; height: 7px; }",
            "::-webkit-scrollbar-track { background: transparent; }",
            "::-webkit-scrollbar-thumb { background: var(--dm-border); border-radius: 999px; }",
            "::-webkit-scrollbar-thumb:hover { background: var(--dm-accent); }",
          ].join("\n"),
        ),
      );
      (document.head || document.documentElement).appendChild(style);
    }

    function pbModeSel(modeClass, sub = "") {
      return (
        "html." +
        modeClass +
        " body ytmusic-app ytmusic-player-bar#player-bar" +
        sub +
        ", html." +
        modeClass +
        " body ytmusic-app ytmusic-player-bar.ytmusic-app" +
        sub
      );
    }

    function pbActiveSel(sub = "") {
      return (
        pbModeSel("dmusic-mode-full", sub) +
        ", " +
        pbModeSel("dmusic-mode-split", sub)
      );
    }

    function injectLayoutModeStyles() {
      if (document.getElementById("dmusic-right-panel-layout-css")) return;
      const style = document.createElement("style");
      style.id = "dmusic-right-panel-layout-css";
      const splitColW = "calc(100vw - " + TOTAL_RIGHT_RESERVE + "px)";
      const splitPlayerW = "calc(100vw - " + (TOTAL_RIGHT_RESERVE + 14) + "px)";
      const fullPlayerW = "calc(100vw - 28px)";

      style.appendChild(
        document.createTextNode(
          [
            "html.dmusic-watch-hidden body ytmusic-app ytmusic-player-page {",
            "  visibility: hidden !important;",
            "  opacity: 0 !important;",
            "  pointer-events: none !important;",
            "  position: fixed !important;",
            "  top: 0 !important;",
            "  left: -200vw !important;",
            "  width: 420px !important;",
            "  height: 900px !important;",
            "  z-index: -9999 !important;",
            "}",

            pbModeSel("dmusic-mode-idle", "") +
              ", html.dmusic-mode-idle body ytmusic-app #player-bar-background { display: none !important; }",

            "html.dmusic-mode-split body ytmusic-app, html.dmusic-mode-split body ytmusic-app-layout { width: " +
              splitColW +
              " !important; max-width: " +
              splitColW +
              " !important; overflow-x: hidden !important; }",
            "html.dmusic-mode-split body ytmusic-app ytmusic-nav-bar, html.dmusic-mode-split body ytmusic-app #nav-bar-background { width: " +
              splitColW +
              " !important; max-width: " +
              splitColW +
              " !important; right: auto !important; }",
            "html.dmusic-mode-split body ytmusic-app-layout > #content { right: " +
              TOTAL_RIGHT_RESERVE +
              "px !important; }",

            "html.dmusic-mode-full body ytmusic-app, html.dmusic-mode-full body ytmusic-app-layout { width: 100vw !important; max-width: 100vw !important; overflow-x: hidden !important; }",
            "html.dmusic-mode-full body ytmusic-app ytmusic-nav-bar, html.dmusic-mode-full body ytmusic-app #nav-bar-background { width: 100vw !important; max-width: 100vw !important; right: auto !important; }",
            "html.dmusic-mode-full body ytmusic-app-layout > #content { right: 0 !important; }",

            "html.dmusic-mode-full body ytmusic-app-layout > #content, html.dmusic-mode-split body ytmusic-app-layout > #content { display: block !important; visibility: visible !important; opacity: 1 !important; width: auto !important; padding-bottom: 102px !important; }",
            "html.dmusic-mode-full body ytmusic-guide-renderer, html.dmusic-mode-full body #mini-guide, html.dmusic-mode-split body ytmusic-guide-renderer, html.dmusic-mode-split body #mini-guide { padding-bottom: 96px !important; }",
            "html.dmusic-mode-full body ytmusic-browse-response, html.dmusic-mode-full body ytmusic-search-page, html.dmusic-mode-split body ytmusic-browse-response, html.dmusic-mode-split body ytmusic-search-page { display: block !important; visibility: visible !important; opacity: 1 !important; }",
            "html.dmusic-mode-full body ytmusic-app #player-bar-background, html.dmusic-mode-split body ytmusic-app #player-bar-background { display: none !important; }",

            pbModeSel("dmusic-mode-full", "") +
              " { width: " +
              fullPlayerW +
              " !important; max-width: " +
              fullPlayerW +
              " !important; }",
            pbModeSel("dmusic-mode-split", "") +
              " { width: " +
              splitPlayerW +
              " !important; max-width: " +
              splitPlayerW +
              " !important; }",

            pbActiveSel("") + " {",
            "  position: fixed !important;",
            "  left: 14px !important;",
            "  right: auto !important;",
            "  top: auto !important;",
            "  bottom: 12px !important;",
            "  height: 74px !important;",
            "  min-height: 74px !important;",
            "  display: flex !important;",
            "  flex-direction: row !important;",
            "  flex-wrap: nowrap !important;",
            "  align-items: center !important;",
            "  justify-content: space-between !important;",
            "  gap: 14px !important;",
            "  grid-template-columns: none !important;",
            "  grid-template-rows: none !important;",
            "  grid-template-areas: none !important;",
            "  border-radius: 16px !important;",
            "  background: var(--dm-glass) !important;",
            "  backdrop-filter: blur(12px) saturate(135%) !important;",
            "  border: 1px solid var(--dm-border) !important;",
            "  box-shadow: var(--dm-shadow) !important;",
            "  padding: 9px 16px 5px 16px !important;",
            "  margin: 0 !important;",
            "  box-sizing: border-box !important;",
            "  overflow: visible !important;",
            "  cursor: pointer !important;",
            "  z-index: 9993 !important;",
            "  transform: translate3d(0, 0, 0);",
            "}",
            pbActiveSel(" tp-yt-paper-slider#progress-bar") +
              " { position: absolute !important; top: -8px !important; left: 16px !important; right: 16px !important; bottom: auto !important; width: calc(100% - 32px) !important; max-width: calc(100% - 32px) !important; height: 20px !important; margin: 0 !important; padding: 0 !important; transform: none !important; z-index: 25 !important; display: block !important; overflow: visible !important; cursor: pointer !important; }",
            pbActiveSel(" .left-controls") +
              " { position: relative !important; inset: auto !important; transform: none !important; grid-area: auto !important; float: none !important; order: 1 !important; display: flex !important; flex-direction: row !important; flex-wrap: nowrap !important; align-items: center !important; gap: 4px !important; flex: 0 0 auto !important; width: auto !important; min-width: max-content !important; margin: 0 !important; padding: 0 !important; }",
            pbActiveSel(" .left-controls .left-controls-buttons") +
              " { position: relative !important; inset: auto !important; display: flex !important; flex-direction: row !important; align-items: center !important; gap: 2px !important; flex-shrink: 0 !important; }",
            pbActiveSel(" .left-controls .time-info") +
              " { position: relative !important; inset: auto !important; white-space: nowrap !important; margin: 0 0 0 6px !important; flex-shrink: 0 !important; }",
            pbActiveSel(" .middle-controls") +
              " { position: relative !important; inset: auto !important; transform: none !important; grid-area: auto !important; float: none !important; order: 2 !important; display: flex !important; flex-direction: row !important; flex-wrap: nowrap !important; align-items: center !important; justify-content: flex-start !important; gap: 12px !important; flex: 1 1 auto !important; min-width: 0 !important; width: auto !important; margin: 0 !important; padding: 0 !important; overflow: hidden !important; }",
            pbActiveSel(" .thumbnail-image-wrapper") +
              " { position: relative !important; inset: auto !important; width: 44px !important; height: 44px !important; min-width: 44px !important; max-width: 44px !important; border-radius: 8px !important; overflow: hidden !important; flex: 0 0 44px !important; margin: 0 !important; }",
            pbActiveSel(" .content-info-wrapper") +
              " { position: relative !important; inset: auto !important; display: flex !important; flex-direction: column !important; justify-content: center !important; align-items: flex-start !important; gap: 2px !important; visibility: visible !important; opacity: 1 !important; min-width: 60px !important; flex: 1 1 auto !important; width: auto !important; max-width: 100% !important; overflow: hidden !important; margin: 0 !important; }",
            pbActiveSel(" .content-info-wrapper .title") +
              " { display: block !important; visibility: visible !important; opacity: 1 !important; font-size: 14px !important; font-weight: 700 !important; line-height: 1.25 !important; color: var(--dm-text) !important; white-space: nowrap !important; overflow: hidden !important; text-overflow: ellipsis !important; width: 100% !important; max-width: 100% !important; margin: 0 !important; }",
            pbActiveSel(" .content-info-wrapper .byline-wrapper") +
              " { display: flex !important; flex-direction: row !important; align-items: center !important; flex-wrap: nowrap !important; visibility: visible !important; opacity: 1 !important; width: 100% !important; max-width: 100% !important; overflow: hidden !important; margin: 0 !important; }",
            pbActiveSel(" .content-info-wrapper .byline") +
              " { display: block !important; visibility: visible !important; opacity: 1 !important; font-size: 12px !important; line-height: 1.25 !important; color: var(--dm-text-muted) !important; white-space: nowrap !important; overflow: hidden !important; text-overflow: ellipsis !important; width: 100% !important; max-width: 100% !important; }",
            pbActiveSel(" .content-info-wrapper .byline a") +
              "," +
              pbActiveSel(" .content-info-wrapper .byline span") +
              "," +
              pbActiveSel(
                " .content-info-wrapper .byline yt-formatted-string",
              ) +
              " { display: inline !important; white-space: nowrap !important; }",
            pbActiveSel(" .middle-controls-buttons") +
              " { position: relative !important; inset: auto !important; transform: none !important; display: flex !important; flex-direction: row !important; align-items: center !important; gap: 2px !important; flex: 0 0 auto !important; margin: 0 0 0 auto !important; }",
            pbActiveSel(" .right-controls") +
              " { position: relative !important; inset: auto !important; transform: none !important; grid-area: auto !important; float: none !important; order: 3 !important; display: flex !important; flex-direction: row !important; flex-wrap: nowrap !important; align-items: center !important; justify-content: flex-end !important; gap: 4px !important; flex: 0 0 auto !important; width: auto !important; min-width: max-content !important; margin: 0 !important; padding: 0 !important; }",
            pbActiveSel(" .right-controls .right-controls-buttons") +
              " { position: relative !important; inset: auto !important; display: flex !important; flex-direction: row !important; align-items: center !important; gap: 4px !important; }",
            pbActiveSel(" .toggle-player-page-button") +
              " { display: none !important; }",
            pbModeSel("dmusic-mode-split", " .time-info") +
              " { display: none !important; }",
            pbModeSel(
              "dmusic-mode-split",
              " ytmusic-like-button-renderer #button-shape-dislike",
            ) +
              "," +
              pbModeSel(
                "dmusic-mode-split",
                " .middle-controls-buttons ytmusic-menu-renderer",
              ) +
              " { display: none !important; }",
          ].join("\n"),
        ),
      );
      (document.head || document.documentElement).appendChild(style);
    }

    function cleanMeta(rawArtist, rawTitle) {
      const title = String(rawTitle || "")
        .replace(
          /\s*[\(\[]\s*(feat\.?|ft\.?|official|lyrics|lirik|audio|video|mv|visualizer|live|remaster(?:ed)?|explicit|lyric\s*video|music\s*video).*?[\)\]]/gi,
          "",
        )
        .replace(/\s+\b(feat\.?|ft\.?)\b.*$/i, "")
        .replace(/\s+/g, " ")
        .trim();
      const artist = String(rawArtist || "")
        .split(/[•·|]/)[0]
        .split("&")[0]
        .split(",")[0]
        .replace(/\s*-\s*topic$/i, "")
        .replace(/\s+/g, " ")
        .trim();
      return { title, artist };
    }

    function normalizeLyricText(s) {
      return String(s || "")
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(
          /\s*[\(\[]\s*(feat\.?|ft\.?|official|lyrics|lirik|audio|video|mv|visualizer|live|remaster(?:ed)?|explicit|ver\.?|version|edit|radio|mix|music\s*video|lyric\s*video).*?[\)\]]/gi,
          " ",
        )
        .replace(
          /\s+-\s+(remaster(?:ed)?|single\s+version|radio\s+edit|live|mono|stereo|acoustic|demo).*$/gi,
          " ",
        )
        .replace(/\b(feat\.?|ft\.?)\b.*$/gi, " ")
        .replace(/[^a-z0-9\s]/g, " ")
        .replace(/\s+/g, " ")
        .trim();
    }

    function wordTokenSimilarity(a, b) {
      const na = normalizeLyricText(a);
      const nb = normalizeLyricText(b);
      if (!na || !nb) return 0;
      if (na === nb) return 1;
      const ca = na.replace(/\s+/g, "");
      const cb = nb.replace(/\s+/g, "");
      if (ca.length >= 4 && ca === cb) return 0.98;
      const ta = na.split(" ").filter(Boolean);
      const tb = nb.split(" ").filter(Boolean);
      if (!ta.length || !tb.length) return 0;
      const setA = new Set(ta);
      const setB = new Set(tb);
      let overlap = 0;
      setA.forEach((tok) => {
        if (setB.has(tok)) overlap++;
      });
      if (overlap === 0) return 0;
      return (2 * overlap) / (setA.size + setB.size);
    }

    function bestArtistSimilarity(targetArtist, candArtistRaw) {
      const target = normalizeLyricText(targetArtist);
      if (!target) return 0;
      const parts = String(candArtistRaw || "")
        .split(/[,&/]|\b(?:feat\.?|ft\.?|x)\b/i)
        .map((p) => p.trim())
        .filter(Boolean);
      let best = wordTokenSimilarity(targetArtist, candArtistRaw);
      for (const p of parts) {
        const s = wordTokenSimilarity(targetArtist, p);
        if (s > best) best = s;
      }
      return best;
    }

    function formatClock(sec) {
      const s = Math.max(0, Math.round(Number(sec) || 0));
      const m = Math.floor(s / 60);
      return m + ":" + String(s % 60).padStart(2, "0");
    }

    const ALT_VERSION_RE =
      /\b(live|acoustic|remix|cover|karaoke|instrumental|slowed|sped\s*up|nightcore|8d|reverb|demo|piano\s*ver|guitar\s*ver)\b/i;

    function scoreAndFilterVariant(rawVariant, meta) {
      if (!rawVariant) return null;
      const lines = Array.isArray(rawVariant.lines) ? rawVariant.lines : [];
      const plainLyrics = String(rawVariant.plainLyrics || "").trim();
      const hasSynced = lines.length > 0;
      const hasPlain = plainLyrics.length > 0;
      if (!hasSynced && !hasPlain) return null;
      if (rawVariant.instrumental && !hasSynced && plainLyrics.length < 20)
        return null;

      const candTitle = String(rawVariant.trackName || "").trim();
      const candArtist = String(rawVariant.artistName || "").trim();
      const candAlbum = String(rawVariant.albumName || "").trim();
      if (!candTitle || !candArtist) return null;

      const tSim = wordTokenSimilarity(meta.title, candTitle);
      if (tSim < 0.78) return null;
      if (meta.artist && bestArtistSimilarity(meta.artist, candArtist) < 0.75)
        return null;

      const candDur = Number(rawVariant.duration) || 0;
      const targetDur = Number(meta.duration) || 0;
      if (targetDur > 20 && candDur > 0 && Math.abs(candDur - targetDur) > 15)
        return null;
      if (
        hasSynced &&
        targetDur > 30 &&
        (Number(lines[lines.length - 1].time) || 0) > targetDur + 20
      )
        return null;

      let score = 0;
      score += tSim * 260;
      if (meta.artist)
        score += bestArtistSimilarity(meta.artist, candArtist) * 220;
      if (normalizeLyricText(candTitle) === normalizeLyricText(meta.title))
        score += 120;
      if (
        meta.artist &&
        normalizeLyricText(candArtist) === normalizeLyricText(meta.artist)
      )
        score += 100;
      if (
        meta.album &&
        candAlbum &&
        wordTokenSimilarity(meta.album, candAlbum) >= 0.78
      )
        score += 70;

      const rawTitleLower = String(
        meta.rawTitle || meta.title || "",
      ).toLowerCase();
      if (
        !ALT_VERSION_RE.test(rawTitleLower) &&
        (ALT_VERSION_RE.test(candTitle.toLowerCase()) ||
          ALT_VERSION_RE.test(candAlbum.toLowerCase()))
      ) {
        score -= 220;
      }

      if (targetDur > 20 && candDur > 0) {
        const diff = Math.abs(candDur - targetDur);
        if (diff <= 2) score += 160;
        else if (diff <= 4) score += 120;
        else if (diff <= 8) score += 60;
        else score += 15;
      }

      if (rawVariant.originTag === "lrclib-get") score += 240;
      else if (rawVariant.originTag === "lrclib-search-exact") score += 150;
      else score += 80;

      if (hasSynced) score += 200;
      if (hasSynced && lines.length < 4 && !hasPlain) score -= 220;

      return {
        source: hasSynced ? "LRCLIB" : "LRCLIB (Plain)",
        lines,
        plainLyrics,
        duration: candDur,
        matchedTitle: candTitle,
        matchedArtist: candArtist,
        matchedAlbum: candAlbum,
        score,
      };
    }

    function getHighResThumb(src) {
      if (!src) return "";
      return src.replace(/=w\d+-h\d+[^&]*/i, "=w600-h600-l90-rj");
    }

    function getNowPlayingMeta() {
      const playerBar = document.querySelector("ytmusic-player-bar");
      const uiState = playerBar
        ? playerBar.getAttribute("player-ui-state")
        : "";
      const titleEl = document.querySelector(
        "ytmusic-player-bar .title.ytmusic-player-bar",
      );
      const bylineEl = document.querySelector(
        "ytmusic-player-bar .byline.ytmusic-player-bar",
      );
      const imgEl = document.querySelector(
        "ytmusic-player-bar img.image, ytmusic-player-bar #img",
      );
      const video = document.querySelector("video");

      const rawTitle = titleEl
        ? (titleEl.textContent || "").replace(/\s+/g, " ").trim()
        : "";
      const fullSubtitle = bylineEl
        ? (bylineEl.textContent || "").replace(/\s+/g, " ").trim()
        : "";
      const parts = fullSubtitle
        .split(/[•·|]/)
        .map((s) => s.trim())
        .filter(Boolean);
      let rawArtist = "";
      if (bylineEl) {
        const anchors = Array.from(bylineEl.querySelectorAll("a"));
        const firstAnchor = anchors.find(
          (a) => (a.textContent || "").trim().length > 0,
        );
        rawArtist = firstAnchor
          ? (firstAnchor.textContent || "").trim()
          : parts[0] || "";
      }
      const rawAlbum =
        parts.length > 1 &&
        !/views|likes|plays|tayangan|suka|putar|\b(19|20)\d{2}\b/i.test(
          parts[1],
        )
          ? parts[1]
          : "";
      const cleaned = cleanMeta(rawArtist, rawTitle);
      const thumb = imgEl && imgEl.src ? imgEl.src : "";

      let duration =
        video && Number.isFinite(video.duration) && video.duration > 0
          ? video.duration
          : 0;
      if (!duration) {
        const timeInfoEl = document.querySelector(
          "ytmusic-player-bar .time-info",
        );
        const mDur =
          timeInfoEl &&
          (timeInfoEl.textContent || "").match(
            /\/\s*(\d+):(\d{2})(?::(\d{2}))?/,
          );
        if (mDur) {
          duration = mDur[3]
            ? parseInt(mDur[1], 10) * 3600 +
              parseInt(mDur[2], 10) * 60 +
              parseInt(mDur[3], 10)
            : parseInt(mDur[1], 10) * 60 + parseInt(mDur[2], 10);
        }
      }

      return {
        hasTrack: Boolean(rawTitle) && uiState !== "INACTIVE",
        rawTitle,
        title: cleaned.title || rawTitle,
        artist: cleaned.artist || rawArtist,
        album: rawAlbum,
        subtitle: fullSubtitle || cleaned.artist || rawArtist,
        thumb,
        duration,
      };
    }

    function resumePlaybackAfterKidsPause(attempt = 0) {
      if (Date.now() - state.userPausedAt < 2500) return;
      const video = document.querySelector("video");
      const playPauseBtn = document.querySelector(
        "ytmusic-player-bar #play-pause-button",
      );
      const isPaused =
        (video && video.paused) ||
        (playPauseBtn &&
          /play|putar|lanjutkan|resume/i.test(
            playPauseBtn.getAttribute("title") ||
              playPauseBtn.getAttribute("aria-label") ||
              "",
          ));
      if (isPaused) {
        if (playPauseBtn) playPauseBtn.click();
        if (video && video.paused) video.play().catch(() => {});
      }
      if (attempt < 4) {
        clearTimeout(state.kidsResumeTimer);
        state.kidsResumeTimer = setTimeout(() => {
          const v = document.querySelector("video");
          if (v && v.paused && Date.now() - state.userPausedAt >= 2500)
            resumePlaybackAfterKidsPause(attempt + 1);
        }, 220);
      }
    }

    function dismissMadeForKidsBanner(nodeOverride = null) {
      const toastNodes = nodeOverride
        ? [nodeOverride]
        : document.querySelectorAll(
            "tp-yt-paper-toast, yt-notification-action-renderer, ytmusic-notification-text-renderer",
          );
      let detected = false;
      toastNodes.forEach((node) => {
        if (!node || node.nodeType !== 1) return;
        const txt = (node.textContent || "").toLowerCase();
        if (
          txt.includes("miniplayer is off") ||
          txt.includes("made for kids") ||
          txt.includes("pemutar mini dinonaktifkan") ||
          txt.includes("dibuat untuk anak")
        ) {
          detected = true;
          const container =
            (node.closest && node.closest("tp-yt-paper-toast")) || node;
          container.style.setProperty("display", "none", "important");
          container.style.setProperty("opacity", "0", "important");
          container.style.setProperty("pointer-events", "none", "important");
          if (typeof container.close === "function") {
            try {
              container.close();
            } catch (_) {}
          }
          const closeBtn = container.querySelector(
            "#close-button, tp-yt-paper-icon-button, button[aria-label*='Close']",
          );
          if (closeBtn) {
            try {
              closeBtn.click();
            } catch (_) {}
          }
        }
      });
      if (detected) {
        state.userPausedAt = 0;
        setTimeout(() => resumePlaybackAfterKidsPause(0), 110);
      }
    }

    function collapseDefaultWatchPageImmediately() {
      if (window.__dmusicRightPanelEnabled === false) return;
      const playerPage = document.querySelector("ytmusic-player-page");
      if (playerPage && playerPage.hasAttribute("player-page-open"))
        playerPage.removeAttribute("player-page-open");
      const appLayout = document.querySelector("ytmusic-app-layout");
      if (appLayout && appLayout.hasAttribute("player-page-open"))
        appLayout.removeAttribute("player-page-open");
    }

    function installInstantWatchGuard() {
      if (state.watchObserverInstalled) return;
      const target = document.body || document.documentElement;
      if (!target) return;
      state.watchObserverInstalled = true;

      let pendingWatchCheck = false;
      let pendingHistoryCheck = false;
      let pendingToastCheck = false;

      const obs = new MutationObserver((mutations) => {
        for (let i = 0; i < mutations.length; i++) {
          const m = mutations[i];
          if (m.type === "attributes") {
            const t = m.target;
            if (!t || !t.tagName) continue;
            const tag = t.tagName;
            if (
              m.attributeName === "player-page-open" &&
              (tag === "YTMUSIC-PLAYER-PAGE" || tag === "YTMUSIC-APP-LAYOUT")
            ) {
              pendingWatchCheck = true;
            } else if (
              (m.attributeName === "opened" ||
                m.attributeName === "aria-hidden") &&
              (tag === "TP-YT-PAPER-TOAST" ||
                tag === "YT-NOTIFICATION-ACTION-RENDERER" ||
                tag === "YTMUSIC-NOTIFICATION-TEXT-RENDERER")
            ) {
              pendingToastCheck = true;
            }
          } else if (m.addedNodes && m.addedNodes.length) {
            for (let j = 0; j < m.addedNodes.length; j++) {
              const node = m.addedNodes[j];
              if (!node || node.nodeType !== 1) continue;
              const tag = node.tagName || "";
              const id = node.id || "";
              if (
                tag === "TP-YT-PAPER-TOAST" ||
                tag === "YT-NOTIFICATION-ACTION-RENDERER" ||
                tag === "YTMUSIC-NOTIFICATION-TEXT-RENDERER"
              ) {
                pendingToastCheck = true;
              } else if (tag === "YTMUSIC-PLAYER-PAGE") {
                pendingWatchCheck = true;
              } else if (
                id.includes("history") ||
                (node.parentElement === document.body &&
                  !tag.startsWith("YTMUSIC-"))
              ) {
                pendingHistoryCheck = true;
              }
            }
          }
        }
        if (!pendingWatchCheck && !pendingToastCheck && !pendingHistoryCheck)
          return;
        requestAnimationFrame(() => {
          if (pendingWatchCheck) {
            pendingWatchCheck = false;
            collapseDefaultWatchPageImmediately();
          }
          if (pendingToastCheck) {
            pendingToastCheck = false;
            dismissMadeForKidsBanner();
          }
          if (pendingHistoryCheck) {
            pendingHistoryCheck = false;
            syncHistoryPanelTheme(false);
          }
        });
      });

      obs.observe(target, {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: ["player-page-open", "opened", "aria-hidden"],
      });
    }

    function bindVideoEvents() {
      const video = document.querySelector("video");
      if (!video || video === state.boundVideo) return;
      state.boundVideo = video;
      video.addEventListener("timeupdate", syncActiveLyricHighlight, {
        passive: true,
      });
      video.addEventListener(
        "durationchange",
        () => {
          if (video.duration > 20) loadLyricsForCurrentSong(false);
        },
        { passive: true },
      );
      video.addEventListener(
        "loadedmetadata",
        () => {
          if (video.duration > 20) loadLyricsForCurrentSong(false);
          syncActiveLyricHighlight();
        },
        { passive: true },
      );
    }

    function fallbackParseLrc(raw) {
      const out = [];
      const lines = String(raw || "").split(/\r?\n/);
      const re = /\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]/g;
      for (const line of lines) {
        re.lastIndex = 0;
        const times = [];
        let m;
        while ((m = re.exec(line)) !== null) {
          times.push(
            parseInt(m[1], 10) * 60 +
              parseInt(m[2], 10) +
              (m[3] ? parseInt(m[3].padEnd(3, "0"), 10) / 1000 : 0),
          );
        }
        const text = line.replace(re, "").trim();
        for (const t of times) out.push({ time: t, text: text || "♪" });
      }
      out.sort((a, b) => a.time - b.time);
      return out;
    }

    function deduplicateVariants(list) {
      const seen = new Set();
      const unique = [];
      for (const v of list || []) {
        if (!v) continue;
        const sig = (
          Array.isArray(v.lines) && v.lines.length
            ? v.lines.map((l) => l.text).join("|")
            : String(v.plainLyrics || "")
        )
          .toLowerCase()
          .replace(/\s+/g, " ")
          .trim();
        if (!sig || seen.has(sig)) continue;
        seen.add(sig);
        unique.push(v);
      }
      return unique;
    }

    function applyVariant(idx) {
      /* DMUSIC_SHARED_PANEL_APPLY_TOP_START */
      let __dmApplyIsNew = false;
      if (Array.isArray(state.variants) && state.variants.length > 0) {
        const __dmCkTop = dmCanonKey(state.artist, state.title);
        __dmApplyIsNew = __dmLastVariantsRef !== state.variants || __dmLastAutoPrefKey !== __dmCkTop;
        if (!__dmSuppressOrigin && __dmApplyIsNew) {
          const __dmSaved = state.savedVariantPrefs[__dmCkTop];
          if (typeof __dmSaved === "number" && __dmSaved >= 0 && __dmSaved < state.variants.length) {
            idx = __dmSaved;
          }
        }
      }
      /* DMUSIC_SHARED_PANEL_APPLY_TOP_END */
      if (!state.variants.length) {
        state.lines = [];
        state.plainText = "";
        state.source = "Unavailable";
        state.variantIdx = 0;
        state.activeIdx = -1;
        renderAllLyricsViews();
        return;
      }
      const safeIdx =
        ((idx % state.variants.length) + state.variants.length) %
        state.variants.length;
      state.variantIdx = safeIdx;
      const v = state.variants[safeIdx];
      state.lines = Array.isArray(v.lines) ? v.lines : [];
      state.plainText = v.plainLyrics || "";
      state.source = v.source || (state.lines.length ? "LRCLIB" : "Plain");
      state.activeIdx = -1;
      renderAllLyricsViews();
    
      /* DMUSIC_SHARED_PANEL_APPLY_BOT_START */
      if (Array.isArray(state.variants) && state.variants.length > 0) {
        const __dmCkBot = dmCanonKey(state.artist, state.title);
        __dmLastVariantsRef = state.variants;
        __dmLastAutoPrefKey = __dmCkBot;
        if (!__dmSuppressOrigin) {
          if (!__dmApplyIsNew) {
            persistVariantPref(__dmCkBot, state.variantIdx);
            notifySharedSubscribers("variant", "panel");
          } else {
            notifySharedSubscribers("variants", "panel");
          }
        }
      }
      /* DMUSIC_SHARED_PANEL_APPLY_BOT_END */
    }

    function lrclibItemToRawVariant(item, originTag) {
      const hasSynced = Boolean(item.syncedLyrics);
      return {
        originTag,
        lines: hasSynced ? fallbackParseLrc(item.syncedLyrics) : [],
        plainLyrics: item.plainLyrics || "",
        duration: Number(item.duration) || 0,
        trackName: item.trackName || item.name || "",
        artistName: item.artistName || "",
        albumName: item.albumName || "",
        instrumental: Boolean(item.instrumental),
      };
    }

    async function fetchLrclibExactItem(meta, signal) {
      if (!meta.title || !meta.artist) return null;
      const attempts = [];
      const baseParams = { track_name: meta.title, artist_name: meta.artist };
      if (meta.duration > 20)
        baseParams.duration = String(Math.round(meta.duration));
      if (meta.album) attempts.push({ ...baseParams, album_name: meta.album });
      attempts.push(baseParams);

      for (const params of attempts) {
        if (signal && signal.aborted) return null;
        try {
          const res = await fetch(
            "https://lrclib.net/api/get?" +
              new URLSearchParams(params).toString(),
            { signal },
          );
          if (res.ok) {
            const item = await res.json();
            if (item && (item.syncedLyrics || item.plainLyrics)) return item;
          }
        } catch (err) {
          if (err && err.name === "AbortError") return null;
        }
      }
      return null;
    }

    async function loadLyricsForCurrentSong(
      forceRefresh = false,
      metaOverride = null,
    ) {
      const meta = metaOverride || getNowPlayingMeta();
      if (!meta.hasTrack) {
        if (!state.noTrackSince) state.noTrackSince = Date.now();
        if (Date.now() - state.noTrackSince < NO_TRACK_GRACE_MS) return;
        if (state.fetchAbort) {
          try {
            state.fetchAbort.abort();
          } catch (_) {}
          state.fetchAbort = null;
        }
        state.trackKey = "";
        state.fetchedDuration = 0;
        state.fetchSeq++;
        state.title = "";
        state.rawTitle = "";
        state.artist = "";
        state.album = "";
        state.subtitle = "";
        state.thumb = "";
        state.variants = [];
        state.variantIdx = 0;
        state.lines = [];
        state.plainText = "";
        state.activeIdx = -1;
        state.loading = false;
        return;
      }

      state.noTrackSince = 0;
      const key = (meta.artist + "::" + meta.title).toLowerCase();
      state.title = meta.title;
      state.rawTitle = meta.rawTitle;
      state.artist = meta.artist;
      state.album = meta.album;
      state.subtitle = meta.subtitle;
      state.thumb = meta.thumb;
      updateDockHeader();

      const durSettledDiff =
        meta.duration > 20 &&
        (state.fetchedDuration <= 20 ||
          (Date.now() - state.lastTrackChangeAt < 12000 &&
            Math.abs(meta.duration - state.fetchedDuration) > 5));
      if (!forceRefresh && key === state.trackKey && !durSettledDiff) return;

      if (state.fetchAbort) {
        try {
          state.fetchAbort.abort();
        } catch (_) {}
      }
      const abortCtrl = new AbortController();
      state.fetchAbort = abortCtrl;
      const signal = abortCtrl.signal;

      const isTrackSwitch = key !== state.trackKey;
      state.trackKey = key;
      state.fetchedDuration = meta.duration;
      if (isTrackSwitch || forceRefresh) state.lastTrackChangeAt = Date.now();

      const mySeq = ++state.fetchSeq;
      state.loading = true;
      state.variants = [];
      state.variantIdx = 0;
      state.lines = [];
      state.plainText = "";
      state.activeIdx = -1;
      renderAllLyricsViews();

      try {
        const collected = [];
        const exactItem = await fetchLrclibExactItem(meta, signal);
        if (
          signal.aborted ||
          mySeq !== state.fetchSeq ||
          state.trackKey !== key
        )
          return;
        if (exactItem) {
          const scoredExact = scoreAndFilterVariant(
            lrclibItemToRawVariant(exactItem, "lrclib-get"),
            meta,
          );
          if (scoredExact) collected.push(scoredExact);
        }

        if (meta.title) {
          const searchConfigs = [];
          if (meta.artist) {
            searchConfigs.push({
              tag: "lrclib-search-exact",
              url:
                "https://lrclib.net/api/search?track_name=" +
                encodeURIComponent(meta.title) +
                "&artist_name=" +
                encodeURIComponent(meta.artist),
            });
          }
          searchConfigs.push({
            tag: "lrclib-search-q",
            url:
              "https://lrclib.net/api/search?q=" +
              encodeURIComponent((meta.title + " " + meta.artist).trim()),
          });

          for (const cfg of searchConfigs) {
            if (
              signal.aborted ||
              mySeq !== state.fetchSeq ||
              state.trackKey !== key
            )
              return;
            try {
              const sRes = await fetch(cfg.url, { signal });
              if (
                signal.aborted ||
                mySeq !== state.fetchSeq ||
                state.trackKey !== key
              )
                return;
              if (sRes.ok) {
                const items = await sRes.json();
                if (Array.isArray(items)) {
                  for (const item of items) {
                    if (!item) continue;
                    const scored = scoreAndFilterVariant(
                      lrclibItemToRawVariant(item, cfg.tag),
                      meta,
                    );
                    if (scored) collected.push(scored);
                  }
                }
              }
            } catch (err) {
              if (err && err.name === "AbortError") return;
            }
            if (collected.some((c) => c.lines.length >= 4 && c.score >= 550))
              break;
          }
        }

        if (
          signal.aborted ||
          mySeq !== state.fetchSeq ||
          state.trackKey !== key
        )
          return;
        collected.sort((a, b) => b.score - a.score);
        state.loading = false;
        state.variants = deduplicateVariants(collected);
        if (state.variants.length) applyVariant(0);
        else {
          state.source = "Not Found";
          renderAllLyricsViews();
        }
      } catch (err) {
        if (err && err.name === "AbortError") return;
        if (mySeq === state.fetchSeq && state.trackKey === key) {
          state.loading = false;
          state.source = "Unavailable";
          renderAllLyricsViews();
        }
      }
    }

    function seekToTime(sec) {
      const video = document.querySelector("video");
      if (video && Number.isFinite(sec)) {
        video.currentTime = Math.max(0, sec);
        if (video.paused) video.play().catch(() => {});
      }
    }

    function triggerFullscreenLyrics() {
      const navBtn = document.getElementById("ytm-lyrics-nav-btn");
      if (navBtn) {
        navBtn.click();
        return;
      }
      window.dispatchEvent(
        new KeyboardEvent("keydown", { key: "l", altKey: true, bubbles: true }),
      );
    }

    function injectBaseStyles() {
      if (document.getElementById("dmusic-modern-ui-css")) return;
      const style = document.createElement("style");
      style.id = "dmusic-modern-ui-css";
      style.appendChild(
        document.createTextNode(
          [
            "#dmusic-watch-active-lyric { display: none !important; }",
            "#dmusic-right-now-playing-panel {",
            "  position: fixed !important;",
            "  top: 38px !important;",
            "  right: " + RIGHT_GAP + "px !important;",
            "  bottom: 12px !important;",
            "  width: " + RIGHT_PANEL_W + "px !important;",
            "  z-index: 9992 !important;",
            "  display: flex !important;",
            "  flex-direction: column !important;",
            "  border-radius: 16px !important;",
            "  background: var(--dm-glass-strong) !important;",
            "  border: 1px solid var(--dm-border) !important;",
            "  box-shadow: var(--dm-shadow) !important;",
            "  color: var(--dm-text) !important;",
            "  overflow: hidden !important;",
            "  box-sizing: border-box !important;",
            "  contain: layout paint;",
            "  opacity: 0;",
            "  visibility: hidden;",
            "  pointer-events: none;",
            "  transform: translate3d(20px, 0, 0);",
            "  transition: transform 0.18s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.14s ease, visibility 0s linear 0.18s;",
            "  font-family: 'Roboto', 'YouTube Sans', -apple-system, BlinkMacSystemFont, sans-serif !important;",
            "}",
            "html.dmusic-mode-split #dmusic-right-now-playing-panel { opacity: 1 !important; visibility: visible !important; pointer-events: auto !important; transform: translate3d(0, 0, 0) !important; transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.14s ease, visibility 0s linear 0s !important; }",
            ".dmusic-lrc-scroll { flex: 1 !important; min-height: 0 !important; overflow-y: auto !important; overflow-x: hidden !important; padding: 14px 12px 44px 12px !important; contain: content; scroll-behavior: smooth; scrollbar-width: thin; scrollbar-color: var(--dm-border) transparent; }",
            ".dmusic-dock-line, .dmusic-lrc-line { font-size: 16.5px; font-weight: 600; line-height: 1.45; color: var(--dm-text-dim); padding: 7px 22px 7px 9px; border-radius: 8px; cursor: pointer; transform-origin: left center; transform: translate3d(0, 0, 0) scale(1); transition: color 0.14s ease, transform 0.16s cubic-bezier(0.22, 1, 0.36, 1), background-color 0.1s ease; will-change: transform; }",
            ".dmusic-dock-line:hover, .dmusic-lrc-line:hover { color: var(--dm-text); background: var(--dm-accent-soft); }",
            ".dmusic-dock-line.is-active, .dmusic-lrc-line.is-active { color: var(--dm-lyric-active) !important; font-weight: 800 !important; transform: translate3d(0, 0, 0) scale(1.055); text-shadow: 0 0 14px var(--dm-accent-glow); }",
            ".dmusic-seg-tabs { display: flex !important; align-items: center !important; gap: 6px !important; padding: 0 14px 10px 14px !important; border-bottom: 1px solid var(--dm-border-subtle) !important; flex-shrink: 0 !important; }",
            ".dmusic-seg-btn { background: var(--dm-surface) !important; border: 1px solid var(--dm-border-subtle) !important; color: var(--dm-text-muted) !important; border-radius: 999px !important; height: 29px !important; padding: 0 12px !important; font-size: 11.5px !important; font-weight: 600 !important; display: inline-flex !important; align-items: center !important; justify-content: center !important; gap: 6px !important; white-space: nowrap !important; flex-shrink: 0 !important; cursor: pointer !important; transition: background-color 0.1s ease, border-color 0.1s ease, color 0.1s ease, transform 0.08s ease !important; }",
            ".dmusic-seg-btn span { display: inline-block !important; visibility: visible !important; opacity: 1 !important; color: inherit !important; font-size: 11.5px !important; line-height: 1 !important; }",
            ".dmusic-seg-btn:hover { background: var(--dm-accent-soft) !important; border-color: var(--dm-accent) !important; color: var(--dm-text) !important; }",
            ".dmusic-seg-btn:active { transform: scale(0.95) !important; }",
            ".dmusic-seg-btn.is-active { background: var(--dm-accent) !important; border-color: var(--dm-accent) !important; color: #ffffff !important; box-shadow: 0 3px 10px var(--dm-accent-glow) !important; }",
            ".dmusic-q-row { display: flex; align-items: center; gap: 10px; padding: 7px 8px; border-radius: 10px; cursor: pointer; transition: background-color 0.1s ease, transform 0.08s ease; }",
            ".dmusic-q-row:hover { background: var(--dm-surface-hover); }",
            ".dmusic-q-row:active { transform: scale(0.985); }",
            ".dmusic-q-row.is-playing { background: var(--dm-accent-soft); border: 1px solid var(--dm-border); }",
            ".dmusic-icon-circle-btn { background: var(--dm-surface) !important; border: 1px solid var(--dm-border-subtle) !important; color: var(--dm-text) !important; cursor: pointer !important; width: 30px !important; height: 30px !important; min-width: 30px !important; padding: 0 !important; border-radius: 50% !important; display: inline-flex !important; align-items: center !important; justify-content: center !important; flex-shrink: 0 !important; transition: background-color 0.1s ease, color 0.1s ease, border-color 0.1s ease, transform 0.08s ease !important; }",
            ".dmusic-icon-circle-btn:hover { background: var(--dm-accent-soft) !important; border-color: var(--dm-accent) !important; color: var(--dm-accent) !important; }",
            ".dmusic-icon-circle-btn:active { transform: scale(0.91) !important; }",
            "#ytm-studio-drawer { z-index: 100005 !important; }",
          ].join("\n"),
        ),
      );
      (document.head || document.documentElement).appendChild(style);
    }

    function createDirectLyricSwitchButton(prefix) {
      const syncBtn = el(
        "button",
        null,
        {
          className: "dmusic-icon-circle-btn",
          id: prefix + "-sync-icon-btn",
          title: "Switch lyric version",
        },
        [iconImg("refresh", 14)],
      );
      syncBtn.onclick = (e) => {
        e.stopPropagation();
        if (e.shiftKey || state.variants.length <= 1)
          loadLyricsForCurrentSong(true);
        else applyVariant(state.variantIdx + 1);
      };
      return syncBtn;
    }

    function updateSourceWidgets() {
      const total = state.variants.length;
      const cur = total > 0 ? state.variants[state.variantIdx] : null;
      const matchDetail =
        cur && cur.matchedTitle
          ? " — " +
            cur.matchedTitle +
            (cur.matchedArtist ? " by " + cur.matchedArtist : "") +
            (cur.duration ? " (" + formatClock(cur.duration) + ")" : "")
          : "";
      const tip =
        total > 1
          ? "Switch lyric version (" +
            (state.variantIdx + 1) +
            "/" +
            total +
            ")" +
            matchDetail
          : "Reload lyrics" + matchDetail;
      ["dock", "watch"].forEach((prefix) => {
        const btnEl = document.getElementById(prefix + "-sync-icon-btn");
        if (btnEl) btnEl.title = tip;
      });
    }

    function setDockTab(tabName) {
      if (state.activeTab === tabName) return;
      state.activeTab = tabName;
      const lyricsCard = document.getElementById("dmusic-dock-lyrics-card");
      const queueCard = document.getElementById("dmusic-dock-queue-card");
      const coverCard = document.getElementById("dmusic-dock-cover-card");
      if (lyricsCard)
        lyricsCard.style.display = tabName === "lyrics" ? "flex" : "none";
      if (queueCard)
        queueCard.style.display = tabName === "queue" ? "flex" : "none";
      if (coverCard)
        coverCard.style.display = tabName === "cover" ? "flex" : "none";
      document.querySelectorAll(".dmusic-seg-btn[data-tab]").forEach((btn) => {
        btn.classList.toggle("is-active", btn.dataset.tab === tabName);
      });
      if (tabName === "queue") refreshQueueList(false);
    }

    function syncDockLikeButtonState() {
      const likeIconEl = document.getElementById("dmusic-dock-like-icon");
      if (!likeIconEl) return;
      const nativeLikeBtn = document.querySelector(
        "ytmusic-player-bar ytmusic-like-button-renderer #button-shape-like button",
      );
      const isLiked = Boolean(
        nativeLikeBtn && nativeLikeBtn.getAttribute("aria-pressed") === "true",
      );
      if (isLiked === state.lastLikedState) return;
      state.lastLikedState = isLiked;
      setIconGlyph(
        likeIconEl,
        isLiked ? "heartFilled" : "heart",
        isLiked ? "var(--dm-accent)" : "currentColor",
      );
    }

    function ensureRightDockPanel() {
      let panel = document.getElementById("dmusic-right-now-playing-panel");
      if (panel) return panel;

      panel = el("aside", null, { id: "dmusic-right-now-playing-panel" });

      const thumbImg = el(
        "img",
        {
          width: "52px",
          height: "52px",
          borderRadius: "10px",
          objectFit: "cover",
          background: "var(--dm-surface-hover)",
          flexShrink: "0",
          cursor: "pointer",
        },
        { id: "dmusic-dock-thumb", title: "View Cover" },
      );
      thumbImg.onclick = () =>
        setDockTab(state.activeTab === "cover" ? "lyrics" : "cover");

      const titleEl = el(
        "div",
        {
          fontSize: "16px",
          fontWeight: "700",
          color: "var(--dm-text)",
          whiteSpace: "nowrap",
          overflow: "hidden",
          textOverflow: "ellipsis",
        },
        { id: "dmusic-dock-title", textContent: "" },
      );
      const artistEl = el(
        "div",
        {
          fontSize: "12px",
          fontWeight: "500",
          color: "var(--dm-text-muted)",
          marginTop: "2px",
          whiteSpace: "nowrap",
          overflow: "hidden",
          textOverflow: "ellipsis",
        },
        { id: "dmusic-dock-artist", textContent: "" },
      );
      const metaCol = el("div", { flex: "1", minWidth: "0" }, null, [
        titleEl,
        artistEl,
      ]);

      const likeIcon = iconImg("heart", 15);
      likeIcon.id = "dmusic-dock-like-icon";
      const likeBtn = el(
        "button",
        null,
        {
          className: "dmusic-icon-circle-btn",
          id: "dmusic-dock-like-btn",
          title: "Like Song",
        },
        [likeIcon],
      );
      likeBtn.onclick = (e) => {
        e.stopPropagation();
        const nativeLike = document.querySelector(
          "ytmusic-player-bar ytmusic-like-button-renderer #button-shape-like button",
        );
        if (nativeLike) {
          nativeLike.click();
          setTimeout(() => {
            state.lastLikedState = null;
            syncDockLikeButtonState();
          }, 90);
        }
      };

      const closeBtn = el(
        "button",
        null,
        {
          className: "dmusic-icon-circle-btn",
          id: "dmusic-dock-close-btn",
          title: "Close panel",
        },
        [iconImg("close", 15)],
      );
      closeBtn.onclick = (e) => {
        e.stopPropagation();
        state.rightPanelOpen = false;
        applyLayoutClasses(
          Boolean(window.__dmusicRightPanelEnabled),
          computeDesiredLayoutMode(
            window.__dmusicRightPanelEnabled,
            Boolean(state.trackKey) || getNowPlayingMeta().hasTrack,
          ),
        );
      };

      const headerRow = el(
        "div",
        {
          display: "flex",
          alignItems: "center",
          gap: "12px",
          padding: "14px 14px 10px 14px",
          flexShrink: "0",
        },
        null,
        [
          thumbImg,
          metaCol,
          el(
            "div",
            {
              display: "flex",
              alignItems: "center",
              gap: "6px",
              flexShrink: "0",
            },
            null,
            [likeBtn, closeBtn],
          ),
        ],
      );

      const makeTabBtn = (tabId, label, iconName) => {
        const labelSpan = el("span", null, { textContent: label });
        const btn = el(
          "button",
          null,
          {
            className:
              "dmusic-seg-btn" + (tabId === "lyrics" ? " is-active" : ""),
            id: "dmusic-tab-btn-" + tabId,
            "data-tab": tabId,
          },
          [iconImg(iconName, 13), labelSpan],
        );
        btn.onclick = () => setDockTab(tabId);
        return btn;
      };

      const tabsRow = el("div", null, { className: "dmusic-seg-tabs" }, [
        makeTabBtn("lyrics", "Lyrics\u200B", "lyrics"),
        makeTabBtn("queue", "Up Next", "queue"),
        makeTabBtn("cover", "Cover", "cover"),
      ]);

      const lyricsCard = el(
        "div",
        {
          flex: "1",
          margin: "10px 12px 12px 12px",
          borderRadius: "14px",
          background: "var(--dm-surface)",
          border: "1px solid var(--dm-border-subtle)",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          position: "relative",
        },
        { id: "dmusic-dock-lyrics-card" },
      );
      const dockScroll = el("div", null, {
        className: "dmusic-lrc-scroll",
        id: "dmusic-dock-lrc-scroll",
      });
      dockScroll.addEventListener(
        "wheel",
        () => {
          state.dockUserScrollUntil = Date.now() + 4000;
        },
        { passive: true },
      );
      dockScroll.addEventListener(
        "touchstart",
        () => {
          state.dockUserScrollUntil = Date.now() + 4000;
        },
        { passive: true },
      );

      const syncBtn = createDirectLyricSwitchButton("dock");
      const fsBtn = el(
        "button",
        null,
        {
          className: "dmusic-icon-circle-btn",
          id: "dmusic-dock-fs-btn",
          title: "Fullscreen Synced Lyrics (Alt + L)",
        },
        [iconImg("fullscreen", 14)],
      );
      fsBtn.onclick = triggerFullscreenLyrics;

      lyricsCard.appendChild(dockScroll);
      lyricsCard.appendChild(
        el(
          "div",
          {
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "8px 10px",
            borderTop: "1px solid var(--dm-border-subtle)",
            position: "relative",
            flexShrink: "0",
          },
          null,
          [syncBtn, fsBtn],
        ),
      );

      const queueCard = el(
        "div",
        {
          flex: "1",
          margin: "10px 12px 12px 12px",
          borderRadius: "14px",
          background: "var(--dm-surface)",
          border: "1px solid var(--dm-border-subtle)",
          display: "none",
          flexDirection: "column",
          overflow: "hidden",
        },
        { id: "dmusic-dock-queue-card" },
      );
      queueCard.appendChild(
        el(
          "div",
          {
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "10px 14px 6px 14px",
            borderBottom: "1px solid var(--dm-border-subtle)",
            flexShrink: "0",
          },
          null,
          [
            el(
              "span",
              {
                fontSize: "13.5px",
                fontWeight: "700",
                color: "var(--dm-text)",
              },
              { textContent: "Up Next" },
            ),
            el(
              "span",
              { fontSize: "11px", color: "var(--dm-text-muted)" },
              { id: "dmusic-dock-q-count", textContent: "Queue" },
            ),
          ],
        ),
      );
      queueCard.appendChild(
        el("div", null, {
          className: "dmusic-lrc-scroll",
          id: "dmusic-dock-queue-scroll",
        }),
      );

      const coverCard = el(
        "div",
        {
          flex: "1",
          margin: "10px 12px 12px 12px",
          borderRadius: "14px",
          background: "var(--dm-surface)",
          border: "1px solid var(--dm-border-subtle)",
          display: "none",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: "18px",
          gap: "14px",
          textAlign: "center",
        },
        { id: "dmusic-dock-cover-card" },
      );
      coverCard.appendChild(
        el(
          "img",
          {
            width: "240px",
            height: "240px",
            maxWidth: "100%",
            aspectRatio: "1 / 1",
            borderRadius: "16px",
            objectFit: "cover",
            boxShadow: "var(--dm-shadow)",
            background: "var(--dm-surface-hover)",
          },
          { id: "dmusic-dock-big-cover" },
        ),
      );
      coverCard.appendChild(
        el(
          "div",
          { fontSize: "16px", fontWeight: "700", color: "var(--dm-text)" },
          { id: "dmusic-dock-big-title", textContent: "" },
        ),
      );
      coverCard.appendChild(
        el(
          "div",
          { fontSize: "12.5px", color: "var(--dm-text-muted)" },
          { id: "dmusic-dock-big-sub", textContent: "" },
        ),
      );

      panel.appendChild(headerRow);
      panel.appendChild(tabsRow);
      panel.appendChild(lyricsCard);
      panel.appendChild(queueCard);
      panel.appendChild(coverCard);

      (document.body || document.documentElement).appendChild(panel);
      updateSourceWidgets();
      return panel;
    }

    function updateDockHeader() {
      const sig =
        state.title +
        "|" +
        (state.subtitle || state.artist) +
        "|" +
        state.thumb;
      if (sig === state.lastHeaderSig) {
        syncDockLikeButtonState();
        return;
      }
      state.lastHeaderSig = sig;
      const titleEl = document.getElementById("dmusic-dock-title");
      const artistEl = document.getElementById("dmusic-dock-artist");
      const thumbEl = document.getElementById("dmusic-dock-thumb");
      const bigCover = document.getElementById("dmusic-dock-big-cover");
      const bigTitle = document.getElementById("dmusic-dock-big-title");
      const bigSub = document.getElementById("dmusic-dock-big-sub");
      if (titleEl) titleEl.textContent = state.title || "";
      if (artistEl) artistEl.textContent = state.subtitle || state.artist || "";
      if (thumbEl && state.thumb && thumbEl.src !== state.thumb)
        thumbEl.src = state.thumb;
      const hiRes = getHighResThumb(state.thumb);
      if (bigCover && hiRes && bigCover.src !== hiRes) bigCover.src = hiRes;
      if (bigTitle) bigTitle.textContent = state.title || "";
      if (bigSub) bigSub.textContent = state.subtitle || state.artist || "";
      state.lastLikedState = null;
      syncDockLikeButtonState();
    }

    function extractQueueItemData(item, isSelected) {
      const data =
        item.data ||
        (item.__data && item.__data.data) ||
        (item.polymerController && item.polymerController.data) ||
        (item.inst && item.inst.data) ||
        null;
      let thumbUrl = "",
        titleText = "",
        artistText = "",
        durationText = "";

      if (data && typeof data === "object") {
        const thumbs =
          (data.thumbnail &&
            Array.isArray(data.thumbnail.thumbnails) &&
            data.thumbnail.thumbnails) ||
          (data.thumbnails &&
            Array.isArray(data.thumbnails) &&
            data.thumbnails) ||
          null;
        if (thumbs && thumbs.length) {
          const chosen = thumbs[thumbs.length - 1] || thumbs[0];
          if (chosen && chosen.url) thumbUrl = chosen.url;
        }
        const vid =
          data.videoId ||
          (data.navigationEndpoint &&
            data.navigationEndpoint.watchEndpoint &&
            data.navigationEndpoint.watchEndpoint.videoId) ||
          "";
        if (!thumbUrl && vid)
          thumbUrl =
            "https://i.ytimg.com/vi/" +
            encodeURIComponent(vid) +
            "/mqdefault.jpg";
        if (data.title) {
          if (Array.isArray(data.title.runs))
            titleText = data.title.runs
              .map((r) => r.text || "")
              .join("")
              .trim();
          else if (data.title.simpleText)
            titleText = String(data.title.simpleText).trim();
        }
        if (data.longBylineText && Array.isArray(data.longBylineText.runs))
          artistText = data.longBylineText.runs
            .map((r) => r.text || "")
            .join("")
            .trim();
        else if (
          data.shortBylineText &&
          Array.isArray(data.shortBylineText.runs)
        )
          artistText = data.shortBylineText.runs
            .map((r) => r.text || "")
            .join("")
            .trim();
        if (data.lengthText)
          durationText =
            data.lengthText.simpleText ||
            (Array.isArray(data.lengthText.runs)
              ? data.lengthText.runs.map((r) => r.text).join("")
              : "");
      }
      if (!thumbUrl) {
        const imgEl = item.querySelector("yt-img-shadow img, img#img, img");
        const rawSrc = imgEl
          ? imgEl.src || imgEl.getAttribute("src") || ""
          : "";
        if (rawSrc && !rawSrc.startsWith("data:image/gif")) thumbUrl = rawSrc;
      }
      if (!thumbUrl && isSelected && state.thumb) thumbUrl = state.thumb;
      if (!titleText) {
        for (const elNode of Array.from(
          item.querySelectorAll("yt-formatted-string.song-title, .song-title"),
        )) {
          const candidate = (
            elNode.getAttribute("title") ||
            elNode.textContent ||
            ""
          ).trim();
          if (candidate && !/^\d{1,2}:\d{2}(:\d{2})?$/.test(candidate)) {
            titleText = candidate;
            break;
          }
        }
      }
      if (!artistText) {
        const bEl = item.querySelector("yt-formatted-string.byline, .byline");
        if (bEl)
          artistText = (
            bEl.getAttribute("title") ||
            bEl.textContent ||
            ""
          ).trim();
      }
      if (!durationText) {
        const dEl = item.querySelector(
          "yt-formatted-string.duration, .duration",
        );
        if (dEl) durationText = (dEl.textContent || "").trim();
      }
      return {
        thumbUrl,
        titleText: titleText || "Unknown",
        artistText,
        durationText,
      };
    }

    function refreshQueueList(force = false) {
      const qScroll = document.getElementById("dmusic-dock-queue-scroll");
      if (!qScroll) return;
      const nativeItems = Array.from(
        document.querySelectorAll("ytmusic-player-queue-item"),
      );
      const selIdx = nativeItems.findIndex((it) => it.hasAttribute("selected"));
      const hash = nativeItems.length + ":" + selIdx + ":" + state.trackKey;
      if (!force && hash === state.lastQueueHash) return;
      state.lastQueueHash = hash;

      const parsedItems = nativeItems
        .slice(0, 40)
        .map((item) => ({
          item,
          isSelected: item.hasAttribute("selected"),
          info: extractQueueItemData(item, item.hasAttribute("selected")),
        }));
      const countEl = document.getElementById("dmusic-dock-q-count");
      if (countEl)
        countEl.textContent = nativeItems.length
          ? nativeItems.length + " tracks"
          : "Empty";

      const frag = document.createDocumentFragment();
      if (!parsedItems.length) {
        frag.appendChild(
          el(
            "div",
            {
              padding: "24px 12px",
              textAlign: "center",
              fontSize: "12.5px",
              color: "var(--dm-text-muted)",
            },
            { textContent: "Queue is empty." },
          ),
        );
      } else {
        parsedItems.forEach(({ item, isSelected, info }) => {
          const row = el(
            "div",
            null,
            { className: "dmusic-q-row" + (isSelected ? " is-playing" : "") },
            [
              el(
                "img",
                {
                  width: "40px",
                  height: "40px",
                  borderRadius: "8px",
                  objectFit: "cover",
                  background: "var(--dm-surface-hover)",
                  flexShrink: "0",
                },
                { src: info.thumbUrl || "", loading: "lazy" },
              ),
              el("div", { flex: "1", minWidth: "0" }, null, [
                el(
                  "div",
                  {
                    fontSize: "12.5px",
                    fontWeight: isSelected ? "700" : "600",
                    color: isSelected ? "var(--dm-accent)" : "var(--dm-text)",
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  },
                  { textContent: info.titleText },
                ),
                el(
                  "div",
                  {
                    fontSize: "11px",
                    color: "var(--dm-text-muted)",
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  },
                  { textContent: info.artistText },
                ),
              ]),
              el(
                "span",
                {
                  fontSize: "11px",
                  color: "var(--dm-text-dim)",
                  flexShrink: "0",
                },
                { textContent: info.durationText },
              ),
            ],
          );
          row.onclick = () => {
            (
              item.querySelector("ytmusic-play-button-renderer") || item
            ).click();
          };
          frag.appendChild(row);
        });
      }
      clearNode(qScroll);
      qScroll.appendChild(frag);
    }

    function isWatchLyricsTabActive() {
      const playerPage = document.querySelector("ytmusic-player-page");
      if (!playerPage || !playerPage.hasAttribute("player-page-open"))
        return false;
      const tabs = playerPage.querySelectorAll("tp-yt-paper-tab");
      if (!tabs || tabs.length < 2) return false;
      return (
        tabs[1].getAttribute("aria-selected") === "true" ||
        tabs[1].classList.contains("iron-selected")
      );
    }

    function ensureWatchLyricsFallback() {
      if (window.__dmusicRightPanelEnabled) return;
      const playerPage = document.querySelector("ytmusic-player-page");
      if (!playerPage) return;
      const tabRenderer = playerPage.querySelector(
        "#side-panel #tab-renderer, #side-panel ytmusic-tab-renderer",
      );
      if (!tabRenderer) return;
      const active = isWatchLyricsTabActive();
      let box = document.getElementById("dmusic-watch-synced-lyrics");
      Array.from(tabRenderer.children).forEach((child) => {
        if (child.id === "dmusic-watch-synced-lyrics") return;
        child.style.display = active ? "none" : "";
      });
      if (!active) {
        if (box) box.style.display = "none";
        return;
      }
      if (!box) {
        box = el(
          "div",
          {
            display: "flex",
            flexDirection: "column",
            height: "calc(100vh - 215px)",
            minHeight: "300px",
            position: "relative",
          },
          { id: "dmusic-watch-synced-lyrics" },
        );
        const scrollArea = el("div", null, {
          className: "dmusic-lrc-scroll",
          id: "dmusic-watch-lrc-scroll",
        });
        scrollArea.addEventListener(
          "wheel",
          () => {
            state.watchUserScrollUntil = Date.now() + 4000;
          },
          { passive: true },
        );
        scrollArea.addEventListener(
          "touchstart",
          () => {
            state.watchUserScrollUntil = Date.now() + 4000;
          },
          { passive: true },
        );
        box.appendChild(scrollArea);
        box.appendChild(
          el(
            "div",
            {
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "8px 4px",
              borderTop: "1px solid var(--dm-border-subtle)",
              position: "relative",
            },
            null,
            [createDirectLyricSwitchButton("watch")],
          ),
        );
        tabRenderer.appendChild(box);
        renderLyricsInto(scrollArea, "dmusic-lrc-line", false);
        updateSourceWidgets();
      }
      box.style.display = "flex";
    }

    function computeDesiredLayoutMode(enabled, hasTrack) {
      const inGrace =
        Boolean(state.trackKey) &&
        state.noTrackSince > 0 &&
        Date.now() - state.noTrackSince < NO_TRACK_GRACE_MS;
      if (!hasTrack && !inGrace) return "idle";
      return Boolean(enabled) && state.rightPanelOpen ? "split" : "full";
    }

    function applyLayoutClasses(enabled, mode) {
      const root = document.documentElement;
      if (!root) return;
      const wantWatchHidden = Boolean(enabled);
      if (state.lastWatchHidden !== wantWatchHidden) {
        state.lastWatchHidden = wantWatchHidden;
        root.classList.toggle("dmusic-watch-hidden", wantWatchHidden);
      }
      if (state.lastLayoutMode === mode) return;
      state.lastLayoutMode = mode;
      root.classList.toggle("dmusic-mode-idle", mode === "idle");
      root.classList.toggle("dmusic-mode-full", mode === "full");
      root.classList.toggle("dmusic-mode-split", mode === "split");
      if (mode === "split") {
        updateDockHeader();
        if (state.activeTab === "queue") refreshQueueList(false);
      }
    }

    window.__dmusicSyncRightPanel = function (enabled) {
      if (isGoogleAuthPage()) return;
      injectGlobalDMusicTheme();
      injectBaseStyles();
      injectLayoutModeStyles();
      installInstantWatchGuard();
      installSmoothSeekDrag();
      ensureRightDockPanel();
      const meta = getNowPlayingMeta();
      if (meta.hasTrack) state.noTrackSince = 0;
      else if (state.trackKey && !state.noTrackSince)
        state.noTrackSince = Date.now();
      applyLayoutClasses(
        Boolean(enabled),
        computeDesiredLayoutMode(enabled, meta.hasTrack),
      );
    };

    function renderLyricsInto(container, lineClass, isDock) {
      if (!container) return;
      const frag = document.createDocumentFragment();
      const nodesRef = [];
      if (state.loading) {
        frag.appendChild(
          el(
            "div",
            {
              padding: "28px 12px",
              textAlign: "center",
              fontSize: "13px",
              color: "var(--dm-text-muted)",
            },
            { textContent: "Fetching synced lyrics..." },
          ),
        );
        clearNode(container);
        container.appendChild(frag);
        container.scrollTop = 0;
        if (isDock) state.dockLineNodes = [];
        else state.watchLineNodes = [];
        return;
      }
      if (state.lines.length > 0) {
        state.lines.forEach((line, idx) => {
          const row = el("div", null, {
            className:
              lineClass + (idx === state.activeIdx ? " is-active" : ""),
            textContent: line.text || "♪",
          });
          row.onclick = () => seekToTime(line.time);
          nodesRef.push(row);
          frag.appendChild(row);
        });
        clearNode(container);
        container.appendChild(frag);
        if (isDock) state.dockLineNodes = nodesRef;
        else state.watchLineNodes = nodesRef;
        if (state.activeIdx === -1) container.scrollTop = 0;
        return;
      }
      if (state.plainText) {
        state.plainText.split(/\r?\n/).forEach((txt) => {
          frag.appendChild(
            el(
              "div",
              {
                fontSize: "15px",
                lineHeight: "1.6",
                color: "var(--dm-text)",
                padding: "4px 8px",
              },
              { textContent: txt || " " },
            ),
          );
        });
        clearNode(container);
        container.appendChild(frag);
        container.scrollTop = 0;
        if (isDock) state.dockLineNodes = [];
        else state.watchLineNodes = [];
        return;
      }
      frag.appendChild(
        el(
          "div",
          {
            padding: "28px 12px",
            textAlign: "center",
            fontSize: "13px",
            color: "var(--dm-text-dim)",
          },
          {
            textContent: "No matching synced lyrics available for this track.",
          },
        ),
      );
      clearNode(container);
      container.appendChild(frag);
      container.scrollTop = 0;
      if (isDock) state.dockLineNodes = [];
      else state.watchLineNodes = [];
    }

    function renderAllLyricsViews() {
      renderLyricsInto(
        document.getElementById("dmusic-dock-lrc-scroll"),
        "dmusic-dock-line",
        true,
      );
      renderLyricsInto(
        document.getElementById("dmusic-watch-lrc-scroll"),
        "dmusic-lrc-line",
        false,
      );
      updateSourceWidgets();
    }

    function syncActiveLyricHighlight() {
      const video =
        state.boundVideo && state.boundVideo.isConnected
          ? state.boundVideo
          : document.querySelector("video");
      if (!state.lines.length || !video) return;
      const now = video.currentTime + 0.18;
      let found = -1;
      for (let i = 0; i < state.lines.length; i++) {
        if (state.lines[i].time <= now) found = i;
        else break;
      }
      if (found === state.activeIdx) return;
      const prev = state.activeIdx;
      state.activeIdx = found;

      if (state.dockLineNodes.length) {
        if (prev >= 0 && state.dockLineNodes[prev])
          state.dockLineNodes[prev].classList.remove("is-active");
        if (found >= 0 && state.dockLineNodes[found]) {
          state.dockLineNodes[found].classList.add("is-active");
          const dockScroll = document.getElementById("dmusic-dock-lrc-scroll");
          if (dockScroll && Date.now() > state.dockUserScrollUntil) {
            dockScroll.scrollTo({
              top: Math.max(
                0,
                state.dockLineNodes[found].offsetTop -
                  dockScroll.clientHeight * 0.36,
              ),
              behavior: "smooth",
            });
          }
        }
      }
      if (state.watchLineNodes.length) {
        if (prev >= 0 && state.watchLineNodes[prev])
          state.watchLineNodes[prev].classList.remove("is-active");
        if (found >= 0 && state.watchLineNodes[found]) {
          state.watchLineNodes[found].classList.add("is-active");
          const watchScroll = document.getElementById(
            "dmusic-watch-lrc-scroll",
          );
          if (watchScroll && Date.now() > state.watchUserScrollUntil) {
            watchScroll.scrollTo({
              top: Math.max(
                0,
                state.watchLineNodes[found].offsetTop -
                  watchScroll.clientHeight * 0.38,
              ),
              behavior: "smooth",
            });
          }
        }
      }
    }

    function bootModernLayout() {
      if (isGoogleAuthPage()) {
        applyGoogleAuthTheme();
        setTimeout(applyGoogleAuthTheme, 180);
        setTimeout(applyGoogleAuthTheme, 600);
        setTimeout(applyGoogleAuthTheme, 1400);
        setTimeout(applyGoogleAuthTheme, 2600);
        let authTimer = 0;
        const authObs = new MutationObserver(() => {
          if (authTimer) return;
          authTimer = setTimeout(() => {
            authTimer = 0;
            applyGoogleAuthTheme();
          }, 180);
        });
        authObs.observe(document.body || document.documentElement, {
          childList: true,
          subtree: false,
        });
        return;
      }

      injectGlobalDMusicTheme();
      injectBaseStyles();
      injectLayoutModeStyles();
      installInstantWatchGuard();
      installSmoothSeekDrag();
      ensureRightDockPanel();
      window.__dmusicSetTheme(state.theme, false);

      document.addEventListener(
        "keydown",
        (e) => {
          const tag =
            e.target && e.target.tagName ? e.target.tagName.toLowerCase() : "";
          if (
            tag === "input" ||
            tag === "textarea" ||
            (e.target && e.target.isContentEditable)
          )
            return;
          if (
            e.code === "Space" ||
            e.key === "k" ||
            e.key === "K" ||
            e.key === "MediaPlayPause"
          ) {
            const video = state.boundVideo || document.querySelector("video");
            if (video && !video.paused) state.userPausedAt = Date.now();
          }
        },
        true,
      );

      document.addEventListener(
        "click",
        (e) => {
          const playPauseClicked =
            e.target && e.target.closest
              ? e.target.closest("#play-pause-button")
              : null;
          if (playPauseClicked && e.isTrusted) {
            const video = state.boundVideo || document.querySelector("video");
            if (video && !video.paused) state.userPausedAt = Date.now();
          }
          const playerBar =
            e.target && e.target.closest
              ? e.target.closest("ytmusic-player-bar")
              : null;
          if (!playerBar) return;
          const interactive = e.target.closest(
            "button, tp-yt-paper-icon-button, tp-yt-paper-slider, #progress-bar, #sliderContainer, #sliderBar, #sliderKnob, .slider-knob-inner, ytmusic-like-button-renderer, ytmusic-menu-renderer, .volume-slider, .left-controls, .right-controls",
          );
          if (interactive) return;
          if (window.__dmusicRightPanelEnabled !== false) {
            e.preventDefault();
            e.stopPropagation();
            state.rightPanelOpen = !state.rightPanelOpen;
            applyLayoutClasses(
              true,
              computeDesiredLayoutMode(true, getNowPlayingMeta().hasTrack),
            );
          }
        },
        true,
      );

      if (window.__dmusicRightPanelEnabled !== false)
        window.__dmusicRightPanelEnabled = true;
      window.__dmusicSyncRightPanel(window.__dmusicRightPanelEnabled);
      ensureBrandAndThemeControls(true);

      setInterval(() => {
        if (document.hidden) return;
        bindVideoEvents();
        const meta = getNowPlayingMeta();
        if (meta.hasTrack) state.noTrackSince = 0;
        else if (state.trackKey && !state.noTrackSince)
          state.noTrackSince = Date.now();
        const desiredMode = computeDesiredLayoutMode(
          window.__dmusicRightPanelEnabled,
          meta.hasTrack,
        );
        applyLayoutClasses(
          Boolean(window.__dmusicRightPanelEnabled),
          desiredMode,
        );
        loadLyricsForCurrentSong(false, meta);
        syncActiveLyricHighlight();
        if (desiredMode === "split") syncDockLikeButtonState();
      }, 200);

      setInterval(() => {
        if (document.hidden) return;
        ensureBrandAndThemeControls(false);
        collapseDefaultWatchPageImmediately();
        ensureWatchLyricsFallback();
        if (state.lastLayoutMode === "split" && state.activeTab === "queue")
          refreshQueueList(false);
      }, 1500);
    }

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", bootModernLayout);
    } else {
      bootModernLayout();
    }
  } catch (err) {
    console.error("[D-Music UI Boot Error]", err);
  }
})("data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAgAAAAIACAYAAAD0eNT6AAIVdUlEQVR42uy9CbBt2Vketv59zh3e0O/1oG4jJGsWoJZkUYgUYlTLBkEEhBSlluIhTmTFsqsMVQ5JxZXCsaorhMgmpKyiwGqBkBQbB3cLCZBIBCKiG2zMJCQLujW1hkbqQa/nN97hnPVl7WGt9f//+tc+96kbNLB+uHq37z33nH322Xutf/iGhfvyDJq+/jyf/yshvlLeR4sWLVq0eIJj8RX6vtrG185DixYtWrQ4QgLwlbZRkGsbaYsWLVq0aPGXrgPQNvwWLVq0aNGibXQtWrRo0aJFCx7Ldgr+0iZ9aKeiRYsWLVwbAbRoHaAWLVq0aNE2gBYtWrRo0aLFV3B07RS0aNGiRYsWLQFo0aJFixYtWrQEoEWLFi1atGjhGgiwRYsWLVq0cA3D1k5gixYtWrRo0cK1EUCLFi1atGjRoiUALVq0aNGiRYuWALRo0aJFixYtWgLQokWLFi1atGgJQIsWLVq0aNGiJQAtWrRo0aJFi5YAtGjRokWLFi1aAtCiRYsWLVq0aAlAixYtWrRo0aIlAC1atGjRokWLlgC0aNGiRYsWLVoC0KJFixYtWrQEoJ2CFi1atGjRoiUALVq0aNGiRYuWALRo0aJFixYtWgLQokWLFi1atGgJQIsWLVq0aNGiJQAtWrRo0aJFi5YAtGjRokWLFi1aAtCiRYsWLVq0aAlAixYtWrRo0aIlAC1atGjRokWLlgC0aNGiRYsWLVoC0KJFixYtWrRoCUCLFi1atGjRoiUALVq0aNGiRYuWALRo0aJFixYtWgLQokWLFi1atGgJQIsWLVq0aNGiJQAtWrRo0aJFSwBatGjRokWLFi0BaNGiRYsWLVq0BKBFixYtWrRo0RKAFi1atGjRokVLAFq0aNGiRYsWLQFo0aJFixYtWrQEoEWLFi1atGjREoAWLVq0aNGiRUsAWrRo0aJFixYtAWjRokWLFi1atASgRYsWLVq0aNESgBYtWrRo0aJFSwBatGjRokWLFi0BaNGiRYsWLVq0BKBFixYtWrRo0RKAFi1atGjRokVLAFq0aNGiRYuWALRo0aJFixYtWgLQokWLFi1atGgJQIsWLVq0aNGiJQAtWrRo0aJFiy/nWLZT0KLFZQeFLzyOv42BL/C5Hs/r62Nwl/lc9AX+3RN57t0X+RhatGgdgBYtLmPRJrWA05fx1xN1/N0T8PrdF/KaN954Y/c4nsM9zuN/vOf+y/36qb2nFi2+qNl0ixZHvna89+6mm24arqHnP//5w7933HGHeU3deefzcf31dwzV2utf/3p0XdcquBYt1Foc7g0a75c7h3/PnLme3A3hm9vGB1133Z3D/XL99dej3UctWgLQ4s8twgZP/Qbfb+5xYw/f45WvfKUPCw+esEQi/M87brmlqyUP99133/TzF7snP/neL/pC1x/Pk5/85Md1HNN6Pqzt99331eH9fUD8ftPz3zb3gxvUC8z86rbK818XErYzZ+4g/ff5D24znuEG80ivu+4fjc/FNrAvJM6cObNxvbruuutw1OeoPfZW/s2N47c38t/dej3cjXdS/7Nbhx9cPz3PTXMvjSP+7Au9W0NX59VdfH/9e+uThHD/oiUHLVoC0GI2QjXRxY2+3+Rf9apXrecef8sttyw+9alPndy96qrTW6vuypVbX+O67ppwQV21cN3pNdyVi45Ow9ExInecHJ30cLthLdqC99uOaCtcfVsEtwgJAAFYuPHfaWlE+DNynl+jw38Anq+g4fHhNfqfj5fz9PcgjINyDH/j4iqY/rjLz+n5C6hlOT1//2Qew8v44SHxseG3FA7bU0xnCOzvaXjp8Ojwt13X/8pPz9/F56fhEPsHYnxxGn7kpqMO50C8R5/faf+3mB5P/eGx95CRAuT4e0Y6Q8Mpzv85vZrH9LpuPIHhzY3nyPefR/+Cw3v37DwNR4fxBYfnoHjswwcxHOvw4/BDj/Gv+3PWHzA/V8O7Q/8606fl43NiOhhQfF4i9lkjPwN7e+J503UQnh+uw3iy0D/jcLanj8nlq2U8lYivDpqea+2G0+76D5zYC/vx8u2ftxuvM4zXhhsuiG74vNh11Z+Z/mEhywatw/s+7Fy3Co/Yo87theO7GL4/Fw71XLh2zhK68+GpHqGOHqQOD3nXPbzbbT98+vTW+ePHj18IG72fu7dvu+22LiYGt956q29JQYuWALQNf/j8a5v9zTfffHpvzz8lrFBPp8XimeSWzwg/fkpYyL4qrB9fFVa2K8MldCp8Hd9aLrtuEZawsHpR+Bo3zXEB5BvMtLXwZXZc65G2aLk0gT3O521R/p6GnTYu4MPqG6erPiYENH2Lov5Sz+jGhXraYKbNIW6VaQ1P7wfOwXpaSu8nHZqx5oJhAYcNY9rCwH/PNzioZ58e3J9nUP5vtiGWx5beV3oEew9+eutTwsGPndQ54gnAtM2n5IL0ecnnj8Rx8mOJ/11+HkiL1fhq4nyy9zNeCuwcpuuHpu/Hc8gTQ9KXHHve9Bn7fJJ4whE/CaQkIl47Y6pG8dQR1GfghlQW7C3z143vlqbsKSQBw1d/ba/X63Atr9fh2/PhB+fDTfdweM8PdET3hETiLnS4u1t3n97a2vqzkE/c//a3v32vlhSMCcG/C++uawlBSwBafCV/1rcMbfZr6fWvf+lat/D/1dve9hRa4esOV+sX+TVeGH75dWHleVpYi65dbi23Ft1y3GTiguz9VMb4ocqbSvapYB4L+XHTxFjlTmWYj9V4+PuheB13/2ljS4WZ2iWhNh22qBcbuNxA8kY6bgA0rsZ5EyCSGxzfDKbkgaaNwJOsOOFzAkAsUVHbV77JPDuuDhJP56euAoqH8kzF3DBjMYyUXVGRCOQ9kD1X3ICmVglS8UyxZI6frSsOZ2ql6GRs3PtoOh+5C5PyKYzJGqXj9WoDdVOvY9qcuyk59LkhEROCeGxxl005ZNrsnfhAfTpxyIlQTL50CpAzVRev3fx5kkouWGI1vDHKiaPokKgkw2cYIPUbcHoQxe0f8XmmExnvo25s/OTPKf6Fm7ovft33FtYXw7f3h3v9M/Drj4RT+CeEww8eHFz8+K/8yq88aiUEN9xwg29jg5YAtPiK2vTv6Gf5K/6Lt7zlLc9yi+1vCpv9t4V2/X8WqouvCdX76W65cKEf6darVb+ADFUHjSX1sMH3Ldrh9+s1rQ5XtAqPW60O3WH4/uDgoP/XHa7DV/h5/xyrdf88YTFaD+3XvsXbP8nU1k4JgtzjvLw6BVcuPpbYfp+axJQWblQ5a2AcOjJrcrbWpwout55jqzofsG4hpz/iGyk7Hs9eGWkT6lgFyd98/HtKLeWYhJFTnQGQK3oNfAfmCUD6FcoOiL6IUpdFThjysbENU6Y84lQ4/jypMxK7JJQ+R/65EDtmiu0DcQjTeGa4jjQ7ErmbI2cFKcnpky5KVTzvWBXb9bRXT737cWoj3nP8TJDeX+4OkCBvjt0xfpHmDTykAt34feym9YfU9aOEAPijBbkFLdxysRgAgKHrNv7bhf8eW25uyr8GhsbwHOH5uunCXYf7MbQO7g8P/Uj48R+Ee/J33Hr5gVtvffv9/B2/9KWvX95wg/Nzo4UWLQFo8SXa3g+ArO6mm16WNv03vvGNOzsnTn9TWEr+RlgQvissdF+/u7NzrF80w0bu+o08bM79Jr/uN+yDYUPf7/b2DtylvT26dGnP7e3tuUv7e24/bPT9Zt+3Iter9bDBx808r3R5g3Fxhi4uumlxJPkzSlV9bs3Geb4u8FPthgo7ncoZsxPTdWKbsGqbD39Odhueb2oiczFSD/AtbUpQYpU4lcHIu4aR/VDGNEAlRFBtaDJ2cKjtnT8J/5ZUPwVOdVv4lAX5M0Q5zCiaN+rY82GUiZovNuqpwgXfhllnYdp4nbhy+LVBPIsT1TpN5zUnTvl9QZ5klgDI8YwYRsDlZEKAMJy4puDSPu1YC4aNfiDHG2zcE7sK8Zn7zb9/nsVySApCQhD+3Vq60LRzy+USi5AgDP92faIwZI/hf/v/HxOL/t4N9/4jISH4w/DL/w+d/41b/+2//RAHAr/sZS9b3H777evWFWgJQIsv+Wr/lQH52/kpEVh+9dOe9a2hBPjBUHi/IiwQz1lu7wyV/Xp92H/4635FCQlAd/HSJTp34QKdPXfenTt/3p2/eNHtXbwUEoHDPiMYFooIvhoWr+FfyhfQNIM22/Zi4WebL1yaFUfw2LBA5kGxuFRztcyAXdMCDqOeB6u4HKsv+V6IQoonH3dazGPZz9rKYsRNI5UBzjG4Id8KSO2g8TkhugK5a8A3Tco9C36M7LjlW0CqjItdXuzXU8eE5AYn5vhxo9YfhXpxYjgAwE4AnMZ+8GOH0bXgo3DwjjQZSZfSRxLnicrUBEWWxNAF8rWJ4RZy5kLqnKE4MzKJZYkL8n0SP9/yCFGu0FCXKbHOFKYLcLpHIvZgqPpDI6BPDLZCUrC9te22t7fC1w62tpe+7yIMDxsaBWNCcHh40D/PfwojuveExeGd77rlF/44dwVeupxAhOu23LYEoIX7kqHqLXiL/2d/9u3PWxP97bDp/2C3XD6vv+lXYSMPc8G+Iliv/JouXbzUPXL2MXrowYfdY2fPugsXLoaq/nDE2HesHh/7jy4htkkBy6aVEqRqQMiKUnbCZT2V5vNkrM1xgWPQaQH8Up0FseEUlXkEyuXNrmgaA/WRgDNem2UCAoRmbAeqrs3zXt7pQH7LKQEgDVSDcaKo6FBQMfTQGyJPUWQ9CziFsiDZ9CCnWjEQAEpSo4DYugGrsuX5nsYb0IgDmcgohkXqnlAxyOAJgJf1e5H1wfyMXGrz524Spsp9TAzYNWslIcTPI6nrQXZDrKvEqc4RkfUIxzkwrJND7N5j2If+mANYd2tr4Xa2t92x3WPhawchKQj0i65/wLJPBkLHYEgGQjLx26Ev+O/OH55/x/ve9a4zscPY6xS0RKAlAC2+qBv/7Qve5v/pN/3s91O39Q9C9ffdx44dXx72m34Yvi/Dpr9/eNg9+uhj3UMPPeIeeuRhd/b8udDK3x829i7MFPu5Y5p/umlGDz7/zi1KsOo0VfrdhL6PwCnfyfkpdHs2L29F9V6UOWDL4YgwD2w7VU3KOspkG1AuJqncWvLzq2RlRMT7aQ2lTHMD3175dssYD2l5lqyHPI9XyzX4Hj/9LS96xYbHQXPqPSYE+lTlW4mNVdRb4ww+ribJhBCfE2+ni9lOBAV6dQ6IvQek/06bpoBRKICiqYuswSFk4D4mMGrcKD2/ClkPgBQGQrwsJeBnopPqxoRxjHpbd3wcxH5jJTNgKVUexVANtWGAUEld7z7hb/oxQt8dOLa7644dO+Z2d3d8YBD0D+ipPcPrhJHfI+GPfmnlVzf/6i/94h/FNejVr3511xKBlgC0+Av8zEIGnir+8P3xr3rKs/9mWNJ+eHtr50X97X4Y5vOhvbcKrfvukcce6+4/83l35sGH3GPnzjofZvaLATyUW/ixQsjoalZgRpAYZRQ1dMWiKV/EJqrIM9xcnVKBNk8AK91GpkylAm9jw8DcQ/LPoVv7FQV98XypauPtiGnDTd0OmE/JkeO6FS9nw/pcoKh1uYaBnjiTbgRYQMZiV5oSMSJ5npzRSbDGALHJz8+PyEoULY9t3Gnr4tcAyb/lWHz9kYnqnzT+Qc4MSEATSLT8ZUID9jFBwRfJgFLkD5uMcQVvj5Axaojvn0QPxGhfpdbP+D1RgkmWbAJiz8WTVg6eZRgcjbfgPxv0CzCOpsLm706ERODEyRPu2M7uejEwhmjZ03wHUC/8e9erw3/5K++85df7vw2y0otBH6klAi0BaPHnF734TuTs/+RP/uSxY1dc/fcCDOhHdo4de9aqB+OtVr5HAl/a2w+b/hn67L33uocefXQA+C37tt6iSzx53npl7CjVaoVoiSf0eSr2kdvg3skNV669uYJLgLe4oIH3LUVhSWIXyNUixHGzhZy4mIsG7LE+A0PQw8gKUCAH5TA4LsQJYAZFISS4+tiZbc0sx0jVrkDmxb6vPKlRL6CkQZI6HzpZK8GLxfvn4wz77EiMAU1odyGiMx43MR0FXq2ihBHoqbrixLviwQIAmfAaOpWgAjMxCie5DJrU8ym2K2b5pai1wGbumaUnxjgpYZu6VHCG0ECa8ZDqhzl1vdqaEQXDBXIckA6WZc1ESh0qdWDSxC93F+OoILQ3tsOY4NQVV7iTJ46HMcFWr4IUGMFLGsGDh78dKAU3vetdv/h+N2EEJhphYw60BKCFe4JFe+Lm/6affctriJY/unPsxLP3A0rfBVGQkJ3TI4+d7e7+7Ofcvffd5y4EAF9PIVpMlX7M8Plskhyv+CG11MBFWFDsILJVDgHcQlHxEqvAiK80rH1MrHVNJeqer+VTEiIQ0oqjTaIbgQJIGDcMX1jr2WW1rjgjZS9tEJQR3uUc2sm/I52sZI0CwFXUBFShKJvJFuVf0SfZFkKSwJA48gmEyYRroPH9lBkfLosFkUkfZO/XSbEeh4KLITYoCOqgKzdIs/EBka+VeEX22QMOMx0hTdMruA4CVkAM7McQLjMCUCQwJFR0ECDnOQxIWk5sxNU7beyE/B5oEsIqu14T8FY9/UjVnMY2frw2whgxJAEn3OlTV7idY7uDHGKv/NUnC6Er8J7ACHr9e951yx9HCuHtt9/UWAMtAWjxeOO3fuu3loGGM7T73/zzP//Xndv657s7u9/YU/ECUnfVLZbdgw891N316U+7++4/M6D2A+1n4BAjzl2BKPAmm6xgyHWwjT22HyNP32mhFdXMRm7V58YCa5WbmxOKta1sKdtiOHwr8ur5iKUBUcJXKsmpWa2o6iCQ+ca42azmi16wmNeXG7k8Xt6LyC1dse2pcQf4HNqparZ4MbjaTsfTp9SoR2dsWgaoEkeQsudVsRgdlPz6LOFcoOpE54dIUhQz8q1E/BPTS+CfBVVGME4lkum8EJ9yjZ/TmNyQ0e3JFTYE3VPt4zPJgRzH8JuG2O3h5RAB+urQk3+pQ5Dy7k6bdcqOBNeg6MW7Qp0RRgPH3enTpwNW4Ni6l1YOHYGupxIHvNFbL+yf/1/e/2u/dk8cDbSxQEsAWnzBXH7Xu+35n/qpn/rqYyev+t8Dv/fv9nf/wf7BOnxPDz/6aPfxuz7p7gkV/+HKu63FCNjxUaWPo69VCxJcxQxSgUfw6zU3mwPYkkyu2ueMSi/NnhkEn8AnpnbL1t6DoEfWrNsJsS+Iaq1IIDh1jyR4TrSqqeDUk8ooAN1ChkgyRMKAsqoXFXJZ15VruKts9uwzzfgyWwynnBUz3DksyWWn8OVKjQ+u6PKQM+bvJF5YvhY/jxoYac+IirdViD+kMZXBlMizFz2JSokVQXUMzMQ1l9ASc1nCE52RxGhYhY014KMIp1gKrvBFGH/MTC9iWsCSLOqcUh/UCEh2PBPVN8gQDxTDK/qOwJWnA07gWI83WvZaBAeHB+fCA/7Zu991y79s3YCWALR4vFX/W/6v14ZW208EdO5VF85f6Odw/vyFi4uPho3/03f/meuR/tsBtOOZqh4Ap/RiU5UPpnqmRWI4XYhTmFDM3Tk9Tz3WuULP3DEKXpo/8rmwL5rrBeJcM/0hgGGQQDQFSiv/1zHwF8lWKgmF2AIHAAHUqlASBYqP0rgDBm5MjvlLpTqyCkKSSnxa24cMUKRAyqPcmnlCo4WPyNxc8jNDHydr66frglMc9QbrJBaCgyyhQH/W+SCrUaSQhKS0HCBEeso5C39NPQKhAvsYxzpsvi4SX57gcCCloo1SBZMJUqgWEp2u2QWei0yRE/TMrsy31KcXqcCc4xo9Cka54Z5S2GMErgyJQAAPrkLtsew7kEFE7I/Csf6DOBZo3YCWALS4jFn/zTe//Wnd1uJnjh8/9r0B1Ne33lZhzrb89Gf+zH30E3e5C5cuDa3+/gMchHrA0d4M1c+E2MFBfZ5VcUlK1Sk5WtZihwICGqjzsjVO7LmJtW9j0kBCyMemNElNNViSKcZmDUWnIrHwl7N+CDMhyAQFaqtIOybKZgUsXTxGWQRJwRm10YnMQOsbiLcoJ+iynZ6/4edHbqSRcOadSbvXmHwYUDS5O0twwXSOPMMJmGMg0niQjD9IyR+VQlIWwTKD58tuhxg7Uc4uSdTH5WNL7QqmcNlNYEidhaDsrFhwSrIAglQbfillBZCmSpg1NtcfyCDGLp/XCcRJTmYCvFtBlfQuy2L7QYnwqtNXulOnTgVwAAWvkcXSr3uoAP7XX33nL/4z1g1YtZW+JQAtXB3h/+a3vO1vdrR8087O7qm9SxfX27vbdO/9n+/+5M6PuUcCqj/wcQaAn5/Q/PFfTA41ybwETLc+td8h3dOUjntMJIi4eYrcaCHk5wxBHnB5XlLiNE4oAObecSnZKlvUzBTF2e18hXAoql4Yo1AHjh2Qu3KqhEhVlOlwjf4ryva9fu7CvVDIAulxApTIED8PJJQJLdk+a/yf7G2JpQ2AiQ5wzqiyeWJR1TAo5iRC978Y5hSTCWn4JFrgyIK4xJwgBLuDGRlpOp5E6ytFHkjVyEFLD0pnIc34eSOIXAEDRHEmRaZKrH0TbaqJZHcJ3PNA3FKQQkCE2QQASWabdRDICYpun9EQVTYHkl0EnhT0GiKYCpEgKuSuufpqd+z48WA54BdbWzt9N+BDQXPktb/+nnf9MR9ttlW/JQAtWMv/J37iJ05cedVX/czO7u7f7UV6trrFan91sLzjYx93d33q7uE2DrZ8kzUotycdjXaA3MaP1rfI/u6spQmx0XmnHdLEo3LVpRc0brnK25+FGArJxMFt6uNWKGEm7z9v1SSEeEvFOu+01D4HyJGy7rWc9FwpAazHAMW4Wgu7UCHwQtGVT+K/ZTOAND6Birm4SGwUpqCQhtHURa7gSHz7Vc6CpNousbNCUiKZO+bpebk1ohfHauo9WL/k0xBYWkZM8591kRLtMtsWW3RHDh+IoNZsCjU6OCY3SfE+ZVKltR8oKV0To6eiBO2JNJT9hI2vIg0TzgSnSAXCqElBbPxBcvKvRwEjkNbnvyfuPkjpb8bEZcQf9T89ffqUu/qqq4L/wCIAlRdb67Eb8D/86jv/7/8zUgaDv0DrBrQEoIn69KI+b37zW78+cPZuOb574rkXLpxb7+zu0P1nHuw++OE/dY+eO+d2gpZ3ROICsTrP1TtGb9rxd4gbf7QdhagQkqkI5EYPlgTkhQ6KFqirwHHzJzZmECQ0qKUtLrgotHYKuV9S+L2C580Q1sQ2M+7GRpPICchS2tHiRZBVLUn3wax3z7IBoszLZ6OCtIx7KBoZCf182afI8/Squh3HLUBWpIKbTtIWV9Tc0+jFTwp9rmYFqECFuusTOxQgkyIhritndEQ4Cr9IpGhmaUI5YOGtqlIVIM7jUUyouLsh1PihHKloQCZpSGSBY7FwJ2ogL/EvpBv/lPQmqBhLsAoeTl7j6twQf3BSk1SdO6JiQyCiYgDBNQWIJ8GDP0g3ntbgN7KzveuuvfYat9t3A9ahGxB8SFaHB7984Wz3d973vn9z4cWve93WB9785sO2DbQEwP1lRvkH7f5Xhz7av14sl1u+d+kJXL87Pv5x97FPfGr4gBZD1e8FyM9Dtfsd2/ThJvpf9lxPmzWgVP5k49yiuIE52iHSn9w60/0ESA+Gd1pMIihVH4V7bvHaEw+ZdEMYSuUvN3W9K8kDpMfPfgK1GRQ/k0XAkXood47cgq/gGKBEZkFlh4UkZpMqfjBcjlnvj2k00Mk5v1P2w3wnB8kEoNioSnddybpwKvEhYwzgSuAgOQtUSAWS0SSCAMXQpFAwEgUvd94xEjwvrYrJUtsvRgTSz4Kc8oZgrBSiqoeSvMacYgRoLSABQZFnoNMdKd7lIqGl5QqWBUnNgmj2lVEibkrwrU0/iwjkCcH0fU9D9qMn8VVXXzV0A3o34sBeWgamwCf2Dlav+I13v+OuF784JAEfaElASwDcX855/803v/VHd4+f+LHeane5XKwvXtpb/OEH/5O7/4EHQga9NWxYHp6ZekxbbEwIYoufgf98HAW4DOxLrnxAoeWetcENBbjEzwZLKDL8KgH4ALVadhIs50iq9EUEu54AWAY/DLylK21Z6ZIEhIm2q2mNY4D3SoMbyTBQs3WCyXqwWWmlGI7jKPEIlGQTaIJsL0ONNkhq3yYEfdHBEGAxzXYvgYauKmbEePmFza50PxA7IFQSADKslaUUREr2Uv5l0EPFx6C9CZwc1BeJLWOmmGqNLCmAsygCpZufuLgKq8aU7UElmUSWdTMZxkWkRnhlMuiYR4RhTehSBqysuN2UQGprbicMhvKf5+tVJgXpZ3H0FxakEyeOu+uuvbYHCx6GJGMrKJeeD6jmH/x/3/2O903jgEYV/CLEop2CL97mHyr/t+6eOPkjFy9eQGj54/4zDyz+w+//oXvssbODbWdPs/FxI3ejKpfQ7Q8/8LyaT5U/Eh4gbiUc4Y9UBTKDn1g/w+oEYBo7qIUEsO1lODEfWtUMrhzg1tTsYekHSmogNLVda7yTTIBICsvASac60yTOVYB0cUY6tGl9ar+XUsLS+MjQ3C1c86S4AW/RQnQ9snkMSsqaABCOv/MK2AdlGaMd6VMC6VDYMTuFTwCc0XqPypM+nV+AFG0UTp2c8XU95xxgZntA0WmoCUjJK1DxXKFVI5l2haVvzehyXiWegn6J2kVl5JBC7hFGKwulMSVcAV6MWAfYrSRl5aywLtz90EGxZKQQlQD2wjGZ6DyO6zUD9vcP3PkLF9z2zs4iNAFWYVCwu1gs/utnP+d5d//mb/w/AzgwJAFtg2gdgK/otv+yn/f3Bj5Pfdpz3h2Qsn/9wvnzq8DjX3zsk5+iD/3pncOS3pv1DC1/YsC81P53DPTHNrZJ6jdhAxzvBEi0P6ZxQd6XUZjGOCFri7z587ni8NjOSWpYrYKUeqpa8G1OFY2bmlhEaZTQe7FNyyqVjFeroeVgeMyXMDFCOkMVVziS2yoqfWFBsaTiPUY+Ngz5Yi5Sw7WI0o+pNuvPrezsMcDP0zQmUKA8WDLESoQoA9JQbG7gboGo2Den96L8ELilozGpMP0LpPxBcfFB0ekKEKPuqcdPnyoLquogoRAF4nMOqZIodAKqFseGhLXuNDALYY7bl2OOLn1OpJCAsQHRkZIKoswoGHUOKGstxMcRHwu4hBHqf/ik0Ak4fepUUBHsfYaWbm//0j9973ve+b+NSk2da52AlgC4r1SkfzDxufrUVX/l/bvbx150ae/CYciCtz704Tvcxz75ySCksWRI/lzNjRu5l9x+NRbwyrzH8+Qg3u4ewtUs6/xrw58MOIICSjmSPHWwDSJWKYA9m9UtST3/zEsrCS12PRMFQzpDGezUCveiaUHGrFtA0iElhYteBKWxiTNBXlZXpCJoR5YSYE3zD+UQA1n2uGgji4wLNeH7Ui7ZleqDugqkOd8CphIprwkt8gNXze2qdsUorYlFWyOb8GjJ3drIQbsdSBfAjiHw5ebLN2tiGQn32iA1ITLZDTrpJAM3wih7xK7/ETxI9nWseAVk7gBUsAC43TCxdn/qPPHNPs39SWz41JFILGhKNvrxZY8LCF++73Iul9vd/v7ev3jve37pnxzhSmjRRgBfbpX/by1f85qXrYKk7zUnTz3pdwI69oWH+3sD2O8//tEH3CeDuE8/74dG77NWsEgMPFPyi6h/Vu0DWsMf6bnTOuPjZuKTGQl5TodTgvm6mlKVmnAUhDNHBLEnCEFFpGJxBhtNaIo9XL1y81BIcpA4V/nnqu3v8/djJ6XUf0PqR7PPRfHtSVsSuzyaEYkPc5iT7fb6zMFS4Svm9tp+ltsbi5GI5u1DS9mL8ZDjmzhKEyZAt9blNIMb8ZQE99zhgdHJB8OziC6YEn0CNBYBqu2vqZPKXIA/VwS7wrhGWasFglWQz6uH1KQAo6tqDQVBJU0sAJ5IwKDNMkyOlukupLjJ7JjBRHZKimtRJyYxRbJzVBgomIQR4l2dbjArO1wd0onjx906CAhsb21/+7Oe89zTd338I7+uzAlatATAfVnP/H/oh75v/cY3vuXaE6dO/E4w8nne4cH+Ybjot34nzPvvue9+t7OzPQL9PPLcHtyAh2/4IyjQqU6BsO8Fm6Bzah/f+FAissuWuLTQBVDQ6IToGk9C2MYDvhEwUCL4Zh+/yNj4LLE0vvlDWrhCyRVbbn/FuEKXhgTTkqBWxpMh6lMK4MG2hXXzNQ9ornrTJS0VGgEEy5K2ZjUoJXorpb2N4Dck7bhQDs2ezNIEiFBrWhLj+MvxDWhTCUnVkY850CCFalA60dKTqMRBOKHEWCpYkuGWSXxsFN39fHlPzBfJsI27hAARM/3SnaposUzSFMjVzMQE9oZKnRB2YjCIB3VuPwCfDw5CEnDiBPkgIhysh7/lWc/5upAE3PnrrmdJNUxASwC+EgB/b3zjG0+dvvLUvw/Kfs9bhSs+OGds/fZ//D135oGH3G7Y/NeBM8s3f+chbHn7Kt1Daf1Plb8XoL2sCDiuIb4kYcGaeyvwnwBCRZ450sNkJ9ZCc8Ns3RI5G3lMMzm/JaAv6iuScrdwUtyVjyZIydeR1pcHl3TPtDPCbEuaGSBKD/kCNMn0U8lSopMThrzxY2aAZ5DtEB34XH1TFXa/hqa8sAxWG9emz6o2z3cVRUE343Ak/kj5GJNknILmDmZTY7kyqiEm3czZrVFKmNg1ZuUN7FxTmUfZ5XNl8uFKYUMrtVGdfVj+wdkjgYtPkTP4qJS7GKz7QhzYSowzQJDHSwrTwk5kj3XqBc8ODw7oxBUhCQhV0fbWzrc849lfe+yTP/uv3tf7B9x5551tFNASgC9Pnv8P/dAP+f4ifuGLXvz+nZ1j33Cwd3AY9DG3bvvd33MPPPRIQPovR7CfV0p+aXvzCdjHgX+5qvZS3Q8ZhZ4XCV+aAyF72Wub32TaAxjOedL1LJvTyAZw1SqWtAERalC4olHpGBK9QDbrqjphso1RBDnbPcYESqOo2qDx3KKIjzoJsNutZFTutGnaiXpOBGVIs3F/0y6KbEaMsvOSEibKCQIZ+Rj50t5QuBEib+QwdBeogo2Q74kyIAUGJk+9eARlkpbl2ZgAkIlq0IxQKpthrPdCJkMGhUQQ94ZA6TmRNAaoSNqyJK/6TCZhJjAUPriWNVMBFN0xLvgDV6B0xabuSHWmSHZg+OfKWx3qs6YBYBiSgMOD3kWQTp48Sev1ygdToTAO+Nqzv/rL7/jdniJ49913N9lg10CAXzYRNnUaNbI7vO1tv3DLsRPHb7x44eJhuDu2bv/d33f3nTkzbP6DPKZ3WcufUfQ8a5OPHYFM7/OIXQKZMDgoq9+4EHL3Nza/hqoO4J2iwvGSx0uMUuqGothfAF5h1FVk6+1jA6zlalBvmCAusBVKOt2hDrIr1O7Apwsmf4C3ozGz75KZ8jixYWBmY+L+C5Q6M0Zbee69VfjqFscerJqrItKxoYJHpbmOAqmgtXDEAz3baACjWtabLQND0uwx0UyCRdWOFhSSnlgXijgjowBt6puByfkW6NXy3oCkKagmEpzFH6m/O23/C9MJMEVHZjKQxgRTV0RBAycaYBQIYiyCQYRq/Nt+HBA2fnfy5Al33XXXDpdiwEbT6nD9qvf+2jtubWJBrQPwZRXB0W/xghe8wL/tbf/6n+8eO/m68+fOrYJz39Z/+MM/cvfce3/gwm73wJfM22dKfXrej8QAQG75Q87x89xfYQaMiqoQZYXWZ5flVbWS9oaNqkWXo5p/urOzAzIkzSvzZpRd4HKeDCvfhZqHRs5kFGqHtC8WZuuUqqOZVCKdo3Iib70no4Iu5uCkMfqqYoNlCm93tpNKnfwlCsqE5ZVr7u1GMgYpMlRcFlCXA2ssQ3snZEqZOA2c4spa0LEUJQt0QJLvTo5K9gUZhkr6pa30gupMj/TapDdY6/qAWWlLCWvGAGH4GoJ1v5Hg/ZNxW5B530b5ZDinGBKgPB6BWBNKrwuNKiQOgKRRQ6M3FNrf33erle8xAeFHPlwG+MFnfc3X/tq/v/0XPtc6AS0BcF8udL/v+77vW7/1rW//+zu7J95w7tx5HxD+3Qc+/Cf0qYD2HzZ/v1Lz/CzyIyp9gQeIBkDT43yU+IXQWwdr3XMp24LsB/vm5L19qG4mqfY/Ob3pkIOjYt5Hzs0CxfJixqoi0TSFLO9IiqQwvSJlAkO2BquT3ggCnEiZ/iiSKEcVXELJ9SbDsVUjuokDv0BGIoEMimR0TqtjTbCm6iSrULU5EAchQu4McMqjnncJiuof6vqqmCK5PFbinhAcW2enN/rzpux9QMoYiWsUUHTQ06wI/rl1jg2xC5orlPAPmeJOpKppxukn9hmRMzyfXWG065yR0VJp1CNFe9jvyc7BBTaBivreMB/iJk+G7bcj5uo4KTvGyp7PKByUTXcJB4jvawAGhiSg5zQeO3Z8TcFJKFxzP/DU5z7r39z+m795tmEC2gjgSzpeF8wt3hzMLX7uTT/3zd3O7u/29pg7W9v+I3d9Ipj63BF4/gHtHzZ/76F0/UccgAT6ZcEfgQOIijweWY1eodrhuICQnDvCFMCX7nViU0nzXFXLEVc81Ztg5BlCOsOpCSeHy5E+PiKjL++qgj/p7ZMW7oGJ/k55BBukY7R3s8tcUEUIaBPerDZ/RlUC13p/JJANVErJKbEZByVRK+ayJNkWDJQYHeqsGXfJENH1vu0d4CBtlM2RizMka2c+7lxRz41ZJFdS+EuCpWFwclwFy8XQ6MobksCwvARUMmY7G5byvvwlouVveq8E29CC2207MoWupNQvis+veIukwY25ld/x09wRe1YSYwFKPgPTqw+mQZScBNNjOhrWx2uDWNDJK65YhSRguV4d/MF73/Oub9rUcGvROgBftOhbVO985ztXP/7jP37N8SuufD8tlqeWC1rf+/kzi9//wIfccrEUhj48CdAI/7T5+ygvK7X+nbLnTZoBWnVNrNVgaGwq+OFVBLMrkfLZeAdygxR679KVzoL+wYT5a9oRNy5XJYNuYxKrySLoiKO2SVYgyciEK7NRLS8mIy+gOrbQGeQGciWK3VHBkChmAcSd2cjuArAlncCd6hwTYpEf8HBKOr6ok2BsUK1SID0iIufsPVNSGIvhNCkevBPmMukdEAo++rDzGAdIlgCSODsxOSJHNP9RF+dAHFMtHSRx3Wo7X8zsXbQBBCq6O1Hpz1L4UeI+rqItWcwACjMDdWLZB0zW7w2wK5GYfIj1BcqUa7RWHgWEgjy6C/LowUm4OwyF09Oe8aznPPWTn/jou1sX4ImNrp2CJ6aTcsMNNwwF+VXXfNXPbW3vPiWY+q3Onb+w+IMPfmiq3vyQAAhXPyclfWMXYAQFjtiAkSXgU/XvwR4zsQS4QJBIJtyoGOjZqGBU7uTiNwbdyku2wPQyQ9ISv/rXoukrjS+S94ClhgfBVhha9EJBRmmf88GmgyHA4wXgUcojeyGUNP7eqxZ8fl7PW5vx+b2TUGpLoaZQUITQzc/JnEvvF9D6CEzMKZ5ofk64ToLnggmQIE9I5sbYH/Kq+0PiecBEpfLnxs8rF/yRTBKRBPns0sc/R7DzJM6WMI6CuD6EgA/B1JPizn5cFVg7GUCS5k2rANS8GJztKgB1DbuKl0K6ZiCdLYrNuNKv1z6dECweP92/Pkp5TfegPKwisSJmHhXHH8kyvHa3TveNz92KTAckNq6cmn56PZiuUQ82yhRaIJhWx9zljOvSAw+c6cGBW4eHh+sgnvbfvfw//y/+/q233rrui6225bQOgPtSmvu/5jWvWf/Mz7z5Hx87cfIfX7p4aRVALcvfDaC/Rx87N/BdkRbzvNiKzdojL8xsYwfTBIhKdRLUx9raULNZZ8HfIDBGokK2JFMFtU828clUsHNVF7nNBP+jqYAKcDaoaqyzmWNOJq+d2IJZFHXWIm5UdtIMDsZpka1gKonsNj+84H1NFa01pUAhNbeBDWcAQIU8Ms0PE6FtYisvsal+4/r4INmdIFS0EKhA7JPVmqlOkgrVJtveWcsgk2VNLKmERLppRbMTeKA+CtokWyAwGoTsLUFQdr0kMDKUgK2ofHZUnWJxkSCdkKXxApXPlzp2kT7IRlR9ZyroAriDYCJ0xRVX9Al8/4jvfsozn/OO29//vjOtE9ASAPelIvbTg/7C7P/5wOKXe2Wr7Z0t+pM7P0KfuftzLhj9uLX3TI7WsYqPq+Ah1aLglR1BOfrJqiJvJpQc36yNkoR0Ttm5S7ztJGUqsE6uQGET45KT/jnK/ulmIrYxOmZgJYsCaNG0SIKjZr824QqyTyur8KgE0lkCcmnxR6aw8wmD6CfHn8tNrgBMkTVG5lrrluhKmdiReS64NK6rEcBtbIOY2ZMNceM0w+oX8qiDXz80t/lvQDNVGHiz16NxTM5oYdsjG1KiUpmhQGa6a6AstHAW2aJaydU3jnL4JIcsmB9ZikCOSgcES6fYUEhUOBBSyQ6nBZLuvlEJdlC39QAKPBjYf3T8+PFVoAZuBWfBb/zkJz7ylmnzbxi2NgL44rb+o7Xv2i9+brm93QVDn/U9995HH/34XYO5z8j1h2jdJ+3+JAA0tfKIt9ZdxgowhsC4O8dUwbMkAqoF7RiVMHnVFUI3WWsgjheEbL9Aeruprcy7DfUNHrOlH1RdLF/PNniVeIfK0N3UMrdrLTg9eoA5/xTvFVLaRb5eTBr4v0V329QSAMWWNxIjsXANhtJGhn43JBOVuakysWUf0uAFM8UnzKG73KlQew4ik3ECpUUN0d2pbP7OCf+LamdBm0XhaE2I2eE8bFw8jBRJdoDy+IBUgmmbV0GOw6i8jtT0x5VXhIEjYGM9Z1I9SeqGSKRHGi1Gi9BIZR4uXE9sgpYFzTwbh3mXhc/8tDZF++dY9wzPGJ6v754+9uijARNwcRkA1ME5dfslL3/Ff/mjbsRdtQK2JQBf1Nb/cAH+9E/f/D8Ga9+XrA4PVnv7+4s//vCfTvxWJ7j7cbN36WtC+Xuf5noxEfCM959EWqLlLzIjQI2EhfC+1HZBaVITp8ReQphShcvGFp5LE0/tAlT7u5Be4SYuGmZL0WlnGcBaqea2maNzs+f8YdXoI7fjp/dOM/nOTFFZYC5IVT+YV9aFMVceP8cyoRrLKCS0PO/kQLw/Kmf9qnIv8aKlVgAM25n4pkTTG5SzPaBgw5dbqjFCASrUvJmLAGU6WTQoaLM9tSu0ACh7Hagal0NMobT2LYADKeQ9FN1VnDorOWZ2T5k30hVWwuPBTpN3JNJOFS4Ipi1CRQosgcbecexKxOXk9dDxdURgeLLwmWd4pv4FH3rowV47ZbE6POxdBX/su17xA19/++23r/pRQNuJ2gjAfTGkfvu5/0/91Ju/JnSmbg1AleVWgP1/8MN/Sp9/4EG3tdwaUfxxnq/1tBWQz6ME0/GNXHDV9RjAWMycmvtpZl2k+zlskIuF1XJ3prM4GW3QsjFMkutkYAWo+NegNNFlSr2n6oecJW9nPaWUUHUVxUGa97AFlfgGsvzdqcQh1DqvUn/OfDRnQ1YVGMiqEcnJWYE1CcA8XKPwZaCqIiExnXzoEQTZMBEQLovQrJX7LKonbUKgYIYZA5rxl1Bz8oIF4i5HBbp6zabeD9QbGqyM7fsr3avKMllfh9UGCFljBP1CnlkCo8anESMwUtbhvVzwajU0WoM+wLF1sFDvQoLwok/e9dF+FNA2o9YB+KIkAMO/W7uLf7G7eyxo/WytPnvPffSpu/9smvuvJ9BeLN4hbHtTZuwZDoAjyH38chL1zWR8YRTAgNFvnsA1Po0dZAULVt2q4mxueJqqt5LBVqvMSbS8yfazKWiCRZJDR8CWVZVwUdW2FchrWGY0rAnguTVsxSUQ+sTAtvQjxdmMHQaBEZBdnTpETb4mt2nInXQUNMY5p0O56CsnOJNGN5lHze1qpCWbSSaECUEpxyyczXI5E2BULxaqd29Qw0Koip5Q+GHM3QVzZkrFmAsbcZdOUH91JgNffty5QVDKNcNgThTunHD6YVIWHHkEECt/xsoY/psg2A2J4eKnv2GqVQMbulu4x86edZf2Li28D9SAreU3/42Xf+/r+gc1VkBLANxfNPAvAFR8QP1/X6D8/UC4KP3ewcHyw3d+dACuRGraON/ySvSHt/XjLE5Sx/KN4KRtbkFvksNZVG7c1HpzkqQHBXwuqHCz/ehIQ6p1EDBThyvdAHLVif9RVnSPcgZaLsGwueNUG0nYqGfBvjCcBZPKoJarJYlxKDZq1TKW8rG8Jazn8bVsSA67QXNy/ZgqyMr1E8ceQjJ6AiCSq6sUmhspyc4TqNw2iSp8dpSWuJoVcSSnQsyzLJwrnSaL8YHV3YDdUtAUw7nLG6g+/cYx1+VMyMiVWBWBrVDKlUamT1Ul67yGpd94l4sdnkjEnzOGUxpLILuRxvP/8COPhOIK3Wq1Cse0+LGXvOTlV/ejgAYIbAmA+4sG/tFicVOv6R+yUXzsrk+5s+fOBxOLRa7eBS/dC86/n8Be3imb38TLlpQxMPEfguJXe679LwV5fHx9JzcFQPKv9XxZbmpkWokyKrEhKERm9cili/n7PMrMVW9KKCpTSF0ihmEw59XgydeGRZOrLBrze5EPoNCDsTdgr3nz89S0rNhbDF3qu13nVLcHVUCkllRWcgQ6z8nVm1B3Ocrc3JWzabEZw6a1zUFBtESD29ASqjRvUPOqEB+azwJXyk8hqUqmDdQXSnz1a/oytzFV4ZvdDZ4q6u7gXI4g1gmdOJAB94z3ms/NiyR45mSxowTQhPaD0NHgYEI/4Kr29/bcufPnehnB1db29rXHT+38U9cAgS0B+Ats/Q8X2pve9JbXHTt24hsCV3X12Nnzi09+6jPD3N97VrEjqfYqpb8o/euzHsA6i7N4X1bziTXAbxZYFaYUj4lALBIoa5TtOzfX+qvtjGR6xtfn70ytruiMXy6ll0mXUnyPxPAT0wKNGdI0UJMQKJDjzhA4KimDRjuXLGdDPYYgh006CdBaiYbJDZkpRNm+vyw9VdgMSouKX9v8SZ0/WMp2nFoGywvx8q4MKlV2N/XmUXnvpZQjGckUZlQgMT/CMs0sjrD3qxEGqm0QZgbENmdsaNZxECc8CuhH2rDjSIAgWwiMSSBGGz4CoIXrgGAtJdZTZDpNyUWfBJwNrIDV4WoxdAEc/aOXvPTlz+m7AD0uq+1QlxdtduIuz+Y3tPhXN9988/FuufjRw3ABBuRf99G77ur9rEMCsHQrry7oJOojAX48+4UhBRyrDRRa/myFKwBqMPXkuQdJUYh4d4SFB85tspebqW7IoZQkp6rJ3+UDo2C0oWm+5CKOB5y1jWWiNDNaRzT35+KQwESIUJVEyn3/qT4n3tnoypTBl+6KMAChRaWrz3tXyipY4hKFm7OfM0TYAM3kxlJExTUB6/ogU+7fVS0Ljig+ZKZHYKMQV8coWobT0ZUQDhUgrW3gM9/9mir/0XRcjEcE7RCkdHeVeg/VXJsM90TBSCAlB2aMzbgK87SmZbOiDApMRVKXpxLgCNaohTIJHfR/2a+7Z8+epauuvDpgAba3jwP/c3jUa2+77bbOMU3DFq0D8IRGyDKH6j8IUvzD4ydOPi2M+1cPP/xo97l77nVb21uZ7ud4NY/cAWAKgIlexaVYRUs8Jw1OSLUqqVkGuHGMYSjmjc6i1/ExQA3rW5FRxYbfly8kpXWdZvYdnZwNUvz7+iS84NFLupFB84MzpHahi/Wi77yxa8uBc7D/lV0dJwCL8Aq1XaQOlQ5HNFmhsrqE6sw47R/hILpGxcuhlJ6dB8/Vy3WqSPVq/QVA8SmNopl/zuJaJItKWXoW1EAMkpoIzggtj1FTWOHMcwxXMw+qJJrg5ltKt1tJUOjbL+uCSNdGc9aTsCwG7J8Zg5FWEvMQomXjjDNLVXswvE6UDY7dgah7QlIwLU0P4PP7X3Tu/IXz7vDwYBEasIEl4P7ed3zHd76wdQFaB+DPvfp/wxv+yWnXLf77/b2DYPDTdX3r3wccwLKf/SNvx56DV6IznndME2D63jPxHsfc/ly5d9PkUz4k/4yHT4SizwyN9dF1Qm0+Clt05bLEUkgCuUf3uTkA2lFR3GzcgcvgSOkmxdzb1+Nf3aYA5lHyFVwXt80BUXnK2UGZ3uzVIYlNidObFccLeFcqCep3UhTDBrCPUBFCJtMnsBw/zHRpSrXBGawDyFkSBWQkRmQ2+VE+CKSwAFAMPjnXRzHmn2eskH6POEqiVEDtxs2YgURFckAMMzR76cxdQ85wQ8g00didQjoJ2YCLm40lpULkxKX/my4qmE7nfPAW6aSGyPA60w/79bWnBa4DLTBgAejqq69edVvbywVcLw70XwVaYAMDtg7AEx833TRW/1df/dzXHjt+4qlh012deeDh7rP33ueWYfa/TmI9rNr3MosddLkn1KvnoECfhTi0YldUCYxdVu9Ki1WCS6wBTheTo1kIQxeqzrFhNwK8Myl+pBUDDYCRFC7JJePlYJ5Kt7sjyMurCofADZBcldtNmzRl51x+detbo/EreLSki456dkVHPFG1tISYUMxA0+OihS5fQ3VQmapXSVWKlo0BDNJFTdnPKWyLAK1aTSeqYCRqbvc1tL/RY+fATMgWOCV0eoXI4irdLjunugzMHwdC5s8vdjuI4V7y5AczFM+ir8HAulWFCZZleYM5Q4qpAtG1SzRXjkPQa4tgPjnW9YydBAyOgX0X4CCwr9Y9FqCjV3/ry17+ot4sqHUBXBMCeoKDbr/97f6NP/zDOztP/as/H/7zmj5z/dAdH6GHH30sNAS67Ng3VfzZpc4nxKsT7WdIoB/73gvXtdL7PcLoiDQ5nZRbaAQx0ZFUTubGoMWua9h+1ixBHXHpeyqMh9xG8VpZ2pmQAXKzgj15tDynIEQz2jKYBZTP4SHIOA/iv6lWn85x2ipJQQVFT8YeRyY33/h4lL8vKXMgwryGgNadmSvJ4SA07pM4zJEpfrxbU8NnVNpDzpVdHpKuzOT09bzRMsfZdkKX02hDQU8kJp5DYi1gy0A0+HBUNecyB4BElwXC6Tdj+fFk6a6OSEhU56WIxBiBeCYcRa64YREpnYkeQ+PHLsLxE8dXAX/VE7CXn/7kJ97d72t33313wwK0DoB7onj/w3k68aJveNXuzrHnhrnT+uHHHuvuvf/zY+s/iP7kRcMzPr9n1bMB9EtZ8sQG8Jp6zyVpZetvXKfI0iWTnGsuFAJnCK7Cwvu4WQqV3vxZpcvFPY5QIh/dKI6VNZZjORkr/bjxQ9DxTAlezC3TRyn3K7NjmC6zBaUSR6SJWU8O1IWaCBqJXsl5tHkSLAA5c3UDTNXI6q4GN+8OyN4ICWAfXR4hhC4X9YeazCID/SFfSyA1EUIGW16W1eEGgS0rPGu7b9I9UKyfAiwxMxKpj1pmNA5it4SUI4XA5LKOk6bVMswGp+YKrxLlh4CpC3Dh4oWEBQgn5m9/+3d91zNHXYDWBWgJwBMUr3zlK/2kSPXaVYD592I/nw6Kfwf7+6OamVciPgw1K5T9wIR4GAjQg1jLXoLUshxv3q0oegikuQGxWTOVN9msEY2rI6Nq5S4Z3HuxGSkBFbIMbS63+bmZJ02ozDVh7rtqAT7Ce8fs0bmjAOGgAX9qz4Kls1oDHKLmI18eYW+m6kmIDcrNi44iIAM3w3WTcrdVcR1sVAdwlXPjKjOUTXo380MeTZtwWse4wL0X6llUF0LC5Qr4bLi6qHp55N0VAshCs3v3nFbDRkCiABmiNNikrMFB0ZtAzES9UDgFMjBQD51McaLwf71l8IVz5/tXXS23to9td7uvdYMuwG1tb2sJgHtCNP9D4I3/xxtfHKj6L90/2HcXLuwtPnfP/YPoj/eeFUTIKFcwmR22I3uBCubzaJoFpfG5ORhVEGwG6AS6naHvj2zGTnUt1JrwjULsOjW+LTdgbJjzzwuXYY6xqBIAno+ZnkKos/A3G6/T0ZMEo8AnBiojHFEevkYXIxQLd+GcC1dovlOBUkfl2FG6FdGGMYhhG42ZD41cuVnBaHqYzwJNEzgqz7/OxwecQvpb59XGH0TxJZhZ59GG/7FxDltskt3vUnQCqOWGJJIHqo2yqs6YvBtJJntm4OlPvha8otfNBxRFQWmMlKyMkiAQxzDlIqkfBQSnwB4U2A3eK0R/K4gC7TZ1wJYAPKHniHa3/1aw++1nWqvP3Xu/OxsAKD3/JFr8Jsc8QfNjQD/HblZdM06mQHAq+0UJV5eu2syy0+cN1uMyWsqoJQGVPiG3oEXJOph7WdooFmQpqc9j38mgco0bG8l5ds1ZB/b8/2inr6YjXzO8z58+XZaFodR8IGLMDqoYq7BltDilVNInIYSTjgYUn/0E4QSAazOxfZ4Pn9vE03WPmq3DpmTOG9sjVWWHwH0hnC1EWKJe+URh1uhitpMFZuhYyyoF5z/utp2To0faYFF5Oe5DkJ0oqVHCK35Kpj6gcXySkxCUCoOKlsrpz7xlJqjSUwLQCwJdunSpC+vwerFcPLPbOvGK/vfBKbDtby0BeFxBN910U+CW/je75BY/cLB/4FZr3939uc+NN7fPZqwxCYg3SAa2yhGAnnnm2TmKm0nuJUZPlYOlOmb56uaBfgl56zfw/mmmfUvTzG9qLXNAG6l9r//vriKiUh1FGJU6VAVDqmwWwCgO1FLHNX7Py7sNKQac1etmx0JZdIWjw8gA+xHTwydjBk1UzzVQ35XBGSHQz5mN4Ui36ePxdWoMThFwCssmXu2CShRgTkmXbMBkygHUORPnr5s+V6tKhZ3zzMNQ8riMJpotEczrhYMRE82NYF8WNbvpo1b+k8y2M88FA/x2/JqbOinE8bowOxQi54WtfEkW44KofL+kXP74ddWRAvhZ0B4OilbwEm4V7LgKKtcbGFkGFy5dSLbT3dbiv+2f4vrrr0fbwloC4B4v+O9JV37jSxeL5bNDgukffPiR7qGHHw44gLH9z4UuBrlMvSh5KltgHk5r0RedsDjwVnMygfqa5g2k5nJzE9K0ONAGKhRVql3rRaDmgtaIwMshPmrlNpXPXew/yne9BK2hZpg+0DBjuzQCpYjK7gTxqS/VxicoaQf6y8tzRukYaPqdlJedm70TVeALoraaGURDGwUZSQMM4Shy9RcGTzxJ9R9gD49Z6Q6L4md9WaJOpNXxoj4/GV4UcnYc9Q9yx8igG7K2ONT5hCEnLZJyOcG+LInf6NoZExlDo4edQn4/UonnoWy5XFUJZgqi0I7epO7vWddISjTorE7NKnqvQcK8qxKt0wVhWZzffEpkwtknbj0e6/Bw1fWYgPCg73zZy1729FC8+bbHtQTgcUfoK72qC/P+3gHwnsD7Pzw4HAUr4BX4T1n++ty6JPa4DPTzM37pETTjhA1sHiD4QiFskxmemGOi0mI32oJUsdCF6QQmX5N4Jm+C5TCTvZDJ6KZankJzSH5XghRc3Z49ybia3PxcGVPhGgzxPQhCqAZRghju6CNKMOqUzoaQj8+iFKJmf6w3jLn8BkdHtJNzFXU7zDAFafOESmzKVFwrJEhoVDT1nanNb7AxxG3IrpNNQFoytAwoj1aOnAFU1TVL7AlNuiKCoeuF2nS+bkhLQFdkHElNsjDTpVMiU5Hzn3RJFGwVHKtgmBKKhIavb9LDVOKrklDbOowBLvZvOVACt45heeJ73WgS1Pa4lgC4L0j5r3f9e8Mb3nA6VPHfc3hw4Pb39xf3f/6B0fGPO/tZrDewDYDjnJn9bHLMZFKdJMx+4Ii0Z5u9RrhNql18akeoDek35hA1znPVguSoxQ994aiAbBkKQWwucAlT+1RslKpaJLZ9ENkYyLTRR4ETkmOIuAoT34TdnPSs9Tr933uhYZCoVOn3rPouJhqQEkKMpjkjZK/QWXOuznVRJFIGQkfj7W9gdqhMjmb6ykLwSKQEFubDWwr+rDkG09WylMWu6CfxbIA2mE4c4WYpzDqdNR6DOUmac9wkmrNwUGsGwcS85Ll/xjaVWs2GKhYTV0iv64mBpBV1RuctA+yhc5cuXgoj2vVwdAvqfrD/1Q033ND0AFoCcPnxjne8Yzg3x46dvCGA/7663/EfevhROnv+3EADHND/nmelrFXPaIHZwY9YNaZzWkFxzXvYNJgF6nfrLEROi71YEOHqBpwXUcBsJKQ/CwIcaWSpHfSo27TG09GwW/z5BYht2tDVjp/PKar7HcFyQJS9YMK8KFBtC0o3GNdnyi7K6Utu+NiYFREdSV7fFbQ8d1TlRV/PTvSmaGI04ExdXvX7I9sFUM2fkFftJLsDTtJtyQKRCEtpi2uoq1t3hKrccF6Ele1BsB+oMDqo3wgdN008orQ2LIgoqthe2+UaBmXFFTKfTmmOslGmpiJCJO9QrUzuJ5Cbg2L6L/w6+icNegBBGfAwgAHX/XF+y0tf+t3PaGOAlgA8vvb/2n1/MAHoAS3+vs+fCf+9TnS/DFJxSaKy3/DJlW3tlAxMXx6lvjes72aV+2Y4Z6j0v2GU6XQ0hLatEEwbnXFLhJBl1+aqxoO8a9lNc8UOGfc4JCATFqKL2CjkDbZDfUZPxldaBKcPtyvo7KTMV8AqHyo2yg5KlMfgZadkQOAFUFb2aXRBBiaCMzSybX0EuBWdGoN+SAwYZzH6isofXDkXdl4nhCi7y6Dn1VtdUSSIHKnL2IuxSK2dQBY7YXgSX5TA0B0BVNigMGiTXD4QmzIcbLRlLipqJsMd7wHTq0tf93PCjbVRB45i9pT7LiLzdZKemwGAGXAgkgHtHsZXPDXCjODq3nhtb+9iuG2w7jUBaLH4bjeyARod0DUzoMuJof0fLpzA++u+3QeVqf2Dg+7MQw+5RV/9c51wnzn/wuUL0n1ujmMNTlZXM0gUBjaoTBQxOz8GHbXlbiiDYZPVO5mIYhMtbi1qsnOvlFiVZS3BIDLnx0TDpG6SKE12ory7Tcyu1DjvxATvhHxvHmGODEIvf5cEYcCBadMogAy1BchqnYDUBgXbcCkNFCBBW059tmDvkyij5bk3DBdSmTZu7r5aMhMUrI9Md+Dy443n2OVroxODiU0GNdqRiX14bFMlozwX1zqRWeZ6q6zHJuJqRcVPEUbIco+EbM2QmGnPZ8A01yXz8j4yZwNwxTAKrk71BJMbhrlm8bQL6jwxy2CMZ5r4+gAtxTwmAbGrFx8LDlYWmz8J+Eq8ZP30Ue9d2nM4HZ4xiNwHifaXhh/f3Laz1gFwlyn+M1x23/Zt3/bCsIl8Td/eP3fuQncxzJj69r8zLHpHLn/JiiKQKnYh2tNchlaybijdRPoOneVmw9Lwh2wLG3SlWG0WLT1smlXzXZvbd9AoGMLwC9GEho8MeAUsWE00yfiySnf8OVUaGCTAYaR6/pwSKNrv03Nqrf5UubINhNx47Iupwiaq09sK9n/qEiCpOVLF05bUHN2kDDpF0TOBbqXNMe8cMKZWZpU5EjQ4EuePps9qdHHLfyMfXxg2GT6+tLHqn6pD/ndk0CRNSUVXN4ZgwxaqtbVg09UEKNKiw3EL5brooQB0HlkU8ygtf+vtUJ7hH0VZmbfXMVtmCP1lc4Sl2U38RiwsvQ23pySips5pgWEemgh+GgMcBkbAQTeOZ+mbX/KSlxzrDYKaKFBLAC5f/AeL7zi2ezxUkovVQ488HNr/h6MJhdDX1zNySUgGQdCBfJKzREmZ4+uJ4kehImxqSqeRNS21OOYck1C2/CxxHxvHVGKtSWyaDKfd5U1CbsKW8x+ZIC5iLfVM6Ys/j46BlP7bMXCSkkxgc/mJGiaeK3/lvxn/rwuPWzj+WKTRBLE2fN40s9tf3uBJgQtzRdsJmhobITBq1ZiExNcl6ZZofQlNdnKaWu7UOeqm4+jEeSfpRpcWEahETWk1GHtUp14/ni+n2vpkzMdJZ3cbumAmB74AjdibIfRMo3TPsYWj6tIdM7r7rkZGNUB6FTCvHjfQ0fIKDYS0/ZyoYGFAUSxFh4O3RonjUahgk47YP5RqnmmtJGmdzmjVsTPRjwH29wMOIHzTdfSM3d2r/1oTBWojgMuK5z//+dPwtntJ3+4PdpP0yCOPTkppPrn9OU75S1xXCM6rz8xVUUCAcZeRbizIbrczZnFlv24WWY0aT0v0b6nwSPOsVUkbKxMqgIac3kNm69PJHh7b/OCM9nys/EGJ1wz9lpiHO7FFQ+8P0jI9VpoQj6Nki6oWfidHEF0x/6Yp6UChcE+QnHUSDk2U2QyuPF4i+XNiJj2ZikjVVnWZG3KZWaS9BDVleMRqTE97pltFUdCJ7UEdEQPrVa6B4hiTCUb2mhfbLWXwHBmtdJoBKHK/jCNwVAoxJOaEmM28jLGAOumkWuzY4AFAFd9gKO2Cqpo/NlCFaF7/n0j6TsrxBpVeTpRHVnVqKMS4iqjERmDqWCImwdOJGD7qjgQRYzxP3fjY6RgODvbCj0+ug3bLctWtbwg//f0zZ860DkBLANyR5/+/9frXL/+0W/613ukvtJXo7Lnzgf7X5Xk4rJvOZxergqAPSVPDBmnb2v1N1s5n8ODlGuVIuQySISNLG21NUUHuQ8wZx8qUDMfAcjyhxWMcxVkxlMMfVPtbbiTEPBdIvweS5yMlEJweaH0ATCAIVFPgcyohAXdlZiYpynqwECAAk/jNq6oeZYAtkHyOn1T7HJulsg/exyqev14WJGAzYmJt2cKJmln2krBnLtDjrGOScAbGCIufFnHtMw+BPBcG97oW3auqtbCRFJFV+ZOVjKiMUAtQkXwfBTbCvP+QNvCN6gC+pGem+wJykz6S46KzdasqwItiSEIzemGYLkSetORR2qTbz5Jx8ASWVAILpqbECBKdch7MicCEkJl+17MBejrgVrcMCUP3kv5n1113HdrW1kYA7qjz/w9fffXTw+b/jL7iv3DxIu0FpakeACh539nRytLVgXAF5G5/WutaTX/FXkmbR4IwnPlmUL50BIX2Or3NKEtAQnufqBCeF8h6q+UdZ+JxLs7VjyXeQOECnGyza2yBnv1TQWHM8+wCawBSA4k5lf9SCVi75HKP86FlHyWL4ez2efRDJ4WVALFRh6W/UOoCFueGSFAKiZ1wYuc//ctoFxIXYV8rJPj4TPnQ+GxEe3h6Q3z04ghqg4jnEoWOQ+mR5Kf0B8Z1TfNNLUKRJEDtT0arzqabKjbLpo5DbdhHMFSqCyXIyliQLCXnoyb5c3KXOkkiIbHhMU+jLYWU2GiSfQbJ6CxKFcIZMoW9N8C69wegCfPygiAJvN1wAC0BOGr7n8bu/9bX7+zu7vbX79mz52jt12JHyhxix7yr43WpzS60DwC/zTHvL2dprnMtcyVMYgGCaOKixZvJyu834/5Q9jUZACvN9aE3IxROZBqsRrY8vTn/HmbS0GIzMB3ThJObnuXDmD+TmpO7TDvk83yuXJbm6TVKYRwJQOISitf28ljzMeeKT2AfHP85ssSwzwwqAmV9BOSFNL2WEoXLSVpO6MRIRGMnIHXqVdMn4zjia1rCPuCYl+mYp4SDy9wLrQQUmn0V2wqYCg5zTsfCDVhKARh21JDNCGfP/GvORZgzzCqwhBCsDjrKXB9uo0UxHSX132AiCmdYXhEbIbIbE9AMAAgr9JxHyC4NFN6T9VsFqbN/rV4VcHW4mlpP/ulXP/npz5iqu5YAtBHAfNxxxx0xAXjhYrnl1sHl59GzZztwvWsw/X+jzS+MK4QlJocVTfAez6htiqZlmMSr1ikK3xcoaW5zHcDR9HdMaBBKZHdEkytpeDarhpIm1ZxxMMldMilmYsOaeD+gUt6AxLgYNmeNb+AENdtELrVA0qvedGyGgakosQbxYSO61Ccue0mhK3vSUMdP7DzDaNVKdDXfWqAUCvVUKc9aefuV6+ybOj+k2W75QIn/Ps6UPdcOKJSN7XY2d3pU0EKaToYQrDkSSRYVWqubr57jdUEWxa8cb1ikSVt1uS7UlRJB4p850yEhzBsOmfc7jsIN3jBfqGAtovAZVXSkyDYfJ36OGBZHuhfl5034nY4EW+Dg4IB6d8DlYmsrdHFfEH768RvvvJNubVtc6wBsGAFMjUo/oEfXQRL4/IWLvbSkBJFpWgoTpci/n+yA041KhR49sZWrwPrDsC3VylqWelaxOcGUf8WsBEt5PCiqgdyy55l8oa+CTAFMNLBaRc6+FtPzd4xGOIr+TO1s5Nb2wlFCri8mUZSkuBe+X8THQiryiXa0QLZnAGRqnyNT5xb9ayK+9vQ1/Ty+ziKi6dPfsOOHm94Xf/2MuietHAjGJBioiJTe94IUjdJo+XfT8dL0xPHcdxPlchBQmlgMi+n7eH4XkOc3vafpGOTPnD0uocr3qmOTMmav1nqj20Rw5T1ZM1IqatsN1z7UuAyl9O8cqZ6q4gj1yp9UF69YBwTWFkpVFxsqf7jLZhzCeDI1XQBkcp61/rkaY9l2IFPvYM6TE8xTxBY/S5bRkyrgkIZ0A4elTwBcAwK2DsCmoN7w55Ybb1w8uFh8Td9kChcSXdrbG/X/1dU/cmuRXAAhBHxQbJbDFe4VSIkqkqqoNOqI7+dK4KaqfnZUwDNmc3+CQesiZ44fiIMQibJ5Dqtc00ze8/lzRraTQH/LehfTRpoW2jho9CjEe4qK0ZXzUHDBpMkpMAGbKm1VMfJE7uCQwnGRcKyjDA6ksjIjBbiL11nEAhRnA4JIoWxeKetRKI0DIjinE1IiUYGPnw0Jh8b4J53kW4hugGFIx3oPNSQZClCgONcEJVZEssLm739WPZMMRs0ctiabLcCVYFbd5RGH5KMQEuZeUlS9BcAUxrCDCr3r+kHURAIKmyTrT6ZOJ/u0NS6XrPYgFZhJQ+eCSvMlBhrNSYLqViHDVbvYVZoSjvGSDklp+MXhahXYW2tahi6uQ/eCBgRsCYA7ggHQIPTz2Ld+65PCJfXV/ca+v7dPvbhE32KCz8NTkOGKBUkREHMrGErd4ItnXL38hg4cjtTaP3JoSTrYvjCa0635zoU4D0GohZGhiU+G+h9xhDugNv48LzY75kwFLvKnOZWJjwm4hC05ieKGQYwkq1VJbMEqJI8tOlTu30fvebgqADvT30BqIc/8ypQSkQ3r4qjrsvnP6iui0nSq/64Dq+jUGIfTSH0ep0BPRohjxIhNbcdfepIbG8Qoh02YCab2XB5/QSVbtcq2jr9Px0gwOO55bDMm/mQY4+jbNMsS+9mZPwobL4JxURSfv7rAjwDzO7pIAOeGyFwDHJQLOtrakxwSYaQBCvg4XdsdlxAgSZLWowSifN+sg3rr2q9o6MB27mv73zAgYEsEWgJQRjCOGC6Ow+3tp4ZL86r+CrsQqv8eALhcLLKgzCS+4vVSmoSBSNr8gTXLqRisSnqQmuXTnGwvmJzrsIjD9rbd5DOLGa5xtT4AAyKWbdZhswFypekg1OFI3YmdoBOSkWxAofedlAydkZitms9BzsCgpdJA4sPl1a8QKxEzeBKc9E5rKltVKGmLQL4xs2QEEiNOyFKq4ilJVZZU6hHIrZSX/ZGJklfe2LkQEFI1jwYDA6RNAii8gxAX9+G68XmRJyeup9xl4E17YhujK6SQOZaBIIFk4O2BTVuAkks2BXOg5A6JeSVwJGF1LI+NJllUpB82HZZ3fgg1Ow1SfsE1hQ+w4qSkZZZjjzH59AnyCduGhGTHAJLjK5LDxAKZrv+yo6mScoqJfv55r9/i156mIuApwRb4mttvv/3Btsu5hgFwGxgAtKanbW1tD3dLmP+T5+5+HNjnuXSu8vczpFvLdl1ZiUNJCUOgZaFAhW5SFlS+77RZZnUTF6lw0WOlHTHcAWmILvjcn/HZlROe7gJ0tS9m/KNnzYMsLyGZAaUZdj8Xd0iMgQXYvD78u4w/4/gAgSeIX1H6t5+L05AtL52c9/evteR/0z9vWHfG16T8Ov1zheul/8oz9Wmu7uPs30nsghuPLdEV+/Zm+I8ljcfRTViA8RzkY+jf3zLiIpKyHzEcASU6YXz/C7iMT/Dy/C+YydJ4bjMdcTFhLobzQfl3+TOljL/gn/2E+E+fqc/shKjIGOl+xKyyyTCzSeqITioQqvq1vukSv41RI7pk6q4vi21CxVHH2YaA5OZvQeLwHUiAm+MMZC+VkG3tn4JPYMskK7APGRTGEpfhmCIq0npUYwvKYSnzAuEJBbT3CeQ5ECdp/F1SWI207DV6KmBco6/qdk/9Fcdo3i1aB8DVGAC+657WhYo/VP5+7+KlTpr9oED9l5IaUuq3AOCIq17BxHmhQoYjIIO5U6yyiGyT8EqD80h8KJ2fK5EbbtwRjWyIJQSC2kecny7nhB0MedSEeM4KK/x5HFe+Sy1yJT1ay26Ji7ySTb3Uw2sqV0jMcKHAdfxjFW9QwIgng4AyjaOq+opWiOx4K0R1JiSQM6sNcrwD681OnQ5ibVjGTmEMhPRpU67ogHHDRzTbSba7zAswSrbGKpSyEmF6rqmLBtYKTrgP5n63SILbJXpNi9PKtBZFk2fWxEqbaRZYA6UPDHte7hyUgdFMK4KDaBSgEDDmbpjr6JPlKVhxNKxgJKDHfRkzQuY5MS5YG8qktB0KDiVbC8n4jGXXiQmLBDGgMAIg+EVwBTrYO/ir/RJ/Z2ACtJ2uJQDz1S/RM93YQnIX9y45YvwkSk00mVGj8F2BQtNT0gYgNsMTcqdWCx8l97icTl9O27+Kdqps/hzZnOefDmxjZm07PQog5QHeGRUQFcAimrAA0ravwCFAtgCVNTxr32bgHZQgMYlNnUxoBAxeHwxV2Nx+lecShmqb3hxAVDi2ZdhciXno4siCZMMYhkUwarj4SJ8DGXsJifECoqJfgl9NCoMYR08EqupLEGfBTNd4Fz+D9H6YjgaR4HenMdf095SOx1JPlLREp2fW/IgEWBXGfgnl23cE8hww09mn0lK5RhKsgOtQcE1tqh53doRpRYwZw6T5EkI07akmDVj7Q2QKbJTapsqJmIC4xMZfJCiB+YPmviHxb0ICMNZzQcFtse2e7hoToI0A3BEogOHifEYPCDw4OKTBAZDy5pHn+LwrB0kFNKxEpRYLa+dNimwRZQw4m1eOkueHjVgeq393dEAQXJ2IkOlcKIpmbbrTufLf3HLPNL9MOUNuM4uWfGyr92131oqO7fTYAk+PnUYC03iA/y628/MxMJqey+39aPqziP9abX+X6X/x2JfDY0bnwCXAfp/b9AvwY810xvK58/hBjCHYexna8/z5xLHSdFwYzgUfTfT/bpF+PXm8IzUw/iw/b/x8xucnMR5YilHO9DvKj1vGL3LMWTBrSvRI7o7kNdAl0ybHAHKURxpR8RHj6IK71BFva8dUz7MWgne27jaVNs+WE6W+N6mm1F2Z0DteGOjbFVQi9mfEeTArRbjJQRTVRIY2pQXY1Fm0rYcMCpTTshwCWWDMJbIYW04QgodL6lyFc/jUtsO1DsAmCiDGqmb95PDlDgKXNFhLSvXwBOqbEOfwJgfYG1YAqUr2sXqBcLgqoPc1D4ASaly/MXHE1N64HamokXnVDmfZ8naWmh9fqmnclB1brDkeiDvE8XagJTlLBsGLlGKONkyrmt2QIZkAGBW9IrVRmaeRUY1pWhRQ7jNwuj1A6pNQAjpUMhbIAJWWWw7KsS9BAr8cr84ggHxF4zuJXElUeqcAYRAtaChGxfTaPovs+GQWA2uPnboghviOnojAKUBdVWqpelsQKrqCoCNi7eeph8XvlbkAZqZ5RXpR6Ota6kpkApCPzhXgI0te0Mw9zuoiSPCq8A+YErtU48MASUjHouk8juTbvoM7MLfGv3+ya1TAlgBs2gVDF2A73C9Xr9e9BsCKDlbr0cMWPs9VAbWQQnYItKQom6/qXmKcneaVHfU2Pe/vHqWRBaOaATatJKX6HkOcW+qAqaoipU9PGWkfMQKxqos8X5rc4oggRgKc7kxO4gwK1TbyaYGIOve8eKIaHYxTzgzJATI+tjyn7ITiGTE55tyZJ/bfYD70EIkDH2VAL6KghBUAA3kW4pCgObeGnK6RRW3Lc3rp/gbpB0kS64lJMAjTCeTXvefMlBK/VlIup7+PbWGeSHlGp+MulYNeEOXMKFIBkwxtYupwjDnnlWVwKmBUzpByv+Wg6AhEu/5l/Pz9yimyKGYWKJHw86w9gwJYld3LrfWivUEFoyA58pG8ATN1spY9udk3n89/XEOQRgSJ+096lKPnMkhjNEzXQhBxG3AAW64HdOMp/cOCL0BLAFoC4KoaAKdOnToZKCSn+wty72CfVuvDsEF1Gd2q+lw0SQMnalVU+OOAHaYBIAxSKq19XuII8ZHOOeOuPKKmD+yfWfW0rkIg5Yc7ysIxsvIf32EnMImYWryUfea5nvyQ5WfVOSKG3YbE4dG0qPMFj5zWlYdhPWz3DYqZv8vKjChESKgCzYAssBQvLbrmgXcULAc8gRonQYnU7VgyRZ/A7FNtxTQojWiBiIBNh+MAPk5nzUbXGRQI1jHpkoIeCeocmCZBwsjEmT8m18LpWD3jt8WNfcESDT+xFMA7cgrAkamSmYJYUiENoxw4BY7Unz0daXAexWmo6v0LhuslcxZOztTDKsV21KYL2NRXR7Vd1OxJyLunOERiriY4En5A2mNnYGqWNaac1JIUPVMKG8rqe0oCpuqj7+KGDsCgBRCW8Ce5kert227XEgBX0wDA9vaTXJ8AhB1/fbgeVP6wkDOoCDziCw+iCl1qnXJfAF6JGuIhQLUoJz332rT5gyPRETHixs1chYZV3ISQsvVs24tUafFkgAx5346dt2GzH+Rnx7/t2HiAa54TSURyEgOBdhuksu1JbPMkLg3Ee+m6RZyXMhq6PrncEe15KHChZaReQ2GTBJthEgVCMTIgdalQRuIXHybJygwksSrp0MnM88yLD46lq/GUEdvIiQncUE4OeDfDaQ+MstLGIASUxw9ESAkFiZFFlwy4iI8YJtR6fwwets9wf379VO1rqWzYGkzCPwEzmPp6HmBtV3MN+K5qSgBx/5cGXmwOU3QfbPcfuPm2AilGMWadEzOIlKrJhKNSThzMCCxRKdn7GNcLSuMAUkwBYuyU1BXy0UiKhrW77+SO2hJ01fd8z/fsvPe9791vYkAtASgi0kPowF/ttre2+0suzP8JjGTL+a4Q4n8kOPxJ/MfXGEZMPAfONPQRg3GaTdSVeY3W8IY18d2UmxfEISIItC0cl5jlVZJE7BPTiyfOcZ+U4yLwryNpQeuoXFRE55GyPVteSIh5FFHpRDhrvCM3aDJkdwFlvSr67WT4OXAaHrGqDDZYyzikjIBndDrKzBEiqaPGcQLEZSqYMA8/Foi+lEw4pGJlZqz44sryGXMRPwN+jkDpvPa/F39Po55AmtwqFzzvuLY8Za4+p0mCkq8C/zuwDkqntjEvU8LyliLLmEt1kGDPxk3zrBmzJsoyWJvrZzipAllJ6CzsCzczopogEclumLyDyvXjaA3JnNTFhEyM5ioWhYgqUdFRkxhbBpg6gMT0qyai8VR4BTOg0RZ4ZBSdPjzcPRketd92u5YAFHHjjTe6IBUZZCO704Puf1inLh7sd35CT/ObG2pzRK3jnhZDPXXGBm63yvFxFG6OlFItZX41j9bVic4FeqxMIEgAE0mI10S+f/7vafbPDHAisr2b5sSDcpfnSYRXiQxJ2dR48/v8HsF501R2Rm20AySrCNI5j78kKg5v4PzpaUMijddQCQLfqYXfAjGhXPE5QDohZNK86u4qkF0aO3AaH8cXQIDqYsJGFI2CKM1lE04do9LaelpsO9aUiQpv4FYDJCv6bjpGz5Iuz1rCPiUHMYHkP+ul3SmNCzCdc8TryGczIs8pqwru1zmIhCM3bkTKJtTpNKDW1vSaa/er1BDkNjoVwpo7Ueo6UmW3J7VXm54dprGF5Z+xAeOAuUaS6ikySm8UYBL3iug8ksm3hcIIOXC56cnharqLPHxMgE923fpU+PahwPcKD7ipdQBaAlBGqEae1GMBgqc0gqWkGqEnkVs+AVUUFT5DhiHkAdWtnsMh+3kEDVXkeyJqugCToa7CoTahAkwUqyyC4PFzWhU5yRAgBltYsL/Zmr6/uF4Pi+XpbuGu21m4KxZLt00cQ0CFIqHuBIB3JWCgB9UMOc74aSobtHwT6Z4Da0vG+SRxUxoB/COhjw6CycLglZAUWCHhPKcdUEXvn0vdRk0GA+sVvSgHkB3r1MQVeN1XSeFnq/DvYVBPO+zpr/1X+O/9IIG9vxq/90ncxw2YmG4Cby4of0oDm24ag3kxDrBH0R2TVvCskUJpc5ebh1cAxDyRydVxxz8r0ZyhwgCnMNqB9BXIXSjj83DGpgUl1qXEk8gd1bwDsw+Dvv6pTtm1F5ZKB5xKwgDNCRbM2DZDk1hM9qN0pyA4u20BDgCEEK/iSRvxvgW6Cdu1niaU3e5igSvdQPfuR75tr2sJgCtVAMO1dU2PGPF+FRylDou6HU62BvVMK2v1SgCSQP7zViRqczPjbuAAswJQJusWXUCQ4Q5cipiQLRQRBViM+jlZvxKEjtG4QSDJ2Mbz0nO/L/Vc9LC5fNupk+6lV1/pnn1i112zs+12us7AIJCBKCYnbRQrrkQmr5vkeeQVnl5liRSNgIxzJVvRhQKNLhdrxySlBGVpqldTuGIjN20FnWFqzx1UGFal37fX/cw0fK2mJOBiEFK5GO6Bs+Hr4ZAMP3yw7x4MtNj7gj/Gmf099/DhvjsfHnM4dWF6y+xl+OqTgu2pSvWGCZbGA8DlpMon8B5NTIKMPKfUWYBwJPQT/MYzMSU/6UKAcucg3mvWvgSzHY6i7V54eEgRRSYaZosLUlVOqDJf70aJZHFozEFLe0SBjI/eKedHV7KNYGTYVLFJ0G6Vkk5SCo4SauJjTMnUej7n2ZwtUwPjtTCyRpH0I3gSE4GmPROg92QPj+lCMnsVH/e2aAmAhcm9YmqrhQ7AoahOuLd2lizNZUZGqkovbGzKvIulaGZwqGe0gNoPVUv5iMsNFTBjUghoiImC5viLjd8psZ8J2LcMB3kuiHNcH3wW/uGznuZeePXpZGS/Zr4GdbNUxu+vdkPI1lTnsqGMx0SKtiflc7tUCWZbYNaIB7Hn4qtpZyQrch/h1SKMBnGqZzzKhAichTECn4zZhH1eWO8WIvegJFC0E/49GX54dUwQPMnheZ8chM/x4ZAMfH7vorvn4kX32YsX3N2XLrh7L11yDwX9jAvr0VBgO3R3dqakwCWkf6TNUtrM/YDaHhUFOxof000vjZQEUOpmpJFAPGMEIb0cDZvWKpmdGsNZohhwlk8iaawIZXdKOKlNQFbijlIXgsRuOM+P00I4EnQoIf48FxV0XT6DmaMIUY21V/JnSwVj6U6qExLCZsqkM1UztCOzJakUZbD5GNCJzlqfAAx35FBcHJ5uO1xLADZkALgiAv1WqzWbM0G4VuTZKpux+9LWk7t66c4BFdqlto0nKTWwEtSLjd29WdIADMESVhN1zIGNVIedpoVaGPpQNPChpAGwFf7wbNg0vvPECfc/PfcZbmt76Q5oMhA5t+dWF/eCDeOqWENRFPdUqp/OqJhg2vATrxgkHdSM3mWkH0luNgyEUp4T6/3XOyajpIV9wBRrqFw9hZNBRJKCpJMt0weo+gk7XbTKtJA6lspN3Zehmlouh98FCVVHi/77bvjv4d/+9wEjc2yx5Z66teueevK0e3G8N8JI57GQNN8bOgR3XXjMfez8Y+Hfc+7+kBScWx0Oz73dhTFPeJ7+GllPG7QevQBOgDszGBAC4OanBEJX9Hyc0BWeNGDP54Q6AxcXKho/kW3AryHk8l8IV8VkBRmaSZxRwq2CDX+CaiZQyIJSljHmawjoKLxg8/7fQC5Kks3WTIKYzK894MA8HSJ+EsSdBq3k2Bm8CdJIx/HaX/u0cHUdnWxywC0BcBUnwFg/nxqq/pA59jbACQCV5IBjUxuTL30JWIPCgKNiQ8othGt4AKph9smaKSh97iNTBrUFL5nq56Q6AELelxxz/KO0WHQ0Sr6eD+fypcePux/9umcHcW64/f4cP/yYu3jvGXd4/mKQ7fSqNSyFZRKSmG2Y1shQAQQSAK3QTmKLMV80yTTrgdqgGfIA5SJW2M9a4wmuj8j2klEMiDKUktO7qLS8HUSqGH+aNBUx+TdwBkOmTlKhcDCB/vrWc6jex68+KQib9taWW8avnR23Ff5dbIevPmHok4Xw7+nljjt94gr3vGuuc98fDvAgbPz3XDzvPvLow+6Os4+4j58LCUHw1zgMic1WeO6txXj863APxS6Qn6R/M4Nhooty76epw+Sn//YMZDiMD4Y6H6zqz+OAQA0ffu6FrgAS4iYWkF7NqYVtNdtoLF8foCIIDkbYIXLAZUh5ELcelDwdogqAt0j+pAW4WcwT7NVnA2NFgvEqoyhUumXFH8XHZ98JUEYMdkZeJHMgTIqsI91o6Ap03Ym207UEYDbCHPO0G2dHtPJrBRCiBKtKSym4xhjJ7kCCLjlFClMiIEdoj8HVVAGdiVDe2BGAvi8NJjqkfxrn+Xdssey0ra+P+vo0aM8fhK+nhAf+yHOePmQKgZjj9u++1126+/7h/kaoKF3YPKAU8UDaaImd+ai8SKRoYcZQhe/hrPiOSElUBg55pkjmefSqrZ7X2k4NVimNMokj0yhXsnxmgQhQZIkQMXMcPRIA3+gFvCob+RD4uIEU5ZREkgSi3PIOM/6gpxK6M+H70KUhz6qzUMkvQodgubPltkJCsHP8mNve3XXLYzshMdgeOgX9z58ZfvbMq651rwiL8cXDPfeJs4+5Dz70gPvjRx50nwkdgku+Twa60CVaDNfNCiMrJNG6HArBmAGIG88fePUPkaB6J4WD+j9asA6AIyRsQJcU7SDwL54h+MgLGI7ip8BQ784GWkWBjrkaWRlKEdMUEJmgocDn51B76u8wI1/hpFBwAYw19C+I0aOLdUnQ+9xkIKWAgEabnzh+RjFXnFKt5CkuJlBqLwc8njd/su1wLQFwNgjwlZj0zU4M3Xw/ugEKBTWO+p4sSw08DQMBo0TnV6g0BTcccuYmcGuRUoYNblyoeX1vNgEm2KpjnEjQscd3U4UWZ/+LaYLeJwG9L/drn/YUd+rEjtsPm8DBn33eXfjMvWFAvD3UXWuMdJ31hJz3DG/g2eKKgu0g3ZP8XM4jZI1JIMUTPYmht4mk2A1Q0faHLaJCxJQhicTGD0P4gRBZCZ5VPlq7PyYsfqr4OkWXorJdCsegmvk9kdAZIEaPm57TU3KAjKC8oTOwzM/Xf05rf+gOLgaszIWLjh5+JBRZC7cMScHWbp8QHHe7J4+7ZQB5Lna3Q6dg4Y7vHncv6r+ufbL7OwEr8InQFfiDB8+433vo8+7T588PzIPt8PfBwG2676LCIWRCiOjhM1XzSU6HMRL6RH4yHvaxG9RREhxI2z6QsAjJtdDlGX9n+XpYin+mAy4qFNQ5L85SVY8cZiiFxr0OI9NHllouJ4f1ORrpsduM/TDmBM6EtDIVDAdCRZEJuc1I2j+C2LFblsPw0/08rEytA9ASgFrcFBe87SjigzUY8jUj/AWACQm7rA2tKgIhlhyr5mdngxVB+YKxQOh7zOulAXP9RClp7GzFnMLUh6baKoEfHZP5nfj/k3veQXjc88Jm8K3XXuUO+60rtPsvfPbzDgH176e31PdZ1hjFZXsw2Mgv944btkVlOW/Ar7liMSndeZqcmeS7RClm2j8PB7vBlhSGdoaDrcdOvFqFOqVcuIl3Phl1DFNTO8941REzvhbGNqdwwEkqirGFOln2ZoUDSvLKMk31KcEk1gsfRZskniGmFd2EDYgAuUMEZsCFlbt0/oJzD3TDxv//s/fuQXZl13nfWud2A2h0N9BA4znAPMgZDmeGFGeG5IgRSTEyUyzFeiQSK45sl+NyquJUlJIjW7LESipWyinJsigpsmMplitJyVVKKlVO7JTs6BFZih4MRYqyHiWSw9dgZjAABu830M9795d9ztmPtdbe594e/hndnroDoNHovvfcc85ee63v+32LvitwYNUXBN75seg7BQu+47OwsEjPHj1Bz66doL/02NP08t1b9FtXL9GnfTFweXvTdwQaOug1AyPqRaIwSXEN1wP9Mjo6UADjM0M/w5fagEm0hOb9f9IbADVKPsoFkevrLidwzd4U/9VFlGz+hrC8xkvADWWD1ZgFXESCcKEvqDgXMBsfwrCWPFSiobnkE9gnzjVqghA8C+CZNneyjsVi5I1af74vzde5eQFAA1HA+LudObRZjAPtNOllpMUqK+6h2ssJGophBrfaJTD2kNm+F9XstM/PuGppsOcX4au6rQZt/1Ppfek2yr0IkHrV/5af7X/kyOGuTdyOArYuXevhHLzQXZztYj+ORUB3Q4a6oVOY5VLKpRfQGOTMADBV918SlMM0FHGad5myLcsRMoMcXiTWx3Lll/S4gbYslO4P6gaW2vSI/6BR+fVsHWos0NPGdM+pbS2ZdzCgIOGCgKQn6mPDIpSIreirFVf597MJtLauC8R9QdA0fddg4mcIY98h6AqCKze6bsCSF4MePLRKB3wx0I4LWl3BC74r8MKxU/RXHz6gz9y4TL957RJ9wY8Ltn0ex7IvFtoxgQuWRTLKfhfKcGc64EmjG45rIwqzidAaTMQxaoQeQO6BbbckCvtgdDJQrTvMYuTRTMqXoFOq2wdPSeob2ETXNMOz7zO8J05hOZzi4VGksTVap63iArAVWJbpgoqFJmyuCBjNvgHQGVzmH/MCYOqJvKgj8JD2OkmUVRPgQcTEAqYIQL3fh0rsXtVLUykehqLF9wQBYespTNHEZHhpNixFxeNwOipaAyDY/8v+s8+urnRzcfhd3fieXwRa0mLYjUUl+JgpiMD6m+8k2MKQkuVgssFzIlzZlYQCushbMysgjIh0SUz+jDCOu8CSrsPEBa1BB84w6fAoDskJVToOSyQvtLsDfQmkxVScRYCUhYNl2mOcgkt9QFMpElkQ2qA6Eml4AIGFli4J5LEPRdpjD2Tv7Z9putIWBaP+8G3t0u7GHbp3/Q7t9wv70soKLR1Zpf2HlrvOwPrBZfoO3xH49jNv9wXALfr1KxfoU9cvdxyCg/7v9/nzx0HbbMUVKpDSwVqozgxOhcIonB0d7ZM5FRIJJhfGOY6hhaE2IVI8F42ZyOcbKgscBlvvtcuVB90uzBo7PqTVUzCiGXsAeZ+CRAlOczHzdK1RomzydOWj5ZskG6UQtHKVwBhPZXWHSCmD/n8H5ivcvACYEamJBYoLkcu7q7iz60YDLogBkWeGQD1YJLNWkLClJLzL1UUGJZ4LtVQ/zJIOY299Ay6v3uKaRu50pAVSxIHKXPi09Pjjt+p3bcf27+upc5vb5FqrX7uT68ReceeP/Cv3XYAJXAK8VENZZEZ8oY2EkWax2ReKbW/a/sqFFZU6SY5odEwbq3S7GlpNtABqeFNkkRcZ2hlk4aI47eImJ497usmKMYHg/sRFnUKXIVLyWMmvWCyq8VC4dOfVVlD0O/4Y+RxTH8OeuheMcoL5xmXaSwW6X9vd/fbtW3Tv9m1a2HeAltdWafnIIVpcbscEI8+KOOkfp+kvb9ynX7vyOv3rS695F8EWLfnCYb//JpOo9keGAbkwQJmIEQCFLIqJGDQD+ShG0WEDVlqSqG9xVPr6YXQ9LNP/eLY7l4e6cqa4GHQBqu5SOeRimx45jRhY0oZ1Kib2sGgDw99PdjwMbEFla0DY++ymJEb+AsZ6m2O3dZJytImkd6frAJw4cQLzlW5eAKgPP8dE/ysvxiCJNk0q1ZChyo4CKodKSoxS7LqkVEo4UsPaxF669epKdXv4WgyE/e7RG4hCDijcAFCzXw47JT0e4F4QGF7hkv/N/lG/yDovBkTc1bsIhSmLgHEUcIUOgZzySf65QvPUwxioiCmV3RsnLUSsmQrANLeTZq4j244InMcAoNIBImmB0EQ0lsVBSshDgZ3lCgTBKfcW1G6VJX5YuVIkhY9FCzUXUBIYmLnzsium0c8x6ZFRRkVT4PpHIWbMHRg1fcEy9g6BrWubdOfGTTq4vEKrx47QQV8MNItMp1cO0X/8jufp42ffTr/25mv0q2+ep8ueL7DUcgW4SYXAJBRk8blMyMRIx+cV9QORp8ApzLM7pydK98551CTsaAxtnGWu8HvD+V5wmKZwdDmmRA5oS+qgIIkjrEweePYYEYPp4RgcX2S0dn2YwYbpkc4/bgp6chZ65i5TvmTEQFI5eepp5nLsw1ksvW++0s0LgBkLII2Sxwv5oudIEGMIZVqOp3SyIgCUECwXuxhaa2m2C3iaRRBTJoE8VS8AozqyYze5G2jkhWnVdoKQQCL2l3uVWKr2YRLbut2+0ACMwyMWBs7IoBwhLR6ywV4zUCmGoAkUYaHyljcNNup8UM3nr8VTEAUHjBKUzTRdCapYJsuFnQ3LtLZaEgzUAg07fTWjgrhwNKJjUroEcttUprfmUCau5jKkThAFDUCYC8QFP8U/dzv0oBlhqMTIpssjCAVj0xMD26f60GsGNvzjwNWbtOpx0cvra7RwYNEzBlboe975PH27LwR+/eLr9CuXznsK4UY/GvCLSssX6LDGHLoR3fkVi6tspuSw8LvQ7RulgKJ+gRp1McVhDBXcLJApgBwgRJC+fzbz6elLqJVf1lN68wI7I5ZHCP0wVdtfR0WXnctZewU2YVT1zYTsULG4zjD1DgcScKVkmY0ZG5Q6TkidVFa4dJDKYeh6VE3wsMw/5gXAVBYwh129g8CFxmIgtAK4gskBIKJLjR23bpt9i0XA3vb71YUfA8EfXDQ19ZIDSf/L4RtS/c/mok/EMDLo4oBy7ZLkwiMCW7SSG8kZAOHvhmg7Q+zAUMtCT7syK8wsuy88a2AKrriiTXY55RCcZFECE0+5bbPgRUifeEE4ZBPsyEPmsYH9XbR+ie4DKyqdgUkJ64Lc4SU7YEFnREoSZPRAn/y1HIiQWT8Qsb2UQqJiZLQLagnuAFLtaGHLz/23L12le9du0yFfBCyfOEyjlSVa8bChjz/zPH3rY0/Rr7z+Cv3ShVfomrcVHvSY6VGn8HP5vDWaF0di7MO5GTSKugHZfo/CvyAG7TIGwvvuKscbCj6VkzHdTKEvC3EpBi9cLeQri0JZsRZtfxjbsZnxQXRIVGnJw3oiTMsDjiwL6ERSFemcHFXWGVAZQTbi3sWmCAkdvBad3TcXckGV78s87wDMC4AZIlbus1xd8gLaMHi5c4SaTceFiWBmb7ENaMp7YADy81YwvoWlsOKHHWoHchk3ZvebkcPN0El6LFajejcOaUeYav7o3WZj3ep2W6EYUJz3rOyuz9itiZJzOz7ezFDzKmv1fSOFTnaxHbRGlRYoTi4F2RblVKxYUqTsuwB55h5jcDUBkSrkPtQy1ajKQyYM5tNz3X+mbFbMmWXPlIlscTftKC7seSwQ9RTt65loBqHYBXIaDIzCLL7nSbTvy6QLGBotNJ218Na1G14rcIcO+gyJQyePer7AEi0vLdNfeOYF+nfOPkH/7LUv0a/40cCWXwRa+2DU1zRiDMbcj5kYohgJi4cDBNU7SyYR44Zjt8/oMuQFD2XtFCOAt5DLUVPoqT19xYbCmNHjtydtDeLjJHALtbmFunlhapcAgqeAkkpoLQ06j3uwoZA4BvF+1JSALyUSjKO1PrO6mS918wJgRiXQaKYas2pdy8U9/x6igkayk4HKCpvNPLoo+FP566bcG1iYw/SsXi1gcYFmlNZEnm7j4RrshklDZCqAEjYeH0YMaoGgJuoUt4lgAUzCgj+JoBnJcIfQWMikRdJz+6Thk9W/WJwgZHRMMjBGLNA8XSTtpO/Z3uDlfY/Nc4w/lzW/PHvcBU2SuZrYxuYMUCKq5IGuPWfRpgaMlDrPczXOFSmEh1h3NFjsGJPAj7OlMe70J9JKFxbOCIlyYc/dhJZ7T49s79fhc9S39FudwMhjg9ukwnvXb9GDO3doZf0IrR0/Ro0XmR5dWqX/7JlvpI8ef5z+51e/QJ+7ddWLBBe73IExtEaBw4y/Sfa/fG440sjnGAPuUthV6CLASDlIjFLEmgcTXOmEgwZU71yV+b5y5880TKQaNgSyEOyiTA7fm0WYSTkapm3+C+HsAPQsaTM4L/56558vZjYjKlXds+AkQHsluwJPRgjOP+YFwMzq2wkADctWl541cVINY6qrl5EpbxEoXFUBYgYirEIGg5hp2+Cc9Jx4xiwv7fLLGR/XklJNJ5qF55pTQiGE6UyCa3LbHiHS04lFeZJU3JQ+7wRfFELtg9qNSHRoWIriCvySRr+yoQVE2h2DBYWRBHjIZj+UeOWiRFJuKl1Nqc4/l4E2VCYzJB86tJNFSvi0nz3aKlm+RnGmMA+nFHIe/WQthZjPUk7M6+63DsFkIRfZ4MlgESYV7INRVBoJCG1LPgpygKYrBtouQUsJbDU3d6/dos2b9+jw+lFaPu6zC71r4OkjJ+knnl+nf33lVfoF3xG46NMKD/ngoh4Z7YKOJSKPkDIfJ8LBEFc4F1ZuF55X7GA14fg4IxKJrW6maiNORBhzAQ6DCNzKtoXKeKFg80s8sI1VKotyVMaQmt1bl/MplT+m6RpkzDPV6ET5ykuxjQPfTbllYkEsUxVZN7kE8lqem1BnP9Fzzz03dwHMC4BBH2BAhyLT/5L2DykCGIAQoGUSIEPG2or0QLH7gzIU7wULZhuIrhYzUimyUe89JmUj510A6hcfmzYA17YNUjGPbItkEYfQOiqQRiasFn4nQmAmHLsBLn1OAkNU3kmjxfQSm0wDscLQlPGikJLPW7Mbje2OZ/ieuVxE1WKvblQD+fRce4ZsdACjYSSr7FaYt8o6SVEoHHSELVjghESOASqLDKuxkw5aZrPjDiVWeo6j8L40rknURXT2PEpdgj5puC8Edn1Wwa03r9CDm3f8WOB45xpow4s+duZpev/RR+h/ee2L9C8vv96dUwc9P2CMKPLrd+FNlDCGc3ECsVRAEOWSE4hl0oIZmbDQ1ZSXB8txDaY0+veSGl5bW8Gp6+XYMB2GzHmg6a1B4xjJsdgDdsAIWuIZm6xKdDkNiHdZctFZx/3qzqTM2q6U+oz5CGBeAMza//enrhP93AicKbw3yHjg6u4ftSHWQMxnEaM1OLCnaWTOWqJ2ptzJreUUcVrlDyn33tisOCqhjXWeU0ob1JZABroAekFyQRQouew57AbK7+4qEeFVyAnIzExZpyYCdnChN1NkhFQFssxEAXOtu1KOUlSbl3N7l7m0fKmkxyIFakrruBipisin+LNIt6tL1RhXuyws0vVU2zUKQMVuuntdjRkvuWAhZYOcjl0hxMKg7wQtRKcBWqeAC7G9rhvYtYXA5vYObb1+kQ7eXKE1Xwgs+tyJI4v76W88/X768NGz9POv/gm97COKV7xIsAnOgFFENAV+wMREeHEcQQk2wIgiFRQqatjJEgqk4V1cunbi+EPmeUDGQrLlAsgh9zBC1GHGDcJokewoUWOzhi3Cw41TmBlYnU1iidg8RCuXmgEuU4h5IMQoJbeCQ6e22Qt2cV4A0FwMmBnzhAxoKZKt2ERz9vYBx4rvUs4I07fHoPBqyKULs5OsZn5QCfzoeAZMluNqYGMoTG52l8FUs9PnxZTloYk7fznio5zwl1qXXLkqnba/de8E2MQB5S5DvoFYtn52OnCRjMpkAWeJhsg1G5ZRJ0PaI8gQFzKHnCPal7nEsnIdotbACBLFrhlS9MUSB8QiQIrrhYie9hvrmIbOqb8o4OxmmYA+rq4WQhXiChrWTpkI3mlC4TAJr6npug5NokrGoJ8OIYVeqTMJhcSIe7Fgs8B03wcKbdzf6BwDh08d9cXBAr3oQUI/u3qMfuH8F+ifvfnVzpa61IwSVhhMBoOUswBkpkRkyrRrSSPIjy7AjtqihVnkRXCl8BL+HAn4my0E1rbbZE4qWAHayVNqPUoHAqY1HmHuV1U3g1Ezc38vlJoVZzuFFaU/1zp5ys4oe3dN7i1VEw1ZBA/FMehovsLNC4A9oLkDM1yewUg7WBaSqtpMDGJeBuEWoMKaA0wdzVeshijF3bX+fyWdcKq8R6IIeQBPjELDQ4VPyCKO5T8IUKVmAE4EJc5rcpdgurIi2bNIgWz04saVn8jy4ERle2UrwvZOzVAeesjGLouWJRRKSSWdNcmeFPC5XEFAo9Zip0TiI8hXpGehbAzlbCAzXG0/c3kOyFCh6AJI1EIWufamkS2ARojugHA9OcmMQNQC9LvvCExGSvkT8/eIggmOkSawBXptTa+v6eyGTS8Lv3PjFj302QPHT53sAogarw/4T596rx8LHKefOfcndHFzg9Z8h6AVFTo1jA+WRhYmcsr6mIlIwXThAMTsgNa2GMcFjoYAUkjdnuhWwZDWB3rwEx0icvzXGCQ19tDqR2XnP+0mtCerMmIKptO22+iagJsiPJ7FJZa47lj8liLY3qmS79ksNVFMIUB6/jEvAGZJAFgh3gTuP2Iow+4OnFrciAUDrNUri6NQFYlVTn2eQeLibDG0F32ED1mhNyrTWgRqm7J+Qy/sXLtEB/xMdkqShDty1wi9t4cRGFl2PyrZfYJLTDWbMCmMqxwRSAwuF3Z6FhqQwdsRKppp6RuBEVDIhVCNBLiIVodo4bOcu9oZR3z+8bmKTsFIbhSR2y5MNfdYnQUHGN4gOCFu01kBGRvNye6a6T+stWVNeZ93giEgcc9dpwBNOj8hyHgNI0X0RgOhQ5OCfRZCP6F1DOxu79KV1y7S4TXfDXjkODlPFHyvdwn848PH6ee+9of0G9cv0sqot4bvOiQr40TuLDtbYg8rKhJ5SNoFg73V2GSV3gdUnsnKTTCl0C2q/vK0cJVeFApMAMpCeNp+CHtwB8TnzshViR0psAlpqmljMFRgIJhEC+2fciQpC3B3bJt6gtn8Y14ATKt5EfzIkD18aOxsd/OFy4IXs/pllCcGMrohrGqV2fsU5a5cZwriGFcCNagWa0p6Bsy1dgTyPHzATswmLpTFi+GUkyC8w1QnCMa2cB5zYsAIUXL/Eq5ZwomQWcUsLZGCC29vgzwEbJe7bRYFXnqdLIKA8n4NyF/XSIiOPAQsFfU0IIpiYQVkwVcgFVOsUbGibSo0BHbOz0q5XY4/UDhZylly9ntrGDtLXnssTFkKMoXTQkx/0g4vOhZCzHTnKgGnrkA3HggJhqOkK2mSmLQdC7AfC9y9c4u2NjbpyNlTREdXPERoiT7xwjfTu1//Ev1P5z7vY6p9ApgfCey4SbfMcEBS92LAbCNsyDiBoqUw0huN4JdDN0EKPmHwwlqrwSbToWRWWHsBVOdHe1AhzgVm0Cy0b7HUo9KDGug+srxNSpaCIIDagt0ihafRDyQsiY0lWrpQUn/OvE9hdjPXAMwLgFkofIZeWNnYYJCsVg6FCFh430kN6TBVzkvTAZ8YEAcyaBCBR3UZYW2uyFWfuWGo1xwCpnJR7PeUZNfeiCZKbKcJelkNlL7fQGwv7I3T3PxYwHSYcyJcpNI1FW47U2W0UQgIzdhC6DzSbZ3zSEAucnahVQurBLep7ruEGXNaTOXdD1O92qZrgPLzGU5kaINp98vq5h2PnkQ566JDN1ihEgh1O7ipGdRSJdqExcMpyFSHEmoX9/C0mk4MSIEhEKyiQcjXFgMLqRB3Pmq48aFDO3Tt9Qt0aGud1s4e75wC3/72b6B3rBylv//yZ+miT6pc8XbBXTcxbbZ83k0MKyI+71G0C4oWjbXhMiqTd9OhYwxd/6RDnYx0CGL3q4Vz+T3GWxVCDXYkJJ4SZaSxiflNGyeerVrmilCwxhvNzgDRS2RW1lZpec3f280XuHkBMKMAaO1qzpixi9O8krcdFjBnguZoUJXLggBXKnKrtTIGHAXTwr/fAmZYQn4wGF8GNeqwnQ2oBUAs6pAYUFJfJ5kA0KYjTTiVeQosZ+os7GfBzx0WzZF47o0sElimG5pJuQnTAWsnCFcz2+WOTOzQ1ULLeoFkg2uV/IZU1Zg/W/MZG36B6LzYdD/j09CWKalz4XwOx6TD1FEw4lYYFUGhbWHbGYESpkDYGiGtXwn5LL5/p/5vwrriUpBRE66ajh0QmvIQn2vPmcX2ffAVwz1PE9z1IULrT5wl7Gd6+tgj9A9f/Bj9xJd+jz57+xqtel0A+yJgrGrRsPhLfkU4lJOUcSCzLliMs7h+v6DSzgeeAtexUwTY6xSV+wDvcdNhF3UMx/+w8vvqFjuZ7iMsTnIvziXQUJqBZnlw9f7ILK8tJCjV/GNeAOxRBdhjaFwk8dldmtrqywuYM/MatRJ9qM1vxEEzsO56zUHdNLDnSRfXB/lGjyY1CyCuCg3lPxBLfd9SbbGs7YO5WkZxJdqo/L51MZL2lOd1LarHI2c+fk3DeiTIXJuHck7nSyp+LQZkGgpzK9vgxKxatPK+rLoFpFXnps2QWuzaDMhiFyk0G038n2ESmDB1pRmP4w2WCzOrXb/EOneIjEYeM10E5j28ibxmVgWLph2Kq6QRxEdhK2ShF2ikXTSAh0apD+C6GxyHWXA71lvw2oCNBxs0/vJrtP7oaeLDq7S6dJB+9D0fpX/8lT+gf3HlnA8W2tePFGC0KtzeMDlECsfzp79jxHuAC9ZXFs2xRhyLwmZXsePK68KZQp+pniwIpq+fe6bcCsPCwBLtW+Ydy1NOKv3BUwTI8RoTQcxc61QaGqA861kogZio6DTOa4B5AbDnC6KUnonmJ6ig70P6TlWZHgwwXJb8b9mSirphYe988WrizWDmnC1gOAUAldiatPO2S1kk5rBYBM3Npu5gwMBrR8WKyAbz2u8KR2k+LMJmKCu45RggFwtR0JYlhTAiJZh43KEdXiUxJy3WYDbui3xnVxbJZPWLQkMWcdPaB41KGRP1AjBzGpjEBs16loszZwAO9L+BaVI4k00gtSMZb8yV0UUedWhZQwV0FebKUQkeccnRkteEKOp2FDDqVOdNlupFLoX/9AL3AKHrr16gtRPHafXkeucQ+16PEj67f4V+7sLn/fkz8l/HXh/Q6w5COkgq4GQBkkRuQoDbCxk1bRADkzoY0TALWBbZoKYy4Lq++KMGeMKADo5Vd61qQLYI4lpEN5edQFclDpglXqBQZFo3c8nnLKuhutsiF8fySM05QPMCYMZHJ/5zlB7Rv5rGAog0QNnahggDGajoufcsK0wapnj+uIJpmxoGSgPpLvXW34A9WCyskv4WHAMVDJl8+bLx0X19ux1qXD5eJFT2yLamPBbIiXMyBIcL8HiO6m1s9zMt/lEp3ivHm/DzRsx5ZMAQefWSI95QVG8N+DSkwD4vsmC5/6jMQtmcEFyGOoMUe1/f+Fl18aXgCVWvN2e3ANs2sixqzHA57vo5jxIgZkNOhhQZzp+CPDGJBHjW54e8tQ8ENhFYhS2Bc3ohV0YO1hGRivIY0uRcv7MPjIH2dd6+cs2PBLa9QPBk9+++87F30bHFg/T3Xv0cbbs2QJ5pJ6R/JjODywufI/02Sa2J64qHviBhYVlVBTdAxtfZn/+x2DGdLwBDdJA9AE64vvOvzfth5oEq/huKykmoMP1Y2htRiGwgHCQy7rgGToOS8KN2ARp9JMy4JEHE5o2AeQEw+0pJcaUc7XtShcoF0U9G0rLKnpeRl5KVLtczu3oOyP25TgtE4XHHnviATJrep+d8Iv8dWqHDNRaA6hSIOTTncBVmFLNrODs4rAkNbRAQiZhVnSZm2/6pEEi/9pqAmFGQ42ml510SIKmO8q3VZJzFevK+VKj0yzgdLRtTnQBJ7JOQebF8cnYbFN0gZi38k21+azMUEwd1c2c26YUChRyEbxASq7hzlbtk+Zqza4YVeRFG9Ki0HsVrCsOoiPJN1yk6F0DP6neZOhEW0wVB3GwF4e15vuhHAvd9sNDYkwTXH32ExiNH33T8MfqkH1n9nXOfpZvjMR3gvvRtgvB3FDtL6MFFNhJyIq5xaRGNxYEkDspMcOg6II83BsZ7g4s/BlIhh8CkhfYgL/4udf+gWl/l7YoHx5TEU4YcNVsfbJFQXn8sxJFc3J+EXZUhOABf96BkXgD8/7/xTwH12c6sm04wlFdI6PZc2Bk51fbvYRcATLvUaRuWhGQAe/Di6B23KsQHRwLiJs8VT+BUqQAPtNtynC8XLPJMQiTY69sIBkkHoICskhhWhF0hE+of0qQ8+fCrWOAb9O9p+1gI4TLM+bg0YvFurOCA2dxGhcVPHBM7Q8/fslGSRscVkVbt92aB5lh4cqXRKd0Hct6POA/lTKWMQ1rWCuv0eprcKAYLYI0RbZIIUULoCMh5fCJkc9YrwCRZxAPhBD4DhYosjx6k4yIv6lIHEn/Xt/45ZXT0fzsSz6P97KjzEja9LsBbACceDLRz7jydOHOKsG8/PXvoFP3MU99M/9Vrn6HzPlBo2RcE4xQSFM4VTuxdS/3onwnnhr58T5vYFUmqUtNKE84VSdmT6prpmxienq2jdiq1fbEkTKLg7mI4LmiPQ07WDhXVBDGLvDH6A6ziqFHRF7KODEwj2mqbbF4AzD/0QLu3IfXONQiqmVy8a/N3AbwIxUAZmfn1dKAwjUMzqOaFgLqQafdjIIBGGdDAU7SCUP7uFJZSDf/SlDWUNUK+UOFSS5gHWgLq9oC8u2fRim3EKKDdrY24P9EbRCJh2MWJVDwKTHg5bmBJSGcusvhsGqCMXe3njz03joWyXu6sqUPHki4iSYODkKyejR69CIsmeIjeBm1JE617TWF0YUwApVWQqkpwGfnjwvNrbEeAyZAdRXs+hmWF4qkPz0JI1xOdAObC416JRkgjJBbdZhdgQDoSpknBQqPOTohONDgKC/WoRQOPd+ny+Qt0/PRpIi8MfPTgEfoHT3yEfvj879FXNu90qYK7yFkUjXCTgKNWAKoV5oCkZXQuz6VZcS5QRH3LC6nkcLCBCw9NCYfuPDzgODLBQlZkzBjcfMwcSxiQEhutFCr2yWyBZhOElceT3BjdCJdKh6T34fkIYF4AzOQAuJRal2fNtQZWhlxY0wpFHKaEBElu/h5LAaUYxgAyEM7c+FF0/wptnYyedcitSLGIK0hHzcsOTQvjYMaK89aelCj7e1kJHhfoJgFKkMA8kMAaKzmQO2zRM+QQrtI+FoSobyTGADSe0NLCIh1ePUgHlw50N/y+E9CkOSyLhY8LJTsHrzEX+868+jSF4C8VlE2eXGe7HmvFu4n4ZWY1fqrmFFSgQEXb33wPhaTpbK8uaF98S9sfp/Yx9oth/xj7x6T7tZ2hI45K2tfTNGn8lUOeWHR3hGBQFAQx/RFsaZYZA63S8lDKJxRCURQmTpygTmhEHDvx3LwWAKFDAO6sgy7M6tvHpXOv08n1k7TsxYHrB1bpp5/4MP3Q65+ilzd99HCzSOMgeXSh8zJik2LHdsCeYUcQVtQEwIGOZrZ9L6iuPqb5hapFuy0hy5Co2uLNmX1ix0IDGaQwHM9hPoV1B0KoOrhC/tBaEaZ6khDSZkBubfB1uKPmBcCf5QqgPw0bmPY3ihlVjP6N1C9ZH6PClEfBtKvKy5KAiXhG3wBGNQgqrWPVrkFp32FY0Ij2wjM05QtqQcFU56IM6WlS5KookBwZJDDqySQwKFbWnYJcWFCn4B6hT3wbjR2dPnyYjh876t2ITTcKYCvXVys/i/m5WXzT1zXmuXDWabD49/JXNjY89XdcBhiwEQ6qnxFecWE7CM9NpT9y6fce8FYipt2F+GbnQkGwO+7m5Nsb27S9tU072/7XnR1yk36e3hUEbTHFueWqF/7c/neUQ3RcmOW7UFg41bcQvvoqIIr19SZogpou1+/OM6e/LzRcnyDQzeyZe4xy82CHmi1Hl9+4QKf8n1dOHae1fQfppx//ZvrE+U/TF3wnoC0CdmKZIwbpk7SqNWIH3yREUFOJZ64hwVFE2VJZVCgKfg1ghfr6i1L0J5MA81FzSjhfal5QgI0wTXVQpJBWrK803L1Q6aZxwAcuURxhLMtJXCwEyHMXwLwAmNVn9zu1YEnlEmIh7FCpPRa2ArVaOPa7WcWFzh4GTFX2VmN8WZtvrRrMioIG5oNNhepXXJiwxK7YlnOZDx93r7E92wa0cFMotTGQT49Bzg6bJL20N09K/rTzRygC/AL12LF1On58jTDuqXFbfjF76Bc2KVozweJ5lMKVfTPnv+vU5IWinzNwILVb5Cyes3CJWbkCIGcZwnSZZ/xN6btiTUXQYlSuA5/ajkmboOf/etH/us/74FpB3MJo1CF0PUw/FxL7s22xbThNfCdg4m10O561v7W1SZsPN2jLP3Z8gTCZBBGp//cujbZzOI4LiZlxFOA4FwVO7IuVcyAigW1F3NSiL0m06GMfIM+PXYrxdf0ooP2p7XFouyB3t2hh158XPjioff1X37joR4Gg1dPH6dD+g/QTvhPww74T8OXNuz01EDDxMo2xz2qUrZP8CVG0M1Oxc3YwtSl4Cp6n4oGrRWVLO62psV1BBxU6kCmm45k5QY2whFgwUM0RUMkw4sT4Z6plphDXJE4sRJQcQrQwrwDmBcD0hhmH4bISLpnBNYuqkmPyFwvxE7J6vZxmczUECANbaISJQp1XO9XeP6APgKKu1jj/aa4p045ZxwWwavVqIZFkBqSmN+s5eO4MoALoFEIjBfPQ0B+FLI7An2D/6zCxfsE/fmiVjh0/4hf/sfd+O/oXl6/Spx8+9AWAU0mNsmWdKS6cCyPS/H7t2i7MEIKYp+eogFXVwzgFUECDYX3MANXICKjslTJ4CAbaxr0zolXCdwWAf/hF7+DCAq36xa1Nylvfv5+O7j9AJ5aW6eSBJTrmF8HlxX2+SFigBf91+w8coNUjh3xL3I8OdnZpx3cHNu4+oIf3H9Cmp+2NXYAphVHBBMhpf2nh7//cwnViEeBifDPiuKAP5Enxz8ly27+2hvOuFkpgiLQIuJjqF+14ocvW+KKHd3epubvRu1L8n1uGQEv448URXb90sfsOq4+0RcAS/bgvAn7w1d+hV7cf0ErXCXCp85RTPqFir7W7X8CBkEWljShVLC0BkAUwjBizdu1jyn4BFQhZ2cWr3kqMyGfa7UZ2D/WTgM6UsJokoCIELKkRJWMDRfynHRDNbYDzAmBPI4C6qAbmhM8zRDPxNNS0WYKZ2XjePS3+tBfrD8p2oJoJ5kodBhxr54laliYXZQ0CGqW9eVY7Z8Egqjt/pZuGxPGKrgMixQ/BAUCJ9NeEwuaAX6hOHT/a6TqcX4x+7PXz9JmNLS/m8rvchtMzi1a21LJWoT2oIv+spgg2qRCsmfFmdyo9dxzaqU4InmSqo9RGZC84i4VQ6rb1CAiAElRlvYfr33P/ZDba5nV4L7r2eYe0dikQqz2eB/2xXNt3gE4uLdHbDh7yDP01evLQGp1ZOUT7fKGw4AuF/fuWaMUXXOPJhHb8mGDjni8G7tynTR/EM/HfrxmFMYELvM1QBMT0vaaz1ZVDpEjSc1E4aK5PVLPjobLiY1GRgrx6iD85/zz53mZfKDQjJXHsJJyLC3T9zUtdM2TFdwKO7F+mH3/8w/Q3X/1tura7TUutO6DvI3TfcxRGGjDJlizRUpGYFzobjegOQIzKgGnJgGXUL7SE0IjqqKLvkRWGFl2gdsbzbO1SgRYD6sjhYtOR3UI8cEuLRWHCSCddkOguNKw6Poop8Zbpa/MCgP4sgoDkKhcvVMRhta08Zb4NW+0PVzJ75d65zMUqB/dI7a/ptlseFOfUyHqMOn2Pa9cvzAiv4mSHYBXEhYkVRjm3zaX3eWqvQvHwtfq/1ldppP/f7/CP+Bz4xQOL3ef/5Y1r9JnNLTq5b1+3GLHy7Wf1upPQGZfZAPK5cBKWCSFfYv5zEb7MSSRnqGYqvKR3JjiVXdAYiIuGKbG6CYYRiwHxd+eO0BrALArR/shh4WIjXumKgXaH73+95gNz3tx6QH9w81p3jA56UeUjvjvwzOGj9J614/TM2lE6u3yIFn2XYNFb6ZZ8MXDEz9C3H2zSg1t36N7du7TtxwT9iCCLAZtQBLgohwB3OhGO55BMS2yQdTcyYlYsBEwyqVCDa1IHum0R3d8kPNz2BU7TjYtUsc9xvu+fme8EXHvzTf+cF2j52BFfBB2iv/+2D9Hffu136YEvdva1SYJif5nFfKJ9Lq2NDP2aJB8MIrGxco+odgy5lt1ozxxQvYuPiqgXapElGbE7tGWxt6eK9bdGHWHpOBJ2SKYmCYrjyCpldIBzIJDIJ0E6f8W3YykQmq9v8wJgZgMgKNjDjTP4R4PIT8ywXd55yUElHIndVo6p1ZW3hliASjUzq3k8723TX0PoMnQnAUPIUFYe4Zz9TiJlS89cYUA40WPdyJAj7hPZOg9U+4DB6iZxhVNkAOhM1MQBl4FFKQdAIIAb5AXtQLv4t+1nP/P/rG9LH/I38PbnNILt0M2iRXY9C5EaJGK3MV2Rpo+eVbllnBG8MlESVUQT6xY+DNCJSZMQCVVmFEzyoJN2RaPcZDMsze+rIbUVQVP9DbftmrTlVHvXiDP81x8+oFfu36VfvvAaHfbF1VO+M/CB46foG0+doUd9h6DxhcDCkX20dPgQHfGLf1sI3L1xmzY2H/bjmtaDr4KZHGWLPadOAUdxInLKG5Bb/ODKKARZFwPxortzxe/6nV/8uWmS+G0kdT1RhYCQA+hHA9e9MLArs9bX6PHl4/R3n/gQfeK1T3XPcaFbsFwanY1kGJE4+o0oChohCIR00YT7T10aSLqwKTOrqYYZgQwf4xlkUa7/fpY2KcKZMBgWxoWLKsX2YjYLRQK60ygQ2RaY7gkiECiRLoF5IMC8ANibGrC3RFmkjs3ltrthyAQPnQw3pTGP6gQC1XB6FHGdxtGLAphV6pGqJPbKfBB5Vw8ximcb7DK052BouEvYWcSFNs8IQ4XPMrULau3iqhtAM/2zNiBrrEdBqb/tf7/ZJsI1nHb+UqVOklpIWYnu5Mids+8+0t96hx+rrgTYzIPTM9JYU324IQKARNOIKcXfcu0MFImTMOErMl84ZwlolK51MTBK4lpXUbn8k50AO7VfdqAdpyz0mYttl+BP796gP/Kpev/b+S97mM4R+vDJs/SBk4/Smh8b7PP2y7XTJ2j1xHqnFbh19QY99GOC7piFjsAkLJGscgZijDBS1yB1bZL1LwvbAK3LcOmcafpC3s/7aXvcA7/Ydof7th+LBMJ4YBv/Wq9d8O4APxagI6v03OHT9MOPvUT/7fnP0hLvC9bC3EIfyefDOfsicQECvIqYhFyRU+eMC309VJGYtCbADIGvIXWCKjkcKDgBRNNDyqpjAjNmUq4XyxQCmQAA619WgqHM6CiCg0Vktr2nDYUQzT/mBcBAB4AhJCPMWagEsZjGCyi2I4GyOMAAxdPsc+spfBUJWBlNBOOHFslae7S/6lztrPxtzGZQYUpZq/dZgGcgwwDCLg7QWUrZPcGp3ZpmuRCLv+xaCvxvXPCl8r8Ju8EOt+q/wQIsRrSftfbtZg6WMyTbWqS2OVEMgOSOXqxILG90VMCYMwtBvF8N07SE9bQAsxZpRG2CzWMhheotAS0w3YUorgKXTmvZY2IzFpJ/ZtY6bLsstUK9pYWF7p1pi4E/vHmdfv/6VTr2yhfp3zp+mj72yNvp2SMn/UK6jw6tHaaDKyu04TUCt3xE7wMvzGwLqrZjw10mZ79QuqCNmKTGcBhJhOM1iS1iZKV9NUqjE4V6hf9d3/b3YtDOmZJEo/b4OcqT+SYtRB1h0j+pa2+8QacPPOVnIEzfvP4k/fXN+/Tzlz/vo4SX/MZhksYy6dwUgtdJmu/nfAYO52rDpUVQ0321wghy1DErEqTIWSi1RRic6O8hgwRk4ERQnSneUy4BRJHKJkcr3NsknVNcgI2RArCAj/G8BJgXALR3NwANMSzAJg2QDbS670uqihyQ/HXL7xro5O8FFSStPbDh6yZ5FcOE4dpYML02py9MufXkmQIhNgI0MweErnoyYZENya5klHMRA8xhdiyKA+hXyu3uvwm4okhr5Ox4TtY0seNUbgWjMM4hJrrbnIuOJu38waZzo0BnWeYHtipmVpUkIGN9RUHAxlJpCrR+YTGh7MyVDAlWbkYlwxOURanFcCzbyhJq47sDC93AgB54B8YvvfEq/eql1+iFtRP0588+5Xn7j/rRui8E/Gjg4Mpy1xG4ee06Pdh4GOyI3I0GJkFr0QR/txOvJWYKxKy+SEdskDMoECFL3rLofNu/mzQ1LOBP2h+j7Z5x/t2XhuPun3plhi8krr96nk4++xRNFpn+wzPfQBe379P/des8rfoo4VZA2Yhid8RSoomke4CwK5L5PUJmANcSG5E7JKpXAB0XwUOL/4zdPGYs/oP3o0KHzJVis5Zerpdoafe0CIuEx4YWLEGNBGx6IlUgWvOPeQFQbwGwiS4xO6OMykDaebiMbbXpv1w20/K6yAPinUFPQN4x7/WCVGxwyaLjogfAyIjfdFOv8f1BFRsPzFxPLveumJJU2QKYUQKlnXVutTJ0CE/yHAT7mcKPsjANcvyziHRW3YDQYgaZNDzkdiPn/HoO3Yu+vwsRhsQqzzy35BU7TjHPnGS2cMlRGdrpg3URFZ/8mOPsnLPNykStAlxpl7LWoiCn38kgqbgYORHQExG/UVy46rUA7Z8/d+s6febmVXqnHw98/LGn6aMnn/AL/n5abTsCqyt07/ZtuuE7Alu7O7Swb9Rz81s6ZziWk34i32k5nOIyZHR39zwcJQZFK/RzXoiYtAJiEB7dL004HuNwfY5UsduLRttFfZd63ULjbY43XzlPx9/5ZBcl/Lce/0a6sHOf/vThbR8etNC7HgQJcWQWQ8ngd7FADR5iZnkOIAU+WR5/fVGFmKubdjmq6V/mfHoLg3JGAeMpdihGc8BgtSu3SCO2dtYUFcwqwKyDbgLGHVQCw3UHcI4BsB/zIzJkBTQ7XYS7MWACS5AzAiCpboBifJeAO6ZpSEAMreiK4DHI89SQQNSCfuptCBnlOpQ7wGbWbFMNbfiL3I5Ym1JNmyDzFgocMExCuCCfMTS6tGhVBwFYfG0OefffiufG7aNpxOf6x4Q52dXa37eLULuoto9JRNu2f9ew+BrqdrCO8yx/EtXuFISHLPMBOPysbI1Tz0F45+P3jt8vP5C+f3oeLF6jfG6IX49uURt3i1//fccUH+hfJ/X2vEl4zWNi9RzGxXMIj3is2q9BX1C1zoFVzxh45cFd+rEvfJa+7w9+nX778itdv2Rxn7canjhKjz/zFJ04eZIWvQijHeW0KvvuP+Yu0a99tL2FUbeD6Ql+oyC8i0hoTmK/LUKr9meR5CntrE0M90IgA6JjEsTX0P65Ow5AZ/drRxu7/m/GHie5dece3XntYqdtbR0Cn3j0G2nNdzW2u8U/+vs5h1TF5yb+biQKKBakR/UfyJqOlONBawDYwK3MjSB7PfMwEkMiP0w3Mstxn3kOZZUKgx8ejikv6IgQKaombbRqNBjSZs0/5h2AmUVtYLYXuduc50kS2OFEiy7Df1BJLwHVhbtVY24lrMdeZPWEv7ohEIVABkqDn61uMmudoHeVmfUutAnQ7PAIQqmrF7SPDqKr4uTuLP7ewY4IdcItSt4xN8IGBtWDyDfGYNF0TVikwGLhjbtIyoCniu2KTWQxSxCj0S+pEQkghFim3VzcO7nQlKj2Ptc7AtqhwQKrxFWPN5KNUd4v9d6ygcbGhHhVkkK9mL4YuwS5o2TCWfznW0ZDyxY45x0EP/L5T9NLb75Cf+1t76ZvOPoIjbzI7sTZ03TYdwWuX77S6QMWO7IgOsd9+zPGETbFmeUwERa2xvViv4lv/XeWv3hGsva3OkGMgxFacCiCUkoFoiiwFRO6DhR0//p1WvQchOVTx+jUviP0A2feR/+lRwa3okCOQUkm9yCJVsN52MCJpEBomCcMe9wO76JjIAofGXX4j20j8ZTwQJAIwML0TUl1zGezBlCEGmQEUlWDqO5WSSuRjo3L/my24VYCGsb55zF4T0GK8wLgz/rm38W9PEpYBkyqHST4BZJfl2d3UmCkFv+aq15fnUwzIj1Rn2tprCgP5IGJAl5U+iV9DJWhok0KZJUznw6XXKmcwOfKUt5BpCaiIPLKooQsOlgAgpIGIP3nFPfcgQN6Nu+SITQAEDtzl/zvwVYnXrJTtvOcRx+p72rMYe+LxhViow1IJQVqqaiNlS3m/sWeBypvoG+PY6DedEaeBWG7iqx+WTDq4rERDg4pzGRZHLHwh4eTr30/lryD4IC/Df2RHw18/vZv058/9Tb6j558Nx1bXaOllYN09skn6M71W34scM3vwv3P8uAd9kI7RiOAwe3i30O5XKvz8LZPd2ejE/1FsV/Z/0ImJQpDrhML1Th10Z2wnSHrAvxx2+f1CrfevOy7FweIDi3Thw4/Tn9l/Sb9wvUv0trCkscFu+74SFspRA4GByeAY4jjCuXYiMl3svEYYUZZ0AfloKkVkHILPTxGhFIPon7nGeASsNZMyc8A0y3NYpyQYT8QTX1WhT4EHlyKq22HhMS4Vnhk5x/zAmBIASB3p3I2JQA3hf0me5NjrC1QT+JLuz8J+lEjec5jd64aXpTABlZdxhoWQwIHyySY4kxF5g6Tps/JKw2Vm0Si5nHECmfMZ3uttbtxl/B8SKk/rFOIsk1qsIuYnzMLLl6aN5NMCsx9wQT7YR1qkm1f+WudtP+lLoBOZ4PKqNcpjfFGjTQfbxcr1BEoBgBU3DWLrkoMscnWUiRgDFKHo+gCNNrTj9qYSepEuKwoQBraxALBH90FjQmhZrGUyZyGaA9rIrCN+8Ks/VhdXOz+zS9dPuc1Apfor/ki4Nsee2fXDTh65gQd9FChqxcv0YbPHuC2CGh34q7/+eOwk29n8aMtP6Bolf6tdbGd1cdjJ/M8YtubWTlY4vOecJwt91fDxBYzyW/e9z0W/edvXrhEp97xJI0Xif766efpi5s36A8fXu9wwbvhNVMl4IvDKGVEpGKG0w6WIzZYjdVFo4Iro0sqQoN0mJIm6dU8AGWjkstAShHxW/OHcBpTQN5c614kxfSRgO3csekKgwb5zRA5GyR1PcyF9qm7vzDmBcBcAzDjo4PVIC1uuscqcKllYzOcvU6x61Fh80D9X/a3BxS5qAzWi2tdk+JqVQcq4UFcreK5mKLpH2+24Qx7VzI7dq7rEoDcRYFqCCqLk909wHQvuv+cDuxhQ82RKXQQSv8+AjZrHrIdUATRiGJgErCyCOz6ifieRWfBiiVZBwkzDAhFqrhNhG7ayVNdOwBhgYsCRhcDd5zucsS5fW+vy/N9F2f3iK8lzsEpfU2a+Yckv6QZiH/HWUfQfa8mfi4+T6FRACv2Qvsy17xYcMPv8P+7L/8b+pE//E26cv+2X8gXab/fXT/61Ntp/YhPdPR/31oOm04bwP2jpflt7NDIt/27IqVp+q8JpMOGM/goCxhZXVoudl04v5/pOLigBfB/2sWk29nvtHqA9vd+UdrY3aQbF97036PpCo8fOvMSHQ6BQQ1YiSUTrVJ0TJhI6QOys4WFjZOG2+wVVzFMsiDEJka3/jF4vWNotp5CT1RKmiH36AJEmxh1YVzWM1z7pXAj1V4xgW304VsXOM4LgD+7KCCYsz9Sx+xiHDGVcSRglXPMQwx/W99iOApvVlwejMLQERnJsBIsKvINhqHB6mIRAh6Y7TmEdVrdOEK+vDZia51AdfyhvLt5p6+LdyY2Ho246NpCIe2Ww8MhK/7zDV7M/JUVEEkoOBFRtlGJ7iKYJhUOefFHRbjYCEwtI6u+i/cScoSC1B0BU4q01cc6119xkbbPzQWB4CQAe6K3Pr9OhM/n45qPS/5zUQiEkUpXNAjRX/91UpSILBbsEgGRBJbj5Ljoi5Y2nGht8QD9/q1r9P2//2v0m+f+tFtER15AeOKRM3Tm5Bna14r+/BePvI6gBT4teLFf+xhxSDmkLLxju8iyuC5EZQSh04k5CA698C+GFe22okkEUaD/+Tu+utpxvSjw7r1bdN9bGduAoLMH1ul7T7xAm5Pd/mcmkaIeVfXFACdLYiMLRJeLRAGvTFqN5DB2U/F8dSIOyvvRcLhPZeeBLHRJqF6pB4T4O+jxAGOG34lZj14rz5EMU6XorBrUAc/X/nkBsLcsgGAMgqRnYYqKFHp2W5GfM+2VA1hZ/Hm4yleS+7pnzpC0uIz/q17u0gOsyXOqmhbK+6Frms3rUBbd2myWC7JpySMz4xTVhEhf3+iZp2idurjDZzkSyEl9eUfP2SkgCgSpErGZ91JhHccQyWIZntUoztYDPKcRu0TDPZl5msiIYdu6hypa4kKOFNMs/96FsRWMmj8WDg69AC8VCrHAsEUAZReBdCakQiB0VGIRld0KHJDM/XvTLrCtp37b//pTL3+OfvqPf9O3/x92s/+VNY/iPfOETyb0c3fPGFi4s+l3/7udPqBt+ndOAQ4Ke8p46CZ2mZCph2wISLImy4VQeF3ouyOpE9B1A9AVBeM2TtgXATevvEnj+xv+82P6jqPvoI8eftTnBez0WQNhsR8xi91//76PikIlncFiCKmChLUMHjQccgqDD610IveESFUd0SZgkm1WgSjeh/JKmCvuf6puOKi2SapC0Wo9DBYsgnkFMC8A9nJAmOoiGFTh2GqEikqrWnvv9YqFyA6YRgHAXqr7GfHAM0JE9LQAZSrXVFJS9LijaE0yZSxyTaKIYvrBGnNaOV76uLCtSpIegKFVxyzoOyCuNw9N291+zsn0Qkj6oe4asWntpkUIsv3PYpdKwiYWWsQs/hz+XYNIPcz/Vt3OIQqdgUhYFHG8EZqTC4bkxBDFz4RrIxTdLWm975OuTIBa+Mds7ImyvW7HApy7F+0Ou93Lr/qUwd948w36/s/+Mn319kW/0C/Sgk8lfOzs47S24yn83uffRRSHxX+xFTeB0p87q2BnG+xn8SOyUCOVBa4YnEk8moobhGJA/j689q4YcHT9grcGegFi+wO+7/SLdMzbHmNscHwPF4KlsRHnRiNtjMIqyGr3DDso2xPxsxB/MkrB6LQq02gEeeo9a4rVGCTcJvyW9kNshM0y16AaVAatJZhLAOYFwN4qXbPNdKx3wMmuW7R6WUTIYvp5jRlPgqs5uUUl//VwDfWIg9VVWVv6FZecKzRBLmvx6kyPeYBPANPPRiooUKGWso3ZtUcbWRSkVfhm5ksl+c+JBRJspiqqDQmC5R4Yv3Z/Y4fygI/Ugh9v/E34+rzIp5EBhE8cpENQxPfpDy+m6k2cZFZE62VENqsRCGeNhLGOp8UwdAIy10DG+2YffeQJtF2Ccfpc8NonzgLlbgMj6Qkm4efu+t11yw64urVFn/iT/4d+69LLvkDyy6f/5mcfexutnzjVKf77xb5Ju+z0Z24SIyBqBlqkLwuWZCNT6VQBCHEeyNfUdzy64gb9WKB9nq0L4eH2Q7p3tR0FEJ3af5j+kxPvpk037p5H00UGZw3AiAS/QLzPSTcg2RdM1l9KOvKZtK2uEtoFgTbf020JuoPJtkUnyiVUR5VcBX2wtBvuqfsgQn9QK9xyMifMCHBPYUbzAmD+MdypFyEfjNKSr05QKPhFDYyDWVfcoB5Az8SmrvwYbslzTDtjTE0WNprhYH2CqUFCBDBYpB5CJaBl/UFe1GNc8CAXaUDfw2Tji21vxWoB2LRzjfVPjAFcuME4Lr/XNNZIj5/NTzLv9vNOs93x7eMeYOMd4v3v/YKw2C5U8etDa5rFasxMSmXPqTiCKQrYGLFYC8XYOFlNWJCGIgltAPXzelAG5TjheEhxwQKSNCENCHLh97ucPzcOIKJxLCLioo9eHJi/T1+otLP2xaZfMn/8S5+hX/zaZ7wGoF8oT555lE4cf8Qn97qwwLc7/1G/y46PrivQjwGiBqPTFaT2O6uRi+SApvFHGnsgdzogCoLu9fjPe2vg7Zs3aPzQjwJ8nPB3HnmSPrh8ija8HmDkBYIxU0H+XBZjOjbjgNQJsKLbtAvmaqppwiWL9BEqzpUZexK29wGJQDcuF0v6lJHM8jzk2v2V63nlLP/MQvhrnIKUR5FsrLMijnleAcwLgL0t/hIak7ehrBZDVWN2M9Q8F1Apl8jJVyyzsosS3Q207KAEYtWEjaFtP+wFhuLfGvcsUdUVbkA6xMrEnsYc1nsrgz5Ys7lhrFG5IGEDIhruSNopaSEkApmlEUpFH1+Lq8kpihaPzkYoPO8NJUBOt3j7b7oQ5r1bk7Fn4u/SZnhseK/6w51t/9jt2seLYaFis49J7WHkjkEMjkm7RJJiq9qQwxZErElwySYlPoMsr3JgHZHMsoDKQVlxB591BXGx5N41AD0ayDTDfhHdTcLC8Ghi0YBUILRPfWXhAP3ChS/R3zv3O14C4JX/vpo4duoUPXLqbFcULHidwCL6Yqv9tRsHIO/+u0UfccfN6bzN61menSddBMRrclCdjvy6ooOCO5fAzTev9PcEH5D0vaeep+VmIesAkEWJTQq24lRgc6IZ5mAhTuJRCWFC2lFzDa0dz4nG5npg6o4YYs7FSY/A5dxzcBzJduRfDUQDavck1uyjoqmQ45JZ6Izic4aiBsrYsPkHzTkAsxr//ZnVBIW/40wBlIVAvpBCFAmTCnBnDGRowah2MJQdKGdZNer3jDGAzMCAG2jbmTkiKpAvTknlSubTEddRpnYyl9lEkOxEVkm1ItYXddlDZBs4wUZQacks5oB6u4s0AmCxuHHaNSONGaCc7DGpDSmsB1RRNIWbNJKiv0GPpm1/36Fp/Y71oRepLfv7z/uPrNF7vIXt7MEVj8Nd6Ba6G76lfe7OXfqTO7fovKfdtS3iNl53EpMohf+7ER2LRiZSUs6uI8quFQpaAZUaKd9FJtUqhbVMGYAFxFlfwmah6Igwu1cGDBkgZ7aDc/HQcBRiBrFkmIvHHS/iXNc/Di3sp1+7eZGu+yLqRx/7IC17nNCRE8e7RfPKlUspLbA7WikxL3MoxkyF2jSORSKUBiYvMWk+OHQFup/RhETC3v3ADTqs8ch3AR4+vEf3b9yhQ6fW6alDJ+i7jz5J/+uNL9OhUdQE9KmVFN7XkeXjO1KxyJHWyEXKnh46mhRdnWGVaImzW/+yv4YKjDi9HwyDh6rfzQYyhGmYTg5FKU2gKbGrUjQN0VlkScAMn2vmNcC8ANjTB+uRdMa25gUjzkI7A7qTFXEWhcF0Ania1qDIsjQM3D0JBLm4rrhiEIbB6rFpzRVxmzBoY0Ix+4OOUEifSMeovclNnHARCeEeI7sUZIuT69wxGS4Csb2IUBcwKwdCV6AhL+zR3pfIfizsnhXHMCMWC2GxD7G0TDCzeE5BMu132PI7/Y8dP07f4+fUTx8+7KH2+/1fLuTqpf23bSdgc4t+78ZV+j/eeJ1evne3KwLadvckFBXEmS8Q7Y+RWJjxu30xEneSjiKrAIKbzppwCVTvv5BFEZBQwTKjwToUYsY9Q3d1OSzs8TlKWmC03Eb4jevEj1B2shFlNHe20PULzxHfCfjD+zfpB177HfrxJz5ER3mZ1taPdl972avx2wIst6Fc2lWTDVAORbtjGcDNpW7GYI8nTpTE4dg3gRfQ0v/aIuDO1Su0fOQQjQ7so7904ln61N1LdHWylRb7eDxGyGOzWGDE8U+Ed7FwfDBgS7cyhyfGmcPQD2WFx9Pm/tPHjXkcKAh+Qymn1VtWjWaqBA8FpyoTNLm843EFVgq1eZuPAOYjgFlyOScn3or8harAVSRTWJwtk8bYapir8doP2/eojBWoSAFk6zjcStglrj44Nyh0m5y1l5yoThZzQxoF0U/nEjnKKtNbhvgKfwTK6ssVAiCtuENq78mjyioxEaH3KUcP2g6YVzJliRLUxJiIyEBqvSqFv5nRLwRoTONn1v/1U++kv/Ou99HTa+s08VCY7V3f+r97lx7cvOUft2nz/oNutn1w/wH62KlH6R89/wH6/ne8i5a93/3Ozk5wA/Q72SwczFbCBSUqjNoDTiLVFI0sxYLt3zsWBZeY34IKloLZPqpT1In7q0Pl/BLgrMgFsEK6sbQZRn+9HAOwDjaKOoP2JbTCu8PeKvilzXv0Q6//Lt2ebHSt/rXj63TqxGkf2wvhAmhHAvn3fRue0/FKHR11HAT7IwgCpUg0Aph0CFLvhOjZAW19t0N3r17rXufK0gr95ZPP0bbbpYWm0XHW4n1iY1vkZCcV13iCS+RRweDNzagJwSRTtYpFWpMqZyz+A4N9q1VmNrYYNlnl2n9JdXszioUdA7dySJ7L0D5q/jHvABT7cUCBaAYFe1xZiAviFFKbzCJ2huM8B017VQufzo+XFTDKeTmXgR8FmxuCPa4acU7539W43cTMxw4IsxScsUL4FM4EgQKORwY2hiDsZuKuVwuUwhc2XCgDSDEBKMflxps6uD7CkCznCD3hvPNns/iOQit70dPhfuzZ99BLJ854WpwXhXmP+uaVa1163O72do+KbhcgPwrYv7JMS37Xut93CFqAzX/g/e0fPnqCfvH8V+lXr73ZPbflNggndJY4LH7yOVOCJUE0kXoRXSPy551Yyxv04TnEdZ807OnFeawCEwLNTKoIy8FNrLoNcdbtVMM4h0xlRwPE7h+dJVLobNPsnoKj4JAvAl7Z2qC//erv0k++7SNdJ+DIyeMEv0W/ce0qLS7033mS7JIGZy0cIA1zFtBJ3BRnjkbsJ1DUJQQ+wIg4uCGQhIILPuvgwa2btHrUEwwPHaRvXX87/fKtc75oudXHBgv0du4siTUSOaipYVLPmcWOJI4JIawyPMAIGuq6x5EYgwaxwHvaSoU3qyGTSFybC3D9LyACtHigmxCvSVi0thRty7FKMy8B5h2APYVcs2pTa79sCdKBTHQTwR0zYzV5RpQv1dHAMP59Oct1CQ3L+qdiSOlfIe6ghPXoKl9X6jWWQRLDJb0Z8uyOcnvYbkGGunSoIL2kYEpVJSyCHVj7upHyB6oKjYICqVgKsauh2v5QIr12l/83n3wnvXTyUdryhcD49l269ccv073XL9LOg4eBjtjf3MZ+RPDQdwNufOlrdPOLX6Gte/f97nBCJ73l7Yeefp4++e6X6NmVVbrruwHt893f2tmYwq4WYUbeMwNiR4DFbn8kITjh9yOxyxyFQkDZC2kAwOIwRSUOYatEjiCGEAoKfz9E5oKLokHO1sAIFOqQwpDxxJlq6MQTaL/+cLOPzm0+oE/4IuDeeLMTAK6fPUVH1td9J8CH9kQmAAIngCnZ8RYEX6HoWnXveyOEtJpm2b8G110DY0ZCLGessu8GTCZ098pVX5BQhzX+K8ff5c8Dp96rRC2EzLcgLQiEFAKWIHLZyXkrKbiy65OFpDwMPKthfy3Ai6mIDi+7FChfgBQ5V+DkVcQASsdSmSqIodvwvACYf5Teadi5fBWghwGLHkxOhaVVlIWEttHATimLC0HGz+ZWWK1AGVjhYL5jvLnIljhqWD+msqFu4YVcdy1KC2VQ2Q2BSOIsVHX9IAVAMtQnzP2ZCzaQtTKRKJoUzEeoqqF6OFo22YRdeENSxd0vKBte6f/njq3Tt3lAzY4nwU38jv/m579COztb5Babnovvl4bWKjZu8bH+113fCh77WNkHfvG/+sWv0p1X3/DagR3a9svH+/3ooB0L/MDTz/lkuQW63yreO/tg320YRU85sjtgJN0JiUFgoUJxdMGZNSAWALmQNMK1olC0xpIlfTHCW6AwwtmDDkUnlMyBlE1AUf0PDQ/qWu9NsA7mkKh2t33YCwO/tv2A/ps3Pu3HAzvdgn/i8Udo9fAhavwivJjAQJSKgRGaJDhMnR2xg1QbW0CjrgVZMlsWIXDLPSQI3vq30RZ3d+771zShDxw6Sx9obYHtKIBlYFLm/8s8AAmQqmh8Q6GNvUSdVfMCLHbcLv69ZTJKpFFP9EMJCQIP0TyrYSblNwuCT8gmQWEP1KTTMh5bRGHPNQDzAoBmZgE5lpG/8USU3YCCjw2NSINh5qMYFTBZQID10NYeSr+P7EHvo2+d4s5X52gDhK7eww91gwAsFpjMCEMnCRVZ8tK7z1knAFEM9TUAlM2wVuygbAOokKH8ZKNbgJXzEZVuCZG0r9WOj4hSgVa1Z+FW3GH3/+6Af21/8bEnW/k/wavT73zl1e6G3/rCW6rdbseNbx8QD9fhbtsiYOxX9lt+XnzFFwKb1276IsA/M//5jz/+JP0P7/sQffzMYzT2C9m2h97sb8NvuJ/hjUh42tELykbCGqaKABZ6gAhNZlICO8kwyIsRCQtrnonnqgyFtguGmOgEgRBCH+DEbToVAZImmHIFRFBRDDCKHQF/7FsK35ovAv744S368Quf7V5UKwQ8+fbHaengEo38SCDCgRZcE+iA7ettFF1RWStJaxvkZeIkP0GREwXwSAQv3fWRxq5tafiC4C/6LsAonMeNWHb754HkKmmMdTjZTs21CtRnN6xSdbkaOCbhPGznhGKj08BoQ+w3k25l+9wsmKjanoDSJhDVNl08EOzDpjuBXKCipKrPP+YFwGAwJSCz1crLQs6gIIVUsncAbc+BJeaBVbyo3jnx7GfJamKh4ziHhnYJjWeU0CIjHMZCxENAYIPCLToUcTEZBf8NZ9Ma21AAI7rCEAyodsFzmVrG8gdwDhAGlzhUG65ibxQZLRxGGAzFGuvU3v5n7PiF+bnVFXrX6uFu97dx+Trtbm76FWjUw2L8MdjtFikkhvy2/yY7/q6661vI2+2jjU/eP/LMgB26ev4NuvaVc14oeL+zjB1dOkDf53UFP/niS/Rurxe45wuM9gl3rW3EQiC39UfoW9t9QSAQs9BCwhGz4hlEpkGTFOgkfOCCSQ+oEJjaXDdjlJF3zEAmLkKmFyI7F2BRxRCgoii0gwpyikqVlsl/ZHSAfuvOZfonF/9Nl8w38kXUKV8ELPho4VHHBWgMJlhSGUW5UyHO5TFcBiSl4ZJMVLTCQF+IbHir59btO/58mNB7Vk7RB5ZO08MYFhS6D/170CReASuNgBScsrqEimuKYa+UAqarrlceEvxBxPnGbiNqm/Vq5Q62MJ8he2DuCGIGIwiw40goboOeLHCVkjn/mBcAw4h91SpzZneDStimtEdJ4RDrr0G+EfJbQhFWSwCxavEMbwOKlhhsW04M/W2Tn1Gmz0gvuN01yKPjxHaADWEwqatFLGtsM0YngLy5JjdDwQHlIjyHCx4qxE2cK0KhMoCx7JPqFnleULmb9b575bDPpPce/+0d2rxxm+DFZy6k5I2R29gt8GYnqNh3Xf8YdzhZ14kGd/3qO/H/9sH9e3TlS+fo9msXacsDg9q/f+7IMfrk+76Jvv/Zb/BugQV6sNsHzSxyhsSMRNt2IXQGok6hXfBHQUswUuMBk00QCwXWHAC7AJHyddh5cSBjcp4dQyCJ0xiHjZ00wHUQkcEqmEjoBJAzCpzQGrRjltYi+L9fPUe/fOVL/rUu0qLvABx/9Ex3bvV0QAqBQRkTrMc63AkCWezAFWAmdff681hSEhUgKIwBxh05kOjujeudJsCfKPRdR58O35c0ArorzpqUZCjfo1x4kQgLEl2aWAw4ixAehoXxNAyggWvFglpeJ50Fkksplcrz4D3ceLkSeSxW9bzvkt25gZGAiCROx6GZFwHzAmD2mIxdmhpxMdusWfaT2C0qiG1ijClLuTphBu01CkMrbXgQ/Q/I6XbFM6w2CiigL/FSV50LsSCkv6zOLIR6mlljQYXNEtLbnTzPPBR5Z3RHLA3nQcDFOW2MxRCy0QIuacWnSqAIS72ByS5jIWKUgru3H1zuvrHb2vZFwFYbSu/Z8KQWrzEhdAHyoy0GdtpfEX/fFgJeI9CODvzzvn3lOl32Y4EHV2/4ToPrFr3vePQJ+ocvfZC+zcfjbk1auuA4aQP62T9U7sAI9iF3vuF1cBaisV1Y7Pmp1OdlkBQVHHYxJROt+6wVCO4GkdKYg4GQMwMEJdDF4iDlEOTRz6SDBR2gn7/0efqi996PsEArx47SUQ8L8nOUbtlvW/8j4twJ6Fj9pT1P/l6PpGJ6oc4KiLbGcdj9t+LA9n1un/PmxgZt3r3nPz+h962cpueXT9JDt6tpgPnKMMFAQhzIERAlPg8tyBtqBKbls0LbK+XQhRy0EPoJ9bMGQO3ReydDtwYx7HZ7UWOsMAsBMuuOYE8E7P7Jyy+/PJ8GzAuAgZPRi7Oiqbn7rxuv64UdYd4u/aZ5J81pzg1RkrOcyQmLy0CW75QrBeUdFXYUV0rZQZrQpuQLKPnx+fMRbISM7hWgI2fnfnaxbj/vsv0qxe5ytiqh4nCwbP8oUMtPAaUbIT2vcINwlH5NaFvLO0B1r1O5SCDwvEhz//j/tgV/2Pv3u0Vh19/eXb9QR0b8JHjcY558fOyEx3bbFWgf4c9dl6DtBvhCoI2ZbRf5q69foCtfeYW27t73XYMJndi/RH/r2RfpR7/hJXqqdQv4bkC78Cwm1Cynmb4aD0Txn9z5I+c8JEU61XC1WQTI0JwMJQLjEkertBgyZjkwANJiX4lgngQ3gJMjA86kzuwO4JT30NeHI/rJ85/zI5MHHhPMtH76FB1cXvHfcNJ3Q7rX1fQFEXqB4AgxOY4LPU08l5ykJEI4AhL3ICz+YgzQ5x4w3btx0/9410GhvuvIO0NvQBpmQ2cpjsSFZogFx9qif2FbWMJCyyYOh1URU/f5a6sRa4eBSfaDyPkYTBlEjfWHuhtAYdDtaIDN6JDUnD85uNJ9KbBF5g2AeQGwhzXW2eVHqwBQwiYU+746iFI8Fap0q3g6lFuX3VzOKO2KtqeygkstD0ykGLQBoGxEsJ7NOSGS4qLFGBIBC6skK29+zf4HMmIz1nG9OsqVq9seBS+xRcoUAoPuCuShZ2MFc9Tj4VqLV595nxexjnUvQDe73aNf6HdlcdA+uC8GdlNR0C8kzncUHtx7QJe8NuDGq5doc3u3+7fvXz9B/+CFb6K/8Y7nfGreAt3b3e2dCaFYkTv/hVQQcFj0KM2bJYim724Ii2MYKUhboQ2sKUMhYcCxZRPBKR2A6QqIGN6YOZAdAVz83oWuQCwO2mN6wB+zyx65/DPnf79H9/ld/smzj9I+rw1oqX3M/Z6/LwZEoSSKJLnIQTAgJAZZXvoujSxy8TcJkcFtWuCmDwlqLZ9tkfDB5bP0zsWjPi1wt9KNoX4MwSQKEjaFgeyIIXUjjQxAsPynC4J1RyDjdmtaCMYUPknt+3PZaRwM/LJIYOTCUxYCaswhEwlR1ynOP+YFwFuL0GU9S4a9uiQproCIor5z/7qej7H6yFwXYYmzqv2qCFGIc2CsTkWYiJ0tShBQUzEhcxkPjNZH3TRFGxlF9aPLLNkOAJfqYQzECXLsurBoTQZaEXNpXy5Dl9SsQtzwoQYCnOa2nI9lWAViWzq3rWOgDYc43OBzj79SLA6yHqAVC8bRwO6kfbhOT7DrD8ZN7xa48IWv0r0rfizQRuF64MxfeOwp+rn3fZi+248H2plzOxbYF+bdkRPQeuDloxcPom+Fh8Ww4bjjb0SHQMyhC9a/jiqGKCK4IqPNlEbtDoAJHOqOd5P/zgn7YDxmKlyIcvqgQ0wR9AQ+T2H81K3L9H9e9THC/r/Fgwfo+Ok2PRApOjjFBAfB5EJK6+sX4SYKIzl48gtwZz5DUhcgxiabJMX2ed/z/Afn37d9HmL076491XV0mvDN4uKew5/EcY8/n1k4NnTrW7nl7LUFe62hsvhXxjhcKepZ4RH2EEX+1m5+MEJcXdejXNw536skmCyFdIWK6bnnnpvXA/MCYFiKIm/0cp4NqVUHF2EoxPWFpXbew+TuYlY8cGVQjap7dijCFkoIx0WyqMEdGQiSzJGnpOiWz79e3TC45BhT9lDrsPJo4WNFfqtxxGHNDcKe6EzMEeTYBURcsTbKuaJauLgeddqEG7Q4RSiT+m17W8y/Q4upV7Ln2NwuCY/j4o9+50+9HqC1A25R6xpApw1oHxO/4LfQoTf9WODil8/RA88caC2FJz1W+AeeeQ/99Hs/SC8eWe/YAe3Iaj+zGAFQXvCShsH/3lFqhSdcbtqJBjMHs4HU2Jq0X6yogslg0nHOgNEJcFmwOns805hAfD4IASfJQqgZA20xtOztgf/08sv06v2r3etb9fTFQy19sR0FhAU2dUXkMZHvec0TIzgSzo4o4s5f8AFcS4H0B3Vjw2OgvSvAVyH00bUn6PTCin//Jn2BoYosIQQEV2m6DPtecPVKKY5/DSI01CgEDXII9rbQl3cZHvjyLAYu8yn07QLlS2Wut/bmPYB5AbA3DiCgA0uEuAyaCw6Ru53vYCZkpKDu6SCdYqs+hAysrPZMAwQ9rpGyjCm4vZicmO0V1wwbP2159Rt0gLmDS+mUiA1krtxQjI/JZIej5n/gioCIubQF2gAkhhJwygJHtrGZLe+cVNYCw7pCStCKDHme2AUKPeVO7mrHqRhAdgik0UAuBNquwHbLE/Dbv4kHDN3beEgXvvY6XfUQoQ2PGm55A8+vHKWffv6b6IeeeZGO7NtH93e3u07AIotoYUK2CQqdQBvIoyKI4+KfYpBDRyC8bXGhjAWlpNrVdCtsWAw2wz5qAjKnwanRgIQMxSIrA4Q4EAWRioBJeD83/fH82Ut/7EOpxt1Ce+z0aX88FtXufySyAmIRwMxVMh7Mn5y4wnsrY3hvEeb/3ainf06ttuPe3dvde7zuF/9/e/Vx//zGXeehkWMIzkWYtGzKBb8h0eGi8nqu2fp42ChkJK/1oCAMbvYHdzsFYLNwIlW/iwD5GDEzKdsulCVZBQ3FILD58jYvAGZ9TMIsuxf+uSQgsSANe8Eo8RobJTvLGbUeoMfdbtlGq9GyatUyhpsGtXTDyuxVu/KgeVoQoUiyO44KCMmQjRBatJByY5D25LMZK4h5fnIFsOoLFx8ONvTLHhcudkcSVZp03iE2tHzrUOo3BEOg1wU4VY2o3SnrXWycWzvTtm7PvV0RktM5BtrP+QW9f/TwoBYctOOykHDi3QLt49at23Thy6/68JmbtOUXk3Ym/u+deRv97Ps+Qh9/9G0dfXCrdQt0FLweFrSQFhskPkCjHAJhYUyLY3QYiPAaqR8Qx0Qq6JtiARItaFMHp5a/sYjkY8h6HCCJgsoWmEWCbXelDVn6o42b9M9vfKmjACweWKJj6z5CeLcFBI0CFTBrHeKpkIBP0OK5As/NusR3amzRCwFdEAOijYp++KCzjLb/4mNrb6eVZiFFIUcNQKY8ZjdGIx0KLifxqWyAKgYcWUKUY7MGtvJc1LcW0qGmZXUJ/2C+GUxvs6oHkCQS1HoHMM8RRn4AEYaGeRdgXgDsZQSA0ELWnt9iss4shCn5a3IFLtnZ5blXjvanyPpNHxUkPfIztANc//fWRVghAyulPVJYiCAAMKr1v3J0Q2/n9c9EuEGjwPWCZWgPV14eZ4Wv0GVUUSOMqYeWmQoyo0aZZVGcJDvnLHQ5SqFO8yDPINXSVguZJseltLwgfBt34CDqAELRKpi6A8lN4Dr4TbujhIcObfuW9uULb9Jl3xHYvLfRjQuO+rHAf/HM++iTfizw7qNHurGAC354Fp2AjMkVqNygEei5Ak0QDYoxiCAwx50qkW5jN+bPZDQEtbUqUiKVG0ByAhRWOKj/Y8u9tWIyJyFehAW1x2rZz9z/6fUv02sb131oU0OHT6zTkocseQRodgUkRwBniBIbAZ49rZBHYS7yCyBcDcgAIxcilnc922GzFQP6Pz27dJxePHDK50eMez4BhBMj5gOwPppc8PWhkv+sJZ4r7bF4HelhvgCclS0wfW1i2vyAiz180RUQHUdwIb/RhXxFJJgyRwbnrxlENc8CmBcAexafTNTNCBXLDEr1LTRhjgZJ97V5NlM1jGZgJz8LbK1m9wyT91oP+lBfgrpSjgv7Uak60OtpSChryp2+aldCdk/kQs1mRyIQn2xGAWIxcaqoydbMWkB5n7XOSt0sufiFrFgI3IA4+ddigfjctK0N6rnZBS5pBpJgEMlKGF0DY/HoHQT587vBLQDf63+4sUmXzr1O18+/6d0CO75jMKb3HF6nn3r+g946+DyteojQXU8TlLPuaG9c4D7WuIcFhaIg5Q+wUMojLYpykW/SqAB5dBBRs6GjIAurmoZMuN0Sz8IJoqAj7R6Ix8oFBsAYfVGQMcK9cLB9ng98kfQ/XvlTatN5WvHk8ZMne/1DV/RQMRLIXH5BAyhXX0M9FJkHEBjjOPYJRcDDe3c6yyj53f+3rD7RaQSacES09kLP+lnIURUbII6tim5lxUinsjY0wwE0IFrmWjBZnWuSiI8zZvCopnEJDVE285eZHkUBwpVRaRjhNvP1f14AzDogiOs9itZ+bPOmjm9knidKGMzCzHohpqHFPUS9YlhUox2zmLnw56AWUCGztt0JkZZHJmI2KufYAIB4yixPCvggqxauwxU1jQelnSj5gMvAH6vGJmSroRUSyBsSoMcfcgRiEaQyy4AU/jaDoNkg1+IYCKQJhk4S8kSmuVzUut2iQ+dac2Fu3I8FuHvEoJwxSKGFd4PvvA0ZaqEzE38y3759iy597TXPob/Ztf/b7sS/f6bNFvgW+u4zb/e5AuN+LMAiMdCFHbD//WKnEWiSRz6OBBaiZsBli2CkIo4MnIZTBgELHgYrix1bnrzLotM0U4fuBsTQIChxYBincP57p+yYoNXRPvq9+1foU3cvdKOAZS8GXF1d7V0BHSUxOiCabHlEmUNDwmueP8VK7OmgOz5dV8CF89AflC1vUdzd3Or+9gOrZ+jUaLl7HxtxfBqhpWlM1DULNkBaLKuaofA1qiaAQmbnLOy9bZV5OHGsWKi7a7iatInSyM/6aSfAVBjRQd2fauE/AxGrtQjQeQEw/6CKEIljCDdAVjrPtZxYdeJa01iu4Ksrp/mOah4aCGmliHAgXph1BDEPuQmKZN/azE8UNbLgUbY8nUSYPif+npvgxZHenJTBbnYrxfOw/bxGFWYwyF+I7gLk7p8regP1c0WmQgkw0K1r2TKFCUMyLc1S5Q7x+lmdO5wS7lhw72ViXqQJUiIKjkMXQHUG0Le7d9EvMjte9Hbl4mW6+Mp5v+N80EUOr+/fTz/49Hvpp174EL3r8BHPDtjpDnoXOazcAZTGAk3iBcR2eJN2qSw89Bke1OhCADFXocJPUPHOFYur+rMoiKVTINA4nYkNnoj6N75ljX+dv3j9Zdr14sh20V8/fjK13Rcii1+4AzT7wIgCRfFZDvI0ICgVKwgRwv5PGw/udV2KowcO0YvLj/j3Z5wsiDJ8yvIJGyoZIzbIqDFdCmYuZulcgXftbVwOmjL51w0DHi4jmIZ5JlyJIGZ1rx7ulKqOKVfziOcFwPwQlIE5qK6ZEEp67UEvJpwyHAdllAAYg2I/1H80VWlZ8key8LEXggNR4dtZAtc0OwoEIKfflS5HpfknSYhpadDhHLG+ihdybJvm1jAPTxSFu8JW/CxnfvH9akhwATRzXGOR8zGyOz75UxDy3wteAlAQzorhiLA4SsGa9JIruh0bYRts2ExvJxxDaAKEPqBFB7e/ulE7FtigC+fOe6LgJdrY2u12mu87epL++xe/hX7wmffSocV9XbZAHzncZI88Z23AqHjkhVLm1CsXAYxIUEQv5/oHVETcRrJmKiqhBa3hnEliP1AQ2mnS4MSOXPxfHvQt9y9v3KL/+/br3XK/tLJMhw6tdbAgBQVCpicyc+YAFAVkvh6dFNuGcU5PCnQmJ8B1Qs2HD+56JsC4q6Q+fPjxIo2xSTdrVtHAufWPxMcv7g8YIGvZrYcEmPFeItOrDQayOT1AVfgxHb9ZG9czV/TXGmwEy0ex3ZL56jYvAPbU1upOHscSDgNpnyNDnTJ0rSw60VY6tdizuYymoAB5mq0mzBRj6AUZV1phrq6MBGWFLQVuxCWXn8lSwLjQHBRCO7HQOwH3RSFWKOEjOidRHA0MRAbXuiHgwR1Djk/mvKhAWoy4oASygA0Ra9544kZwbgdLzjnMc1OdDkg7Y6Peu4ifjYK21BEI7/9YzJrzKAAhV6AXCcYZeesWeOOrr9Ltazc60WDjF56PP/Y0/fxLH6Xv8q6BtmOw7R9tN6Bt9bfEvD5YKFMFF8RDJg82FNMHdQSx5Cd0Cyl0fkujByi57evEPCAFBWn/fxSDxhHApHAIyC5K/De+2+GLgH9+66u0sbvV6R3anIAFHmX7XUjmiwCkqAeI7fYEQIIOEVNnLCJeFApmlDUhvkPjxwA7ng7YPtsXlk54JsBq9771PxeKq89iLi6fgxZN1AJ+8v1LRYaTEc7yLJhPvfWv6gfosRpqrU1zw8AU8jlX8ldqBYkazagewnzpnxcAb0EAyEDdn2IW8RQCBO0/rUbvmOAMvMUWm12IJQ+fB7OFuHqlsHHZsgUNKaQBqnhhVFCd+ZhB/wQ7H691NFLbnPOMnDRZELVODbNJL7SFWRXtWOxgmOtOKFSd0axusmxavrWxAytdggAyNSA12KzscoogHRGBK+2GUTAYscPRNTAO44CuI9AuQD5pcMcvNpcvX/Fjgdfo/r0WIrRLxw8cpB949iX65Hs+5KONj3TsAOfCWCCmCULAgiQ7INkESS3+Ko44fQ89QiCVQYlUkCXrG+fOidxdU+qU5Bjt2DmZkIgV5ii+y+Of9vsc8AXAq1t36TfuvOafywIdWD5Iaz7OuRm71PYfyUCeoH9oWKPw9E7Y5F4ooaLRKqDvJrXjgI0H97uOwMriQXrh4KnOxtmI9r5MCyQ2aaACycesz8tBSF86b7l0DGE6O2dq989sUBRkiEnHBtc6fZxfH0ttEgbm+kUeK4a4xnMT4LwA2FscIKK8RrKnITzsQrhnd/FOaXOhtAVyZ8DEs4ZjU/KAciWv3Go8ZbYm+9qoXEeR+81aJMcF9RiSvpG/peSDM6nUv6KyUAkL0As65AJb6xVKBChXIEU5V8B2J8js8PPbylTDDHBVS1EJX5LiShZOhsrNjaWFkagINVEoV7ACUdlkPqntjGOB2AlIaOEEFHI5i6AVCbY/wBcCG1ubdPG1N+jqG2/SQw8Ranee7z12in7mhY94jcCLdNRDhO7txLFAhNQg7+6h7YJ5VJDJg5JxH9X1rDgDUBRB1hPqAZR2DqiC2FHHXXeKBw6Lba8NEMr0oBFoMwH+1Z1zvuux1b3GtaNHw+sxBY0U44niRPmAzEkEIQaEib5JXYlOkND4fIAHNPFo4HbV/8aVRzpXglrDROvI4phlEp/8P2Mg+ANUbquVQ6hGEsy2XhiGZkL12repEUjnypgz3SekOBF6BKCuyUrSpEkyr9gM8x27YZ7XAPMCYPpHbKc755hMihZYytwEgCNcAIC8JGseeZ2nPbWy5grTvzJvZPErU4XZWdnScnH55h2/Wuy58nNnbQMaM49HnsfbpoSUN+kWBcqsMJbxzGIRZymy44T6ZUU7h1rG2XJ9hSJfBkAXC7Rt6EDfZZkbJdeCzCNN70+OKmY2futGRCzH3RyEiM4mLzOHPHkniINIjPy4+08CwU50Ngn/9fyAzjPvF6A7t+52NMHbPltg0/vTyYOFvvPRd9A/ev9H6Xsee0e3S30w3u2KgAXVDRC7/RQw5L/G5Q5Bo7z0gTvAslMgxYT9fyPxXnH0tIt+u3ZylJRAbUNzAhSUe16xC/C1zTv0/9672Mn/9nktwIHl5Q7TGJ9XpwloOMF5JJ6348zLSHBxwWSrXa7UnShAemV8vxkY++Jrsrnd/e27l4/TMR9l3I5tsh6ABQQoW9v6wrC1W+bjFHUBibpZuQ2ovhJsSFCpqpEaFu3Dz9crV0R/LDM5htwFJo8Edmpa5XWg0DKojIYmQ75AWbsx/5gXANMPCLPqB2tsLGyNrRYJu99lrjTzoQ19XPxfe3K5yGDHcO/NrNYlxas2G4OGr9CeAsPCjQjq33Q/wgmqQe05Cb4X7GhELZS1TPncPyHOeGYL3OlVzTrEN3HEpa7B2KVYxTnxVA80DRDh8rHjNNIodmCxaIFJUwk7y0ZS9jjP0Zu0s+7S7EM7WhyHUGwlyxwyVCgG07g+sLBH0wYV+riFCPkf0IYNXb18rRMK3rt9r7MIri3up//86RfoZ178c/SBo6d85PB2BxfaZ4RyCwEkNIp4YZE3kP4OlNgCTfh9DNhpxwEsF05DFlRc5RoDPu3qNTTIBWdFhgZx2v3HM6sNQfpXt8/5A+MhPJ6P0HYBuPXjt0hkrowAFHkv/12VwWHa7KhpEtrn44uxbZ8N0JYqRxdX6J371zs0sLyJ2AIwxQKDBSMgjCXAA3I5yTRBRSswuCOpVv4QWh5UdYiy4yaubzkmBE8BoNnOn0J4Gisv8gYL2gIQOqfdn15++eV5JTAvAGgQK0sCNkNCsKbwpUWUTLkQADP1NHVFa1DeyzkvDGd+aHGO4jM71uABv25up1aBeXaTWzYUWMePpll5+DdN2DkVscAVojpL/3xFCZwThfvdDqaIh+JOmokGEcLd7pntKIErDgzdFWHdfEi7U2YxZuCKslTOU0RYe7QrdktNeM4jAc0Zidl5owoE4f0WO0OF02URkUsxjTBnEXSagWAbbPsC8D94Y3uTLly4QG++ccGH1mzRpv+7d+5fo08+9hH6kSe+iU7uW6I74+3up7XZAh00KBUCnBMGOwFhThFsKCOFFeUukhYV9rYpnAWqK2Xy562Y3UEm8GU7bYwKhjhOBz0i+AubN+hPNq92P/fgoUO078CBEPnMiX3QFQMNZzJf8OED5XXCquZuKYWcNAi6CIhRxtyPAbwos+2+vLh8utMEqF4iuLD2ZnMP1y9ekgRAaK0KBNGzxv0xkB9QXUTbM1FyFDHbEA6oN0aMEGW5NqCNkvogCMqhdTOzSQdl7eiar/jzAmDPHIDUtpZJecjtvRQsAUPQwt6Kaa4abVEYyGR1XftGmn8P/ZzEg2lAyEikfew1GzC0WxDCw4+kyoK5uYjn5ioVS5zdlnVKuBdVoj5hwT5ZIVU2FjnZwJQYyvxQCAsauC62LMhnKIOX7AbGOhGKdwN5DNCXelLwJuNgWeyiR/3On2VSH4v0uNwVYbZia0674LgwToJVMNoHe6Gg62Jpe2oe0627d+m18+fp7sVrtHVnp0MTf+v6O+ifPP2t9FdPPuMXxQlttGMB/7wWU6ywtAgidwTEuCB2Ndjl8cBIiQSzBqKB5ghIbYgcxykteQp80kMBl3DRKOxqbSzzr3ddAP98Fxdo1RcBpIqX4GCIrwFsxKNc974LvQqCEFGyHVIx4McwW1vbfhQw7j77Lu8GOOhLqUn8qnBsCFrJn3IXkM/x/Ge2/fPKSICJBl15exDQSfeRucXA/X/svWmMbdtxHla1z+nx9nTne9/8HgdJJE09UrIEy3IkMZFHjbYSRIicMAEcx8gfB3DiIDDkCAYUOEYQwYpkiZQdxTKcKHAgB4HhGJYRxdRAUrI4itSbpzuPfXuezqrUWnsNVbXWPt3M79NEs/t19+0+Z5+9d1V99Q3TvXdwSHmgVDJtP3QyiV4pB4Fks3GGgWnWAMzebOlAtXeWzHk0BBjpPgfJf5vqJK1TTz5qGmhg5fE9bAWAlnFLUz2HBo2HsgRQ5omn591g1GprEjH5iBY9MeK1GoAqT3CtVmpMNICDIafZbS+i/wTYlgthK6VRkv3QyBDbZ4mzt0cEsWOURq31Ta9smfKcW+9205QcCnoXkZQuO9X5j0pih4U+gCo7HtTxSRNw8RGgzBsIBEGA7CZI82M42TuGO19/F2689jpsbz7mRMJjWGUE4K88+53wc9/078AfX78Oe5OjwCdYyAY6QimApSEIyABR4Q9AlxPuOiUdFL4BBCYaF5WMzUpyTfCgcBOM/8vSTEnIY18AHMPnt27DHeYD+GCgVfYEGHU9VtGhbLY65caPknkv8UGxGyOhi0Mhj0uvgYurGd98HXMT4H/k+cV1eGpuNQQ4dYoOK7wWquuvyzt3bOubSvG0XSvCoBMQDUen5o9oJMNE02xK5fCviYh46t0RYTgwHc1DK5kIiDgrdrMG4IxOgCLtrVC39cUu/f8r67JWeIUZusnIu1oXIw6Gc7fesUE6x4GLsLYKrb2/p2uAUMCPiHbF3R8nih87Q6aTVsEIWBmKKCsveWRMwIlqx0QksMoAkHgLolojZuh2KKCWNAIiIiHUI0sFST72rCwQzQTKKSwW9t5cRsPkRXkuoXIvTXNZb18IYV3ZU8ci1b+XpqETBUoaDMmdeR+h2xekY88N4Mp9vM369K19mMyPYJe18jfffAPuvvEm7O9zyBCewPuZrPbfve/74Kde/G54dv5cvxaI+/4caSsUAokXMM4NQPl6IgOO4vEYiURCFTMcV0AdKRq5OrecK0ZA5VVyCnB2Qp7ngnoB4eHkkC2Cb4YOcn5pGZb5PUzeAmXJRkCddNzDeo42ztY2wKsYE5UUQ3/sD9isyXM0FpkE+M2Ll4OCY5QaPRTIEQpLZRRNJWIhA0pzJap5QUjtCOup4b4ItvtS1oNqy9X8t7V8T4RjDKIEhNbWgxSpWdoDk0xfLTAfuFl5mzUAp3MAsHjKOqw9+KkUS7UdS3dTCbxiDTXLjHkEajvrkfGqB2jv9+y7axR1sCEZNVaN1ktbJIWQyNJOez6kQvJzVKR10gxEG6OgvphFoabKex81v0AVbDToHhoL55LZR6bRslAHScKZDGogqvIIsPki2OhRSQQrd38n0AwigTAYtzdUYToiBIY/Xx7NwZWlVXj63AY8tboB11Y2OOFvhYl4o/C8u4gIjLKNb3HwK25yqP629NnJJEHn4ufcADzmQrR9GAqTJwn6XIHJXBcy7G/+4Svw5OYtJgkyHsBf/57zL8Df47XAX772Uf6bBNuMCBSvgLQGwJApMPbvUHIE0nuSCWqiXf/fI0nCc8lzAhXprW6QSeQv9Lt2sJkLWM7RkI7IMPxv79wA58mAXY8CoKPK/AfEa6ZfSyN6xcb2S9g8q8s21rP9fW64fAfAf9+vAVShI807kYY7CGTkgvXUjWSgwZbi77R1pvwZl2B3cU45c98x5ON03ZE1KrBIYIXxtTCJxv3R1YkEOQtkJgOs3sazQ9BghkXNqARyNaNeO/whoWbYi2hQErr7AIWnndkghU1L6GBgiqdGsN00365wZVpjwibJT4T/kJ3PUexY++90TZOictzcwIojFHMb/1kpFUr0aIvn1O6JjDwI+x17kRWRIgvZRgGRFElKKRAKby/LEc2QUYgMGY9vRzsXrXvxLchxs0JWdoEn64355VCQFjm5zn/srX9d+PoWT+aPjvYCYcxD1yQdnwmMJwJV3pKhqYsP02fUI5vgwOZ+/5H/m8J5M4p1g8soewd4uP8BNwDb7Ch48fp1WNrYgLnRGP7i9ZfhT5x/Dv7+7S/Dv378bkA4Fru5ICFEEYKUvOdRFGYQ/XNfJGPSoGj1XDLEJWojZBR/v8RzCDU5UxLxSKfseWfAVw4ewdsHm/DSuYuwvLICc2P/+Cf95O8SlIzVpJteSapqq9YOaRIg9OTALiYd8vE64oTGyTEvYvh4vn/xAiwxuyKdRoqAGhERp4qc0yY7iCK10sjssDQypPd/YJh8lWRYAZVyygFQHiHyvoeGbYDqGktmWKLDaawly3zQEDeK3rbLosmCTqZ8itnbDAE4FezKgSNIxXGP0ED1VDrymG6Sf74RkCvjact6UDLe9Y2hkaAN1vbSum7R0POySWstUiBpvbKUESE5MRyjuplgiy5vOQgk4X80zkUo/W76/T1qg5VaoqgldTJ0J79KKLzE+MZKaP0ARPeRNNS2o2rozvPcicaeKO7Xs86/sfZEteksM/8orwAKpOt/30We8tfZGW4uFsK39rfhCzsP4O7hbti3L3NxvTy/EorVOjcDSQI5Chl3XUYFAncAdGQv2HUsF3vHBLTJo91gSOM96nPmgFcIeFTAGwpx8fdWwx4N2Gft+p0334EHLBs85MmVmQDwAhetv/XC98FPv/QJeJHDbZ5M9sNxm0/7f4cxehe02U76OkliIJTpXyAiWKdvVLBznjZRY20yknkiSZJxnbLFjogeBfBHa44DkxZYDUCuT+cbdSKNj0A9kr6Q6nAdvVHDbFecW8zETaBy35hMjuGErYH915+eX4PL42UmZ55kDwUkafUhDIkIVIkriJ3OwbFx3pWxBWHlQWrP3hYe5mA4R6A9dzfCCiSBNUdBkHLO1NBKI3xJOJiitWh3sw5ghgCcMimjzrzRYDKJ88813PTyGeiMoQUZXNCZ669ctthi66GF5LJX4QA9htTEVz12xQkis3GjuutPkwSVWx4RmTwhrORxRI0GA8R+XDD1K2RlKBgJhXQJULkqJvsd3UB0/ZRJbdqQvlE3DqhshIqeWBk1USOxLHMOHOnHTSIQKd2QEcUaoH/1zo0WYI3fffG/447gf3/4Lrx9uBeY+vP8tT/C64A/d/4Z+Gb2jT/m5/jsygX2tD+CB3vbwcd/btS/bhMSJknJhIbKsfNTf2iQdg8BeeeP/r+7ND3J82ESCoz3x/LwdYD1w8+yiRCvBXa3t2Hj8hVYYz/9bm4O/jivBT62+hT8k/tfgV+99zXYOjniGN6F7NWfJtgJaptlpxRkCMWXM8UCYybWOUJt6pQheqzCaeXayInGNRTlhIB4FIXRjs/t3IR//9JHAglwhVGAJ9tPGAwZxdeo5yy4yEPoBCOd1ISMKsFSkRORVKPfn6P9Z/4oH7AMc5lWOZxpCZ7jJuC9/S2YH41yO9zF1ZI016mbIXP9VxN1f7ySW2KWWFJDmqwMeBoqF2cwAmrclagGEsoLoTYdpY/oJKCAmVOUR3sZ2S2Pd6dvnBjXQdjN3IBnCMCpCEC8Og0U3TbUhqqQKy6s2n+TcaUb9teoWcy2eKMiF0EjkBcty95EBetoYzS+/SWJrR0mQPpbrs5RIDnDk0YXy0jSjgYjarMgCVBZDBPUCLu04bWZAAga5cCaAAFENvbHQvaF/CnZ6UTW1bCQtEy+cHmN4o1MpuX5uj3mr51npr2H1b01zC89eBO+frAbpvk5LlDH/Ht+c/sh/NTNL8Pff/QGbPLk7dGAtYVlePH8ZXhq7TyvCsYh334+ogHJia9oDqC/I/rHxkQ/4H2/L+aTHuhXCYQBCUimQejCx5A1ELIFTuBkjHDIX7939xbcfPU12H34iCNtj2CBH/9/eP3b4Rfe/2fhT228wMY2R3DA0+wc9DyAUMzy/r+XCyor4YQGhI+dVgpQTyBEQpU8iFV6gj4HNMqm0TePcnhexeu8Anj7cCs0A0vLq/xxnNG+4A6YTIsUtI0lVhd18lNWHSCV9VkybbIUHv63hwd7IYPBvz4vzp8P9MXMgcgs/xQHrA21NC9POn9SIQua0Rw7Q38dsgwhfW+DqsE3vhcwzUKUmhJbFSBADYMwI6NuogtEytXUsI9mb7MGYEob4Bxqrm7aF1KxoG0R8TQXdUC0QqeKAGlKo1GT/IZTAoGm7AUau/Zp+h0SNsaEmqhDIGSC1Lq+sY7AG9xUUDXpVzMMmn0qorb5TcYraBwCVV3G+u8pXgU1pYmn4UcairWRyJhvoCjQm/TtVPx9IVvkgrPAHvxLrEf/4uFjuH10AOtc0F1sXvzPro771Pr/a/MW/LfvfQl+Y+sWNwwd/5sFOL+6Bs+zn//5lbXwu30hnROxvV20LfbNWsdkP2SpH446Eftc9vCJpR78AqJc8DhyEHoXQW4CvHzNrwW4Edg72odbb78N9954ixntO9wgHMOzSxfgbzz/CfjbL3yCDYXW4clJ4iyUvIAxFVfBXjKIInmwrAM6U/ClNS9WBhmt4k8qRGkifWqiAsOTGL+8dydM7nPzvAbgVQC5YlmMIpq3U+ceKf5GFSZmXDOdMgSKyAz/zPEhJzIc9131C3zsQnhS0varHALxNbEcqXw9CAcktHb+GJpCGvcWezXjlGvFZGW0GjOcZjhoTEmomQtiZhRsbC1o1gHMGoDTyHLQQ4Fyx1QuXmznT2LNQB5k6KGOzyTSO2Y4TT/bvDqlG4Z2tbNTPAKd3gxQ4Q3q2Ny2ztfq4YdIw6AS8eTxQ2FUghXwQK2sL5lfonzfe5KFk2qGEK1rMxlA5QZMOyNM0qomksXmUAAhquGgKhMAlXwyFxMo1roLDPeO5kaBcHeXmfYjxLLPDRK0vvT5InmeYfUtdo/7+TuvwE+/90V4Ze8xLHEDMc8NxMULl+Dpi1dhkYuYi6Y2gRPAv398PIG5h3swPuT9dtdp73oEY1lcnmtwD6ReKugbAi9TO4lxw322ABcz7mS2tjYZDXgVNt+9CQdMVDxihOA71l+En3v/D8Bfffo7ecUx5sd9GB7TWBgepQKfmoDwjpgjhnMjAL2qIDc0OVkiyiFFsa4B6Tq4Rr6+/nd9Yfd2uAC8NfDS8rnYvGH2aQA03g3SnlbZW2vUTsXjgox5pngesfySzZUCEZD/+xleASziXCZ3oiHPC8FOloYmkqLeDQxMwcLO+FQekdLsn1LT7STQSuxBaSpekkT1EDKgSiDdpCdDpBzIJV9TNIdg9jZrAIbeGHpTYpG8927mUBdGOQpSAMGUan7WHpSmFf4phsJEU36eDBGRpqd9q+udGk8JK3IhmUKY8xXkz2b4ldSNBxFVwzDoYwADscfWpVEStRQKQYM0p+oVPqNGmqTRirRZIGwsEjREWuRdJRTHF2Vf6E8o7r1RLhxAFT0f17s2XoCv7W7BT7/9Bfilm1+Fx7xHXuWfWuLp9amLl+EarwV88fevTbd/AqPNA4bfu7DbDvr7WEyT5ryLaIR2s0thQy6nC4YmQMQNh3fvXzfqDYUe3rsLt/xa4P4D5iYccVMzhn/3ysfgU+//IfiRCx/gVcEx7DPxLZgCpSIvfALGiCJRME3/pFP6BBpQ7+2oSD1liFAj5jpdEwssu3z14DH7GhyENcDy0oq1/lEMeBReEHbflhtBIfsj0Rmr+KK4q/Z2wBNOYPQP8er4HKxzk3eSHCOVAZDd/ZNy6FcLSaJhJ7DTDHOpgrh0Wg/Vs1BDXyh+UVft3dp3NmrdamoXU5XOavanQq3RzXYAswbgrHHAOTwm6oWkFanWu4uAnxQ1SyknHNsOvNS8sqZcg9T2mW3AdNQkEJDW6pt8WmoYCKnwI5SOauZiJJOSEP92iWY1VslmbaKVDOXxkJbw6naAkrsgFm94zQjSgakV0ZJUU0N0ukJCT16kQJ8OUTcBhHnHnEsQFb8BNL8PhNkNCZtgFAxrEhNm/rdYjE/8FLnEUzXyquCfPbwFP/nq5+Cf33mDs+2ZH8CF//zyMrxw/hpchMVQ/EPW3WhU/PmpeAhgDFKSUjcXZXOUPAM8L4AmodgfRV7AUUwgPA6f92oBxyjGARMA797kyOE33oDdJ1vMHTiGq3Nr8Nef+T74H1/40/CR5YtMEtwPE/BCbASSm2DiCIxJcgLS11N2AAR/gPzfA8gbVehMnSfhP/c8i/vH+/DO4WZYlcwvLcF4NBZSvAjDOyEUSXHArnFNynkApQFRmTJIhOP41/uYExn9r1tnQ6ArrATxUsoibxP2j5FJiyRKnPCeQJEBUN1/UKCC0v2zEUqmr1kEs5QHOcAPanWpEe1MQ829iBxHAn0XmG67jMJDIvOToufF7G3WAEyd55y/1Eho0nGgCBv2KpqONwXWVHoYpAbHnQb3/ApUk+gYUTP4w05sNnDO6ISghauTdb8jnUYms7YrkBVrkY8D6e2Kwj5Uof8KCQCUu0usn6rpWhAlVN9zAPQfIJ1ngM07xjQ/5iZbU3vQ15wGQjuTleeHYJzcEhEAC6HMickwGSMhijYNy2M4oR5GXuEJ9gnv5X/+9qvwN1//PfjS5l1Y4qK+wL/k2voFeOH552F1qUTe+inXrxl6yD1KCFOhpQ6Mn0qelJOn/SSsAybxvUcBEkfgiEl/gR/AHINtVijcfON1ePA2hwwd8lqAf/7j556Bn33hB+G/vP7HuNjxWsAdwhwjH/PZ8hgKP0BIA4PDIYCAvHWKYie0BVQ14KieRyHjRU4+f/OI1xmvHjwM/96vU/x7UnB0UlJJxba5A230BFWMDqlzJjcCDdDu+OQofG88moenxmvhdU1xuJ1MAhTOQIVritqtdKBQajTdKCek7TnZ9NN2+BlAwxU0n+g6vrwNYRh5L+nHhwMDUjYcU9HgZqTBEko2e5s1AC3ouwdhqSOIGeuDcXgopkjU3u8AssiLcCHBOm7v4afD/STCP5R8ZsAY64wRhAM4H1WrjurqIxKcdjKpfpQdP4N+ejxSVzohVgE5VHEdK+2jmeB0x0MNuWHZuevoUCy2fHWYC9JwZhIJORlZHkIRIYcbe1cuL7KJA1LH7cSNDQWWESeYXpKH1QSEpu8Kci4eSSmy9f1xX+Hi8QeHO/A33v0S/J0bX4V7x3usFmBDIUYDnnnmGbh++WpWC3iSoFcMzPHfTJ+PKfoHYJcLaplSMWvpQ+xwVgr0q4AjgQL0KwPvJshJhEzxf7h5D26+9grs3OWQIUYDuMrBX7jMa4GXfgj+/PkPMJfgBA54NeCbgLFQLySORF+AqSgbKitlzME9GmHBBrhTCKOS2+H/ziv7j8LPeh7AwsJS9gNI5022BZbFCWEwoMgh6uwCcf24zBHoH/QJxy7TpFcC+AZgQtTQ86MA1IsxFZI2wEFVuI1aaMAcrziWovDQaK8XpUV2k/RnbL2xaqBB+3JIFxSxXnAkrvPTFxc152mGAMDMB+DUlS7fQlOqVAOfItQXWzMPvupc05oA1QYaaWgFZ63+oGLJorngEPReX1qGUsv4oyHLVX29EztORLWnIxH7GYq88Ry3rPv+hwXZJ7OWnc4tJ8FoSi6KKm4PjMeaEWGoMUM85S75g1Ob99zQekq3OWy8viaoVcSVp1tOB4WWVSMEiEVZoWnLIp8ARZ4AFgc8Cb3KggwmFdLPlwte2se/5J9t3oDPbd2DH7v8IvwAa/SXmViGFzdgZXUZnjzaZIvfrfBaBqdBb/wTi6pLls+meKCInnbSBdH/iyC49tcQF/1gQkS9CVAs2iNeCxxy4b976wYsb27C+etPAa2uwuWFVfhrz34f/OmND8Kn7/we/BuO5/X7eN+MHNEkH5dOnKJdnIwzoNVJiw4UvvP9+dQpd0dsG2bFNcB7h1vh73o55tLiUobfUZxnKGV2clUV1cQIWFVHUsgNlPWQ+LHJ8XGA/f3bVXaDTK6G6VqQq6i+CXG5GXBYrnxr46OYESSsEFtoHuH/P+I8gnBFJH3Pktccqnw/EzvakjYaPTS27gq10VWS4zKvZtYCzBAAOCULAGrvfE3bLRcLJao8Ge/pQZFfu2vFKRAztYloZFADZzp0Is3TaRX/pulO9v5JZrdUG9wIRrPmHpQYZTCWyHq3RxkSB7H3NtkuOT9dC/awBmawruHJbKiHElEnDAKpid6ZNKJWVHHNwSBD+Y+3X+xisZbQL2aoNj9XwsrfIOc/BPc+BrpxJHatWNYFUumOmKfxPlAG43s/nXv3Pv/81hgN2OVi9vfu/CH89bc+C7+7fYebAIRzC/Nw+anL8NyLz8Iqm950bAE85l82F+KHMRAFs3ww+/tj2bFKWVtMGTyJiEAiCB4Fz4BJQAECMkD9quCEM4R3Dnbg9puvw8N334G9A3YTxAl8ZOVp+JkXfgD+62vfDRtc/jdZRdBLBQsJMDgHUvIS6AonwJXY4Q4KbI6KuEu6ACskqj/rPfnw/vEOPGZZo8cePAIQGBMORCSw5m9k1EZC1ul3oi6AVSAYpiaub3FO2I0xkC34vy7PrQQ0hqq1H6mJGJRl+fTJ1yIDOrGsdheZQpnSAw3V7p8gP2/5bZGJ1hbIBAoKD0pligTsSO1ijeNGyl+hWRjQrAGYWvoxtQAENSs1TdcoxlsyEBhqI//pkFOT00cNzTC2twWod4mDqwCiU3YCaGW2bZMcmf2deQLU7pNQQ3uoiHion7SohznS13qnIzSaKLHhpKEURG00hGIfiyY2VFspkbohkXU4VK+bCEgS3ueExmBJ+PKDjJquvA2inK3D4LQ3MmYzkoYYCn8M83ExxleZ90Cf8Jd87/2uf4MZ5a8dbsNP3fgC/A83vgh32FZ4ldcACyvLcPWFp+D6c9dYNshegxPXqwO6LsvzsjkP6OAimdOQkgVP4t8+iaoBTxD0ZMFEEOwJg14twI+Zccgnjx/C7dde47XA/WAidDKH8AOX/wh8+sUfgR87/6GgFtjjr49TNG9UAozT44JOyAhR6/NFkbZj5VCmRPADYAnm3ZOd8MLPcaPkjwUmoqHTKYDZeAekSZZaLonVFupMjGwVTrl5ID7+7qQvWedHS4EcSdLrH03YEEl6HjWWm/Z+QiVsqwEzEuGZ7l3Y+mjP60ZSKUFNyjyTTxvV5oQJPaNB1RWe8Y/MGoDZW06DoWjPUffDFVxOVOWBn0nlhwP9tpXCDrlw40CyF56BwDa1GwHFSm7tN6xvvhpsRTF0El1EMZkn4C8US9FyKQKRVfoZAiUOKwNRxgEjDtzsUbgaUh05PI2mYdFSie5UN0hJ+pM3Rk1S6sedfqHiJYAYWfopI0A1JSGsEnOEb19oobxj/26jf32zsMwFf5Gh9V/fugv/1dufh//13utAzDo/x/D/wsV1uPbSc3DhwoUwTQcDnADj9/v4QMxLun0sxDckbb07Sfv/qBDwH0PR934B0Teg5wr05EHHJkL+aw9u3oB7r70BB5tboeif5zyEv/bM98Lffe4H4SMLl2GTswX8v/NEweyeGEmCHaIIUi68AC3hlXbbVPtLxOvPP1//OG/xGgDC2mLcKwGguDv2v7eLq5oGO77lm2tWfXa3LocP3wR4AwdvobzETo8TMXAUAyC57dAdOFIrWc+uvqjmBNMZLVNIWw+XY2AnCBoYPdo+DXI9k31TSbxSZEYXrK87ssxlHLy0Zw3A7E2NdIjCIjRryWVIhhzdjFkKSdnNWVoB+sYc5+xgLtfaOFitqJk9SLJ5aQEWZGE+NBdrS/VrZwInSISUs8pBMPZJpHfppgJ18JEiWVG1MszTumqMUPsVt/gDU57zMJqi0Q2U/v+op57wPDppZ4rq5oQKwozqCO/9Puqy7EzWkQL1Rya+hP7j1D3JRD3/tf7rTjQO/uitctLdIf/c/3z3Nfhv3vwsfPbxLVjkH5xnI6GNK5cCUXCFd99u0u9EfBvQx/liIAuOnTTc0VyNTAyMDUkKFTrx6AD2DUFSDHhL4UPfCHDH4Xjy32Pb49tvvgEP33obdtkW19sNf2zlGfj5F38U/uaV74HLvBZ4PNkLxX0u/H0qXgBY4PlOBAshTlGcqQKJRWHHH28fbfdOjaEBmCv3AxSYjOCfIA1D7i1TG1SW4eW8COPHyUn4z2Ve3yynBgBN3gBCHUwFQ9QGquyuEaCtJjoLyc4qbSFDI00ngFYvpDK3YNg6pUiDdaR4ekK1+kKuN6i2H5i9zRqANgfAmUwaLHtDqH20+whS2fjTsBEGtS82HNLFwqmpBfpzsoIFaht/DSgNBxS2ADZfoLpBoAKnZdxusJxtWAcS6bZErSFM4qC1NxF/SWgXhD7aqvXFZFLxoQkbxzyGzBBVWQTyBko4RM5oIDZkDCTVc7KIDvbT/8gjAeXYEibnOAH1E+V9f3lHsQroUZjebQ5D8U+ogJ9w/d9eG8/Dm6x7/1vvfhH+9lu/Czd2nwTZ4NLSIjx97To8xWqBBR+G4/kBlNQBfSMwJlQe/HbPHR5fesceGTiBtAqgPlMACj/gkDkAx7wSOGHV3eOdh3DzzVdg884d2GdTHt8Q/fDFl+GXX/wx+OSFj3GtcZwvcMyEvU6bAokMARTdmfZugAELu7Jo8kX+/tFOX2AYcRhzyFEyrwoNBnbqRpoLMWlmu1yXyUaE1DkbW+WUBumP12QSXjPvBLjSLYQGqrjdlYAyoZ/NBDwltxOMfALt60+EgwY8w/M7NY8bmhGhlWdKrQQ11KnCrRhlFCgYCY8MRLT9UDbfQhF5DDQTAcBMBTCt8udwe9KmF6SIbpk85jBDbgNAYkEEWu05SecMaI8nzSBvU2tihBrJMB9CBafTFJvtclOg2iyUjD9+ju9GlbLmxBzvoiuikvFFp5o6Krn8xdTh61WdSSok0GR/QbAiaYNs7k9JXuUE2xqEmqPFgSCSsjdjA0nU/FI+UmnvIV0JxfNTFhPUygvAwAHwRj1qdUIu+gL0RzgVfyeseq0gM3vIAyrn5bRm8tA5uwEHfsAc/73fYKXA73LQ0I9ceAF+aOMl2MAlAM4UWGES3JMnT2Bzewsm3nRn1PUTKfVpdikK20n+RF7zQMy8S5dZX5yJesXAODbeo9AweC+CKPHz+QTcGNy7dxN2Hz+GC1evw+LGBmywM99fXf5eTkP8ZviZ278Jn9+7yTD5YlQg9M+xS6Sv+LltvpBaZasEdYVjw43Ow+NdhuInvV8CowCFAIza/TGbiKFSyIA4Bqkx6IRjpLrPoLAH9q8vpzqG48KP4xzO83Hnr3akIngJoKBqqdGokkNBmBi1s3xaWSYo4TA0NsCt3hfbTsOlwWluB+L1X5qXlKAoG7eCHGJeDKCML8Z4vVGEghThN76yMxbgDAE4A75OVAu8NVkPi9THdqdyUswWoJWPNtXqgsFUH0MOHOL02TxQrDtuKRFrX6Wi+6E6v5OstFAgH9lzW7jT9b/JJW9b8+tQmPegmUQMY17G/KLgXaCAX7O5C/ZSMExIRBeNUfqpHjtUawRAMgFHNi2RFFkwpapVWQcoPQSoSPyUdyuWm1n01wmiAbE/ziZBYq9MUeefHnjvG5+m+viOSYdfkAAHpNYE6d03DuEjRr5AR/30zQVmmffcx/z1f/DgVfgv3vst+Jd77wVJ3DI3ABeuXoann30aVs+dg86TBF0J6ClxxlhIZNQ/hz5ZkPJqIryLNcBRdBMMH/27Nw8KXIFJQAz85H/ACMDdG2/Dw3fehn2/FuhO4AMr1+Dn3vfn4ZMXPwY7k4OoaFMMj5x+aEx8FXJU7c/ieeZP2SdsTOTDjgL3YW6+f145t14zf8igCgjUJq+Zy5TSSSJihQN6wugGRbOfFV4BkCbfGOthOfmjarEzIdKhyhaXUd4WzcIm98eBUuKhyT8Bw28xpmTZrlm5EaK6NVKVzkGqaU6qK3tgs4+XMD5LaZuI+QszDsAMAYCzUfSwdRWQMKoo4G1tI1tc5fJA7sDQXHCgATCbbWoU+tq1oymhzZO9KCRomn3pTqCsgIQ8XQcYo7q5oZDo4NDmU2Ouyv5UNxtdOZBJqkWK1ac0/woxkPJ/Es8XLfBP1VpfryFQJZyqYSVOfSTymUWeibAUFtp48Q0c8C5AlZcsFYXa08CJ8KEM70cb4AkUi1mwJOz49Q77xzXCHqUI7PNRz6hHKgiO/7MX2IL2Dsvv/vtbvw+fOXcDfuLSN8MH2bKXOwTW6y/AOfYNePDoEUPz7O8/iuhMJMbJJknD3bKF6RuDUfSCCKs36PLz8iiA/9442fOOejOivZ3HcPT6DqzxWuLc9Su8lx/Bf/70J0KT8osPP8+KhsWCNuQVgDCLQqs5ty42JTbaF/09zik45EZkgSfwETdHUpeGKAlpKLAAi6SRMQwjoUrRV75L57R/rRh56Atex4d9rlyH2Lgv5N9JmugHlRP2ABSYTAQaNP98iXb12qTyKkF1izNKf6vdUww+6ZtCykMhrQawGevUoebVoLiH+8NXuJEzH4AZAnD2Dbsqbq0aXXzvwbBTlWm9MGih2q2uJaqVt4rOQHfUphTgoClg0QZjgxxoUQAUmvR2LChJ5tPwXo3a9p4tN0Abp0u5LZHspk5p4kGw+wEb20ll3m82k9mTv80MAGiwiak2GoGWmSRiLtxF3lWYTzoNEfM5oqbniNcm3X+yiw1TfvTidxEmDh9T0EzkTkgpoCQBTuLPB2Ke/1oXVwn+Zzv/34Xs6ZGBRd77r/Pu+ff3HsBP3vgd+If3vwKHXPAXeBpdWFuDq9eegvVz67GZgKoYFrtorXRxkq8gXASPMZIEo39A4gucpKRBmoSGxTH0sHXnNmy+8gYcH3DgMB3Cf3r1u+ETSy/lhEGQSX3xAugyNK+nTtTdY24EfcPkHQm9f0LwZhiP2104GSOKpp00Vva1rr7slZ+I88c1+mgvMA/AmaEAKyEiqQwSbMX8ygbYTu+tpqL1XCrh/1CEeFGfwEBAWiJNI5F4Nqg1AKgZz1gZr+vHQuoeLo2IaNYAzBqAYQqAtO6VjjSDuRWIbXKcigMlVQdpGvIvf8hSYJ1eRVPDz4xOkwxMLdl1ICgK5bKdaMhM5VStG6BOIUM0N0OsyAmEcj+PzZstGX11geIxSxhTQ+OUlTFUBjxgXNyGzE7k5EgDNGUUhUAfTcz+6gker+VSoqERzonytc5FP5skYcmSF1yAdLqUdww2qgkpOCHM7PyTHO6ToPmEFCfmNKsFePr0hLdfe/Qm/OR7vwmfefw2xwn7CXkMq5wyeGntss7DlDA4orLJKo/ff3RCwkjZM8AX/kmSD4IT5ME+etg3DQwJwOHeLjx84y22zT0Oo95/dvW7YJULpW8UkKRvhZ4moaWStSTVWGAPA9HwJJy7IaJZvEZIpgCb340Dg0XrEUjDr9wIO5cfzCIfa0ocA7liBG06BEOAYUZDpmjhCJpqocoErbqWbERW7QXSdj9DZZFNDe8C9RtIc4dapGVsJAOlGWBGAZg1AKceCIKS4NKK9UWDYpFKyWkb99S7eppesMUQ0Q3SBaipQT9b9DDVJkNIDUMcqE3xEZpNT2vCsKZkaR8sORJIArI3E3t5bF3d06A2U6maCvHakIjdlQZC2ZwHtEkPGYNzrU2uVR5695zsf/WOuSiW7GvVaY6ASDLEaPQTpnYqiWaVm5xSVVi/foqlVqoFEiOfcvF3TodHycc4iU2Gzxa4yx71/9O9L8Pfuft78NbBZh9Sw2qB8yvn1VpEKUOoNEPp7yeXDYcUkY3+v338sW9KjqOTYG4QYhMwSciAtwZm+P/44AB2btwOngHvW7wMn1h5H/MBDs0lh1UKownEbHTv/avdyxQnAWcOygy9lVEDPqJYAZAZBMw0nhM3Sa/7wuNzqZks1/hcoEgOOYeSaQSofv6NxEyonPioyS2Y7h2KjXQDfY8yqQgK7kCsg4jk/U7LJM2MLxf+ZMCXVoYLzHwAZg3AWXT5Yh9OSA04TE/1YNzQKscxaqJfDcDMDVt44oDagAYwcBpUAg6gB8IeFxopui0pPOnbisrcy8ZA5o6p3EypKvZkd6dN8SGZ1Sppwx1EdfNFNaQZ4SFRlUuuiFXYSmKEtqtCZcZUyI2kEtyEXAmL73/W06egmRxjWqR/GujUEbKFI1BWD+lrKqk2EQgToiA8AooVK4oY1Z50eOx6i9wllg1+4eAB/NT9z8Nv7L4X2NVj9gtYXlguMrniEdg0bHJi5605DakZAIEYUHY2dGKVEZgEvBLY32LP/v2D8Eu/79xLoXi65h+m2iVPWCrL7ybirgumRSeBEYjdKMc0ozL9QbF9rxyf9FqEQJ0TaKO5JWJFFHlrrIzArnIbbaEM1MAgyJyb1Lz0qEn+o8oSOAahKStLIcydaiWqLcepAQQiNR9NCe/KBGEqaZvUaDwanh8wUwLOGoDTVgAV2kUlSKTsmdDM3ZRPSBmbQrUpvpo6Fe++tgZUN0o6S5jfKQ1GM8+LpINYbedJIhAeyYYLkWk0KMuQMO7Yyab04QDhUrH/hW2qQlr0RA/R1MaGg5DMAjA2DGn3T4lziI2jlIolYYarsUJBsA3vZiE4quOX9s61i5O5AYpmJhSyWPwB68JPRWeh+r7cDCAJRYBYDYjjlIt/pwl7UsGZlQgUEoS5EXABkvavxa9svQqvHW2yM98Yzi2f47VAZNwj5F28eryiaMjHE5CA9NwEQpZJjyRXB6mxcX1j4j0E9vbDv3hp4SJsMBHwxLm24TVKsx7tN4FWNhsr5EmipHWobHIRi3Cd1AGrr+M69VIoX6jCzIvML55rI58NYU7ywc07tvkX2EgYHYwJwSn3GcDGNdCvmSRVKD8LMvcE6wdCtYcq1mIBQabFmn2IIJoz0NIkgFNUV7MGYPYmJ+EWUY5s4Us/R8ofQNU6sutrG8ZpSIVNhL82sKVTfWrt46cBNC/tBMk45gtSGsVEOGw8bklObCgRpKYaTDa7guGpnkIUomLIhJXJXysusWFPom+wKMxQtBpARwCDyDKwaX5iqsL6zqlvhMIHgWSqnNlgigJCyioZVACTvXkToUJzXG46IkkwTszJdtnlxqFt+SylV7mpQBcmYl+MfVEce7tc/vg7B7d4QmXSIKsD5pkpT650Wz0vozOhjlSeE5qQqPz4nOA3UCZCUg7Icj1BLjam7ugofLI+twTrrGCYBDuk6lQXk6R+vUsCaA2Lp/Ag6fhnJWiS+1GrgloXjQM0CYLV6UyFPNuhRROwAdFjnfpJhfjoCJvriOr+gQ0ys0H2BvyvpqiUqJHACBUHQtZoJJNloDhSg+2PIPvCcFT67A1mMkCYEmeJWhOHSttCxdjDiOJJSIMISw657HJl7nc5QdFw+ul0K2Bs+xRghX5iwwmIVIXFAT+iZCBSbHlJbRlJygSN2U0iMahjack62MrsjjdEEUEM6maAhmCEYsIWj9JPo1Fzj/F7SQkUvi6eYDLLASmIRB3wA8LmOS8SSBvJSIw/TfTBNEpGKKPWa+u1SZyevdc9T7F4fJKte3UzhwWdyvGzAg2IjzOdjk4Y0SRjF8rB8aTS8GRyMors+WTYUpIUKbgBPnIHcNj1ev0QmKMQD6G6MIEtRMkCBxvpmCiaRjTrIyyeCiENsDcW8v8x4indSwIxr1cGXOgGR9yILAnNeoqUhrgCyLtyymLzfmUjKhgiiqdhxPOEZkVAijNAkn9EwpcACpGvdDS91q02tDSMFRShSPHEJqlGwkaUOTU68SGjU6QaFTA3IxruD4QSQ3Bv1LWcplXTFWTGZq3eSvJoHcQxe5shAKf67JNxvKo3YU0yTmMKR1ctj5XkDYx5SJ6M8QxqxSgTIjIpQsmrgKgddwbSXJtqSkFeC5DF05Qrn00A1ANw/P80uqXuwNWEygyX0/SQn3rT0YIAUNiwal5DTY/Aaj1gHdI074LKvRvMvtaiJ2Q5DKiaPTIhR+rm6x1oTpgC9/hJCOlJULVLrRZhtbYp4Ciq80qROtMNEeU+GgYJqBX5Kls0U37e/jGtc1jNaH7O2wn2HAB18x1gf1NdANO3U+RvO7myb3x8BDD6GGCKyYDjUa+ddxSIgh1CFfY7FOrUSpesU/VQY1fpVCYBAQkzK7UxpE7mJqqYbEXMI1RyU0kwdkCGpyicJoWJkG7kqXEITJYAtJP6qkot11VoFROkdcplh6ctBahxLZNWVKlDVNkWinsS1aZDSHrkISEBnfH/Zg3AmV0AUOhTpQGLxfYzHJnWBllnXKYewuTiRk3F3+DunnD4pCXpLEcVctFMDmzt7REqW1EJ0cqbXdWVNEhFdlzPxbErxVhPOUIeZzyTVaa6kKVRg/1EjekuJ7ahLTq6MMohiCrvcKo5BNAmVUoeB4opUl5kKI8vSf4FlUHMP+bdPXCbT3oZWNcZeFnQGFG/rtp/hWpfC4EykTAJgjqRQWmrLc2TSDQxXAW/Y/WpEJfrv3DkGxfEugA1JeeCER9lj+ikhUOU2pGIHyaR8BffvWHP3PJCaEA23T5ssyvgfJjWLeWVmoo8NE2etrHAYJEM2PCw0Z7CVeYeqeBO7cmNOMzoIeEGGTsZYyxlhKtJgZBeE0EebK44BeFXTcmt0J5W8o8kLA5N1ih+N1nd/7SLCNsJAgK0UR4lEm7NyZ5YzTbh3JlVu1kDcDoCUNpZp6SA+sooFzTW++gB0LFO4juNzUeNL1f03NzlVgY+ABXrv1nRKmU8VdOj1e+o/bb5ERR77M4yqxq63fpmVSKDCcze0oapNETXWNn0mvUKyfwE1PwraigtEJtKEfkzjloiKVQTGzU6hvCa+cfSxen5CYfP7OyG8JmOp9pRh2YabYcVo5EqIIjcA3FWS+8XNFKwHk1yuckgxfkqCIsn+nkm/sOjffj+i++Dj196HuYXF+BgexeOvXudvce7oclSG/R22bq3VxEkJMA7F474II5CCBHG1L/40Xvlc0jPeIUzC7hQv3Z0H3bcEScajoz5b7uwZONJNHTBeCj935jvxnkqIJtBT7Y3RkPTxMF6Zx9PsRTv/3iXG+A+mtiSZkkhfg3uO1luITUtLhEBYJr+H4bUUlATUsztAAmanIiyNaAqKXFYwYTD/gTpWBMaxTJCtQuavcGMAzDQCaFggisugArlEVNYVVOxcS5rq10yhiT1tI5tVo7cqxHJSIwyU4ncDoxrAISz7BNKYZMRoS5kv09T+w/khCMVcpWPNZ2bmH1B2aMOSuosX8GM/XXThbXnqfQQkGztJFFURZKEBBQrpLG14lFZACrmmDTkiRJSF+ePr7djfowc/AJP9oB454/Mpu+6PsQmFD8R9lJtesV5qYo6oWro0uo6F1vsp2lMKXoZpBa7dRLNB/aF3z/uJ5wcuMaeAH/luT8Kn7j2fobfOzja2YOHDx+GX+yc3EnrqRuxnie72CimXIEunnO+6Hv52wji99J7zET2qIG3y128sAEjj0Dw3/3Mkzd7NEFoGpVaJ+vvqV5jG4DM0xB90uACP9eA6DiXFRmWu0PTu/ryl4UtcGp+JXs9oR2Ufez789d7ERRUJPn+U1VRiRpEODSeAEhFsjtVnzzcdNIUj7Ep4MaZ6nDgyJjruKxMcXpHIr1EbB4BzdqAWQMAp4QB8hXYo8fFvRxTZ4mUqchFx07t9L4B8TyZnyE4g4NPg6adyYaoi6OUO1UKu1MuSGpkolRfd0l3Xzy/0XY2iM3oZLTNCGHDVIRq3T+1HBOhSIJiJLNaxxKqXb0KgrFmRkaeiEOvn2KJk76zKDsBavs7oYiPTr/O0+ePDoG29oSpCWXuO+ZJEHPYi0xB61ArTjqZukbakLIzUamp+JbmoE7LS1O5L/4Hk+OQzvcnr70PfuzZl+H6wmooTMeswX/nrbfhiJsYTwJMKzFKEsMSdyOcpBO0H38/QSn0Adbv+gAer4F3oxA/HL5PsUnwf+eEPfq5WVq8cokP4xy8uXUbPrP9Fpzr5nliJmNrNRxSWyfoFQRwjuWOi+O58OAnJ1HS5hshJyZxp5VxRELnXvl0Y+HQSPgoM1Wl/1WXVyMH7EXQNVCyoIao7LcEshURnRy85YQDFyFMY+chtOP9koS2utfhKdWeoJFZgrqBbscIaEQBdVsV7keEddxhbHSQaNCXYNYAzN6q9pPMPjtHveaLDVUQEGSr1jJtVXsqE3QxCP1Pze61sHaV/CMKlGss6tsjD6H2urdYhLwi5d4ZSa5A7bSRopRJwHBG9pbMTgSxh4QVcjJowYZHOYkIVnn3zZA1YpbHZcJV3o1C7f7qqCaHEeQpi0gXfpKhLDoJKHOgrOe/6hmSYdHuPky298ONfhL3/f6xeDIbdCj4KOWe6xArKmRlRCW0kgr+7/pjMBKeAxIJQONXEWJ/+bHsMNz/LWsX4JMf/KPw8uXnuRmYhOn76N4TePXV12D3cJ8R+C573KtQYtuIEai9vi/u49gEdBCLv8MgMxzn7/X/PYKoh2ekZOncGqw99zSMed/P5gTwsxwNzOwJWBYBWTqyW1x/2Cp28dxxpS57WePiqE/ic9zgENkpW1wkSFPMs7DI2JTyA6t8ibTLh26ci9oerzWqUDvD4CQpQ0bN0CWiAYmw2fW3qm8dGjodNMDh3t2a9FED+dNLP9Q5AALmImP9i8rG2UiBZzLAWQPwDa22FLPOCR9uGGCEYSi6VR+O5YYqCx1YKBGHGNPQiPfRNCokGogSpunSF5LTsRazdVUSXkLg9HRPkaE8lnVQTNZEnTJGIbsyxORcp8lUhIJohqCgaM26FxI9sctRjw+x8i/QrGTdmJUmBEuGuyBZ5RhTqRFAWRXEpEgQ1exiKkzgydY2TPYOOdFunJPLXJpcJ5GWSaic1tLj7hBEgUOV+a6LRKFAdEka5+F/F/ftAWFIKANB4WP2/36TEwGvjpfgP/7gd8CfeenDMD+/ENLxiHX3d159F269d5MjfHlVwfv3Xr0PxdCHim0LxJVDcjlMNtejCPmP406/3/P37+NY9P3//CrAf448hc/ztL9x9QosXb7ADcqY/80C/OyNX4ffYlfC9dFysAnW7odUBULhgFO/lBp6NcHyyHsbzPWhRccTCfqI418swBLOLAmb2MDSUMTTYCUlxl4COioxk7scS4yoC3/+dygU9okYrMiXhpeCBDLTFFsg47SJ2YQHkUWcqEGoxoEwNaiDGSu7Q0lBpf48kWuU8HQ7KM0Baj5PnyBMMzOAWQNwhgYgiLYLhqdOICqG7A7qaT9MdE4o5alYwFrEoLKqJmgI8mnA5pNKQ9FMrBsgrzXs/qR1sWRDqxsDpukQlXRH3kxzTG7wn0+8AdThPiKvW5oDlZ2kudiHUpFFsl5ACHIsL+UQHYoISFcLuDR8n+RUKKck0oJCErt9KQ0kqbaW+niN6jgZOeybAp6cJ1s7gCzxQ+yyZp+is12fAkuhSodkAfFad3kLg/F7mBsUipI4qWagCI+GIp8/h8KkzxN5Yer54J9thvvn+Hf9masfgJ/44LfBs+cvwj7/5UOegrdv3YM7X38Ttlit0M2PwuR+nIt/cXEkEQKcJv50HnXifRS1/OO430+rgNQIeB/8Ef/SETdFKxw+tH7tGnTLSzDv/yVbE/7M7V+HX9n8ImyMloIrYHJBzOeboI7X4Jk407OCo792J1yE17j58emH/jU6OToGB7ZwmaIMKEi0XWVjq/Ihhi7RWMB8/HAXzstJyDcYkdz3RNZmslNuLAFswBbau0hsCNVqBNse5NTi56BuMGmADgRY3/BI3E+w4WNEUjWCUvXQCD7HYuCm3RlxKi9j9jZrAKYH2ghjFtX6Y5n2lZbb2do9fdevCOoD/v81vK5FOziVlVNTDEH451O1TzPVNqIe8ibV2ZsW6W7cZJz1ZDP5JLNPvxCgEQ6oLerdP1Vpi43PEVRqW9kQlDS+bBQy5XUiEtC9ZW2KCZAQa5PlWIidWBMwMR26oxM45uJPbhLCZewUlScz/n5oJmMiXJjU4/HptA173xRQIXbJ1UuXSX99oe8iepCicaW5ip+0fQHdPjmAb+WEv7/04rfDt199Hk74h3Y5Bnjv8Rbce+0d2Lr/MDznERf/4+QwSCCc+zAel/7F6jJBETPZME3+XSjyvaFQmPaxZ/uHqb8b9ex/nvpX5pdh4+nrMLexHhn+Y/jDvdvwd2/+a/id/ZtcqBdDcE9qMLMpkpCk631WjQIof0bsEYDz8+cYoelC43PCXI3CYuxfE5Kvr+rdRVOL2NRt2Eu9E2l9/lGMmHvgj9Ah7//3GAHomwEx5UcCSAcgJJ42xZJql1PUtEhqkYSo0knqCOvafqNaF6pGG4eitlF7JYG4PxloP8uc0z05/s5ONWLCF6BL5108VjMOwKwBOIsPgIWmqMq3l6EUTrnDkaiyIpW2SeSDpj2+8a5GGNzdnUbczaYsrYVCi6OABa3APLWQcQ7DqvtHUXAQC9qR52KSZj+FpYaNjQeRIQOmi5zqpogEgYiS7az0D0Wo1Q0DOedINYezuAW2Dj1q2zRhxJRWMpRMYCI0SXsHcMJs+dAUdF1WaCT5UkKVggkuT7veercOY0wFncLkPTFrIY2k9I/fe9gnEiBGNGeUbpy+wHb9CsbD/ZfmFuEvv/hx+OFnPgwLLK874AbkhH32b7/9Hjy6eTc0JN24y9G8TqFG/d93IFGIgkaMBNt/FCf9Hvr3U36S+JUVQMeRw376Pn/5MqxcvMR/d8w3rHnYOd6BX77/e/C/PfoKHICf0hdCsU65BY6KEiNJRakyktarAKQqOCb8zksLK+G18vD/UbAbRhXd5aoY7OSqodEhe5WXtYvW92MOtPLGg7250QHHEe9NjiKepXf+UsbYHt7RMOQF4VGyd+WAQTaquJmsN4wsGutvtIgoDBsPYeZVJ6hfLlFIkGSxItZ2MqaJhAEZSobH7G3WAMBUOQCpTA0ZuUsl9IeayXixQ6UyYRDVPvzUmsxzorrxIKPTWQpDjQC2YAGc0kfQAGdA7M+cCuaQcaZmykigiBM4BaGZfqhpD0CkRwpMZMDKQYAKokDaHRSlJa7wGVdTstljEpzqwqyaDxCSyzJg9iuiwnGIaxHW9k+8wU9gyWP0ISiSNBJNjz9mE2a4T3jSbSkKukjiy8FFsaBn+18xNXUxqhjjJD6iQvobxZS5HZ7u/aP6UYb7f/ylj8Mz5zZC4M8BT7wP7tyDW2+8C4eHBzCeG4f0Pf+9EN6jpn6b7o5Z4pZ0++lv9/N7JPVlcl+/8w98/4l/nARrTDo8f+U6Iw0LgY3veRH/YvMr8OkHn4c3jjdhlQv/Cn+9n/wLouRMAJFr0v0q60qhn0820ATXF9d7NID3MieHJzH0xpVzPJ/fTrF09O6bdDyy9ECgZFolUwL73zRi7oH/hof/d3klk+4n2mCHRA/assQCnUaZPXNMSyxIM2hmDYQBAmCFXhazLnUsB8cWtEh+Waki6RVLq6EQA4BcxJFUWThpNzx7mzUAZ+hgJRTew0jYhMmwtowpZ5srN2DX2I9Rw5u/YTY8XR54lka8IbGRlsS19n4AnZDe6kRK9Ugy+a2VigtW+B1tjKm99ahrMGp7ATScSapRSVLmI8O+703lZqWOoiqLnGKzRg3pXN6bRtq+82S/g8No9lOMgVDaPqcbcmwgJlzsTvCk152TkeahU69ybjojoTJL/uLj6MTw10v6IBR+P8Fvn+zBR9euwiff/+3w8sWnWdZHPHFOYPfBY7jx2lvwaGcrKAH8rv/YCZOf2GxMGkmanTRGjk59vcyvaPoDu59S0e8bkdCYMNx/bmkFLl69Dgvr68xD4FsUW/6+unsDfv7eZ+G39m8wKjCG87yb9yjEJPNOQBV8Jx2vBUejs9C/sP1VUlGfc8DN2vWljfBDE97/T9jPwr+GtvEpqhQyhZPE/J+ZaspUSTYBmBQvrudhdF5+yB+fsLPhPjcAnmh5EpoP8bdIG3cRtAypBKZGYLS7U0zLKu7NaZa6mCWHtZQYp17pUl1DxQCxSqhSfIas0ukGZILpXoGDIUazBmD21px4M4Qt/KdJELwq+b/JqCdhhUlV+je19Sqn4vpn7wGoYaqPlZ+fZsujyi7BfFlVNxaqPIn0BdiBBoYFa5Asag5GIkeotqTUkiHl4SJFs5YJCmVgmIs/IySIyoeBGmzMROxD0jaZxmdcwZloaJrYR8ein+K3dziprrfHdSqMpwSzoNnEeGDdS+8mJ32Bc+Jn0w91AnqQxDsUa5zUZHSx8Pub6lw0ltk+OYTr84vw4+/7TvhTz34IxlxsDri4HG/vwe3X34W7t++EAjua61cVk8hFcFgPfeUGjyBT66Vxjy/2vhHoJX1x4o/vwbOPC7833Ll4/TqsXLkc2f1zsLW/zXD/5+Gfbn4twP3ro8UAzZ/E45KPK0XiH8R44Sl2Npn8R6h60jyZY58nsMq8gquLa+H3nhwescth3wAk1MVFH3ybaElNx0ud/SjJhtpktz/Avtj7Y+C/8pCbNM8DYDZCZTxFyuYYzV7f2DqLrCoy5mFqo2UvCaR2lHfDzIxEzgQADpuG2ZAANPcpamQQJf+RhiEQ2kzFxN8iOiUqfdYAzN5a56WQ7aGTE3OtAy7wGrO2fWSq03C2hZbbu+gzTv141pMZB2U3QxZetfoHlQu5/T613UMKI5d61nuR5oi9vXJQw2xukyc2whqSlyl4ggSkO/4uy/rStIVWfmFuTEjYIEJWuYfqtVJyMhIAZT/yhhAft7UbdubUjQJXxAE1HZ1LccfMH3CunzAnVFYEyYOhg2Lo4v/mJK4FCEmvW7pyb+2Cqc0IDh1PkvxYfvT6+7n4fytcXtkIE7+H+x++ewtuv/kuf8677rlR9L1yedrPj98emxj3i9JYKDP8414fu2jnm8h+vviPArFxzP9mfeMSXOCpf7S8GEx9/BP/9YdfhU/z1P8e7/xXPNzvswYS7wBzHlawJU5ZHf1qAnueBbbRHkSdI9OR1p77Bu6YC+7lhQ24tLQafv8B8yAmKQ3RacAsIwKxIZWUUFXbkFRD0FXFv9w0PN8hNQD3jrbAKbYBldVi5TBpzlmnPfRzDLM4+dBGoLdCzqZMKmQGAjthYLw3UsNSe8AQAIaYUT3CgHVCgWj+0ZqUAM0igWcNwDdW/wFoQEEiFmEoZCaImbwC1ibYFJk6Jo0GqPztff80II6sokcUThIs4xrNi4lz3MB0pmjigMFHC1UrUbWUvdQz4NkJ4U+oLrURApqxQumkhQQPCZS2uwVbIiJYn/JC+ivuaNb2n4YmoYaLu9xBYliy8zM4YFe/x9t9+kj8hZIw5hqvPCreQr/rdV4JYD3XBUGxI8z7Tsq+9JI/EnfJgIGtv8dmPh9fuwSffN/L8K1XGO7nh7fH0PLu/Udwi+H+nUdP+I7AhYeLfyDVQdrzJzkdxUx5GVNbfPx7T4GuZ/nHwh80/p7VTz3DP+37Q/Hjvfq5pXNw+dozsLi6HgiB/ideZ0e/X7rzOfjtvfd6EiDD/b7wT3L+Q9/0uIgCTFA0AIKCRxXlT2rn9cWCAsHwj/mEG7fnVy7COeYf7HPTdBDIm2nyJ8GBkIiTyztwEuhVcaXtSqRvgv/jSZjzD/w5NPHphvM5COr28XZGXohSqqPwWkAs3hNyHWCS+qT8FitYnoxLYeMuQwO3QrRhVy0yYlejCFUDU2/7lQIAUNic2zslaUMneS/G2Qpg1gCceXfuih88GqU7NWxqRWUi6Q3gCoqAJLzHsSUtoPbUfvpsPyAAiFNKYJFje8eH2pYOrbmOwOBoykNrGavqPSIVEgQZ9AATM1hotuXlj6ZxUntONIU7JceJwuT6JsM1XNtUgrIN6oGa4UkDueky9dA57+fPRfThZrSVjkVTmOI4KbtKFsZCupfyCI5DgaFiIlSlOiZr5U58FxUkjJDY/YdwdX4J/tLz3w5/7rkPwsL8GPbJyxH34O6bN+ABs/sDirAw1xc3bjz8f0+Mlt5hcdZD1EVzFGWEndLyj2Jcb2H4BzkirzbmeeVw6epVWL94BZA/n+Opf/d4F/7R/d+GX3v0Bwz3U9Dge6g/FP8k7YvFP3EPnEq0FD7+pCG3bHVFcgYXsDFGfkCWLRJ8y/mn+Ylx3sA+KwDYsTE1c7JJI0H/I6hjmou/f3Je7K+1TlyrI0wrmh418b9hbmGpVwHwf9063upfS7LJnaTV/2iuMwXro5ImEplQL0Tz86mZ6HTXAM1ssMGblL7VYTtMA6SXAKlOjVKTlBaC/lh2xtNBmoyS1ns4klpQNytwswYATolFxBJFkfbMAfwrZB6SS3BhJCJvDEPF0rpkgbTLnZKkQWco/ErTZjaPaR4havizgmT1V+afUYZnXcyMFYpgNsrbUkozkxcn5cfYkjpi9g9woC1tB40SUTDusxEQFZMgwubikghKEItt7hCUKxwIqhHZXMRoz+u4oNLcqG8jBfqQjGhIQNcJ2ijCsb5R6ZKMEuPuP2UooPBto5JtQCSbNnGf5elx++QofPqD7N3/Hzz/UXh6ZQ0O+Oa5f3QAD969DXfeucHadlYAzM2F3+19/VPcsksNb5f6NxSrV0FeiwNWFxn9I7HjH6WGILr4+bXFmN/PbzC7n+H+8eIyzAeSH8C/fPI1+KV7n2O4fwvWufAvebg/qA0gFH+KV2Eu/JGP4GIzQDJ1UcU9Jytpyg5yVs6K4sAl8tky8xG+af1a+L43ADpiEqf/pqT99QhJaeLq3bZxm6RkbV2KfaUI6HrC5CLzM/xxO2SE5t7hVjia6TnXvLsCkxFSa5tp6Pyk/AqGA4AaEX5nvSkZIrC9r5HW8igUtTZOTIZlnbhuZZ5I49+CikSJv6qbLQFmDQBMDQMKaUCUPN1JR7cq9hqWjpIMw3ba0h4HHPvILurPENrTTBSMUz+lnTG11t+q08/2vtTg3cspvGGsZRnCSBprJCrpKKoxIomo1AxhHeWCtZALdc4BYU0XkNa7KaTH30QIZCBPmrKxSl1GQZLq5IQn96ipLfS/m7XiONeZm6XL9q6UGdwJEeoneKfkiXFB4PqbPTrU906Z/gdmmsWePX7AJXGHp/4Pr16ETz7/MXj50nW26wWGsiew9eAhvPfGW7DH/AQ/YeLcuLjnxb+fmh6XyZnFZz41u13e8xeXyOTpP077/8D+H/U/w6qGc4urcOnadVhcW+W1gOcYzMEru3fgF+98Fn579x323J9nkh9P/S4VujjtRyjbF9s8/SMJ50Hh+9+V06/YR2uuDhrTH8wxxP1HT8C8srAGz527EJAYT4w8OT72ucAhEXBCWgmRPfhJmElgI6AuaWVQxyD7phVjsxReQ+aMjBd8AzCCrZNdeMQrAB+y5MRQorhIKX8iNpROXj0EAmkiHcsrEzGpVdXxdCjyFH5fNvQRawVC41JIypEBwHobDLmaB2EF5dwPyQuSqgccMEqdvc0agHYrEENkMBOpyg1Qi2GpwHDVAEBnd6Gks7P7ql03Dvz7luqGGmwoavN0q6BBwikRoNRMvstSPKe18dC8kWGDadz2SSV5Q0jsf5FmoFsYKuQ8od1X6xllYyNM9fNzlkIy0iFC+S+kydmV/hAL/EtiCnRKylSOi0sorlj3d6jZ4yWuuS+SycN/hP10tMOSsUs8Pf4nz38cvv/pD3DNmmMGuYP9g3249eY7rOu/61V1PPWP+8S82MQSlf1ysfJFkdsenfxycBDGop/S/Iq+f5S9+71Vr+M0PWb3P3UNVi9cDMVtxGY+28d78L/c/W34Pzy7nxuQNS78vgE5dCSke6Akd04U/wkZxz9o+W2A2hmDwcVKtC7kRsYfx0N23fsmlkZuLK/w53zsNreFHBNF4yjWIwl5qGopGqMmFLHLGI2RShxzWJ94wyNeAXib6NsnW7A52Qu2wI6c8CDRXT2hTgElaLmZnXbt0gCifwY+gEntRrI+AtR+GKTNumTOhxx0UIUqY81BEDkJ1PAyQYXyzt5mDcDQCgCFqhfJgOiy9KOi0jgbyYkGT6cpMNoZ07gJGtIzySIj0o+2Fc+prDupZrM1bgbUyAAZDlPUBiAZhcBUzPoJoOsw7rANMess/ZJxA6zQCaEOSFBtRyKcyXg2YMUp0KoHkpF86vfEmy0WhINA4vyQNdu52UBSbJPoCRRWLJN4HCZ+IqeQ1sMkOKyNj6INdbpJeic/T+Zb4B/5wasvwo++8GG4urrB3v0M9x8cwYMbt+HGO+8Fpr8vLmGyZkmbi9aySCIghrTZo7qBRiQkvY59NC9kKd8oJvv5aRWjmc95LvoXeOrvltjMh3xqH7P7ecf/qQe/D28fPYHVbpHfRzG+F7SeH4u8L60CXORUuNhgTZTFrbwmEgciKSSwZEgYeV5nkICOu46PXngOkLkStL/PaMl2jywkEzDUTStVhDjMagIVvQygiv8IZSZCsfMdMxdjNN+bAL1z+DDwNdb4KE9E8W/lauTgMcmXQeGFINNKm87bOExINscXz2RRkh6YKxr+gVAuwgar0HqrYFELlfjLLnXaYvffKzLG8f6Ts8gQZwjArAGY3gEkG4tafx7LvKM2LE32gkIBoQ+Y7jXMZuCM4j6dCEi10sUoAajh3Z+mP8DBbLS2T3f1xEHZ8NVzhP2808l7QKUwkxjtlbpZ+4eXiRoNHxAhRYNTBns7IZPCQVsSErLE2uCHhmekZP9LsvgY+ZfTYgSXlQwe1sbI1u8ft3faO/JEPF4GX+jGkaCG/RQq0g/9KXvIv2mHDWpeXr8Ef/G5D8OHL1+HQzbt2fOe/vcewY1X34Inm1vMKuPCzPwE51xGD8h1ytgnVSsS+nhEyMZCXUz06+I2dRQ9/UdYwntCIeOpf43lc1c4tGdx3Zcufg5c/F/bvgOfuv278Ft7NwMycX7MyX38PE/CFB/ha8+lECl+4XMUKACW45cnf5HSSFVJi4sWakTMKhkZhInb/95VTgD8yOVngub/eP8ADtnF0SfzFeY9VcISQ50z2RiY13IowqtyJDJiaUT4/rLg4f9IAHx7/34F4jlb2AXcT9kSWUsGAUvCZuXWRTohoXnXseY+2M4tUet7kZEhm8qOiqMonbYtjbI/tSKQTUAzAzjyLbqCwAE1HKtmb7MGoN4AiE7ZSNPSpARiYlKrWakhc8lBkBp2rrWb4Fmwf7Succo0GJv7OcIB4W6VEYBDNvlSWBbLN1Y6iPI79VXciXU9pV24KJEoUvUISrBO61mhtvoYhEqSBBhNc0PmPa16wh3JsP6R0ASpdNHnITYIiojRZcexAt+L2ynJ1lLeFEvxcnGC883AEe/LD485fIfJeR/mvfnq7t0ARS94vkCQe3UhfW+L/eGvzy3Av/fMR+Hfvv4izPOUveeLFpsPeT3/45u3w+8bLYyDkY9/J0ohOdhGiYRbnpyKR6mIYiz6aVrGqPH3x+eYo3oZYbjm2f0XvHc/77K9mQ8b2fzKnS/CP334dTjg5xj2/N50yJMOo3vhBDUC4CLpL5vuxNeiFP4W+59y4ZHET5TR2eJl60SDg5G0eHxyDB84fw2e3rjM+3/2R2BppN//48IopzXKjl+rSeQ0Xs4NEP4CSSmBghWQ/ztwPvgYBgWAZ1+ewNsH98M6Rak7kBSBLxV8mcFAzoRmmWuYqNUoNdw3jcX2tIkfDamPqsSFYiyEcp1iSX9Nx0HKtuNlrWMN1eplT/hbiICzKIBZAzC17rtediuW/WZVhipajKTdrKtVfQUKJxiy3aFvoCdBHVauI2jPZBTU8MgUxkaowgxQqQbQDPpkDbiNtAiMzMglV754g1IF2UiVsglQuskhqv0hUrFmrpqblM6W7up5Mqe8bmgeF9LkTFImQVAzlsxz1aFAPd8ByaAKINzqyAZHUfFPiP9qd/8QFpaW4AL7wf/46tPwj5/cgB06ifa7nI7HyMAPXXoO/sLVD8KV5VXW9Hewz//m8Z07cO/dG3Dso4YX5vqfzyQ/6RpYSJol8Alz4mDWxIv44ABZ50TBYuEbdOv87y6dvwSXLl/hzICFkNjn8fl//ujr8Mv3vgDvHe3wnn+RvfshePcnnsFEsPmTrC/FJ4diT1j8/ZGKNwFqGScoTiiVgkrFBBirfbBu8gMBkFcjH7vyEhfhRdjncKSdO4+jEiLGOqMrZDoqK6baxg5yiFae+QUCHaSTKPwT0pqAf2aBrZB9U7XJBMBbR4/5WI7FeklLVwkqha3VqOh8DmhYmbbuIzBVlNTuvO3fGJQHYlvnhDjwm0k7KaLNA0k2wZ1m/gg7cIIqWGD2NmsAag4AibxbRwnGEsKfxBEgYcAZh0inpMeCjEL6EkVV/qeQ/6TDXKspRhjG5tGKDVFE8IibFGnZYJbdCON9okZ0MdahOCpIxV6gScubo/1I+3UTKBpf8lMjgVag8ixFJaIAw8iHbASUXgt9p5TSKDJ2xiXutRC+sGWJLG9klFYBTpwbDRamS3tJVLlxWbfs/y5Xg12W6i2zRM+rCl5eWoenWcf/b/Y2eepnhzr+/OPr1+EDbOrjeFLc50nxyd1NuP0u7/l3d0NoD/AawMPrk9gsTZTcsAbKs68A9iY+aGD9Llv7Qp76g3SS7Y7XGaW4zrK+APe7Xgb4h3v34Re48H9+5xYsM9y/Me6nfmkJMRFFLD2upPV3Yt8+Efp3Z0ib/YRXpH3S80XnUbjCtM8nFAo0vD/flpmw+G1XXwpIy/HuARw8ZA0+oxoutF0kyJEiC0Ay6Q3Kk82aohQWY/OU1ii9d1QxUxpzwzfyBEA+8jcON+Hh0XZYl5yEx68vQrIBVaitrHMsMepzHVIT3QzCaKz4phBytTU2FekuNWt++35FZNYBlvKP2iiMrMuZRUM79e3AWcFgaT2TAc4agNN27ChkKwYOF6x5p8ppxJxdFn0reVB9yZ5S/KmRxIED5PgBjsEQ9Fe0673nud63U4lvHezgS8UsQT+FBilp14lgJnXqxcyHqsjfgWSlOkoZdfa6i/tzMDbGeRsT3dtAkPGqSa16XRrRgmbHq4nhViFAhdvgtE49EbVSgwnCh2CSu1GEB0824eqYmfPLI7jCBfSHea/uTXO6sKvmJoHZ6gc89d9j3/7Nx48ChDViqNoH+vg44VTgCqkOo18+mZs3ldS++DV/PMdRrz7KOv/eyCfk0vOef4lle9euXmEzn4vBu95H+m56dv+Dr8CvPX6NNwIM97Ofvi/0R7HtyBB+mvpj4zyJ598kFfn0fUwWu6TY9lWWPSaUR/pSFN+JTqyz0jnZaQt6OOCVyocuPAUvnb8ago/27z6Ck4MDwEWewF2/vlJ2zmhigBGM479IpsainEgNRwj8SV4J/v+505lbXuLXcD68Em/u3uPHccK93LySHoIg/6mvSXfAuFIibNh+oEYFCNuWvySyCaYhikS1HrnO8tOkJDL3FJLTRZX8acNK2hsDNI4uSvAENBv/Zw3AWVbt1CzRCqoWnXO2/yXZ96Ny5iK0goAm+0azzsRkjm1qnn5sxuVPhsy4qn6i4AhQRY5CywtAGSBGxg+A9M+j1hESUGO8NoxfKVvC1itijhxptR4Kg3dJ2KSiX+tnAkSRUy8gVdRpZvImCQNR6DqNDc0ehJp5kcp/QGZFqPAaKuQJ3kvdZd3++uoKrJw7B3NzEy7CkzDNnByfwM5tlog92eLJehLS+iBY/jqw2VEai4hnBiX3uyTvowzr52heTC5/ffHPZj78tYvrF+ESu/iNFhdg0cP9/Gf/781X4VP3vsRmPrsM9/MagDuHI4FxpPVHIfZhJvhlnX/S/INO3CMhsZSiMKcEoAaNAqxY/rlMkCG/8ueHjK5811PfxE6JC3BwzOz/9+4zdzE2TZ1Ya6HeexFSNY0r9IEK+78oD4S8MroBevRogV/nkALIv/fruzd7pEU+axQiEzXZa0RNNnlOt9vCSiKiQdRG9bGRQ4bm+kUteimT/GCsOA7zkgZ6f6Xpx6EGC0UGAOpodn/ddzjTAc4agDM0AHwX8tMTkR7Ek892uNidmAhxoL6JApnIKwQDATw0XVsri0VV/DVgLlb7pC7MqsMnaiakKfvfKi63ne+tZkobVSalc9XFXexJrXZffcmR3h1mh0ahCqDU+GjehRP3F3LFfQ9U5qBpSbBOISQp7SSs88WzHotEaiQVV0JLwpIJ8lT7HFCyYeWPj1mGts1e9HOjLhQKf/4ds4++J/Whl9zhKBL7ZPgU1XnQWXrSxcePhd2ftPwxuncMJbhnlIDziWf3L8O1S1dhaWU1ePf7776y8wB+4f6X4Ld2b8Oij+oNiX0U2P15b593/Kj0+y6uAlJewkQUKxctfTMHALTbHZnc5uL+j1XIDgqf+07EUaSK5cN/1uYW4Tuvvp//Jlv/Pt6Fgwc+G6HPRXBAKhvBkQzVQXWeVERVVI8g+w+kvb9UA8z748qyyD1GUl7Zux0skpMHgVODCIlQpCLhdGLh58gN0I1xmNGHw6MRGkJfK7qbKvUgKQ4R4SlkA0Gn6UwfQYqUKJhBVMK/EkFaxYRnO/KZDHDWAJxCAnATxxklfBtiCBCJGrCWvLfqhPioNY3yOioueBUiL8RsiG2zDrKe+mj2ZxLCq02H2sl/+A1KDqXaHLI8rE5D0HIfEtKyHHiS5XJyNjNyPLTPOzLCKuARRc0V8GHiK8jp3VF+PbL3AUgbURgIaWrcIKluUchiAmTWBcYLQkHy8QYnPd677K1fHAq9zt/voH3RH5FwQvT6+bRKSJOeWqYW73l5KnTBOKjw0JMRTbbxpX4vPYc9GuAb4kWeSq8w3L+xcT6Y+fCmGp7wlPyPHn0B/snjN4IccYMT+3zhPwanXrp+0ifl2jcBbfBDYodM8usguRJY2duiWMd0pvjLlUb2MIjkuxFJ8x9k58QD+GPXv4Xd/y4GJGD3xgM4ZpTFjaMFLwnZoSNB/muEb0Gr4JPe/Qt0oosnxoiP8fzKSkB43j18BA84BXCOj/VxNgCiki2hDIlBmBOJXEA0Tt+Igp+UJHYNJKtJ/BNuoVh4SQ6GA/5A2avhN0TCrwcTyDbf1WMVqAgqFChddEnuHBhe8KEPfWjGBZg1ANNsZiTHttaNIwhDFzFi5skPtRmJJYrJtCpsCvVtSh22s4LSiiBDXfUVRJI4UwHqYPyzsWHyIfSHOIWkaCJEc3GungJVm0FqfF7xDqxpYrrcUbKMmvmEgqdQW5yjREuEZTC0sxmL9zhoeLKg/wjtZFWREIcaD0hoBpqzLPvNC6lYzlsXJkIlGEZCwiigcAiBPP2evxc0jjFl08XCH+V9Ib2v6wt/MPPhn7/I3v2XrzDcPz8PC947gL/+L7begF/iuN53PdzfzQfW/0m07i1adUE8jMoOp3b/hekPAikgqVZQEDsNJtOitG8mXXzT7j0RGX0dQJBJlX1x/v7nPhq+6g54vXLzITgmYJ6Qzh+QiZpg1mC6XRayVSrmSV3DhdCTPj2nYo6n/xG7OPqj/tWt92CfOQnnRst90Vc+G0aCjNLACavQMlLLKGHRDdrdlEy89VSHMrT3GJOiCXauoaZomZpCQZ3vZ7E6Eu6KiV+BAlXsSX9YZNOICkn42te+NkMCZg3AMAlQpoehyW03ajBzY6Icg9sXJ3Gpujb8RiTY7Tglk9uw2G2Vr/oIubevNncmz5awqVCgnE/fiu1taXa1ftwBqAk0e4+D8FNI+niqGRKWEJRgQbnnE1EqfSGVkwAWFYeTdsBgpZSo7UgH8hcKZYNqUyWxJgKxApCQLRreB1oPBRKcDZPzntGCDFZpoySy4S5dGXqSwqLX73fayCf59qdpNKQo+hGd2f3L63D9MsP9zEEITYIbwau7D+AX738ZPrt/l10KxyxTXAhRwydBI188DSYyT0BM+S7KGFNwVl9YXVHZJkfAePCd9dsYaPNA7NMrzXcqvkSR+Fekef4573No0gfXrsG3XX6RnweT/25vwv7WDkwWMaxZsicBOJHqWJp+m5GBqNdauh3pKYlIIlGR+qtlgSORceRNkybw5a13AtLiZGMnUwdFky1RM4J63dQ2ILVthGwsh4l/OBCaSdZYSJkPaU5NsS9upKNhw9fHEAJKz0/BEwPl/QDrlYZFR2cIwKwBONV+twh+hCscCvc84cteWPioMgBKChw2I4QxsZvxVIPdtj/r1KwAamgBsCEPhCkkQLIkgPrnKnkdiXCatjkQifhkaXBi1x7WhlgmltpHRCgmCSzWoCQ1+dmPwDoKSptjrDwa0HIBpiijqOUNgJKDUKdCUnb5pexal+axFCvcCcvpxNwHLBOmREewAYOXyN5Y+NGz/FMDAHnPz3sGWGQd/1NXrsHGhQvhu/P8/oQh8l+5/3X4P5+8yWFDLpD8fCE/JsqEvom07hUMf8UBAL0CqT6iPicIQTdTUGlRKyVHJ6b98nkJ/CmM/H4y90z7H3j+ZVhixcL+ySE8eus2HHdlTTERKwmHICSKwkwKyXhspL1+V5wGhZRS6do9/M8IyvLqeV67dHDv4DG8uncHFkZx/4+gTJBAHUO5EhDQP5E61tA0BcJ2S0VT1MkyaZGm/BsU8qRWgmFL2kw1FosNaSDFoaFImLuWe5lQIZONJJy9zRqANgmg6zqqyC1U0utAGPwYLw3z3y46wKIdkosTXm3GbWRvdaWp1AmVNfCAdz5J3kBhgJemoDjwdcL8RxVwwsbNWc8EmJnHKENTlasgIgpueJnylR6fSHkpyLS/LC2UMaykmBiCoS1fQxTHQpq02CYNmwuJrDhoGKQgyCAfMZGlJD3ARiSqJjalrzolc5Tkq2JolApIR0L1ERnPufg7jDrzKOuLxdEX/nGK7g0yv97MZ8wv0/nzF+DK9assRWMWv08i5Pd/9eQt+MV7f8De/TuwwXD/OTamOU6yvvi4T6RG3+cZYPHrT6Q51QAkU6TK2Y8Up5LEKgGFpwWIFMJ8LFTRF0FFGeEohMdU/H3c7rOc+ve9z3yYCz1P/w+fwJMHjxj+76f/CVF5nFSKf3kutZcngvb477J7otj7i9Ab/4vm2HhotNjD/1/eeZf3/9uwOrccTJyE/1gmUBajrLSLLxyU5H/v7ALA3KNQXr+2yScYzAaBQcvgBgEApziUYT35QyXrA+X0R/E8TzfpDvUqM62AKEFlBKctGGcNwOxNnpROF2vrYtH0CaynxuLy1obg0FTzbHM5JMIfMt2C0wN67FBqCTbS+10p2qwPPpb/JjDFv0E2JOMwRsJ0JkXMyljVcocioRKod43S+Kea/EkGNQrYFMuURiKmtKL6SeOhDPNicztTUglJNSBkyJhE9Q0UTXARSXNkEsHOcW8/ESS2mreIYt9d7qcdYYznlXB/z/D3DYDf9Yffx/vn9cVzcO3KVZhfPxcahnluCl7Z34RP3/0D+MzOnQD3e3a/N/M5yZp+LJG9aTo2Pv1Z04/ic9IqiBT962wPjMZJ0RhFZVc/BJXqp4J9JPkPRPJeRD+2OCDph7/l34KNxTU45Ol/883bQVbpv+uikuEkBRBRmbjLeU8apiKsNnRIhcNRGpBeZRH2//z3FtfWQ+KfX718lj0UwprBgZZDGsZ/nvaVvwRqXkKni7uK2aah8B0cvLtUhoICoQEaNicb9D1FG47S/tuYXNpk2qCw/s6poIhNH4B4DdOMAzBrAGAwBjhms1ektQhp5gooYL/2JE95rjTCW0P2wkb9PGuXSlWDbUk4alFB0PTLrgyFBxpliol15QpsORSS2noWiR+1byLyCTg4bbaYcoTEHj/7ASiXkyIPTN9PNwrnRAiObAJQkTSzlTCVCOMOZOiQaIzQTob1ZpaE3TGqs7C3hU1xyeHci0XFSb17Tn8TRLMw4Xd5v++LS4L5R+ljTEnzxT/4zvNEf+3KZZ78L4bAm3n+qe3JIfyDO6/Arz54A/a4tK/yz/jHeRRLtENUPvxhr28m/TytEmTWP0Gx+aVqZ40C/i+W0dRwlEtTs1SYKMlfii0mVGuP/DHKHY8Y+n9u7SL82Rc+ztP+Me/9t2Hz9v0QnBQaHeFIOKHSwJRGj8TKHNV1jBUWIEiI/vG5rkeyPMrCUs4lJlrO8Rrg4dEmfIkJgP51OUlzvV2LZFdH8ZgIs9kVoNNW5VVQETXWhTioBKIpF6CyxB7sJ4SP/0C0sEQpdSOA1jKk51kJlAxQSqGTVwCVmOQcOz5zApw1ANPrfwBOC0RWLh2UzFoi5fCrvMFtdaOy67ersbOUNmvdj0PdtCNRjMR+TuyWUeyjmz4dFYInldVWGmjqvkAxCJ1ubhJeh6j0vIq0Rm1pXbp4i8Mb1ogj1sOEyrg3kq1WDHq5N5B+XEMmqNiWO1miFFkCZ05ys05s5R/JPb/LRNQo2Ure/ShKDOkJdxR33COSO//i3d9x4R/x+6V1hvuZ5DfHxjfz1Eer/j+bN+DT974ObxzucCreHMfQzvVRvcKsSMP4RcsvHf7y9N9CAcIwVxoFhMbe33pTVMmMqJptWWCTzK7wG6KjYSr+/N9eXrdzuA8/+pFPwMYyT/+TA3j42g1uCo6BvPVvjGTu/weZrOjUBG6DdfQaqfAMSK8FnHjELDdeZPRlfnklPNIv7rwD9xn+X2Hnx0kMH6qlkWTSEDWnxEEVGSJcp9o8obO22pqITFORRmoi/wgt5W0HtW2FuiEhNom5KhRIFX4U+q0km505Ac0agNNOef/mIGp9Re5m7mTT3d9BszWu/P+nXE/YwNSmXoZWgCajN6VWVyS9IeZ9OhipVMO4r+7PKWnLi+EO4jBZL11vJEiBLmZ2J2/3diYHqimFGs6H9hDbSGRr6tMlUx8SRMCG/zkpBQRWaY2Z+0CtVwOtcXCcOlzJL8hJiKR8E1KwEinVeAPbiKzyLHeipCuXPv29Q5+S8wVEYNQXwK4vjMDe/asLy0zyuwIra2tBHjjmyfPtgyfwqft/CP8vR/Z6Sd95JvmlKTiE4SjPfiPzwzLhl/04qWS/1CxQDkOKwhis3QppWHFmHCDL3j+hHF3c7YdjgKDMjXo3QwhN0BEn/H0Lp/790Pu/DU66Ezh8tAub797j7IVx2LtPIvkvrDdIZBRAnQAoIy9yUxYn1BFG3kVq0FwXG5LoW8AeCytrF9hvaD4cqc88fjXbjDtB8ptksh811mokdP9GKTCwdKdBY/4hUrFh+k9DKtH6emD9z6qmHTWbVV7yIgVwyBadUP8dbNkXzhCAWQNw2huGDkBL+QY1NWgMYlBbyeoEmnZqeB0kAjBFhT4lBAgrUxLCac2H2dlR7WVuO3UyXXYFJaAt2qRH5bQy7YwPeCQu1SMDtk1ByBDqyBVBcOP25WAgqtVqjWjoOFNNtJScDWlLg6Cc62QmhNpfqpsgFi6BIPGh1Dpn98ESzRsKXi4wybkPc1xvcPGLxdDrzBfYr//apctwybP7ed88zy/ELsPgv/zgdfjVRwz3c+FbHc+FwnyUong7HcTjIoHTIQxq9p3Iyig/S2pFRdZ2W3AyUJ0+ck2GBeJPu/+kp0fImv9RTDDMscW5+BfFw4Qn75/46PfA0uISRy0fwd1X3mEBBE//cyPB+u+h/9AIyMbF+nSIy0DG+3YoEAjqNEHRRU8Gfh2WeP3iX6vbbP7zBZb/LXL4j3cfTA2IMysTpZYg6bdAWjFvTMzI7uNxyJqP2m6kRCYRbHCwH+4pcNj9T7IU0RAApbEZkhY05d4BhfMmFh8MbLJzZm+zBqCxAZiQNRvB4NFNNFTQjbOchdkGbGGUhYwtDK3fj2bz3worEiTFXHcHbYZRFzaLBoAwk7GEG0FU00W1THadRBycaJKEMReAjVQ9i+8Iaoc9LBCfsQeIBire0GYS9t0qMjg1Na7cQNXtIXM95KlA4phqp7WMfAjUSIJHEucmNZCIqYx0aj0K46Qus/oTka836QlEP+xZ/Zncl9cBXXBCDFG9K+tw7fIlGC8thsKPXNn/1ZOb8KlHr8GbPqqXi84yE/2OYpfmsoGPtu0tFr2UHf4grwJ04iCpVYCV+MnprRFJ64pTJhqHt0J0lOY+CRFIioDe98AjHyMqUkC/Z99n4t93PfMB+BMvfpglgLz7v/sYtt69C92id92bqETCvvFxZRonvYcv6FnJnZfIRAr6UaqA5MfA0//y+jrMnWP4n5UVn3vyemD/r4/PBZWFQ42kkEFVshwxKSqSQ6HU8RuX0Gr9BXSqPI5O8+wfgv3pbNK7hIZVBgOY0h6x+IlQZQIINoYkWwUL8zOCmQxw1gCcEQHI8jGSkb4N+p3iBdRxPaRCKlshMaipYtiyoy17eBLyHFIFnhRHGtHuS2VKB+n9Hen5tkt8BpRJWnZVgTVdryIWkAhsIb3/ttmLiSeQOnaqxXjyiCUPd1Jxtqh/d1hp8+326Bi6vb1AYMx4gJOAP2qlA6DembYCgLBhfi5G4aQa6NL0MRj4qLFjlFp1KWsTvv1jrxnPBT4V/S7690eGfyh6FOH+RXjm8mU4t7oWJYAjeOtgm818XoXf2LkXduEbIW2O4q4fs4FPkvhNyMj5EMvED4bhn0SfZCfXaeoVys50Tb95I7VEwQnpUwol3S4hI2kFkBCAGAjlI3/n5uA/evkTWYly/0tvcPHsjZjzrt/1UsZcconyBUeCyIhi14xClqj9B1LWQp+rkF47//NrnDzoPQCIkx1/4+EfhM8nubhLH4XiSFhmWZFFQvqAUWrSqWEqNjXel+As9b79KmKd1EuWpExi1TZllYDS8AslA1DuwuKQgoYtgrV7KMw6gFkDMOUt8UN61DBq/FFLevqgNVQSNpkCWOx5rdENmh6UGjuFIekNKvs+Enp6MoY9JavAOHl1AA2PX5NNgE1KAlqnNSE5QmFLqxz81W5XNiJUJwyRzW2XF7f8vsg3RFAe8Pn+kHbqXc+sBo5ypfndvhhFDgJKCVqCTyXDEst0jjUXsU5VrNDMvnxikgk4SdKgahWJwm0x3de6SBzrEpRtzHxGoKH+UcyUH6dUuYln94/h6mUm+bF3/4g/H3MlOeLAm1++/wb84813YYch8PXRfJS5OeO7n2ycRdGRKX6y8MukP5EBIaFya5xcjG0UG1S8zib5kXRDVCR+mNcA8hilVMMuQe+xds/xCmT3aA9+4uXvgRevPguHdAjbr9yG3duPOPJ3FHb/qYGZROllITiSynGweLc0+OmEu2JoyBC170Ig//FKhtEYz/4f+0Cl/Zvw1Z1bsMivSXJGdOiUBTEpkp+O/q3DKItxlHUvnV7IqTHP0JQwYO0hYsn8dRXGpoqn3SRHIiWKixBR8ECwjROSgEETGterQmYNwKwBOK0R0B7qxc41keZcLA7FXarXn2oZAFmuAA11zbW4n6S+lhqac1OvUhhORyD2qIVoNuzsJeFmKkM81sl+lR8CGqtb1BpkLdBzAtaVPnWFFJcZ3d00KaKcNLCK7Q0PZtQ/745jcrsxB6usbeT7QGu9ryF8g+oI+9oE62qBR4SoLUkJQKgXGumMiOY22CmSn9xfF0Y/qgYgy/riz4+jha/XsFxaWYOnLl2ERZ7+511fFj+/ex9+4cFr8LUjz+6fZ2nfuPfux2Jtm4h91rVP6ftlmBEVlEBOpjWRk3J+Bkn3aaglfiBsepFQHJey4gmFn7AE/TRcDzsRABRY/yxxPDg5hg/+f+y9ebCs21UfttbX3Wce7nzfvW+e9N6TmMTgAMKAjFzYBBucCoJgXEqqQibHToLtSqWcFKYqjuMyqQouKjYhYAEWIMAMFi7AAiHJCITRLCHpPb35zuO5Z56698ra+9vDWnvvr7vv40/3UR2dd8/Q/fXwfWut3/oNZy7A93z5NzHUz6LGvUO486mXrSbSSe7aXX8y/7EdvxG79ohuZBF1DUqGXOv+1yOIRkSNKv4eGeC11OrJs85wyb7pf+/u57gpO+KmbNDaKgeOhT+GkWT9uxOJRGH3rqWY7JeBJHKGhVS4VP9k5Fas6DDFbcgmHxFKAh5OLyyok7FFvG/uVRossTEnBqZUQApzDyaviNnHrAGYggxAVWlWuMAYyqp7tvMnCDwA0ZfLhLiuJjRvHDoVBqKSub0f+muBiMTFuld6ndyXrsZNNSAosWyoU6WDYvuLdeoDSZa+aBAaLxYPWfGSY2dKEyBFNhDkBfdn1lTFRuRu7wDuH7X/phz9QLUbRRlvXIH8Ufg25AmL0RlQWo5mwA5lxk4yfcAIVKVljVMijcU9f3K16xMkORsIWZ+9VS4oa3NL8DAX/rWVFTdlWrj/Kk+8/9+dl+B3d2+4wnSyP+eg/mORm2DUp9j/B3KZ1ZhjMv8p2fCe9Cez6okq5tc1gqwoHUSRuxIjczMyZEPSYS+R7fKCmzvxtamKBP/Nn/sOmONQoyNOOrrzCU4x3N4FWuilPT+1WQXxMUaSnV5jJXZ7KjbR9c+bOLcqjcZB/633gP9v+1oy2XKZY5Xt67c12oIP3v0iLDZzUWiYEhLRfw/jKqD1VwiFPvNUyPhHpuoRipWwLHkZwhpZoJoyijkvVm4CqTbca2QTKTXSY53PsutOI5qDdM2ijDhMSqtLSLM2YNYAwOQMXJQErEbtrxS5hfSCi/KEDCCV41Mw50nFmGWa+pIzGGFpqu3wRRwPdTfa2GUwUAgbSEsMCTu871H5JGh2NFYTRgupnSwIflJGb5ST+S+lc1yc/A6u5gkPOL4Vt/fau7QrAB8FTKTjfwmDiUtF0UDy0BFAIhjiikbqYlPbaFKBCjR+Hx1urfGPWxLHeuKz7/+mT+HfqRnoBWoZF/553htfOH0WzjO7v8+Pe44L/wE3Qu/hmN73blyCDWb6r/FkaV+hI6KC1T8i2Qj4Ao86pndEAuYXHv9Uyc+EIhpaENMwA4+zsKQ49fv4XBSxvQhp8m888tIgiHjdNPWj+F+PCXbb7GvwX33NO+C5i08w9H8A+6/dgs0vXAGa7yfin/DVN7FhTQFAJNZPymyLMt5GaEDC5B92/+E4+fVYPs3Ff3nJRTp/8PafwuWDe66BO3btBypybLT/JVJoRDJWEuZTqNePOvqaOq1+EKZbEaB4AhTC0JX2S7nlGKrGgajj9xsU3ifynqhN9cU0gegVIWQhUClGeaYBmDUA0yVRE1SDa3IBU/x0ngBhqqPOwlt44Qk9fdggFLG6sssm7fEnJ0ycwHKp6RdQkAaLQZl0L53z3sJahLKOPkzxPUjZA0ZA/rnEjUjzC3LNd47ESCZ5RDBssd8/BOJpzu0Qer34eiDpbADM0vyKRLLMdAm7tqRUCWsk7bkmI181ryLISxPx0hUu4dnfSvqa5NwXI3zbf1tlin2iT3FSnyX5LS6ymY8tOqMG/njnNvw/PPV/lsl+tvCvNH0X2kMC0g/ufKPo7Be87rWZjPENmYag0/tcFvk8NZGgRED0C4rSqk4th3LpH6iVAKrAn55YmySmvV+N8Htj52gfvoYL/zu/8lvg+PiQG8VjuPVHz7tjdhwIsH4HxhvvJLa/cjXUatlEWo2rafT+DE3kAfREymIrx2xfz4YbtrVzFxiRsCqLA/g3Nz/JVssDEaEdfAeMa7xGRuQm+OMrhH3Z5E9j9vvVTT6N/SnkUiSKYg0EzJyAgbr+PtE7VYBV5aqFeQigGJzi3yKW+Aahyg1RogLTmk7P0gBnDcAUohcsIXwRX0tCXN4pY8sS5vTUTnrFRlCrvvrkyafruPeb2NLUwHv1/0gy+bDLgwCzk1xzDLAomoIUaExN+NvhdJAkdkSadKekZLb7t1Vzdw9od79l/QdWNiVZVHs/xnG8E1UrTWx1YiUq+maEpVE8/zHyFCseIyjgVALlSyY0zIhiVx0mWmfq4+V9kD6tVUzPPiZ+LpfZve8Ca/pPrK06aHmOJ8mr+/vs3f8S/Bbv++0Nn3CEMvDSPkxkPk9wTSgARS9/ytzkDGrNv5SjpSYqhS5JcxwC6jTAQgo2xhjbIMx8/NN+3xvreKvjZPqTuBBNHmvsJ/HD4RBOLi7C//i2v9a+DkyquPXh5+HwzjYMl5gHwWRIy/aPfv++CaCgggiy0fy0RFAhvzoAqBHFv0kogH0MjNgsM/Fvbn2N37t9+OidL8ILnLWwOFh0SESc+zERME3mZwEAZWOiVgD2fWp0AmjX7h+oghhSJYKsblaOxRnTbSpc+mlgJn/Wdp4kfUmECRYpG/Km6FiUnFptAXCWBTBrAMYbAVDElCQWrBnhWr6VZGtGtOGUWW5SNw6Q5WlTVQBQQHQZGbAqxaPKPCBuDIVbH1aaEOVzh4kBYM85HKMmkuZJisHbZSCSTQ8Ul4Oo4GRAgkauEWxh2tpjtv+xTXFspzBMyocYMUzJ7z8QiXFMQBl0hZtkboBUBCCJoCNp1yvCalAAoehNfBAxQf/kWeP8CwPLXMdQ/NHpxq2O/fyps3DuFLP7ey3cf8yP7xdvvQ4/fftVuM1EtzXeL9uPobvTRjPzG9ROfYiZNz8oo58cEUiqCYruiyBhaNSVgPIkVkrNFGAq9vL570FKqgyFHPMwHxn4I+D2liDYNov2MRzz8/E/feP3wgVO/DtujmHri5fg7hcvg1lsoX/7HA39ZD0KmR8gkvZg3Ptc+A9kpMzgw2ANf/pBoWHaY1278KAzYgK+//dd/xPX3IB07A8pikGOjFljJZEwSmii8vlDTPk6RJVFPsbXhcbtDLOFf91CgKpIIRaeY6UPClIl8VyGsGVR0I2QOTZxo4SR+BeFAojJyK2ZOQHPGoD7swPOYH9d1BXtpsA6qQzHqCjou0h5tX+jbFKwIwuYus5QKEhuynFTJsoh1SO/yp4n89HXd61gclM67SE24twWe2RlBuj3d4JqES8k2JozmU0u/kcjXqP2MrcyghYh9yjAKC3eSfVOwtpZrTt0SE+Rwte1HhAXZRTEpEAVw6wIQq4TD8Q/7/JnC4f16LflvM+T4zqz+y9wYt8iM8cH/AAbLv4f391gdv8r8Em28l3kiXKdi/9IelAEgh6g2OmH9D6ZR0BK4jcSckkSig0jpK7RwbHidZk3p0jabBmjgkKvrxoR8hI4OI3IPMDM79/p/QkU3O6aBX6P3TvYgf/2a78dvuGh59jj/wCOeOq/+pEvgplDz/o3cfIPsj/lvkeUijB1c2dybkIvriva4t/zkk3L/F9iWeYcfzYM+X9q4wvwCXb+W+4v8PGNhKySxOskjYj860P5QhKUS2F+DheRxUgVP4oJbGFh/jWOQ1RFCahie45Y8AOwmnrqSz0JrT9q6S9mAV7GKzMc7yT4crRI3WwFMGsAJqUBExX1OdOLRT06ySgKilIaojTW6jQzqlFvxrNvCEqrK6plA9NEqQ2O4T1C5qMvf0JqYqYIeZOU6xAp7b9sjFonQCMMdhL8rugQmeyxCBrzcHvDZL8hk/3sRNxY8p+P7KUGlDeDk0VagxerDCDQ+3ggL9OXVrLlc5gPgQhU+pqLUCgjtAMxgClgFpTyy40wipGkv54/7p7f9Tf8vNkm4MHzF+HMmVPu9ub4YO8dj+DdN1+G39jk+Fr+3VPs3W/d41wqX1xJeLe+aNHbHpfx/21ydznSrnPKRFVB0CSien2H1mC5QiMSMtXUBIR1UyRAhgYJhJufv8lY7LEt9v3M/78xbbFPDQC5bIO7XPy/4+mvhh94y7fA4eGuu/9LH/yss/s1c42L/G33/+3XkQjYkYS7Lj/PiEIE3oG3XO5RUGdAWk9QUiOsXnzYpS7yLgB+9dpH+ThakucIJQERnRxR3qfJNpFUAexN1XY8z+KhDiNTGrsOpQlL07FpAjWLcaJyIyiTgSoEwyCBlimdikeNYi2JWeaqyYaR2cesAahZAVPh14+iGGkbkHSBT2QypNwklDL2ENQCObut/2tQe8Gu7xT6T8V4QCE7wIpBEQmdv2x0aqY+2n8ctKeCaSFvgx3+34iFx6AsRK6BPzhyxb9HEGV+lF3YwgSFHv5HSjY30khMEgKTI6AYWZBiDHBOUEOqezoQJvWCSu+TUtIMyu4D6ibAT41W2jfPsr2nLz4EKyvLnvyH8IGNa/ATd1+HK8cHjuRni5ezjqXIeS4MelR4D4GeNjOoPz5bqM1n8nyFWOex4gcr2dmiYZVueZAb+4CU/2min4v2xbQmCVLJVnOf8hH6jIJsHu7B1114Av7en/tOOD46gIYL/mu//2nYvbvJhj/t3t8W/SOv+Zfe/0aZGGfFNsuFaKV+qEOJvNyv9W5o3Hut3f0P2fb3DMyfbI2ZPrP1AvzJxsuw1J93McvhdXMoRJOCgGKjDdpDIfdZ0GCgsCbLSUJ0P9cJnCKmDMcWf6QyzaPzWiVMoxplMiCHkzT6J78UbaXt/jraeCenwNnHrAGYohEQcbBxdZ32wQ5S9pKSaG7ivxf33DTehJLuJ4ETJ43yuQ8ojTH27CQAeziWKns6WeNJ2xBUCH0SvlVJeaY0SEr3W/ImtMrC79WZ6Gd2D9xFN8jKCLvIhH4KHumJJxZ///gblV8Qpr92kkzwB4lGQawDJAGS/NpBNi9hSjapz2miQgJ8Xj2lGF9I0b3Ww39xsADPXXgIlli3PmBDn+vHe/BjN74EH9m9y4ExDPczjGz3/yNM+3kj5HySxa+MfTy07FuiLLyIVN597mQJSuePHRmwoFz9sGRKZHbH0tu/ne4Suz/B/Hbaj993qEBb/MNqwBbebY74fWL9LPzwn3+ncz80Aw7Z+fiLcPfla9DYvb8r/iauAHTxT2FGVPrixULSRCSj8SiFOM4Q1OTJf8HJzmYyrl18tHV24nt976WPtNM/grcdTmmJRiEupJMVM0ImVBsBI5JBM0QLqTsepEoRfMNaqvr7o8sVICPldFsDkPIDQQp6WkzSv7BCpHz1CDPof9YA1D9+5Ed+RL/7KLPGRUVvbrPaScS/BkmaCJEpiW8Jmq3N7UhTJHRivt8LEqQphLxF4mCd8V+wfFFIDuV9Uy7yISn0ybgHGgGBENFLVEarqcfbltsRk/0MS/2wSR6CYZIOXb9CK7zW39gVABk9sWfKC5TpBjHu2KsiMLcqzjcyKS44dDCGMK4lCh6Hn1wpwv9NXAP0IcHf1iDmmXMXudD3eN/fwO9u3oD/++aXYJs15Kv91rv/KLoLMmQMmKxjpXc/hKhezKb/VNyVtSyUpMAQgiTVF/l7ikRwUYqk1hG5UqmtWf6QEvSUmQ/EAivzD3r+9sLkb+/JFv+94yN4aPkE/KO3fz/HGS/AMe/673zhdbj26RfF5G/aVYn9NF5qFyJ/kQq1Q00H72SI1EQ5YIwczuV/1Er+iNc1y6cvQp+Z/z3mbfzxnc/Bx+68wpkEfvcfrX8FETNGEItMBQqmSxR9GKByrCSedWnKhDBt8Z/2d2rXjUr0b0cocekaSNGRNGc+YzaMYFg7IRXOg+E92+QiRJrBAPnHjBcZGoAf/mFSZjEibUs5VqlIN9L0VcXCraXMlmW3TKGbgFalK0G3vLfDZCMyvhM9WIYgdacTkJwVoZgGCx046AtZDAEhUnzFsqun0vuLC/hwcwdG+wd+egrENkl8QkUoNJ68FXffVMs4oMyTgETWgSYAohZdJMOagoqBILGCEHKEgveAEioO0yxSa/nrp3/7mB9im9hlLvTzfKX/ta1r8L9e+zwb2AAsM+R/bJIxzygQ+sBE8l8k+bndNsbwnhBrK3fdxoPeyu4Xku+/gp2xfB+Ga3QjMiikMU40yiEU1rygoH1naUTC3pi0tr8X43zFJ3pNPf++zT04GB7B2cVl+Eff9tfhIjcBQ9ZMbr16Ay7/+y8C8grAkC/+FD4p7f7JpOeBAsJHlXRojI8FMZgQoXddbF3++tQ6MPZM+2/kJ3HQzMPqg4+0rdboAH7u9Q+5N9rIk/sIQUk0DelVJPmUUXucaRVAhRtAp302agvxgkTQYfkzDYGIaqU/ZyZ2Hl73ha7t+7G4xMn9PyqvFiqdyuXzNCv9MwRgyjRAlCb8mLv6UkbjDnsn0gh5cMbLg+XQm32o4tthOIOdeZsVhUDHPq0UHgpJn2ydw7lrhEtdMTeIbEMqFuEd+z/R7khMD0VlraDIjg/AGu7hFlu18v7U6f2FTACFXihas/rbDysaI6amFGDkEw+DtWzWsGDlWZV58xi1xRRNaUCG6Cg1ALYMyKTxjFNJCwtjdPjreaMfe6zrC0twkRn/C/y9z7J3/4/e+hIsN313rMrQJxZ6DyH74yiKvNrv6ylXZctHtztSopZMRi3c4DR/QpKuUHA6MEMCwnPeC7yI+LqkzAMUxTU0RrFxomADbP0PePLneN8zi0vwj9/xA/DI6hk47hnYvboBr334s0wMbYt6C/uHou99/93OPTRBEKN+paIFxaY7NDYR6o+hTK3tb59SI+A+Gb1p+D184oFHoLe0xL/Th39z6w/gc1tX2fVvhRu6odL6x+NBUvHDJoY1pek2pgGK4zTZ0E2Yt+XT7SJpym9Sp2KpfnFCKBO1aqwALX3OhivF/NejLEp+VAQuxYpxxgKcNQAwtRRQrPSzHXvUQVOySi0NspOcEHKvbdL8t8mM/UqKDU4D3XWZf3bwDKm8PiBo5r5qHIg0sz7zMSDABMORaJJQV1cVx2v/nMdhwzG+R1s7PAwL6jyIxD/CZDYjDUFIm5ETkXY0oGTnGqVoAgozoNnDEfK1RkLeq7/BTFEg0BMTYFoSEkZK+QwktO5t8W8Y4ifvAthO6o+cPueY/sf82z++8Qpr1dvjGyoCHipfflN4+kOm7RdEaMy0/QH6Ryo8I6SrmvTEUBbRAIXDY7gTud+HPNEPNQEwOOY1Hl3p+fdkX6glGkH4m2f55za7/D2wsg7/8B3fDw+vnnWEuoPrm/Da732KG6GRO7yhaABC8R+Komtyc6O8X4aURx+MmgKXI6Qw9mM2A8YMB3aeY4fGFVh58GHHR9gabcDPXv4DDiaad1yEmK6Y8xAocRFy7obMU5Dfy6M7CbFiaYZarfyGycPyjKokfE6MDc5xhtKmGGseA+HfBr3PR1IHoF//NUhSRlC/4M0+Zg3A2DeplKOFC54hBWkpBz/C0hcgT43LiivCtAz9Dn1/xW6Txr7DUTnsyaqPVPEpyGw1FWlP7OqoFjUq/DfdRcxfxVAs9+IWI0NX7KRv9lizze5+RkQviwwfpYakSs5AjNg1ngQ4El7gmfGQRGaarFELfUR7wceURU/pd1H4CLTug8Y1LUMROSwT1BD1GiC5/fHj5qJgi9npuQW2hm3gV7ZuwMf2NznAZ+CKF6JMJaDoGT9Cv+dH0Ix+BzNrRQCIeN/YTHURVgnjOiumUxqMZDJl64pC5lchAQYyHEavfIhRvkiY1BCUGoYYehRc/7zcz/6uhf23D/bg6TMPwD/4tu9j+H/Nsfr3L9+F197/KeZHHLsKPTLGSepkE2BCgJGMM65Mzw3o5iZyE0js+33QT9z9m/C68rEODZx84nGgAR8IH+/PMvR/iV/PE3PLKn9gFNZUwenS84tMJsE0uZoPy9AlUJJAgdhVO3vsJOWNv4xgh2Z3vECwS2as/MijlE8SL0HnaihISWcASERBynP9+T9bBMwagOkKr7Lex5qRheYFKvkzhujbCvwujW5oUsnukARQni0HNa/VitIflTMhRtMabRaMInMAiYTUC5MdZzS2oeSLHq8rpKF0sVzHYg+PKSzGurJx4T/mBoCaLLuUchlzFqrk/QlQTu5h+vYkQFQhPBCT0uI0la0HJLTd+MfbMtFT4xR2/I1NZRxZ5R65BiDo8UOlbUSkcih29tM6/Q2gNfsZMET82Imz/BXhLhPa3rPxOiz2e9ESVVv1prS+WCBIF4vIlcCwW8boqka5AiQ3rabMErZAelCF99T8/NVrIQJ9ZGgOioAjKQUMpL+Qfojop2trjMTEunsHu/CNDz4F/8tfeCerJeYY9ifYe/U2vP57n2bkhGl+rviPHOHvOMT8OqlkyD8wKvxHRRdjOmeaaC4UkAe/6/fe/g7BcZ8+u8GnAAI7EK6ePA/znM5of/6FvZfhV29+nC2cF10SYYT8wfeo2CI8UZYYvP8NlYx/0rHLeW2m6L8A9fwKhLGM/LEKIqqsIzv/AGtfqgRAFG5/mFmOh2YgGPpAHnFeUybJboEC/2jGBJg1ADAlHRJLWzsKcrCwFsjS+UgRBEF3t10mWpMcNirQm8RgqxlfRFkAEInYW8qaC6w061iaeIg8e1TUIyxlP4SKtJOgAkHWoeT+B97Zb8iQ//DwqCX7UfLYl+6JSmVAmOnUNanR8hkoD1TKTUPE7TWRMITC8IciZI++cqGPY28Qlcd/QCtGpr2QE+rXPiAIIRveTf78S3MW/mfN/4OnzsPCwoJDBX5h41W4dLzv4nuPBQxvKrv8UQb7G4kEYAZS5YMgoiaidqS6oRr+MGUaYIpUxoza0a5OgsskKCc/KfvrCVOkYKjTTvypCbD/HrgoXYRNNvn5q89+Dfztt/0V1wgN+xyp+8IVuPzBTzti3bBpJ/9g8zuKsr+0Yx8JiSRVGnjpVyAblp5AIgYBkaB2ldP3agDbJA5Y33/i0cf8+8LAT7z+fjjkY1rqk48bhojOjDCXIYLwdBDHKab5kBAorYFV2DYViTtl8afp7Xygdr5jnZNEOJ1VUJ4LhdRliNKIZgHFaoYiFIKYmgPEDmLB7GPWAEz6GIVLP9VYrqDLQlgPEBVVnXKzm1oawBi2DdGE7Rx2q3RRmvbEgkwZCIFC9IUVAk8KB4oIvPQJkGS8jImMHq6O8LqnNmMef2z87t6S/ba3wXBKGwpzHxSWzJgRCImk5DC8WI0GHWpGKrIpUhK1LM6W9O00AlGwe8aW0e6fQWpZ/PNNryWcmdZgJuwlU6tByfyHEgGwsYWBiX9nzvDun7/58sEW/Coz/1cZ+jf+9TNY3+mTj/NVbHJhStTlRVHGP0NUK1BgjZNEB+RLh3VlhJz+BU8iTfYZIhA9/NPvqGAfgsgJsM/tMTdJVsr3N7/uL8Ff++pvcq5+zLSDjU+8BFf/5AvMHbFFFd3kb9P9gt4/FX+/9ycvoxO7cANljj2ItY1rPZp0vEGt0Ke0/28CAsDHefqxR6FZnmNjojn4jZt/AH9872VYtXG/xhf/LOwnwP0jpdDwGxfMVzbeTKsg1JFQoZAQKKEwc64lno5lHRVR4+NIS3W6IU6m31HFWEy05xQVOWmPRsGTASW/ACNJVamNXNM0E73NGoApdwBYakjVTgkBijSuGkoW2PBE46U0CB3QWg1do9T5Q+4BgLmhjijvOMHgI7L0QmGreIERFU59NUgRvQc9igmeSLN0bToHHR6yxn/b6fUD2Q/F81udP4gy/8bytTIit8GMTIK0M9glTKYqQlQ87hA4EsxocgdBe8iHfGdnOZ3PytCO+L4OvAcBGC/hkjt19LdlfOJf0/r8Xzh7Hpr5nvubn7vzGuxzEVtpBpH4J/e2JF39BCWLKnB2GRmRHn9DWJCxQDZ6FRY3ojR7ktO8NvepGf5g5AGkkJ9Y+GMSIog43/ZWBlz8d9jR7wwT6v7eN303vPWRN7F+/tD97MaHPgd3PvsKwEKvnfidMZIn+3k43f3b79VH4VmK0kYRABSVC3710wRoqRGqjXYFMPByRIcE+O8598Yhv24nTsPyhXPud68fXYefvPT7ztTJiAm9jf01mfySRP6CtGhGFUsu00c1D6Y8r0lCP2p33z1eFKtL0s0STGdRMiXgTlqylBmd5iGpiWiMYgOYbiM2ccbbRspoFpqpAGYNwISPnuOhaec3EAxxRRcKJ2YGNdl9sLTuRJWig0XLkKOzhFPocai+y0vkRBMrHHXy/kvlL4ndZ64MwDHHUpgTihiStiJL0Lppi//eHoy2t9pjbqDq1U3ZVEAdV5xETGy0dTOVzo4izSE+j6aQM6HwAQh2r8IGFls7HzuhbnKZfvvKgy6IZ6sZcrE6THIt7w0op99W7942ANYidnVtHdZPnuBCh/DHTPz70PZdWOco3yH5IBSk0h0xtChqF4wKtaJKwFGWZuGhV6w0mVjQVgr+VSW+Vxb+BlFZICOmpD5l8xtDdPTt9Hx8m933f/2FJ+HvfNN3wdm1kyyf4+d37xiufuAzsHPpBpBL9jMt8gLQTv1kos5/FAyQYpGlQlaXEC2M8s7GrxyCqU/y+U9Ev4FfTbhmwPIT+HU7ZYl/rXYR/unLvwUbwz1Y4QbAHqPxck0Tij+SOLY8WIsqev+2cdBc5Ty5khIWXxh7YsXjcDw5OaEIdF+uQYVZJI4BD7BcMuitpLAGpnxziQVhMK49KZOuzj5mDcC4DxMJZaF4oMowN7U3uNRQh92byZ14SuPO/GzpCAMsA4RRqg8yhgBhaVnX2dsnx0PItbdYkQ1TByaBpdEfqPRAI3Ng2y59ZxfMzo4fTFAlnBXPEuULGNlo1KZeTGQpkyBfnXeg1QRNESoCqgGQfAGEMK02HL97CP/R6mn4zpMPM++LcwqY/LW9u+MaBCKZ6Uwx3MYl/bkCQm7ff+7CBSaJN+7vf+7Oq9Dv9aIlbi7hktNO8nPBFMyTMaMwz63ATP2QvUXbx94UXu/5uyiX98nnplA7iJ16mu7biRrEKqAtuu192qjjfTb3medK+oNf8Xb4/rd+s5vIj5lAd3j1Hlz50GfgkDkjsGTjkIdC40/pv+Pk7xn/RHFVot9fqPgMKFqBIM90Bd6ZD0GE/QeWv2EaT+hsWf9nnn4CmpVFfl3n4H03/gg+dOv5FvqnUVRuRPa/JwAaIiEHTKFMhvLwJchc8so1PFU1+NPr4GoTt0bduvaRJMU/ZddI07gJil6mGDooQviIHdwC0eCEZkCSXJFwJgScNQCTWQCUF3fKfas9OU3o0NOERVV5GlQic4v41K64TSRN8AEsz3yJY3fs9LBOJKie3DKiN38OGnXhJ6HP14TKhjSTMob98IWb9vc4Fc0XtYLpXFIbCeQUUns0HpjHdDzuImooQq9QBD7lu3AELFIbMfOtbydAO81tc/F/x6kL8F+ef8YZvph+H65dvu2Kj2OCC2VC4xuIwB2w06MN+zl19jSsLi27puDX716GP93fgjUm/h2ZdoIhAcGQN5Eiqr2qes+by0cjsz17mzQS+/H3FSF+xGrDhMVOXz9XjV+rQCTwkXD9A98QiPAfSLC7nfotkW+TJX5fcfoh+Ftf95fhzRcebWV9fFsbn34Fbnzsi47VbxYat+93YUhkyuIvzHW0fp50h0qojGZQ8BCC219AAgb8/20D0LT/je1aADmWev38g7B44bxDAi7tX4V//trvMfQ/79YRhLLYC5Mf6QFAIo0wTP1BIkjC2S6i+ckKOvMEFCoO7IgGn+Tul20Nx7YLVCJ2E/NLpHw23RkKp8NAUEXlGIpZdoCXKgepLZJQcPj3MM5sgGYNAExvcWEkrSmScISOnlLQC5qcJCj24qT1KTnoL4ln3eSa0pU8n/WoCuNSbqpb2BV35XghQUaT026GpC+hAuItu5546W0s3D2CZmOL696odfYTJz92OCOSymUMkDcqIqSiIqpjJOVbH5jCmFEAcysnlfwnHO36/u+3eTJ9gAN6fvCRr4Rv5iK1zzwG+xq8+tpluL23Az0r3RMmQxgnXvJcApcqBfN8G+fOX3C3u8UF7723L/Eqe86FxBAGLXdbKA3KfWz4WVPsUVEoEpLMNE3/QlOhYpHTPYVxnSLnIcthUxr/pnD+w2iYlFYnTYL5SRoEpRVBz1+o7a5/lRn0/zVP/d/3ZW+DOV6rHHLxH3II1I0//FO2973Ghb/nEvNGzkcfPNzfwv9tI+D9/SWznpI6Ir4/gtojQNyEyuWvTR5MUcN9CBLAxsH+QfrX8OS/uHoC1p960hFe7b3+k5f+tXufLPZtTPPI3z+qFURAI1IgEXpPQlDZGq3zn4lmTTUIixCgAyery/1wMhkPKU8FpOw6gmo1IFdMIsOzvmZAzJqQhHKgb5zrrkwUyaqAWfOJCcnJH2fbb8xkgLMGYNIKwLQjFprkckNG7KDjaGyieU3w6lbkOwKxRqg040EqJ4x46lLdjthM0l0+1aQA1dFfqGwFbK+1winRPjB/KSMoEuq4YJISJdkIuU7eYrfH0Nzb4K9HViPlExQhMuvrWQZYcJRzaWUMr6FECxw5Qxb/epjWiKj1oifQCfTktf9YEBgxTK/+imIz5g85iIcZhfCXzz0C3/P4W9iwZwl2OZKX+CG9/PrrcGPjDsP3jTMDChc4VEl3XjlgEQRugs6uX2B2+8A9/l9k4t91fm7WrEtcAeinQqnRIJlQSDGJ0E6kRJmug7AKCZPwdlCTFWHBmQBFucxQAJGEB1HLPy75z2cIYNse2CAfW+T+woPPwru+8lvg8bMXHGx+yJD/9ss34PpHOQuBPSIs2c8iBCOjIf/2q3EGTCOVokeKNCkff1g3NAr0T8l+PW/0E4p/8G5wn54fYAeAAQ7g9JueZu8Bw03BAvzEa++Dj29dhrXBEjsTto5/o2DJjNrdj5R3Q5pSw1oghP+QCBKjAsUibVeOZZhO0QrURPmUDyqZSRTVwIDsdyrrvFxyQjlxCDEDBzA3AdTVXhBr7X01pjXoiIFgMQI4aY2jEdjsY9YATIUDYH6KSaSeUhQwQunxG7iCallXTaTpjPAlAewpWQsJGzekqsM2TCPoIRn/inpqRxJbbxI2cDqGU3XaoTunFKoT8ribI66Qpr3AU9MrWRCYCw2onP6zZidM2DJzhCLpURvjgBYIxRyDkAuQnNXaF1jq1fs+enh7dAhPL6zB33j8K+CrOKXvgC/p+7x73t1gz/kXvsSQ9T73NW3iXE7D6AkfAfRT3srCIpxaY+IfNwKv7O/Ab25chxUO+hlBTXKq0YmYsxB8IISXfk6eQqEbx2ICxETyFIiVJF41oFcjMrkPIrqBfsXhG6cw8RcNgFYB2MbwgEmQR8ybeDOvUt71lm+Cb3jkGUegO2Qy5dEmT/0ffwE2X7rC6xW+dQv5UzDR8RM/aKg/TtOYCm6xksPEdZG75ib6/EPU+/dj8fde/7IJcJI/Ayfe9CQ0q+zfQPPwR3c/A++99sewHoq/iPMNyYMxhEiQEgVWlrgKWXlVcD9qGh9RVkyROtfkVTJ/RYBE3TYA4/f5WDUa13G/tStXRnFqOpUCkuOCCv1AJbkWtF3ESeElswZg9tGavEBMAQxnmdEaVfSxK0bMznnSFpKKRCWqnFakTNUhj98hSHrX9GNTGPfTeD3jGNcvKqE9zANxSGlsqVhiiGOhhBu2ki9ysDeycYud+hGTRhEz7kOuv6dCHUETfRLTjlunAlKWcYjK6D7/Xip4tvjvc8GxiXzf+/Bz8F2PPOdc53a5QxjtHcJNLvw3r15xXv19hv1tSh+iXqwgUiySzubWusKyVOxRDq1xsDfj/T998xVuMEY8/Q/89F96R6TbaVnkjZ8k2106qYUO5U0AFbmrmh2dWj0N9WNd+x9XGxnjv4nHoxn+ykrXwbRc+LnoHzGH4nEmUP6nb/paeMcTXw7z8/Nc+I2Tbd793BW49ckX4eiAERaO8nXAviEVmuOmfmqTEIeZhh5kaBImp0jImeUqFRLTvh+Tzn8AQfYnGP+2RTgcwYmHH4WlC2edBfDNgxvwoy//pkMEbLGP0b0xghlU4U+GREn6F0OsMCf/Ud14j3C8BTjenwU+EtXPL6z1ATRm2MBJVOYa+1SYShFMIu63xd83qSIhCIUXAPpGf5YDMGsApjsBMCn9VcNJgpqmQoBIcfhi3G7xli9ZN12zfzdxlsYyeotlAFE9gLsj2Qsx2/dmxkHynp3MligSxXKegEpThBSqFEltSjAMxTMB2TpFX7rT5ae9cDaZJwFGjXeIdlX6fVEZpZFTONaeh2zvMbz/VWvn4F1PfSU8xS59e1z4D7g4bb12Ba6+9BJD0pxUONdvJV2GxF7cw/GyGHpTG+t3cIqRhBNLqzDPP/vw3h344A7L/hg9OK5OTckiFYT3AKqUs0Tugw6nVKySvtJELrFhzFIQ5aSPwpIVfVZAI7X9gQfgtf3gCYB2mrbfP2TzniEX/ifWz8B3PvlV8G28Slmy/gk2xIc/ty/fgVuf+hLsXdvg57bniH7GpeYZEXEcGPRp+peT9kicRwbylRWA9vjTroStmY9n/lPS+veD3t+tNnqO9Ldy+iysPs5Jf0Nyx/gPXvgV2GD3Rrv3P6RRsmFWhR/U1K9MfwRtyIgelWqAe+31JKxIO+5Tiz8hFQDHO5RMd40V6496JAFlWSwIEzUEmLObvAeHFFDOOACzBgAmeQG7HRaW2va6NX1pFNRp94dZKAdlnTXVs3ylpr+u0s2oN+Xqj8Tuu74IQwXdl8t+Ki8SmPT1Yd9WghyU0AsSgD7WMUcqVX8ZIpDyBeV9hVjcUGiN3+/Kqann2dwoUAqJmoanxRawLd71rzAb/V0PPQv/8cPPQm/BTv3sLre9C9effxE2rt1wNzia7zvteQyVEQWzFwD5MP1Dux4Z8C8+dPKsy6jf5v32u++y7K9BpVSohRKjmMJ7odj7BkbaxlZjI9WkK82LsSCDFkyBjHPWYGb7i+kVkTv+xnv325JpUZh9nvhtYX3T2hn4jie+Ar718TfDPEfk2r39IT+Oo5vbcOvTL8PG69fB2BeRtf1213/sC+nI7/dJSuiyqZ9Uca0Eaik+RiAjJuJfu+9v3EUxTPpB6x8JgPY3LelveRVOvukpxwlhByf4xy/+Gnx2+wqsc9DPoX1Uwuo3Ef+y7IYWwlHTf7tWTMdvMqlrfkUxkfmRzsk3FH5HUxZ1uh9bXeo0+0vn3DTRptrbn/L4nyDh9JA/qmEIK8So2cesAej4MPH0I8Eqz81koQrtd+21qaMpoHHQGULMGhjn10VQ6nRJBg4ph2Lq8PCmjrhPqAQLl/JCI1jfanwXnvvgNfkIqLIK8qYnIitI4/PKKdHkTAjHId8IeNjPJcFZ3gFfpEOUay8aOpEiTdnp/JB/d390BF/DRepvPPwWeHLtFBz2rFPxEO4yye/myy/BkGOKaX6udZyjkfDcJ60iEATAnjcMMgzzX1w/BasMdc9zYfnF7cvwhYNtOMVM91ElISWEAIWmBpGUjLHnNeXS+hkK1b7stzCtKAgE+71CEM1T1ZSKAgRBUBsBNV4WZz8OuJEa8rrjBJvg/PmLT8C3P/JmeOsDj8DAFn6+U0vwO7qzCxufv8R7/qtwyMgAcFNlH4uT92H7+h0r3Xwq9CMIRDmIhE6X2qne4xjXeblsUTP+9bRvp/y+gv09qZFfqDl+PGeffZa5Cvz9ZhHec+X98L5bn+aUvxU4IF/81ZyfZziQym+QP6NMrWAEwx8K7w3qYPhMUaOxSxJARSRvTvIrsqKr90jdKwk5TyB2SA2xOvKQaF1B8IMUgim0rlI2bWZ7gFkDMC1GZTK7WCLQsj1/copM2LTfJsiU5PWoXhp3otB4Iw+qwPQ1BI864Itw3jcZzJ64fiQmRAEMC50tooiMlSmAmHpwJ2tyCEZPuw1XooNRRCwSaW8BzLeO3uHQxEmIfPEXSgQMeQKtV3/jTfWCRj3EDNuGYJOh6ZO8g//PH/lyeDuz/K0L3D7/1v7mNrz+0ouws3kX+gz3W1h6ZI7j7hbEWihC5agn4Z5XjSwzf+Di6TMu7e/K0Q788p3XHfEvvY9AUT9J7NsblKTN9PNGOAOafIpDrMY1pcAejP0GUr7+Qb0HkNkIlBqHViTRFlF7VJbUZ4mQS6xueIYbqbedfxK+8eJT8MjJMzxW83PXA6emOLi7Axsc4LP18lUWiPACwD63zKMwwc0PsxCfCJFrvfxITMiBQU6iQ0F5rkjeQnheKXn4x5CmCP37gB8QTn9M4jj3zHNsQDTPyMA8fOD2x+CfsdWvNfuxpD+XAulTB41L+CtJf2GVYeT0D3k8s6jNuRMmhqhtKAjCqLKCi3RnsY+rBIHRuFEDxySO4lTWQlgBIJG6QoNBNcFSK63ZLphxBFNXipivvmYAwKwBuI884EB4MpQ7ppNS6yp5DHX05ASFg133/deobxoyR0xgF9EYU26sO4XG7xPUnQCVQyEW55AMupGHTYItHjl/rR6vcEFUe2vCzETJ69jlSZz5E5hI+KEYjENy72rcpTjqzF2Z8lnNLSLQwB5P8XZSfduJ8/C9F56Biwt2imtntlsvvQyXr13hC/YQevP9dvo0o+QVgfoqjWL/ij661ln+cpU2vCd+5NQpWLBuclzN371xCe4wLG6n/6GAKyk3fIJkzhMigSWJkjCFJzUopyLUfivxQoqlZz9plBWlC0zwwIgRz02MU6amDT46HtqCx0Wfm5lnV8/CW888BF9/7lF406kHmNi35H7v2GY+sUXy7q17cO/Fa7B75ZZDVsg+rwz3WzicPILT+vm3xL5gkDPyOnlCUkE5JEx+KHoYoC6ACJnpUOIs9ONeHxLTn/9gjlAgAk0bA8zV/dwzz0L/xLIj+n3u3ovwf7Def6E3n/EQKBb/UZjoMTwOKHn/eWojJnMsudI3FVJfHcBDZUFCnRpAqNl8Vhf+dY+RyfojzOMnq7eNY6zGMaO4FjmmLYpQtT3OEaxZBzBrACaTALPQH1/oZJxtbXKnREKjKqGFqqz1dGdYumXVIHmRjd2NHtDY81oT6wRzFvUkG0+ugqtHAFWwGbKAEv/YTJsFIGF7EiTBwn2MyjVHwcmQeolgsoIJTrUP5shPo4tcsU5jH26yYN9C7xZIt7+7zdLEs+y6990Xn4VvOHWRiw43BHzn+5xM+Pqrr8LO9iawE41LhTmyu97cjxG9vM60aweSbndORQBu2rfNz/riEpxePwFz/P1P7d+Df7t1i/3++z41UDvUaQpbk5AaBJ3QiEneJ3XlMsZZXzr17j7f5SfNf0IGgrjD7bOt9p7XGMc+12GBLYutF8LjPN2/9dRD8GXcRD2xdhoWOdnQPgFDJivsM7JyvHUA21duwyb79u/f22pLuZ32+71Wz2+M33VjO/V7Fz9DifiX3PJEyBOFsCXUhkcqHAaTbDHu/NuH5tj93oeg79cAgyjx67lmoBfWJtbm98lnYe7MKeZxNHB5/zr8/Rd+yR2f/X1rQNTu4CmuotpGwKQEQrm6CJwASimORgb8CMMxUKgAjTMUh4nGYkWozv1s8SfZi5eIQLHmN5qrSE2QJY+7/kmFSkCoQloTlsgAZuuLEGBGsx3ArAGYNPxzJSHK8tQwwehSb54vrwLBjMa7ZUJpLCD06VDf+2vzF2EFXKN3k2a5F/TwgCBEmSKq+C6kzCEIy50glfuRBOXLdI84/ffi/RImSC8nT8bpk0yEcilqeilTCZAvGuRNnBPT3xLrtpnFf2K0wshzH7598Qy8unsVtnDofmeeP9/BBes7HngC1ixxi29iyEjAjctX4Pa1q+w0x7fM8jPrXRAZ2ioJURIn2+cx6P1lA9Dzl6yHzp5jqWDjCsG/YJMY4/fmlEtIMQ+ooWhpaqIzHIoQSFJKUgoxwLVre0QEWua+5hqkRtQ1UtQqGwKxcY6PYo3Z7ad4on94+QQ8vXKaP8/CQ6sn4RSn9A14vRFc7SyicsRFf/f2Pdi+dgd272zC8SF7QfDjxzn7OJr29ikY5IiduC3+ruEwkdypCHQkpH0GVeMo34cofBdCCmHwIWglfmmv36Ok9R949n9YCTTesvnME0/D0gNnHYnzzvE9+LvP/wKH/Ow758ZjNJGXEH39fQ7BCMVuP1MCmNjmaeKiEZ4UFM8ThEwIXJj2UyH7rEZp3heXv/tnpE0VskQfQqhfPBpBzmuglKcWDy0z1Qj22tFJkCLiEd7bCNokLL4ZmpkPwKwBmC4LuNpho9zBSstZz/JB6V4XEYMxUJ0oulSlBFJFWNAIsxzM9mOo5QiEFYNvEHQxsWogwa/FbIrILiCNBPbCBEs1H3LQKoCwcqAap4kiFN0+mR1chjy5UBi9pIagnfL2+MK9yYmD/bVVeIyJd/9D72H4xNG2u4B+9fpZeJIJeUfcHBzwdL99bxOuXn4d9tiSt+Fdtb3IWCKa4wgEEANlk0Jpvy/c+BzRMKTGuYfC2fAnT8LqOhdJ/rvf3bwBH9/bhPVmkKb/uLLWiQfhdW7dCplDwLdIqB3/A2wfJWfURIvZYBssr4GAwvvOF0gLeVukYoH323OMlFgo/2R/wRX7s7wSOTfPnwur/LkCq2xgNM/Rxz1r6MTF0TRtET88PICjvX3Y5Ql/++Zd2GfL52NrkWzvgZECWmz8xG6E/A1ESA8I+95MGicY/jpOlzI/eSiCiWR2QWL7Y4z2Dfv+2AD4ZsDxAmyhOWbHxseehlUObBrwC7HNyX4/9MX3wKXDDVh2ro0muQ5SkiEOKU34RikW9NQvkwnl6whQJo2G8C6KuQ1Z00jTkvK1ooc6hofJfsFRnlLfLnQ0BzlpCTMEoGQvoBgskuS3QSFJzYnXTeIAvCFVxKwB+A+0/LsP7e9DhUa/9XNL8jpT2N8q5RxlaFtVJjhWMausXdOXLMi+ekYDVAcCqkllunt9Ews/Fi70+YVKrlGSpTK5PG6kvBkRWuc8D4CkG54mMZpMKZiKSmtANPII4W1O5puzJkRLi3Cep9TvGpxnshnL95YXWNrHv7+/z2Y+1+HOxl0gZgoiF/+he229o6CPdjagDZkSk5yUUU5QGvSp/Tpg5uEDp09zuh3CLhfJn79zCZaxl5AEr6dP/hGYkic9oXCHlQl/8+yz8G3rD8EOT9dNMcGhRyjaq62RzWFkREH7hATHQG9x7KbhnmWzc/Hnwj/PDVH4ypAFf/Za9mSDrfMe/+eRndDZGXF4cAwH21z0727C3t0tONzZa/f6/Fgb69w33/NBNt4UJzD44zTsn2P/eikHP8LIgI8BOMobIrOVVTyMtEyPgT6+4EeNfyD5+SbArgJ6kJz/nGSUeRvnHn8ali+ed5P/7ugAfuj5fwkv7N3kvIIF5/FPXopnAIpCn5oC8ooGUCFbhGL3n1GMtTU3ip8SZJYGJUGvGsEbbLuTY2c+h1S0IxU90JhtAlZWD9S9ecCCDI1Km4vdRufpvZ1d2LCBCqlpVv1nDcB9BgIpukmmKVeTPUnm9nhvLH0m0ES5LVFHnA9pZQJMIPngGBcgTefJJTak6DlBztSr7SBzL/JIVksEQBx7AcnS2Wj8wi4kfwXI24QUZu/AOPKNiJWQXdncgMPjIazyHr7fayf3IfvK79/eg807d2CfcwqIC7/BMLG1a4W2CWiphkZc5RoBrjTi5Qx59/bTaeCZg3CGi//c4hw7xRn49TtX4fVDG3Yz4HQ7064AKEUrIcjXtIX+9/g23sST918587j7+UqzwBe5JkajKhqVSSQ/8CZEtnhLHwgbwoS+EYhUaZvK6Ip84yBv+9gO3EvArdDR0K0CRvz8HR0cwj5P+fv83Flf/qP9A44wboNusNc2Ca7o+wmYxBRMYo0i+QqjSNokoeX3LTUK8S2J1ZsisZPkKyaL3xjlG3IJWn2/I2Y6gmbPp/t5lz9qkZAeN2dsRujMfc4+8ZQr/n2u3HvmkGH/98Bndq/wKmTJGRe174uEXkg0I/oVYEI1AAVXIyfEgmwESsaQKdw7Ua91aqsemBBrOmG9TxMZAZkNcWXVWGUGYGUqwTx/uHaFEmFAkmaYkZEkKZD8UNACi7M8wFkDMOUCoJ1aICajaVOafProMLNGnVmvnLCpHs2JWSJfPcsvSxqkad05CCbLDVPUsWw2GtSQIWUWRIr2Z1Jaogq1Vxciyp70xOjPJUFU0zmKNYWcDkdiIh/5yc9+tUjA5u4+NwC9tgHgSXU4smQ0dLtp5zTn1xRSo63WPIVhruAuYMq5H2ArgFwaDOAMx/0OuBJd29mGX793A5a5+Lf7/8aHRVUebdB+ewLhu849x/L4HiMBxzxtb7WNh5/Ki5AUkq79oKWAGBLTmkgOlK7q9nWzNrxWPWGfnxF7HozY8c4Wf/ffo5bQZuFV14DY+x80Xo5Jfq9PUZ7ZTvtGBNwIyJukk6Pcg2MsoMkDH/VbHZRRfJZUiCJ4CWMoUd87EyaNPzpeQ0/A/645sK8h7zXOPc07//OM3NjJn4v/33n+5+GTOzbgZ9GZE4XjHPm+K0QOj7w0sfUCSKsMiu+ntAKQhV26jKRnIjXiVGXDdwRljbkaYMf5j51XiQkjdAbdk5T01nhQ8jpX8SJA1L7/WM1HKc3KI2+pcgcIab02+5g1ADDBAoBqoTmSho4imStcpOObNaZOlYKu3BmIKu07dRMGpNA3c3xHSSfosP+vLNWx7NFl6h82AmQ36IljmX03ijxvyN0E9ciO4moT9b/SzhaMMALSGQF5NDESqAUG+V19OK4RhbQ5f1S91rfhkCdqDFKxfqNS4wJ7e5RMoQpmRuMv2v2onGjiRarxfgOOPMYHcP4CE/8WBu77//LeVdjk98lqw5a/kigpioK8J1uaNpnE+BdPPQxvO/kg2+Qeu+n7MpMUB76JKRqyQOCL0bIQvQ6o8FLQb7pGSASjpbG373WKATvh95zxryK8tXI1LAq5hMAD9EyVvX4oGKkQhskax9jBQMXfAJWCofEwfmvp6xEATP8eCOKfWw3YyZ+Z/jb18dxzz8D8qXXn7791vAs/9MLPw+d3r6fi7wmZJksdDPI/yqyJJYdBISCiMaBxGCJKci1Uo3mrFl2EkwcDLPvxUt9PHYtJzFKnqFAIVjl+E6OISV1ESBKa1fKxEb+uj1UakE2jdpg1ALOPuFuM3vAoc3dFby7lgCTYqQaqngA1I6AwZRPKCZ7qQT5i2pcQcY4glPIfgq7AYIIyVhyhzBmXBkek4mA1IkKgegWXE9Du6jHZlMbnze9nSQcgKXMaSaBAgfkWeQPCCASDh7q48pi2KJNghoO42Ibnc6Qmf4p3R4Jgmaesut0yJQvcJrrFsd8/u92tnVhneBng0/fY758/V5j4NxTvm+h9kCW3uZ2+NQ7ivfz3XXwORjxlG4Yxbly52sLs1oaYUvJhhMgbiFyFFBqJMQSHMptpik6A6KfT5PEPwnOA/B5froEizYVQFTAjOCM68pYUl4IibwbjO8jxNwwm9CjyWzJomGQokST6iTjfkOgXtPze4Cew/Aee5Nf+rHFkvzne6z/wHOv815fciuDW/l34uy/8Arx8cBdWewtubUNBIWFJotQetRGWxC1pUzcAMdo3NgigvAvi8iNGhGfyWMo1/v4VFueEPBex0OhjtzU5JT8JnMhF6sACJP+nwRpEWA8TqkUPIlb/LhZ5zNNAUKFwsqlBATiaWQzArAGYPqpCwnB6NxcuRqlwU+7OWaoGihABUpa20KXsVSc4CtMhkmZ7StePXR07pSAcUsx/f3uUNOWqAZfHEGJI/R48rUdQKiXVAEFQSQQTioCoqMzy6ykv5BVYwXhxoInpgwrDiMhCmOzVPERSpeBfJ0Sxw5WuhSiO0a/NI8zspX/kQ2/sz7lAn2HJWMNMwCHv0N9957KfnIVhDWTOZv65dO5+XJC2jvfge9if4BlOy7M5BLdu3oEdVjQMWM3Q6vAljJ72nNGaWBJQs2lKk8saDapiyi9IXQJl1s8peVE52YWLrdjrk4KwQaQ1+uffP+aw8jJyqseScA7KidCjE+SJfpSsfQPpryFR+IO+PxR+jwA0/BotLq/BeZ78G8596NMAXtm+BP/z878EN4Y7ju3von09QdFB/2QUyhEMxEcoJI1REphF/KJ4nlTYU7nMV1cFYTmtCr+S0U4y+cEKXQgzntCYwLEuSTNVRnvsSEA3dZWB5CxgRRqrTMEyFxO1BormlRSvCQAGZgyAWQMAU4QBIHr32rZwNzFzPVl1kUKXQMr/MsauHiUrHpgTQ7qo8O1XjQaVDvDKR5BSXjYhFicjysnDw/5ESd6H2S4WVRBQ8q+LNqykJ0HJWsaMvqCAhsBll9IdWSd1QLhyRTB+9ZKiaSHu89Ez9RsCBW8j5XvFlD4WLvJI0toYfPJdSvjrEagmwKUIsuzv7Po6F5QFdo4D+J071+FPD3dhrZlzZjFU2WHGXHrfpB2y1fBFluB934U3MxmPXfSOjuDW5autQoGMn7oxscqziTsBI+2TaSiPd+2CdoVkUBRXzMloogpIYx7XQGFQIaQmLxR82SSkxhWLfjdJUiEmPTayAcDE8IeQ4EehnWli9HLjSX7Oz9+0iYRBBWD/236/YY7D6plzcPZNT7oXkTUQ8Mm7L8D/9tK/cpyLRdb5H9lAoiAH9cU/kP5GXrlAEPz/ZfqfHCUS41/K/6Rzr0KCinMIi80gjUv/FhbI0GFBBpM0/rXvEFWlfDllKROrVu4cxxyQjiRWmRRyrIemSLgmiRIpP4BW4TUrcLMGYHzNbdp0N2G91r7vmrjqL7h+4SxOkwCVuR2KCUN63zXGhSO5ZtXCfiDGw+ZTgCKYdejuc0wOqeQfyHMORXZ6ikjGtG+LHbdYv9VMRCMa0UT9P4kmSxdGEsY4GJ8TpC7hQ8oHaLPCSakEnFGIupCUU4oh0BG8BGq6CF7/jk3uJX99P2k42d/JEzBgFvkmS+Xeu3XD6eutI1xKXpQXaMEHwNZVbnt4AO98/K1wbmkZdjgw5/orl1lnfwQ43+YGRKc5ks6HmfVEmBaF9EwHU4fZ35Qb9RDz63/eyhQlOmOEfwUqpr6hrNgjaVOWDOlRUu/wm57FnWBpSX3DjOznURenwGg1/mEV0wu6fivJJE/ys+l+dt9vX1PuoM4++hisPfaga/b7bA/129f+Pfzoa79tYRyWQg4cX6N1mUxNfWoGcmMfEfhD2rzIRDTKqGagmgeCPuExoGuI2TWjA0av2o/jlO5+k40DqbBKRVXwo0tpaJilRLnDUUhHAwsMU8KRtbZG/gyFBFDQA1BwJ8L7ffYxawAm+gC4ryOjlutyTR9JKYSJM0BiJs13YJ1CwTE+2sLFj6AM4lInHnTogAgminJJc8YnShPlkk0+TDl5piS8lhehLAxIrAx8IYmdOpEi/mGZHhCbCrkikGSkMC01RLEZSEFDaWvRFbGUuB364taLu+XgGw/xqyUE9r273flTbIXLu3tbXN7Dsr9Xh0dwKu7+dfeCmcbbFq0D1vx/JYfo/KWLT8M+V6kDNtS5deUGO+j1XdEZAkZ2eTTOIREgBJrVL8OV6pwGLIQrTWwCjOZbKEoIaSvmjHNCSvMuiIioLDJcJUVv44ySaZFbFZMu/BhRmCaG+vSEpW80Y6IWHYiQv3P2M0ykHMCFZ5+CRcf0twfbh5969Xfg5679ESyw4yG5TIKwz0dV8BXigugti0kYG5kkZQxNGiaUhCrWvrnAh2r0fJxA61dqXyy4QuOjArsxgVKVJ40+cgQnS/ejycQBrCX6FceL03UoWFmFUpSfzogAswZgChcAsWNtLXMp2/dTVmNlaAsCEVU966lGuyXolteItB7MpX7UDQPWu22qsn+xMw+cMqpNLjtM/vUhDpgUZ1IXA6C6fEduOjGTTXY/wIrnOGnD8bb2mcQOVq57Qm6IyQZZK44ppcVhgPrJTfr90ARQiwK4HAC+rxWW+J1bWoE+3/nzhzvw65s3YYknyaPEmGsRDUrPqZq4mxbx+AGe/ucX5tlHfwhXXrvkYH9bwowvSkP+/aHfMbudM1IRlKRKi1r9hJ07JXMgyi7G0ks/+C0o4AqVOoPyORYh8ioiEVQU+u7AGR3i02RRw3LqjxI/DMU/mfj0PBJgm4OeX9k4XwYrf7SQP2cyPPDMU9BfnndM/4OjA/g/X/xX8IGN59mjYck9x8c+GDy5E7bPc0zzo0T8G0nGP1HR4qeA8bTzp+z9j3lEdeDl3Oe87l45MyasBydl9o1p/jHb9xdrTYSp1HYZWxkVx5PGdDdysdBk3iUiUhx1DFG08J4xAWcNwKQPY6DmLRrhcUMaM0bU6hfqmLZJum3hZBxOmuNgscPNAn0qAgLoVBeI00hlZqe/Ke6JsMzkrnXlyoXY+wmELS4pRb+6+EkWA6GJJ7QhHTdAlcsVqfWI0Dsg6WR7hZZINzWKbHwsbUcyhn+Y+JPXf9+HwSDv/h9aW4cFz6D/qa1rnDRoXPiQnQijnC5ftfjibK11dxn6/+azj8FbLzwK+3zD9y7dgY27Gzz9WwQB2k8gZ240EmuAkeRgoH4zYvGu9OVGIDUyXibgEYEDkIa9pMCgbP8i101yPZDD/ERSya2JnQ2JEKJA8IspjuhXL2HHH9CYRrw2Ae5Hl9zXF+uAJuzvWOZ39sGHONTnYcd16dE8vHjvEvzvnOj38uFdlvktudCnEaapPTgUjjA5/I0UV8Ro6B8kMVNHYhgsI31VN05JyfJGg+sQprzAVK83U8r0OroJnNaORBKHi7O5NAZSGhZC5S2iNUNSmxxUMgSzNOBZAzD9ieCX0ZhB6XqHmYWvjIX4KwFBk05QlX1NKve+6w8wL9sdqYWYFUXISDYoJzwlLTTRWz4VBcoMQDoikKOJFwkjHUGyyyRL5JueWJZreceU7zlJXS4MSdtR44fSRhERMcc2ESPZDMWht3AyePa43/n7hqDnTaNOzS/ACXYatIX8w3v34CM7G87vf+jVAeFgQkwvyn0SNq64LDMs/b1PvBWOuOCPjo/g5kuvu+I1DDG54LPlLQrgJk+MTYDct8ckQIUcmdi0RVWdDGjPJjAEvaYgWZbCxRW1WVOSFdaN3DJ7GAgU2yA9lGY+TSQgendFSLv9IPFzxZ98mh8FBMBP/g6dadztGJ765zmh8IFnnoSVcyfczziKEN535aPw45c+wGE+5GR+h2bkDXyEoQ+lYJ88yGcknA1HMrDI/zsiZGIFAHLdJWX+lajfN2Rj1oH80TQtBdJUEQLTXsZqsAJCKV3EGuGowKNQR7I7vlVTBJQ1hTIKlYX37GPWAExlBJx82TVkj5m3P1GaJslQhHNJXTjzhp+mN+0TYS65Nx5GzSxWY4PqtyckdqUBuAZ4AzsdSciLKO7UAoObsBYFXGP5N/FCL8lqak9NWeJZx5WEMj1wOtmFnbC/WEfjJqLi6QmNE2JJiGzZ5OQ8cJxVLP/3IFjK+snfrgVsMbp4gol/fPXZY8menf4HmfUZieCT3JnVNhZbx/vwnz36FfDYybOwzb9z97WrcLC5y057NjJ41ELRFgHgAxt6l7lhzJcHReWLqZKIyqAp+lZF7oU2cApqAcRMOqpsd32Bj0Jr+9w3IrQeVTwFRuteFEkSqDgZDUAB8QdpX09N+ym9r+ebhKDzd58GY4SvXae4pe8xx/ievQBnnnoMmqXWA3D3YBf+r1feB79153Nc+OddEFJg+o9CY+UJvUbIGZ32H4yy+x35hRMJRUok8imvDlKk4pqTqMbe6D4n+YomOIuJJKx78+oWgaayCYZppmqELvGhYqXSNM6FmJrOBnIvIGoNubBCWECVHTHDAGYNwMTyj4GMhjgmD5u0tzZV6i+pXWra/U1zUkumO2YX+MJVgyrEwq5uPZs4Cu5QRQ0MlAqsNLGRIV/GE+2awna85N+qwBYE7y1XKg1IPHLE/KFhhpSIrTdhJq6gAhjBLDI5yQjbidNp/Y2XjHlvfycnI3DmPtbu134Sw8oPrKzACsv+bIn6jc3rvP/fhdPNwM/MRq1aNJLTFrUjlv1dYL//v/roW2DfTpscsHP7xdf5DnptcQkwtC/4FqJ2xZ/aokTej17vcjAiNyhEdSBc0wpvCNGlkkQHVFBLSBpEneEgWN9UMPZBUQzDasWa/rgLt0nksbAKcEU/FHpAv8tv2pwFCH7+bZAPRpvfduJ3j5dflwWWUp7jwr9y4YzjgzRkJX4vwT95+bfg1cM7DvI3Dk2h+B4mAf+bSLZsPf0pyypQSEDIdUBN4gu3CwiZx3+hCyr2/fe3/0dhmIQq1TR4ZHREhWSBYGNQf+rOC8AxRAJUw1QHF7BzbiEVfoV5DLG4D/RXEpQ8UkqkS6IZB2DWAEw8jxJjKhCltI8PRlG7cgSssOPlu9rg9J299LZvukK+6I3tB0tXwgqhLrPqVZOJEPGTJOxhbvtbvx5EKZ03z9EFQyqH28UHShc7omKXT5RFBFd4EcWOEbUREkTCXyvxQ1/0e0hx6uyLwj/nT5yGCSN99ug/f/qE+9lVlv39/OYtWGHi30jyHZCKhQ14UqGdYHeY7PefPP21cJIJhDv8o5svvwbHHLxjHQCtGGUUPefRFathgJ1RGPEUO1USBk9U2E8giCmeJP+jRvbzzQSSR3G63jcYZZ1ynw/Clz/8TSMahEZ9lQ1AO823+/oU5BPtfW2gD3mff2/pS6OR+/uT5y/AqUcfBFxccN+3RfinXvkA/NyVP2QnxZ4n+yW2PiFkcj6995fyvlHIOMAsywBlI+BXd2oan6yzpzewv69eIabax1dclmiqdf9UCAFmWQ1E9UsOom4yCafhQKCOMcSw6mv0lEGSYDoTAs4agEmnhCmqZdqLE2W5XSBj+dIGkLTBx/hszMqeTU4GJnFe6sWfJqKCOPG3MzpOyByPuCEV3uWiTdLPhyQCNgQy/7eJxjoa90vOg618zxRiBJkHrq178ulFm/qA2hEi6SkCEVUAkQ/G8/Iy8jt+P3E6FIBaH3nbBLiowRE8+MApmGOJntWN/4s7r8Mtjuu1sr+RcilNz6+RKgO+jT2W/T23dhr+4oWnePo3cHh7EzYuXWNVWq91m0OI6YQj4Tw3kgYnCEKKl8VI5sUHsSM1liJpSkK0hJDTrNLqSQQxoJi4wGe1J2MhTfADlLa9IJqBRu/60cP+JnAw/L5fWPwO0Lv5+R3JIjP8Tz/yEMyfWHV/Y9u1L25dgh975d/CJ7fbMB97b8GUaVQYKVEK8RGoXQz+CT/zxj0GRGwxyrRDjOcJqRGZIDcGJcVl/7Msq6lejHFSVjBNDhQzdbVgbmJIleIP0io8UgCong+KJa+JJMEwzwtA0O/LvAlBSQKcAQCzBmAqLwBB0g5vYMp+SHrKp2Bvq3jVVJLysGLZBTUL20q4FeQKPRqv46FaojeWUj+i6Cuf7+oISa0NKCRr5SY/JKxeRTFyTZMxSkqJhIUWP6xJYnHMiZi1RiWmCknaOwqWfcdzI64dKFCFcJ+9CCm3TP+ek/9pJKDPj2mV/f7Pnlhz+/5P7e/A7+zcgxPW9CdLQyNlTC7TIQ0XoiG88+G3sOMc76b5Nq+/+DITADl5z7r+QUv2G1KCoRPjXO6Yk9lR/haLZEfMzBpklnG2PgjkPuwKmcpjiFE3NVq0By3MH02jsNDyN/41i1O/N/VJxd67/RmMr0PU9XNyX8ON2DwTME8+9aBL8AP3O3NweLDPE//vwntvfozDlIZwYm65dVJUwUXJU8FU4P1ktmTUzwiSQiCYWCUDpIDIUFwHpCuC5t4YeGMUdSyGhrrHBwTlBUItLKTaJdA09gA4wWKAqhesAgVLQBSWBkcIyo1Uq3kQukMGcttiqoQqzD5mDUCt0Q1pfoS6jBeSnQAjG6H7x8wfuOZWR8WOn5Q0rDwJqucSTZf2W5p3Z7BvXgFU9DHGbl2dw1S5lqi0nWRJ1+7/jL8QmWQSJN31UCoCILnQYfKIR0Ul0j7gieeUEyaTokBO4gjS6lhK/SBO/eEzeci37H9LGJuzjn/87/MPnIEeT+pszg8/y6Y/Fq2x5DOlbaB8Kk9+EdYp8OtPXoSv5c89LkFb127D1u3bzvLXxRPzZyj+ubeUDNEJ78Xo6o8kQn1KZj6qLT1llrEY1wlxaifSaXsk7ZElxC/gfULNA/CMba3ph0juayB5+fcECtAT/v59D/27JsAeIz/vfW6cTjz8AKw9+gA0iwPoDfn1GPXgozefh39+6cPwwtFNhvsXYAnmfIyvTkvMnfyitS+JOF9KWn4l9QtEQTEkyCYAsUb2Sw0WqXf7/Xn0Uc4ByjqCYt1N00eEY2H9ixNTgSszTXdUOXWjlSUfCRVxtt2LalkvVleNKBQs/l2Osw5g1gBMNgLATHTe2fEi5Y5dFAlzGn4lqHPtSSBwejuPtbpBpMhzcoddhIME9n7VfIcyZEGsMSjP2a6pjEptuWzElWAAU1gHiULcIKkmoA1zab8a0jp8g9p4BNWeG4UhCCrkBLMGQecMYNz794LcD5PT3wCl21/bANjib7+PPKmf4Ml/cWXRHd8Hd+7AJxgBsLK/kbzQE1VUWu1B2N+b433D93Pgj+0cjg8P4MaLLzlewBC1jSzlBDJEYc4jG45KTjpCVvxFJgIl6aMK20FQEzxEJz4UqxNN9GtEfoD8HiDGv5WrgCbo+gljvkIvkP0IVJhP+L7z8qeW2T/AAaydPQPrj16A3vqCe43AzMGV7dvw06/+Afz+vecBuTlbH9hd/8hD/dKuV+v3nekPaTnfKOcHRO1/cgHMcw5ytQ3ljpak7ZinM+ilctKtTemop+uUpUD3bfuL1BH8U7lfReot0olQrzWxRv3HCW5/mp9kSHOjYk+gVm4UCafpMouzPKBZAzARW/NWAKaCacWtqydWEaCUs1GlxGOujcNIMCQxXZEsrVQx5ZM2m0H2FvTeYiJXTUlVbFQWJBRTPwqSo7pYIYn+A+ME1ITsASI92Yi/JQ/vhQv9yP+k8Tr6RhZ8f/E3AlJuZDEDULre0Dgh4hhyMQrppJhKPa+gIR3oE9EACn7/FGV/fb76DPp9OHXuFE+jvLMfjuBnNtjvv+k7Uz30QT0AhVOqO9YgY9oasd//mcfhy5dPwTavAW6/dgV2tregGQzc7j+8vwI0RMqpz+udxcVeSrkw8ji010JCXFCoJVLyHmawauCASNgehENiuG7HqT40EyGYJzzXvtCHAJ8m2iujCFdKEz+GVYD3X2iwSRM/P89rp8/AyYsPwGB9mSWatiIMWNq3A7906SPwazc/BdusqlhiO99RY9zUP5JTPkJ07BvFACOK0r7Is8DM+tc39qFxIEimPcHkh8R+G7JUy5L/huMCdsew64Q5mLBZ7grpm9xYQLfrX13LVzX/icgTiWti3LVlMsT4HpQ8AKz6kGIGPUopqQQdSaRDkiz+iHWIYPYxawDqAAAbARvqXBdRhqrnFkDFiRgY8agthFPKnXBvg9pevFPOH/XekTVPdP8bRSodBDJ/mDi95yUWhcWpQbFSJmlwiipGxh6jLLjya+MLsPFTuQwDIs/iDSRCd6Lntv2UMY5R5yQHWBADOQgF+hBNZMTe36XJccE3lkrG0D8feI9Z5ufPrMPcfOOu/r/CaX+vHh3Cen/giGXJ8weVBWxi0YPLlT/PBer7zjzJ5jNDON4+hhuXrrA3TdOulCTVhEAnCPrbCEU3NGP5rgkruq+8vIOS6aEg8YGC6ZFQ4QtRw+8ncxQrgjj1Q9rjuwbAIwHxtafE9G+CpW9M9mtvKaABeGSh/jk38Z+4cA7mVldcU2BfnSEjJ/+ai/6vXPsEXD3ehGV+Xpdt8qJdoVA9rGcUSHxh4g8BRiG2l/IGQCbzCelrTPnTDbfJmf3F9aJ7Nz7t8p8w9ynpMhLqug+a4D/SQSLNVHiEeSivYD5i0g+VGwnqPKqS+6TcpHxDmog8EpHqshD2fi2jWYWbNQATOQDGGE3gCnt+2RUYTbILPzPixCaSb34SDQFCLYUuPwOJasVcNxFGGfeMqf4dmryiYcGcNEiRpEPSpZ+SDC8UbJIkN0LhDwCZzr+JigD06l0H9Xo9ey/+HoKy764gps7lNXs+tQwQC/fAUNQaMSC4VUCA/Sk0JSQ8AHgFwNryxcV5WDu37n5+5XgPfpkh52WWlQ1tfkRMQfNhTpS4zqEI2EK4zTGz73rgTXCR3ed2OOr35uUrcMShQXb6t82nwZIP0giHvwgqIaqciVTAhXzFS59kkU+rEXSgKKKWS8lGCgWHIEz4GF9Fvd9HkTIYLHhRuPiF3w/Fv30NGm/3m2B/+297qUZ+vufmuPBfOA3rF87CYIUnfosTcHDPkJ0S33/nM/BL1z8GL+7fgsX+HKwww3/ognlGRcGPKECA8L3JD+Upfh7pSmY/Yk2ggo4ovddFhAHJxhzVl4QMgVyl3S/Bn6rcnkqQp1oXjpHyKxYIVlYZNUUBFgaC4lpH1HnY0q5AmVRl4D3mdypdSCXSIhvgnBcQO28TDtT9x+c///kZHjBrALqtgFspj/EXOYjGJ7ndJokM92CcIiFqRKpOZ7UzgyomP1i44FJ3tgcJWI2y0C6sRXrJgJ7uKSGH/6NPAYr9epSCCS20CIIxvnlycLs3/mk18G1xHfm9OwnW+kgQ20p1Q8aghMwErWh00uuhE+YECRD99O+OxUP+5OF/9JGybvpnedlc40T47755He5xkVrj3f+x9uIDyrke/ine5Yn/6bkl+O61B3n6P4KDnQO4e+c2kwn73rCEUnEXLnkNZjZQTY38Lf2NxWU12A+jjFlundMSH1TcNmKc+ptQHBpILn2VvIQQ4dsIPX8w8EmrncD4b8TPUnPQeGq9/brIrP61i6fYupdXLcuL/Dr0HNRvg3t+7+7n4VevfwKe37/JqAxr+rnw2wJ/SKME31OS9I1QsvlDwp8g9VGy7w2mSiH2V6Iw6d+UzGUUF49EI4DKD8PcxyYeu9j4BJ0x4tRlMYJ5y1GP25Ne+jglYR6LAEJU5lJdXQfmUgFFSs4oDcJCuckNjW1zq6BJqSSw1xvjI8dDoisNZxVu1gB0fPwwv0t+xEYBjoLvPQqTFTX5hvea0aS4VLBJNA2UXambSqpdlt2TWQ5rdxYcAx9SGRuM405dLL3A8lTADskhSTNEzAyMKDneWR/74+BA1zSqaPQwReqOkIpepUGdbhdZvQJmz5nDSvSf5ycLqDC4/WEgnZFm/895uV9wArRSxhXeOS+fZPiZi9Qn723AB7Y22Uq23xZ/FJdYxMzMGKOj2RF//wfOPAFr/N+73FBcvXnTQdUJsCCVtBp24+CbABONl1CoOLEj9x1V0Y8TvkAqMBr4oKYSiuIsCX+qAUCMpj8R6o//blSEMvrUvmDuExEC05pd2PjkeV6jLJ9ag+XTp2FhjVMVGRHpMdnPsvo3jnbg/beeh9+4+Vl4iYN75rnwrzC73xb4Q4/sGlG0A2FvJLz4jW/rFfkv4wUQ6QbC+CyJOEdmUz8p0W8i4waOj0FphT39tp/G/rCDpDx2/zelkw+VI8k4bxG5gwdpHS1r+8SkIerU6OcSQYV0YSVDQHASKOpL/GuIzYwEOGsAOsr/D3P5/xF3Gg+T6Uzqj9FDhgqfzW0sCaA7xzajxkNZaFFbrGcuWeFEE3a3kEFvHdeKSqD39PBjrgyoZPOEBolEljl5L/cdvrjf5c9z1s2N5W09N91ThNl73kt/4IvE0F9Eekr6hmo3nU541ACmSPFBQkW4yrlMjfCkd4hEcP0j8lp/ctN/zz8O+99nePfvptSjIfy/t9isp/E58YgqhDeHJNEH02zz9P8Nyyfh7StnYZefk43tXdjY22VEoe+gfxVEIN5HoQgbn2tPIunPROCdOmOfYvcgpX1RTZBieNNuP6wCWg4Gklb2y58DgIL50Sf09VScb1gJeImf5XKMyKkpGg5aWFxehVXOUlg+sQ5969yHvg3jy/Ure7fgd+48D+/f+BJcPdx0E//6YN4x9o+iE4Iw8RGEPIMgTJMoNgUkg3zi+1XK+8S035C0/ogrMlM17PVOoMU6ADv9PqbczGsiXHTHnMJSHMaH+6mV0n3CE4hjHH0xpxFg5xhS305ScWdqFml0/CBWFE9x5dVgsOKYcQBmDcAkThwe6jRtjA5fha8P5Yg61em4WNvz10+3ZkxABlVgO+WkR9M0+1j6AXRiezos1vjJmTIEkvyMJCdF4wv7Nl/kv8j72mfn5mGOG4DBXA8Oj0x03RsI1ULjIeSRe84xTlSOnIWofMUFNbASGgoqrlgaD6IIUkJvtRh9ALz7X8v4b1UKFv63nJD11SWYZ2te26H86uYd+AxD0SeYmNba8ubyO1IbzfA0L3ER/sFTj7KhzRAO2OP3CkP/Tjngk/pQULAxhp60DQgFxYNylmuSXwWi6vgw6Pkx12BhylHwf9dQioJBajRZMOzrhV2vtPIFpQBIhj69SK7sxcdlkZOGATbL3F9YXITldZ722blvjg2VrJ4fHaGjgePjQ/j49mvwWzzxf3T7ddgyh7DIxL71Pu/4wXg9PyqTHeMfniP+EUQo36Dx8b2QkfkoTv2uYcDkDRBXMbEwYkQBqMurn2SQWI7taWswfKPuZAV9rotKNx2hAKukO+FKSPVrCuZqJfn4p7UfmDZlSPiKYOFmiQnRkjxBpIjCIfZb/pJx5/NsBTBrAOofkRiCdGiMkMrLIm8g7mhTe0/C5S43+JhG21uKdyin4hdNBBaEQKQOigG8AbIxdawRJYBBqSnoQZq4UATeBD/8D+3vw3cvtpKtk6uLsH2b5W48yQXYfc5PuUO+WPeg5QRIspARTwUJCVseBlIzRWvE9bMRHuOBuNTIbAL/2ffkv8Zr/he4cTl7eo05AJzSx8Xp3XdvwTxPqceueKAIIkaoXEYdr2CbjuF71s7Bm+fZ758f4cbmPd5nH0Kv13MjZ/jrnni5DCRzH1KyarknaqCwVVQW74npSTmbn8T7XOzq5fTWEAollfAMCK0AoviKsRFoWiadD+FBJ51c4iZqaWXVwfuD5SVOT5xzpD73GHgd8sr+Hfjwxsvw7+69Ai8yzG/lkIsckbzOUL9ttEJiHwniYyr+HrrP9v2RxEfayMfEHb4pfif5L5AjoZKQxFYdccd4fYzdqsH9QAE0Bl2cxo8fOuPBa3LEfIsoCckR1ifothAOjX0Gzdd0AFinOqemWLH/sTQPosyeWihV0nvfqTv27U9v3rw5IwHOGoDORvsgMsbsRGIpAR5eIszCUhCj/lVJsJR1cGV2R61llyc2FdZaFXYMVcx8upK4xvj/x9jYTGyTLT8Sk90X/yZzJ7QXyaahzNu8ncYW+Hf/iKVan+OJ+csYul1fWoRTi0x82z/iAtBTBLFelGhhDFEWQiJ1LOWRVqjAUTONcZWCyigo7LCTvrjNAGgVCXbvb1GKR8+c4WPlI2QN+k/cuQyXmcV/iv97WCxFSbG7yXMIjvk/zvLvv/Pkg3DEZ9zwcAR3N7cYzm4UaqQMjviYR5hHyaLIbEEdyiMnfKHnJCklRVT6c5XWJ3qK5O7XkvaABAKA2eRPwtPW7vJNS+4bcIzx/PwCLPJ0v7S8zP+9yOjPHDS87mj4uWjH9RHcONjiaf8qfGjjVfjM3g0ORjrknIU+F/45d75ZVv/Qviv8OTMK+3dKXvwkino7zedF30R/fpJWv/HQ/e0gKXyOhLmXqUz+JOyyMYtl1iA2jXfLm6qYa9/mSSqC7iYDq00A5KVYUI5kwBZW7f+o7D1x0pCPY3z8cicyrD+mKAMMhJn0vg2ExqZpUqS5peDMPmYNwPgGgPbq+rtU2ii8ywxVczUQ6rpgKJw2Olj9WOvFKw0F1f06prL6IC30qol9qZLJIzlITZhSMZih5M1Mu0c/4OfpxzY34SdPnnF/deHUCYC79+AeNwF2p0t+OWf8TnukSIbkHdek3S919ULlBYYy97sA2GOSAtoHgIbivt1B4lz853k//fD5U7CwMOBVQB9+e+se/PLePVizxD9KTYTOccnaEz72HTam+S9OPAgXmK2+xz/Y4McObCA0z051IdkPRbKh8ftOyxugjPMQVxvBIyGSRtLPA4OfAErHR+GXQCKUhyCZ97TPWVPIszCwO90bYNRO+/z69fkiO5ifgwVe8yxy0Z9f4OmevzoSX69pd/rURvOMjofw0v5d+PT2NVf4P89T/93RvmMOzPO0b8N6Rq7om0yK55tK1O584X0mffmNgvyD5l/q+SnyBCjPVcDAEUivB2WLO5LGXb5pMDTGnRvv2+m39AifZvqfavLHKb6bqCj5/NFlXlQqFqbBOXBsm6L66/Aej91JI1yImuqw5M5vt2Pz14yGDmYVbtYAVD8CLMQXn83gRme7xxEOFZxPBCq9GwmiF3ilnoPy1CbUxBgaYw880QB8vL0HFnZdGnXAKpsAMnidqguLSraOlktR2slZmHyRT8A/PNyHf7q9CX+bk+/sxffCmZOwsL0Hd3YP4Xg4SrI8bD0BgsFNSEQkCfH5mmeEI14i/1EhZA6OfypkKNgCEyrmsv3vvpWWrS7AeYaq7XtgwIEznznYg3947yojGn7iDJJLRx5sxO49PUO25B3wwT/KhfE7Tz4AB0x42Nvcgc07m664D0fG+8ljrKsh1DS8bu4CRsKDgYSUyzcwZEi1OAhy35+7/ut0wkTkQyE3dGdC69JvE/icDS+D9fxc9HllYeH8Odbdz/HjsoV/wFN9r2+L/aC1743mypaGzyTQ4R586XALPrVzAz69c52h/g2WQx7x7TFKwLe3Mphz7xmn149+/dpxT6b2RRQgpvmFyG0fmETp/JQyP4lOxV5GBPYYMfkaGXuduWJqzTBUuAGVcB6AN2D4Q5UM3T/jgFMx866Z6KDIM5Dv7HhMOGl90cFgUqu7cUeQQq40itIIYy9xkwWg4BEdbGTjuzmrdLMGYPyHGW3bC2oEhQVXTsrPDWWRM0QKiVVkIGnWhclEpF5K8/OCtAfBFGtDrOXiSkOabE8tI38RoFr8odhN+7xzb6XrDIECmU/YpLaOfQSrXFR/cnfbveH+u/XT7lZOsqxulf3095lVf3jICXgmTGkoHnLa90IWrS6fX/fFYJG8KC2CG8leRszQgdZydm5uAEsLXNR4Oh8MR+6v/t3BLvz9u1fhiF/8ef67YSAUhHJPVMDn6J0ED1hU8tdPPuJyArY5tc4+znXfWLhMed8EGGnig+Jrk+JzSDjwoVpcCIJAdgEm4dEvo629sD8x+pumtdy1X7ko2+Nri3qfi37T/ptRENcIYM+FHmGAXTFi7nDEhf3m8T68crgNX+RCbyf8Vw7vwW3+noXzLXfC2ibbgJ4g03MJfZjnHlTS+WQgDyZDnjDxB9a/NOmpmfjEBD+xvUhNAqk+mHzDRagLJ0UyqonPO9GEUbyDmEMdNh1jrXrfSERwYSfQOp3Ia1PNVwTFujCRccZz9whq1uiVuF6oCqKg0KxgxQ4Ym2QXLPxA5PWqaRJxlnuHnVmBmzUA4xtvbDZdDoCdvhrU2WuUYWMk2NlFOhtVT+ip8qiwYtOB3XHfxcmNuYym3NLpPSZlsZsybEeTyXIkAAL0D8HDP11eGhH7ay/MK3zC/jNuAl4aHsPfWjsBjw3m3DS5yFAxMCmMSE9PGBMXqZ4+KFsZkrQ7caEQXgKIgkwXCibKZDt70D0/Whq4x+XpZzZvws9wzK/Nop+zxR8hY2ErB/6oMrDqgXvM9n/r/BJ8+/IZ9v4/dpn1p1ZWAFfXWp0434e9n7A/D7ulVvfceOezRmSeN0KM16QxyCMm6TFhtrdpyk2vn4ww3oe/3aZtBrx+qoRpvU5uxK/hFq82btMhOyLuwmtc8F/Z34TXead/jR0SN/lntrD33PPGRb83iM1KO+nrSF7IpvSozRdTvArpoRS1k4KTpKyvZP0HfwD5PotKgBzlCmsD0nR5Ej4MsQmgKUjt1H2S4xuv7uMZhRONB7Ac1im3HM5dNrHDMbTCVcyIy5TZjYdzG8cFHcmYQBwDMASOjCQAWj5Pr+dtGazslLZnFW7WAExqALbaE59BXkTh8tcSopyVCAneX7aaKjOAp/HSmhCujVNYemAFRMAQzFFC+rXDjINt5XgIM/odYWSpYyWq1sgwJPE761wQfpcJgX9y+wZ8K++Jv5XVAc8ynHyWJ81B1KTn7oyl7ImKixhGeB8V/Veak5DY2ZP2E/D09i0OnHmNbXk/srsDv8mF/zUudKtNe5oMEZT1qNSGy5m78fdoH89/v/4gzFsiKRf6nndLbCx9kISjHKJfBTSKmtcgFmQpla0QplNKGfPJ/lQ6SgZXRoGKqEnOtNwLPwnb1cQh/3yfj3ufEQxrXbwxPITbwwOe7vmTIf3r/HmH/73J6oaD0dChN61ssueapWUr6/PFOaTs5UlXwXufMJFSSQTxJLkeVqZ/+XPSU77g3RjRpo0iSS+9N4zMW2hAEU4h0S20vyOVRMBy2sfCre++xEB/tkAzqEESJV0Ji30/ddn9VjoK7PAMgWm3A2OMyqhi7BXPaxSmQ8ITAQljTkj4HYtoCUmRawDOnTs3iwWeNQD6I7wp+P2zZTzJxEKhJNN/iLJ3OZV5AIqvI3jrOO7soM7oz8LMbgI/AFUMbWZF3OEBhNoIrJxNxA4UyyFB5BKk8FHpfx5WAna1Yne0a3b/zT9838EB/ObBPpzhonGBIfeVpjXiaaScjkhD/pj5EAhTHDmBp+ufiez54CHQKCVhuoAc8c9vMOx/Y2QLH0fOWtlivyX8ScZ4eF4MZh7E2VS5xBefH9+8CnDvcvuY/EWroZT0ZARrgLJo3+AEqP6HYgEgLH6D8VFYeTRybxveekazTCVb3hZoy9c4YvKjldsdjtqv9tOGHNlp3sTnrPEpiS3jf5nXG9gk2N4W2mFAyETjKOORCU08NhOd2hJLn0g2AhotSOz+RMuNLH8h5YOw/8fcKz9DBhqt3U/GUqXJPhUYWm09Vyf4djrgUX2cp2n4gzgpNwAnjx/5taEW+EM18pIm3dEE1ENGDUMlGgi7IBFMyBZituoXIhwZbR69SKzM1nF83ULg3qzSzRqAsR+czbaBpucu725PKyOAs8SdKOEyoLLuw2UJJ6zzuk/PcGEwWUDGpL/MVw/YSfLv8gPUpECqGJlgYVhHBEV8cGGMKPLTwZMs1zzCcsCfLx4PExedktxSOauRsAQmWZBz7gJGtoJ2B5N0JlRhCRTCfyxkzTtvC1jbhuBYWL7GPTFCQQqjJi6l43O6wxP0HzI03guFmyiL800NJan1EEWZX5MRR2UkNHiXwka48sX3IAm1SoWlRtqUXWQAQLLudURYW+j7zhYZ9RYgGu+ESNrydaf6Xl39TMruUhKiQVGkg3c/5eE8mRcAUPW+1Wv2/7f37rHWZmd92Pq9+5zz3W3P2HOxPeMbE6SOEK4xeHzB2GlK2lSNlD9KpUYqTaWIKK1KValN1UvqTORWvaekEaImvowZWzYDtiHEKRRhTECEJJNQaN3QNrjGRBA72GY845nvO2e/v6537/dd63me9ax37288Bl+exzr+zpzLPvvy7vXcfpdlkiBfy9QycqkqbgqQptCjoKOqnY5V5KIj3CxZQ/gyJwN0vPSkRBX8OoF+P05b6DJ15XsP1irNVB8OKBl1kgW9Qh0am9869if0/Zo8NqZR7sTqyYyVz0WGiwLAjQcffHB3ZV/anHzume12twvY70Kl0QWrEE3BBVBco0haGITKW53p0B6fxtvWyv5aJaw1fS8zcxOlN9fGjjRaBaqoSUXxb+ACBtRuXHRU8EfpUcD6Rp0tOneiO2dAVecTqn/LWG9MFbWfUAGHKWn/ddVRYXBREBXgBJM09vf9VtGPh+hqZ+U5UMv9ls5dYAHma2I6qC7PKPpBdOdlUjE79ZUpEpNC7UuZ3WS/LgSQlL5/Aa+yKLPtn5JBKCcu4NaqX8/Gqa6i7F1AKIwPRNIyyNIUqjpJoqD1l1+WlL3yWgxSqS811L5CAaTGCSSB7i8IfVQMCgWeRF6vsvCCctlcJhQoiHjtXwMhP20W1LCKPyxiTGi4vnRmCFwfIuDZ1ALi/UyvXqYS21JrD7A7wSSOr3vApOy5NZzf0QiAwZ8M9euUUumwhkb71yvTUDkVAOO4zfX8rc/Jsz4iCoB2AnAxfj4fEs/ka+ZyHh8VbBVHDTgbk7AIS8LFbVkD0Kvvj7ACgU7c4IHmAaYzp4eopeLvI9nvwd3jeVRBFh/6WtbsDrW5Gx2576SXg3kzT0i2mNXhKMyEFhrbIiVMLUkkrWvlYwW15OiCUqbE9LFK55Z7TYesZTt5kWBGgWegGPmPspOFXrWwACL3647FHW2Q0sCsvRkq1LxhaC86BVtQ1ZO2a0JJWTN/X/wwlX/1cne1Xn2CBHsuiXJoGCFUSGvqSXeTTOekDNnVUonsQI70sULRo1Tp01r8NOuAJEx7qnhU0rK+sAUNjYLmjJ0BNLtHJLAy2SgStUY6twG2wTHq6lMFeei4kNMiJLX6g/NjckLJ1v+nFsWUj7Gu9FxtFOHUl+ioHB60J2eD+cEqzgnG5hjlXyat9FlAgHm1uMezDnn/z90K4OGHH44CIAoAHctFcfNm+n2c8Iv5wr+8AEiWbqoceNLsDRTGLFVDuFmVJQ28Q+IBnW52nPuSMf+hU2IbzACc9yI6cFqaMYDLzq3JYsRCCVySv6RPpaLCh6QPdQiPhaWbKqN/Aydu7oXI8hRStkwmS4Jm7AjDg9b2xfLpGBOUjeuYkhk3azVFxRFVSUgq8VEdsGoGQYnVr90NHble1a0uibR4CLAUVd76Z5GZXsa66joyyalhqmI0w2rpx85K2RTdMXV+ENTNyjMZBaJcUvwqSE+g+5Po6EXxNZr6Tsr5Ls8NZ9dGu8tXoMlmpkQtoCQKHYjpDzpJHFzZ+xGendCKHa93JtSiWZuD6eYBDkpfufCylUSFeU84KuRNoYMVBUA2l6SzgMRQnpOCmzHFfkNZHFqvgj1oO+tWnJxmbO3k2rX9vU9/+tNPRKaLAmA13vCGzz7xd//+nZ/LF9hdWbte2qlUGh/RSGpQcKxHsWuu/HUY2BA6PF06fGFtMFMFiMwbH7oNY8eC1JMu11NCNAbj3tEzOmvKcTk8xKi+KO6Jne4gEN/DwhqQXHWYfb1C/daBe5FpNmwHewAqWpO9v1JvP2nthkXkaYQc9dPIEy9dJUptMrJqPgzyerFWquK+bSFNdlLpQiFEENwOibUQWCYUyj0NbWMK1pG6FYlqdCAKH5wFaFenRdKN0q5H5KQB5bXX9rlGoEcK9whrXxrTrZHac2MpeBYRqjo9oF8AiwlQdddT1W0jtyuxKI0oNTvjbjuuQ2reW3AQPofm/pouqyeNlkBE8/5GAyqmmQxQQ3npiRyZJ3Up+hVGSv8dqAanAlGhnHx6OwOqNVej9glhErjc4qRdMZzMsAB87vHHHz//CnAuvqZjiKdAH6MPP/zxCaD+T9N+bMQdDsAYYTQ66otEK7AK04e5rgfzPfQteMz7g7PjlfDKtpxb1AOYDsjJ0fGb1xf7D0qElKG+JQO4kuN4LjtTCJT5TDHbznv1yX9vC/H5/P2LmWq3+3fWwr+YTIJmCteUILc7Lv4w/7vfze/+nWwbhlkMBnuBoi324/OL+fOLWVFu9zem35/v0/n8t7fz3979DPdf3877/91jgPhvYH4MmoK2/FxF2M9iN6j3bX+/UO7LdmpQMMzPE3aPeSv/3vL4yt9n/f1kbmv3eCfwIue/Ux9T/eD8HMw/M6vrbSE+5q/tfiaN+8/F87Tc7vT9i/n5urB/Y37dLlK9vZ3Xw3x7y89cyP+eH8MWnJX9WJ7j5T6W19ioUO4KB+41BEeY1YRYL8j2ulAkWYtTQkpOJgEum1MlUrJC2irLoQPWZfKLLKl62aj20SXbwxjzyJUUjB2xdHaEOUv0lABa7MfeG8/rN2l1zorYV5/68r/GwYyenUez8DK3hHpuQmhoTc/dNP4/OZm1KYHfnn7me77neyLnxQTAj+nieOyxxyba8m/ttqkZAzBpnW+3Wzv71kghcl1/Q/yMNW6DfRc5tAGu3Tj7skB0uPxy7AhHxKQ426Ei0ZPYWSdILMFMt2F9o0vq8/JYh2WHPeMAhpSaWUjtes1zKTj2sC2H+L59cihQxGVca/2XkBQ/Xr0SaJkMVQI4VV+CIgnt38PSPS8HsepolgN6mP3MBfCS1qZV/3eypkhYKTqFnGuiEYMF/IWUnA4IuqFNUEz6Radyw1zmYQIKCqmiZ0b5qADFBVMzCsEYQmNUKvhPAP5Qf7/sHySKHFT4ENp1CaQjp3k7LjQ0ape7xY8BClxLZ9HuL/lJf8wPV3ybfcS+eElJp9aAuWtSzwBCjAqODkgakpJygJkU4ADtEN7k0XotQGCV4ZITUBg7fZGU/TU07iyms5IlZ/Dup1M4AUYBkI7wAyC3n94JuU4o0mFPB9uppdmkDLUMLACqus3UG8XWCrSCjQ7yhj3VYDBpWL8F/Tj7fYEE9N3EocayjYYcNfircP8FQAySspesbMIeK7GAjmG4EglaMwwGAQ+DrpZ2t83rIyaLY5EVbrFZpE1sUM/j6Ag3UTlCyuSCxuq0UJRkUpa0PeoiZ8FHSIAUBKVT2/e0BV9HYLYKM6l5ek3GFCwBGDjIbuI0L7XpaEBIXfzUaOdrPYrCBlCmPksxVvkCY7muqMCumj5I/RjE503FoiD8rLoLoNyJNOAZCvCk2t3D2a3TW+P1mXY4KN8nABGdvE+2lF5XXZDJKaFtG+8ZBuEoiQFK0DJ0beDaB1AXr/CcT8WNgEYAANrlcpHHXk7qk0wBHKpd9acjw0UBcFRshs1v7jqOnKcmLfQ90lfs88d63JIygywgL7bu2kLNhgbslVy4LF2lPrhCI2gmjKnjHqgsuo8w7Fq0/j0X0OX3R4jOncuYdBa8oWXmL1h1YchjyxcI1T5x/EC671m4sSFQkLrlkTtumi5P0heVzXnznGr2wSiAemU/jCQhcu5kQ5oRNehnSipTPRThSp/Otyu06GGeQ2GYnhT2bMZpLPx7V84VxkIGVl6KGhDYKwhk0SQxAOKtU7p+ZV7l8Plp/yZFjtS/bxfkVZBI6tLTomobHCzYAtj05Yr2HXtA3DMdJ+Xnfi6L6zLWZ1s/QBXk8H1CZDPR4BO8sgPORdJC+khjZcLjpIqhdD1gkb9dTwHbEEzXyWmWGMcMLMoP71MpVACjAEhHqAFm7ugnJznUqTWfxkhulTzKZrjIu0gugILgjeDKe90H/q37iujEwrRi0ElfQgDHHEqF7986iUFpuM8SuJ0Vh8JPmBMBQpNH0d2ox+UKRFR0/dmVN5WiTfU1QMO1wGJARDkOXgo+uJMBNR2g4W0AmvjZSKyyoWOpIod6fJ+EXjrMGHcZSS+e9IqOvYx1oSFrMoErFL8qmFKrdLeo+pHJustJ4F0SIFFST8qkel8VE6hgP8mRYVI/orp+eMI9lhljdQpMwccOIkb1olTagCuluu2VIep0XXXDxeT0OHP0gcICSFd1NaQUtGgMrCCYnM4ZCUA2BU062oqAB0oYJdEN041YRdJF0RJ174NBjhMgdD5Yfxa12D/NXiP5ZzbbSYZ7SJ9MoQEQBUA6QgwI461PjRfDrawEeJatTjMQUKBaxG5ay8lDUawWSpQ6QGipVWzzlEIho/NuE7x2Sz9mg9XVBhyUutlHdiTlcUJRp9i+rcUIvxYOarpqR4GLaAfrubD7O2MSe3H5d5gsJ6tMFoz8+l6eVqDC5RQgicNC7p1l54yWPkgxOWdHv8TwF0r1g9QmI520ofayEAXFSGt3XGl/cjOjT14oIFuzJpHPlzRKovYSKqJCNDtpah0BaVe8lYnZmaZQ6BEoCmaZSsj1jF4hVH8OPSlolPlgVmJIbdo3z50tbquU94p4V3I0O+Qqwi7f2RHSTxZEY7XxuQqIUziWwh5B11WU6iKAUglgj4OfPEtyrBqUlQkWbaGj2RdyE2onXgNQpl0YBPhvqBLZy/h/b6I5pEuXLu/O7ixB/sSlS8PvpNAAiAIgHaEF8MQTT/zu5SvP/6f5Urr/ZLPhAolT4Fhxei7o+aLea+ZwFD+LJlGwSfxFBMjjA1Mq78PR+qcrCQBnZJluw75UggOX1pcFkJPUnk6+xccO1WQrBEmlcKL09UaqyoAUtp/qoBDKezQavUVroOFgtGoLCZZJDZWgbGMpc6F96mk6+qUaglm/FKCl2eKjMXYysq6AgcBpA0BtAAAhKolmtcQksSsi4ZRkOhrlBLHiANWki6avtEI7o6wd5ut4pNfr6vs4plps6+ekw2ux9gyoax9XdbvQIFvBDh5RIitamueD62GHjlAIVuBV2kRqCn5F6hfJP/UsxWUnng7L+HnqYIccCOGomIqVC0FtbuXIE8ufGAekwUB+IC7+/ftm2Etk5x88Oz3ZqQDmu/5PHnzwsc9EhktBAzxmovXxj3/8yXzu/X87nfVhs6MCUunTaxCN3CdKfAqcWTvV+JF9qyxXeZNaMtXC1J01A9Ztu9MKK1DcwIzIHpe5rgS0CSU2YatalPQo/NZZVf+Ks5v8mYUqWD5noZTtqWMzxYzV2W3nNCdMbeTtyI9y2zPlazt/jJX5qBXnyJnCJ3zpIT5YPycovOuFhS2k3ez839xb4Y6g9ro3j31BwC9fo7C5rc9LfQzq8TS3W/+d/vbF3tNy/3xxT8Hbfz7b7i73l0KOlws/n+K2Wc2EWDX6t0k83uVz1jH/cn+an6e8zeW6aLETiqZHk+i5nx6RkrXCAwRYtAn9YKa2yZEdus4xdoDs/qxcz8PKjEvaL9kpio75PLngv6SEkrobiRVfM+itjLFPbaW5nbMJVNOZBeiXZulwS5dZJlYTAPDk9GyvZ0l+6uGH0/i2t71tCA2AKABW4y1vectmvir/z+lqyoBATjgAWmtNiVyVncNA0cW2Y3Y0yuvQI73ewcO1dO7YBT6ry1wUGOVQY5FBTkWABa79sERoJ2HcUvXzvUQpEulgkxf2vO+ZX19Q4zMHfFuSaqoJiPU2t9AKfjQFQf3anMBYE/EWpdZRCoDSoIYiCXLmqy888qVI4FyslN8f6u2O6kMkQYqCBqxFD0Wy3P0sRBJdHteeK0+xb9//zP5/W4w1Ic90uLGwM1Buf7kGRiadzEuxQfH4JMdfaCIwqSJkm6gLpMRGXbEWY1TOfgr171S4pWgo1TeLEFM/j4vluezSBaaDB9J2aqh/PCpPNm6daT3HwnTPVmUHgEqizTSnO5XAYVvBZ5kyG4auGouVsYwAKRo9FVjJbMvNXQiB+vemZ/Xs0qU8ATjd67gM6f+afvrnf/7nI9/FCuDoy/cfLCphpyen6ZlsWytQbAWYpYlTw7wDoN4FU9j0utN3Njtatto+Bxw/520l3UFAgyPwAIMW3ayoO7CbBijtvDoGbrRCy2iepnoaMRZHO1AfnQtQEMVuYf/fA+wIu4+f9iDtlPr3hONShyP6JgtFS5oZIEWRjPMZ7d7ZZXjSjG61y2Di+j2reYGKYpcchzuJLCfYgO3sqJkdBBhh2BLJ07Kss3lrGmV/E87axSW2OCI5tP4Yaz589s1igKM4hNVHT7ifPaB7+vKyarI+2P2+julInE9Ll+ze7+dARw+S3klhFJYsLXApCgZNflkMWiAURCAtxMd05cqVnZ/b9NWzk5Nfj3wWE4B0O0yALAL46+N26lm4yUBAAXCyQl6GTmS64H4FvFjGNBqBDuKXruOa7RmQjhjPAYdNu3uypDK3Tx8j1BfZSURLB1917bXh+KLiVjtf6M6YLEIydnS/+1kkd/RfJwd11LwtnSZUl6tMgOR9UZ2/fI3RLcrYvMOqV4JaOYjnchTeUqPRxF9+divG6fK52T+2sYzx9yP9/WifYpQvH1t9jkazbpm7+/nvj/PaYBRrl3J7QplQrnW2dsIjvRVIR5mSjoSQD0mRz5mF5EinPx/z0Rltwxppof+3jYSxGm2zFdLrafqvbdyRPPU8x9QDcAok3V1r2z8eSUjkilvpbcwTkfoqIxhF8QSjs5BclUWoD1SqrKUJ5i9cuXx1wgFkBsD5JOT2q9PX3/rWt46R4WICsBpZCXDcFwDb37i1xWeyocTdeZ80Q8/oou1RjGlY4efCMkbzW9hYbRYYDJJLFfIRQmgHhjQAP/iUQ6au20i/O6GjbOq0sFBeBILOR+/Qt2cKFI2JzmbDAtwbdROP/QgoPjkokYaUEg1zIQCnzRXdtCnCQP+wS9yvMWBt1B04XhFGMlw+oEXTu9RHtAQA5QVAUZAwOcnB6eCFCI82AJIYFu0oY1Tk26IQqRlJ09WiTArBT3ddza59JZzGtvmLFLJ5I7VDjnn1wSqr3YpX1SkTYQBzhOukhxUKnWW99yb38rIfkqFcNk9iaqU6j1Ice45iV+yPVeBKPv+w71U7DKCcB2i9jYGqENjZiw8neQJwdcxMgCw8yn9y48bZ/52CARATgKMX4Rks8tGPfvTzidv/Y7cC2JyMEw5gJDU/WyhQQblysdBRlP+2avShLnDpI6fHqajUKIXoNvs0WzN7IoCFf80vDyapctysqDZbApdxMCoCf0zV0GXpXK3DnhKHEUC45b8VQA7OTt6ACWl261sxci4a80uXC1WuaZ8DtUcXwMUkVfJaKeelo06srntS0qbgIlCfr5SEJn1nV166XVQlvbpvh8Ab7G9/Wx47K/YA9XHsJiQwgE2I21j+Fuptjs5engI7kNTrrGCrQmtf+MgbCIwCbI4GMMtkgLA6WwOOM6+3HLL7ZEe4nl3UbCv9I1/fxvTDNQ1YXwb0enAlpS+lsGkmGWjkCV2AAW5rLYGOJBAPnBMsTpJFjZOYR/l9LwUqkDVUcQBKAnKdBmTKXzo7O8sUwFMOO50A/Oqjjz76VAAAowA4Ot4yg0Xy4fJ30l4ZkGdnJ2bDi3aHCHFRQ1ygXWAeTLK3qwPb2dBx7GIjEX4IUPRlJ362u9JiqGInE7TDU86AM80IqIC6sX4N2nBoFCp/28I40Kh0m4wsiEwlesGEkt9fqiyaQqUjFqx97oupktyvs7x2EiAnlZmVvr353mjBlKxueKMZv7NZW0A761EWZPPvzghyC04k9PqD0Al/SXq1OFi+75V2/d09qR9Hyz+H0vLn2ipbTU70TKMlA8DX1XVFsZMq8+vr2WZTHEid6+Zc2hsjHeTtDIqV00wcy568TZa4jbd+xx6os7bUJj1J6FlUIyUP9Q+jcSHaerv6mPVDBvF49u6jY7p69creBjgXAHkN8LEUAMBYAaRngQPIGJJfGEf+p/lgGs7OLqenvvR0Heeaj33iG5uTaJhR6upA45rh59Acg+OydYayHmhER7o5G2znsjjkN96z5TTG6BYkNqP20DUt8XjbWh658TKAABkau+JR2OVKLTyI9pzNyJwGIa3XL8l9aumMbJd01w5r0VkVKAKl0B4mW3U+OMyTxk7eyvbyAFpLyCCXsswUnDxwLSiZZXSAiIu4EzRmjVwTu5aF7EJtG49IVRQOmPL6HoxlLvvL6YZXX8GuFNrXC4CNi+gHcWBINr+elDLSFHZc/fvRBQFTQ2979AQ21yGaQsndMKwA/TxswuB4nOhpJNq3llgLQtYqlG0plOthXQLU4qA0XGIicPXatem/NxcX5+ni4uYvhQRwFADp2eAAzjb8u0/fuvhMXiXdfTZxSndalBaBK8f7Vf0PUrxDuKAtqHbQc+Pr1ddUhh90ZIS979VipTrSrZ9/WNkHwvEkMMWFyEJjGfNRY6yIVivEAKlpOriSUGDQ1WiV6bXYLdVKl6aZSBQFBTo67sbJZBQ4BVgJYEcuJxmDEwilOxgnNYo9LeYpSVO4sYMVYW8gy4NDHS0uQ1NDULtJKnni1CrxiZOcsEZQR2BNPDc9b28ND3oJxZ0v1kHAAaEb+RqZ0m0W+LIOgg3Engf0taFlfMd0uAhpgab+8VPePKO1ilgr6D2US1LkE7D/asEUDEjOF5i0gw/E9EyIBI065wv0v/H4XcB/RkVzKQ6m83Xa/1+9em1y1x62F9tPXr588g/kmR4RK4Cjpl7ZGngz4QDyZfXLm3w1ZSDgeHJ60uwclZa9rE6FgQsa4SAjctEZLDefmZWe1M1Xf6QVHrjNdcCKRCBZuylh+GK523Kit6DPKyugjpBHk6D1ssDZPMzP0VaucOVYGEK9D0lw8/Uwt3SMjT05zHx6sRdFNX6ajSCWfbmc1EiRGwVio8YoLHKtC6XUaEAVm9xyv2cBHA51j16eP+i9+BobRK5UishT0reZnA+CzYhX2ysPBfdRmArsS9w0X1faPjTdYuq8gdgkopL4YJwbgFWuOxpMw/y1ITUS0BL057N8+rw52odDX/SngON4YB5v9xqwVITD0xPvboPHWxbJs4nQybl9nmeskHiwQPsy1fO0pf9Z1FVVSGQG/13ODIDLWTRwknPhL+XEf2s6y1Ps/6MASM/CGjg/QT87XXibLAl8+ezSvi6HFN/oLN8hOlDQbPfQONzXQkE6v9HVmtcpEsek7eTPCtMqm14drxgbBDLp03QsUEkOIkehYkhdPayWKBZwRqPkVhKk0JXXh5HULoQrwrR40Y/qQ//FwzpLWuN8TBpkSImNsAXTIdrasaexx/Zs/fr0JEUUkDTO0baQGRvaZlLgwPWVD12roWQEYBTaVZnC2bmDeD0tmCKlHiLQIdrq6w9W4E/dL5O9eUBIp/N6ssNKpJl0eVUUxP/BOP9VbhxuG9rTIR+qj0HZn/XrDDVhgqVJms4E4szhovSXnHNT4wD0ZJLpxo0bk3rrsvT7KXmWR0QBcHQsnNGc+P+3i+3FRb6gTi5fvkwoGUoHswt1qqpEr5H4yVuIllPXERdr3v3wDohj69zbqYe5eBywWSGgKxompZPpmrAkIR88iqLC5+DrW4BtnZRlHEVNAQ2qE98v3xv3HyMdVWW0Qj/LROBgp0SaFMOmWxoFIHJvQb3/qGhA1sfjqc6OWh9fMhYUar5MaFItPFiBcfsJh3gOlp+ff7cBLaYeBXTtcqMLc5OGTYrzB514mFqBKa6mqyOwrD2YCvtWtcmdsvTm5ewJ/Hbtew9i/2hMlhYWznIPD8r1snlU45GEQJgCZnEgRGc1IFcaZYVXGAHtYyxkjNIM7T8GZcQGQcGUd25I16/fmAZRm/OL8y8Mw8UOAJil3beR0aIASLdpDLRDH/30T//kb+Qr9e9PiNKsLT1mdGk+oEflCWDamDKSwqJR6h1L8N5QSguv7IsbFBiFBjq5agHMnu43cBBhjJ7ADdcl0WulXxONwl9B/0sHfV5G+xQ+8PNBN86Ju+rXj6ZrnwWCpMztnOCWMXxJiL3zEuvTiISe5p1zi7ZWES/jcihKnwEa6uKYWlYAzXRilN8ThYBdSdDSJs1rVYu1ClpTehW9zpJ6jUVXYNqZ6ojKDL2dgR1JQDr+pBXvHRwYlHAlcRuMjRlScQ3Gr9Q5jxjaIB3xhmrfjDSAXnKVU9idVvDgOUB9drHD9JOqVXQehrIAp4BdoGFAQCgeSvEfCPU/CJzPZPl7eRr/X7k27nVY+Lc//OEPfybG/1EApC/XFyBf2B+ZJKV3a4BLl+b9cvVXtxUwYAQtYJSs7JKMNB1RD6lvnbycga74u10x1GO0PpZE4KHiu7KqENoAlcfvrNW1qaJMGzCnLLzxsdc2WLkwcw6ZVnJZF/T6Qa55I1kRHofipRI9jIug2b+P8ueGHXWkHcf3nOGBRv1OPQqnMW6kcOVYuzw/qJbWSF2H+PZ1pftqeW5/FbzKdmyN/ZOxTNpoilZ25C+OPep5kLvuc9/te7kdNuhrGB1RAfpM3rawsCAJqWE1yPeJwDx4OCBzAXvXtSdB5OsRoBr9yCLevPfqE2V2cnuVlBZ3AO2SkqDR/7JY2P2tob4OU5n7ghvPTyebYebC4sdi/B8FwHOyBthuLz6yPT+/yBfWvAZIeh9lZpUV5ALRKcIRPoHwYmfLUdfsXX1iCLSxVsK0hw/XVwD021QeEgvsqAw2i0p54KA98NYnlhU7QKTO89c3MwE6Rz3o2Lf6iXx1ElLcEKlgDNWNro7WKVTm0PODFGBBaSu5B+eNBeewiCpRbdSNoU2npiNl+zi2Ew2aQ5gQ4jtmh0+90vCfrXoBoMllcNRtoPb8t61ZtTKgYM9Q6FDh0O4hXPydJwfeo/HBWeu5wxWuqPdQFM68PavhtT5Anm9oFC/E+3Ctd4BA9EuwqW1cACWtZMXSIFDUxmNtR5meJrPT39tkobbnPf8F06cnmf73hUuX+Ldi/B8FwHOwBnjb8LGP/XReA6S/vfOYPjsdJ6UpzvSg/QU+zKMqyUNfznArugFx+LHLG68TMOsDD7fxtaI0TUrgmg8ItRMbaHzOV912pBh7xfMMWmwtmUaAByxQu+jxch8hpgvouJgKZQAa0R5qYaLe31zcHlHohXqgPXqH4pA0XQyiKyzMCVNwOAp3tFcEmRxbo8MOs6zJAkVkqRZQEkQHWBU5qGKL4rp2R0LNrETsf8u+2FsUWK7HWCYDNNNrHoSv9aF+ycOOOOCU3u7bneYcU2AcUbBw1XEILRcGgguPvvGPVI+Uz8Dg3LLHuJHFgFLaYAsQrKKKqMUitfNfSvZ80Zy+ovNvKIDTZAzy8c6iAVmrJV2/dn1aAWyx2Uxf/UhG/382xv9RADwHa4C9glS+xh6dLvphOOHly1dma5rlTaCRWZxGuLNkwH5MB60yCnPhL7suwiiRieNkZAXiCQyAHSUWVbeupmk7CoVnN7rWKTVnKHcOXGxGmWx/1ulU7ch8bUtLmM6XemLB0oFTWcsmCpvj8Ti9RBdo1GvOaHKJGgkkBcIbF/DjmAo2oYvlOKr4El21w69Tz0Xn/nOsr2Xd3fij+/o6DwdaQX/MnRzHSE1Cp2AbOOZB9GWX1tz+iE4rbncYYqph9+3svM5c19ddBRbqTQyrvTjTykcFsZLNpda801aYwavDEyhRIhT7aP08QX2044L9xVWKXrXmsWrmKBLqhfKHvRsg9pp/tXTAUNcB+cbvuOPO6fvDuL2Yzr73RuY6vv6MOMK98o+//o/feXHt9B/lCvOu81vn/Ow/+wwW1HZRhKNAW6cZ0T1f/OPypjRI7KQkSjn7DdiTfqwcdLPPa7jEYKLt3o+ogSmFgtIBz08x46O3q4fgS1vkMpjS2nICXfxcB1EnQESkz06AL8NsZRGhJifS7HnVS7mDO2vtbGnYD81MGbfhs35EUefjSZzkawx9IEiTPJo5whXP6mSmXXTaXqGJYO3u8eWQW9g46HbVM9m3DajGQQfWS95zcWC9ABohgOZ5Ma9ZT4fg9hQ9DlppN1JWbC0HGnyxd/3vzqShoPfL6QEp+JN2SP8sula+Pk1cMeyT/QbVGngYFmbAXunxLNOzH3jgm7NOy+mQ3f9+7W/+1IdeHWkrJgDPVTCDAU9+5u/8zOfydffYJAp0enqyvZKnAFNyx2AZSJq/DOXUBsVJh0uHhWtouquKB3QMQTyA15GcQMHHb0Ba3UNrmVyMjvmJryTCqnDSNENenuj35CI7oI6WbfJHWlc9XKSV5VjTg4mxGVGw074lr/1WICljkadR80O7yjkozN79Fp39M1aOflsg8OAVtOpxz3RA1wHOy8oG2AojEnN771p6jLzUUG69p4grFt44oLSUVtD/OETJM0o6yZP3pF2Er9YaOEjJ9C8t9AyR4Gj+q/sBd4UB85DKOTf/O6SkRv5DkfkdxEsgvVb2n0/j/6n7Pz05HTebXBxshr8+A7hD5TYKgPScggHH8eKdk750TpgnV69dFUBAaIcqGCRrgz1G+4ZBShojC6efE4Nps3us3O8WwLU+oX0WK7JlytFZlK6J0XoMr/W9P9UkpHeYoZHjPaJzpfe3URuxQyMK9HbS6x727CSJZh3dXUv0hyZIt4MEsxMNc0Uc2koc+7U1ohm0jyDdjffxnT+8TO+iTeEnRXbqk2drssVDysc4rK8LZVXVnVysvZd8x4IxHZKKxpGXQsUB011nld6fZgNa6H1DPQPVCmApDIbGTGiiuJ5mPNYdd945DUhPLm6d/94GF+9PAf6LAiA9x2DAyU7y537up7OuND86jammKcClzDudxvxgpcDsa1ZDtYeQthQ/1/4ADlrzFM+BbqdMZ35wfBdwTGdF9jtIun4GtJo1t71/UsQ8CI/a1KcZLkYl3mHuK7OxKzaksNBOt99b11bCRnXdo9fp0w6tHVdFrpEW10R3U0cnoi+WQ9JdMTUKgrJ9Zjoq7fTIeLfnRE+TYLTYUpNX2ZlkOYZCXClUj52F4DlfrtIX8b9NVw+se/10SrZWtdRecf3CcxBpBuZ1MQ2U1PuHtlOHPCOnYmGYuv8x3XnnnenS2aVtpmin4WR470c+8pHfm7v/AP9FAfDcxSc+8Ynd5Thut391Ep6Zjsdrk+vUYHjUyczkJbo1adUsu9Qt9qvov+mZ2uqiAfqwM8ZMtyn27aDF6I0uIZJGCxnT+2/r1w7PxnTlQBPjfkeMcXUGCkf/XJs6zJh4dhTTG9T3yvxEovrtypbsWqn6o+T6pPWEdVOHNr5UR2w0nJlaH+lON3po98/DnX+r6UMxz0Ejv3t8eVrbxh7l7tjbcc1u2CvxnNUCeiMCrmfm3rjBG7F51zmOWLRYtsGBCgWG8gnXUNsB/Jmd5NLFa9pfVVKVa4RpxTlATEBRwX5Nr5T/1qXT0/TCF75oejedXGzPL8bt+INyYhsRIMCvCCDwLf/Cv/Txzeb0uy44br/wud/bPPN0tgkehrpLXyRdk0CeL6hv0dHtf3yc0f1CqlU4kdE9IyiAZAIXtND3rCNXN6fz+AJgoe457qxEm4FHB2p3ex0OD9q3wrORpQ8mhAG3Lc8PyVZNzZiY1S8eOQImC/SM6m/eThqCK7N7aEXg8zxRPSyY+lcUOrPkQ20jkyPalFyXvqREldOaIe4KABRCEJDJd83x9kDH/S30bH1XoX7mWl1ts9uemd1py+FCkUcyRoqroXS4JDo/zgP3HeXXd8q+gD87EIWZ3Psv+Jthj/7bNfW7ZJ8/38wlgAQBDoIaOE1gs9Nfuvfee9N99913gWFzkrVaHvmJD3/wz0zUv0wBjPF/TACe+8gX1zDXxW8fZ17L1cw/3ft9J5W0JckWs2KbEsaSWQYQbwp5lmjPqwZKvvweq7MgLGS304Eh8cjyT7jr0eMTcXWwz153f0isZRGkOSb5O8VA+/Dgqi4YF+PKbYCxDEZrZQMXG5FM8qeBefMAHdxgSFidXokj+GRdxzfPIU4wORI7O6djZPa5131IjqE1U4OwqNKyOHJF5aADoD0L3A68713XwQ3QeZVqsW7vjy8DfkxtBr2aQA9zwtWVWHcChZ7eR/VbgFTzO9rgStr/ULv9es/cYJI/jFjpkOYELz4WwbRBahzUacIwjxPOLp2lu+66K6uyjyfnt26OWajtv55u88EHH4zR/23EJp6C21oDMGUswKfe865//PKXv+pN2XXqgXxB5uHTdrg4v6Wq3SJ7RyQ2E3dod7MC7qWgtaEBHavJP+0RiiM6Byp97cM5hNppzTLrcEyP1moSwmAVGlbEqp2Lk/yNcRzQAqXbRk0KJu13L0BHDAapuzzwnhepEXgQTsbD+2ppUGSBWVhrbD0SuKsRq2+VCWYC4nTzOyEsKFXKlkcOpboIB7pIpwzoG/z4HSqEKc0xiDa6G2t4xDcDuu1oD9BAfK0XAFy4QYJtwRwvZ6ypK/pkvaNImmsnR3s/4ZCAeuUblIrf8vpCKKbufneoKH/Z2e9H/rnjT8O8EljWAKl2/2Pu/u+5N6P/78i7/5Mhz1Df9Td+8sfeNe3+H3nkkej+YwLwFZwCLFiAxL80mQLlSf9w/fr13bhqqXQHoWENKU/f+ADAjLihaICJnU6ewlBjobNZytKMqk2GogPg9uB/jUD5nNrAvs2rVOcDlMc3zH1Ch1F3HBagr3qmAWHUdreQHRwaKmUtRny53uRi+KRQ7niYXbHcp8HBUhj7WRgKlVWhPvz6rcvVykrJBY+iNZDCod0OtcccDljlutRQxzCqvo5ofDZWnwboTQ7cWQp9LD2OoTFK2m8d9bmeATjenZPWrjq1eJryfltR92kox/AgHFxfMdA4enmwh+Xomb8x5NdrGOazZ5jR/cP+TBjkUWVQ/9IBUJp3T7S/K1eupLvvvjsfv7vd/82zzdl/mWL3HxOAP6gpwLRn+lt/82/81v0ve+U3b07PvjVfrNkueBxu3bq5LwSM8AqSOSC0cGbzc5CCG/A0suVYYI+KXxIyy5uGRakLRXoXRsVjTQtMjm8dRD4cQx6rK9P7U3RASHwWoJXVYgGqKKLgUdPpanR7JJH+nWkA6x0Y5U60a6Bi/OTl3nd34FH5S6irowgJPHfTzVYtD2oEgYOvD1ZbR7WpUoryWEWnsvP28C6Z7oDlwOioHWqwv/fg6hZBr4863PxD3Tm6Twe6pE+KbroL+FsbDgC+cJWLmq1vaJixkMUr1pG9BOxped+S/KfKYBh2gj5Lx7/v+odd0bDf/Q+FGZAnrjvk/333359u3LhxcXp6ugHHv/LjP/7+x6L7jwnAH1g89th+z8QL/icXt249tdMFuHKDJ5vsEbClMFARyV8MzTTXdUn0wtGrjAc1wWv/O5yVAVn25FRAem3Skiw1VzrVHGwX6VOOnZNYWRnTGB1aD1rv60dkKnRaRXQ9DqD9A+TeMjm2qkYbXq2WOxawTB4rAAfsXU2OEwIBy6VQfNatLN6xSZ39yQP7HM46gaGxvpWas1J7tpv8qfTjuWLGq2mTVC6UbDjmSNqEIXUtE48RMQL6fgRe8qe8ENDiJlSt1thCHlNDcXVKop5Jq/NBhwXiOvnM11yfOpI8xTF07lcj7kNj1gVB70vCPwVDbXo2QvjHjE0XcOCWF9nw53mZ+vfCCU99enFx63cuLi79Vyl4/1EA/MHGw+NUcf7SL/3sb2UI7F8aMgc1l6rba3kVMIoEjkbJc6mA9V4UUgVLflD7XtvuUsKq9m8m6PGsGiDKN/4xBGKsK7ta6BSd847Plnhi+fjrdC7S+S2hJ0+PD0bLPqRDR0TLeaeWC+bKxt/V6CMaw6JuIXebLX1ryMiW80+kw+rKOGDsayuiHjf/cPLvK9pQJ2JZfd3mtOi4+pLr0wUKrwWv04dTpHYfKFefv55SJjqTE1om7UGlSDirHnm7YyNWhIPiwobjL5D+Ej8xSC3/JMB/Fgwo6H9lnZDHAi996X3T18fT7P63GYa/+BM/8cgX3vKWtwXvPwUN8A+FEjh98sa3fPfj2STo27jdbp944gubp595ekdvUdKs0sCH26oKJ41qEgslcJzdWRazocUdTr/hR6Fbb3zWBX2NxTfrds5PLfjDZvnb4qklnGyEBWVRAf66h2zh46P4CWBOr9KFDo0Cmj0mZyzC2FlFsCO7hORy9Nn5ezxGGteO2ylsVjuUTagf520K4LszXy2m5Dx6JKe5nREvxcGS6Qi0XaP475YI6LM2tbmW3TLxCCJp37bBuc6POAhR7QBuS0mnp62L1oPC80QcunRE7/Wjs+fQNEykdCRoZOj7ajRTDJjXSEr/DvuGBwugLyla37Dr7md9f2H+M8yj0QULcJFNfl563/3pxfe+dJuLhQ3Hi1/+0I9/4I1HvhoRMQF4zoOz3eT06Z8bx90EanP9+g1OEwF6+KGCXxrM+L8ihZTutbEF1lraosqG48tp9IWXA514tsmfGm5PA7BCnXbU3XbSAMRDI2q06OmiesgqaEOTkaHEl+oOnykprwb71Nj9Z52ooqOZUIGOPJT85ai9QfCh4igEeKsRg+SzlGo2++xW8tnxlFDiSvMUa5jT0CivSx7Ua3TpgJ3OFsm69VG7zkgg3QFKPJq19aFCpbOw6XBMW9+PFjJDHhbkx2HOosKUuAt+836HBUY6fxxHIQ/r7TfcixV3cCQN5Csv2kQPHQbR4W/2007F8R9KIQBhBrS8IbbbMd24/rwM/Lsn91jnG+ZiIH/n+5OgZkekAAGmPwRA4LQK+MWPf+y377//lSlTUt6av3yRZSk3N/MUAEIfQEr/wnR8tKM2uT9IFbkOonZhixmOsZwHKRIiHQLWMQp0dJSJtSsZUTtKS1wgvCbx+NFtr9tYUieIBDsohxTRZf11tOppULx/rgKw6CKrfJ8GWv0+p1skNA1rodyh81c8ulXzM5A4cSRXkqUz+QfNQAsSrsBaeHLdca69/1DwVjba8MmHpPdm+OiNCngbhFEeN/iEM0pYisoFVEufCYFjPHZBxadHx/XhtqSRDwk1gWrlqH/JEiKH+pNsKRZE0pLm5RKrlD7MQFKk6uZXxH8Gk/SX2xqECdD8+XyT6VWveiCdnJ1m4N/ZJquxvv1DH/rg+6bR/0c/+oOx+48VwFfHKuAN3/nHHs8Kgd+WkaoXTz75xMmXvvTkrm1YgF40yLxFCXAUFsKL1n7VFRr3g34JUJt90jGT17UEO5s3t9yBQwHVeHgTzz71mUY5TjoWuzffUWsDfB+WMh0fVxomSPCjHbXDSXS6LwWO8G2htxnlwbE/pUy+zW3ivg2uqYruknmAr81jlRfhzN9ZBZ9qvqNuxNkqTHPV/w6O+FTPhQJ1/8DbH+pypWY4pOEPHqUZ5EsFeLsT+ybBbWgOUhf+TSGN21cdZEe9gJ03IuaLtawVhTaBGvPPVZDd8e9NfQR1dUn0C5Jf7Ph3U4A8ERhm6rQc+WNmCVxcXKT7X/by3P3fOyX6qfv/9Zz8Xz0Mz+ZKiYgVwFdyFbC5+LfyiGqbr9+TDAjk5FRV3iSpVsNAa5WZTFWNtOZcVkU2RlateW1kwtkhkM34V2lrr1D/yQO2b+MKaaBBJHc8/iBWE9CPAZah1ewwZlUzz4HHgNX1jyzqflCgvrR21hpNdB45UjXEgvm+QikyrhskrSR/J9Nz3aGgPj+jg0VjC07bPU3j+r4dK4g3OhLHUgtwqY44svonGOzKIellWErabWQGdyU2tpL35XUcqwu2lseAoyedWkCjuafKLgstKJ+ubSUawz32S6sGkOnv62fxJ1LPDKGvd6BOISF+d7lBKvWpQdhtY0/1m4V+dh3+rP1f6H9Dtfudkv95Tv5Z6z/dc9c9WXR9O3EAp4boe6fkP5+5kfxjBfDVtAr4+O/e/7JX/O7m5OxP5gNte3Z6Nty8+cxeNa1DyoUZ0cLu3yRXXGn9wKXiQ93WCrAfSZQlbX6gg+5dpoFWkTjBd0DDYax1ffyd6S/EGHptzNzy7OUImoJpkdSY0lfTmUf7XKSA0bHdPX6gNixlW3ksLMcjeoh+VzumXRKwp6LXrRxg9H3EcyYk4tHQ5bBqkSuVH9HhsKtpALSKoHKCS/5r3hPLgVKW9MqQIzgBYGpdppTqdnOf/NEDDvD9oBkmK9cR4HH2U4PL93H9WHErrLK7VqW0mdYIjAEa2t+sYSFQ/MPysYD7FpW/ASL5T5OBzb4IKKvPYV4R7Pf+V69eSw888MD0yLbZ8W/6lX/vQx/6wE++9rXfd/qzP/sjF5F5YgLwVROZh3oxVaW//Isfe8fF+TPvOTnZnGSqyvnzbjyv0z6hkeNUFfUClBGUmEU2C4P4XGhoV3EZSCE5q/oiFNk1wYsuVF53M2RqlNhgiwD4e39anR3THEF82I6M7Kyygb6iigRHeSQqSCqf6DYpVZOxNgPpJJDk4OzEeMNThxPdFlyQmrFRtE1hVTlITQXoAlGr6ABdVUaRYMCukHAyfHJJaWTrRqBXHPTlikF4dU6HliqJmDhAjuAK86QDkHR3+Eeo+a26IrNb8DZ1A/vo+6oUyVUhb8kBkCVnlU+G05RQEVQaQTNl2SvlfJfOfhbz2XX3AgQ4/3eaxX+WqcDuLJvFlKb7tTnZpG961Tdlqt/Jedb9z2Y/5+977LFH/9pky/744+84j4wTBUD66hMIemw3LL3vxR/7s9uLm7+a3wWnl84uX1y/NukDjALdKnLVAIXoV7W9OZmb7p4VyLZQ5MqI0mKNR4Eqh+YCq+NjqMAb76BDWoCG1ONIg1GQfgjNOW9mkbvbQ88gCCu+9GwS0JowTM0DLKsTz/61HWpzHTNdcinc+8E5MUplYi0OQ4HRcCgWvqfx4ckDTB1Hkwg5VgfK3dhbCBKRKm2whyZvGmusOwl7c/2eFvCB1xFHcfDYB+TR1ZA+fC1xJdm73NA24e+9KKiLTtv9U8hrK/ElKch0YBCuGgVdRx7eK0E5/3l+AEsVMAhOv1Q9HdIgwIAok4NBKnUKTMDy/vymb3ogXb127SKr/51Oe/9v+ZY/8mciw6QAAaavfsfAnR3lm9/85vsvePprGeTygon4/8UvfnHzpaef2ktbyo5tTpyj0QsYhWc8KfeiY3njq68r1T+2pjvsyHumVg3d7bTIZivNZj/t2ffS1w3jilIpBSiJ3cVzVYYDWxxVX+wudU0E3GcD++cTayhyOjA4tgkFyZHEZRcAuAq7byRb/EFycX0Vpj3atlj+TRyjsdzNoHR6CsIBzN2OFfWhe0BNc11VwrktP91nQVPxigowqa061gCk7VIAR951mOxcLcHZXwcZXYvCrIEz9DB7xDJ1FMymHXhPuPgNjdCPNPmpXiVDqjLBE9//Va/8pnTPPXdvuR3zippfwLXTb/3ge97z6bD6jQLgayImPMC0EnjTm97y+jFtfjH7VW8m38onvvj7w81nnimugRQJePm8FPpgSfCLjG0RDKrSdzuWACVfnDVhLyJCJYkd8P2GwD71RFqYkqIfFlc9VyaXPkCaBxzIbvvC5MEDnT10n0giZB98d4zR3BpmEsc5v3T26vC7yF4qYcPqa+RkQUvfqAUKO/moFVRanrhReSLInT4l3XKF9OZdazgyP4Pauvr2suUBSjyfRR0gixJYF0VBs+UKkF8+7+4dgasRKKUwKGm7jTKjZc20oxGJWUlJ63nUFcBgCoD9NTAMSan6La5+w0z72+f/WjxMX5tAf/fff9+k9pdlVcbpJ9OlK2dv/JEfedcvT5S/j3/84dj7pwABftXHpz71qfG1r33t6a/8yi//1n0vu/8f5k3AvzGdgRnIwnyRY6pyoYBtcvwvhWFgmEF6h7eMZgclK4yqlmeFZlzBDw+U2Lqm1eJfj+vLX5VjPrV7nwVUkta6d88yeTh29NHAvkxxXzKYRqtV5C62dLjmiD3Gt+gA5QseA4z+9NUFj0tjHNKlznNdx2YGVM46CtQoFAJ9+WFa3wSawkKsqtijtnnbabrj5aNk6yipnjw+aeNY2+TbqDthXCy7rn+o2ItDJoPoF0QJdW2Y1PvNcmuhPQWd1QQAF7SI2dKvmlXJ97ak68m9//LfqfD8hyX5ZyOfhfO/UAHLuZF/9/z8PL3kxS+ZjH4y4H8cMt8/nQzpex59/3t+5vu+7/tOP/Sh/zGSf0wAvrZiKgIef/zx84fe+Ef//OnJ2Q9mTmue7BNPfPHzuHXr1u7NsawBJOe+jvXFnpCi0y6TgKRWAJz5SQXJPy7WvamB+JeB35wQR9I9cPSZQdXZqSl8Q/fnXJxoDID6D3qdPw1XHUpvQGGnIUfcPS7+LCQsQYRyJGGS6dgo81I8PtTXAbpXBs0zZ5yEJP0PyWm+xOuI5IkhzM8Dq6SyL52r/es5MxDK/V4Q85ROEdr8pni4y0SNxcdAeN4LV7oRrenRvoCtkDIYl0wK3AONQIEVyUUD/YNCapAwjAJWFUmYVjvRKTt0mlVMvvn30VxZy/SoXogw1NIqBsb5x4RIlHzjkIJKd7hWOXosIXA4LdbRKfwlpz9VurDm+qNI++6kiodUTHyKHfqC+F++PgxK67/w/vP/LnLyv+eee9PLX/7ySU09Zfr09Bf+/Ac+8MgPRecfBUD6esAEPPTGt/5nJydnb9+eX0xs1lwEfAHnUxEwkVrVmF/v8iUOIIlioFC5OSqiMgWXGsIBr8FO09rdLY2D+D7gaAGgosokRc4Vy1lTADQqhewN1eFq6csfYXdCyrmAaLtW+TOUh7bzZ+nbIOhkfpQVnzHtkcvVkV2/WcpElERiY6vzDpVe0bmDbAjwJFe1gmBdBFlXRuU5buCewha451fQFdBxxPxxxNyet3GyHdoxdF4S+pukAn8AHX0BSnlilsIAXXsFpMPAlsMMx+pIyi7+u1L6aBTE9XRATveKmY+dEBjm0gwD3M2aB/X1fZFwcZGT/133ppfl5J8no5zofuTFX/jgB9/33y2r1MgisQJIX8MaAWmirrzv0Ud+4aUvvX+SC/6j2eiHZ5cuZ65rXgecb7X3esOtl1V3MtKbqG9ciNGgkhWe35TWP1z8vgT/aK96KPqQSjaQfRr6Obw3Ap9vb+jyyUUClJK96ci9LKkSbCtnizL6Vn4Gy96TBgxFCzTroL+7vC1DCfdNCcrKpmgulBfUMUNae85KYTVqyVbSdP4a6QWrMQzbFXqKhpw7V6wrzdnpiBKYSL7zD44bz/eezmfTAtEzhWSHCViB8HV910jyU9lT9wmXvkrI6uPxVZ7bNRySIzI9k34Gk+SXpaI4e0oHnwbVzSep7jcIoZ8dXXmj+P+DdPibkv/5Rbr33hfvkv82e6nsk//2P8rJ/7+fGqePfvSjY2SQKADS14FGwFIE/PxLXnzfMycnp989HTKXL12aLnxM+6/pjdIAb+DYcUqe/4IRQD2MleLaYrvdoHmr1bDk9GokgV5Itvr0KMIx1tlM7ukhEpaSEfHJ5ylZ9T8ripIcVD/WLY3hnJRszljo0TcaM7UE/25pVVYISUNHUKdaytZGHHKPQu29QKsjkBxAVvMMo3FrW+4Me7rAPCJBVkWYKvbDWjhwnjpwRSTI9dGFh6A7BsmHdXLGsQUAnNr0iJvDGjNBOTGj8/gH0WXDeaeZC11r8db3qbKzsO+rOsMvSn6qk0dh/yaBKViS9SAMekp3XxRNF6GfoQL9ZKGAyv8fxJRgN/DKo/6XvuS+DPq7fwL84SyP/TNO+j/80R999H+Yp6ZjKP3FCuDr6rmenKumdcDrXv9dfyGrBf4305sgn6njU09+cXj66af35hep2gQvQ9SRdedbVgFcXFqrh0CZjs/MgLqnXpbbknFQEf1q0kjhVEc6k23HDtjTJZ3zxbC7vVGPhSHBbpSKvGagrSlUUkGOYqdud/tanp1135r0mJ8GJlWScXEhHPVh6ggHLI/fGjwlQ79TGgECeOdS4tDg/upt0UOJJyUt7HbV1GsPpHYSQFGs7dYNs6czIKRhqBYMZrQNRbNEwirlrVw7M22toaN5GM6Olj47XbCERoBysiXxML5mPllLQ1rJPGoLg9QBi2LekUsmBagdPiHWNLSVhJLe7JE96EzxqAskNQ2DBhYLtkDd+Q+FnpeE+2gSQmXDsgaAVAVEESorlr+pmvuM8/n1svuyvn+m+uXYnJ6eTofZ93/gAz/yP0fyjwLgG6QIePOfyxoXPzTul/3bZ555evPUU0+Jw4+G109NHVSAwbr7X0yHFDhQHNZLwYBCNUSzA17ofe4JrOiLVuGPSkaUbEFQknbn71iPG/XzICqKqcETWlnaxUdg6OAIuuBzWozVAZN6uKhxuyeGcRdUCcF14Vm5w6NIzPSQ9i20TgEsFbVOm8OwR4CkkZhI/eemMS3qmDHA2XO7arsH1uH2MhuSmFgY4KAvOAVRFKOyYRQUQ797ifaiGjrUUUXPc3Exa9eBrhSVu6isWQetB7hzGDVc/j1LYe7gk/AKQBKKpHJ9uP9vhewfZpofllvZTxKmMX9egaZXveJV6QUvuCODobYnw2Y3Rfg3P/CB9z4ayT8KgG+sIuAN3/mnyM0H867sLJ8iF+e3bp48+dQXs+cFtSAnBVPANQlZtAH23TZpCwSLzrdFhLkte3YjtfPwwkJHuX+lO++cxhIFrUBiRpKfNCo2To1wnCQABSWSxa0wpb4MrdQrJuFbBVi4/lIwtYvsfgcuphdr427yWHK8kyWPwctZuVkKq9ulq7euj6tCOGxxEqvFivEIZDICUDxK8JC9lwhr5kow1x/FFKyDKiT1gIUWUb9PqmPRy/DMmSsw1StPaqEFzYqxvb2s1RpkovAUgUEVoKIVIdZNey5/nZIMiz6/Svq1GJgzf9UAaGiJVQlwe7HN2v5X0ytf8cqs8Hf1PN/D07wH+FLWS/+TH/jAoz8XgL8oANI3oljQ6173pldz2Px0thG+J4MDz/Mb5fTJLz6xQ8diZgikpqOX40vq8SEr5Ytivik71d3nI7UfGdssSzvKFiY5lV4IYeO6F4XhQdiyPTjp+gVoO12arbUiqTkVizZEZsce2QWfzyNwUHsQMLWCgJzHwyjJQ+/oy190FGqWNQ/gTCcSNQ3SUU6kqA60PgITm07RFgjQuArjxEsIi2VAJ3cpLicQc5SCP0BT9JQ/C6lB7ygGWj360rVSeApYymCb/UfpeCeeEyQ9gi8TKsNPaXUL9KSrhxWw14xPuDviPeKh+S17pqyZIK5dVWroAgASG6OBwYMAoSJV8PBuKDDIdUD1JhkGoUsyVC2QqhaYdpa+d975wvTybOu7GTbnWRctz/zHT1+/fvYvv/vd7/7ExPN/xztC3z8KgPQNqhPw0EP3EGcf3pxefkNGxm6n3PPUl54cnnnmS7PRxuKIozvYYgKjunxj8bPzBxDGL0x6agDq2xXiOEA7HVhaHyrwGNWenAqtbpT0y+k0qiR5cPBOV7RfMxPIcp/Z7HKTUaIzGWeQtsVSQpX+SH534LKVF4YdlbuAg0aTyAOIs6/b6k8D6Dkn0ycmSEtH+FON5r40yT458sqWvmY0ACmErygwHqDHSlVMlOZ6gCwO0SAC4LhHr8IK1UjESCQASq+hbgVEdQ2brA1AlFIKGM10wKvZIKSosXKKl7tAzUSghEvCgAEFrrMKekn+PxR3XwIWIUb9yf78XCRkQ9TdZODFL35puvfuezPGj9ki/WSTN54ff8lLXvSnfuAHfuALkfyjAIhJwDz6+o7Xf9df22zO/t38TpkOi4ubt56ZVwLj7o3EpJXYmKR+ALTeO1kETBKpPP9GpnbPyzbNwRqoiYNWeg8AWm2A7EgOs69yVnMGtZANqfp5Ov1ZYwNLtu16KVxWpPxgippSFSB5igp6l73gKqAnAWalCzj0QbP6ALS0s6+aVAnkJaky6ULPVkPekuIo3V0B3KRhSBinpjK2Fg+mAiVNfYDaw6sOHZ2FvqOIDEmzYwuJTJ0v2aexJ8Vc0A/m5cDKNeECFMS3aEWbtBpzW3wsV2KDi2BLh4EikWgir0rSYrYy7CtgyQqQNOK0WPbOY38svzOgXPPKxTTHNnf9169dy13/K9L16zcuMuX5ZAf2w/g/ffCDj/4H9uyLiAIgfaOLBe2mAq970/dmA6H/JYsGXc7J73x64zz11Bdx8+bNArKpSXGs53uTqDVegJUioEeoFIsAagi9+n2DMKcE+hkRfzZIP08MBf73RQGwO3pJY4o71o4PMJiCVrWw9Jj0PRCkOl75WXTsBbqi/7WTJQ2XkQarDhj0vBznWzU2qnF9eQ0gHBg7GsOlVGNdf2BJJKTR2jPJFbLYo+qy5X65rGVYE1gFX6KzpRd7dic/e6xABY6kR9WjwJ6guu2xjs3RFA5oJKmSI90s7xMdbQuizcW6ktFiSmocIF0zB7lSaWcDUCpDqbl2QbRTJMj9v6D9SkLuMNTPAcUMGJKkBs50vyXhD5qgjFn+N2f63VfuvfvuSdqXGE6yo99wmgF/T+bu/9/OYL8fm35+okU//PDDwfOPAiCiAQe+7nWvJC7/yOnZpTftqIJM25s3n9nktUCapDIHUQiUEb7p5CladC6JknKuT1E8WPx5NSHSJx/bSTTNnN0V9nN2mkxmRTAYJ6CaVRaAHdTsenAmC85UA4vmARuFXjaKezTCR4IOSbMwTxB/kh1UNg46BJHJQSfAHfvTdLtQXLfq/g7SMZW3Ha6Vx5VPK4uldKWZ0ZlBoIM3aHEaZeQ/Z81SkoAO+0FmVzazFu3RIK7nZQ++mFQ14AohtzzT+lpqoMUVtMXSgp7fM3HFhAB09/10Nvka6CkEmGhQDwIMAyOUxCXxJ3b0/JP2IBAaI2UiAGhaYFkBDMapT3T4QjxsQftPwOXprLpx43npvpe+ND3/+c/Lq//truvPyf8Xbty49L3vete7PjV3/dtA+kcBEHFoJfDQm/9i9sP+yxNmJr/BMm3mIhcBT+HpZ57eHRTDjA/Y8f7tpFNqBFhTXtX1o4IJYWThd1xwilVAy+zWDbGcbQ/NiJQOG8AetyoN03EudtV8WVDrNOPaqgHAxN4B3IWTt7NnujAuGLhaalJ5y9avj3wkRclBl+edOloG6zbCvksi0JG9o0a30/gpaIdHB7m+JCayETGAnDpAd6/9+6zxE9b6V4Ijl2QP86TQqEMS0o5aOSxlvj7K1GTpdHdvJMkWgMe2rFMZKSQ1CQBgplHW1RiSFL6AoOK22g5oFA5JfQ3byYRG9VfgZRXhmWl7SaoEQhQEUmFUgAjF7r8UATM8KSf6lIV8csf/4vSiF92Vbfww5gLiZCoITk+H/zij/P/bXdefdf0fDl3/KAAijl8JfPu3v+E1OLn0g9kd6/XTGyoni4tbF+cnT+dpwPnNWxV9Ox+KY2PWkly0P6V4P41mu2EBlA7YIVNBTSAsBJpdlL8lxVfRleQuemldzEq9MfOZYUyOGuZd534dAmI32DN2jYx8cADN5CApIGXpktlC8umN9yX4bWS7MZDmOxbAVzpNwQIwZkhsfWLatCzogrLyUNoGPCBr7wAYjz6pFJjODvXpKD2yuBXRdNL1piiAoC1DRfJNFhof1kx6BIh0MQWSExerjdGaSKFoOTRlZ6FuQrg4CjMkIeVczAcXFT9WR8J9kh+UrLEsFORqgLOYVRH6mRJ/Po9OTjbpRS+8K0v63jvp+G9zo3IyfW28uPj45nSTxX3e+2tyuhmnexQAEUe+NnkasFmmAa996Du/P2/lHj45vfSCPFKbMuZ4fn5r8/TTX0q3zm/t3vhSSTCJEX4BCopkSNim3VH3k8A89lO4+oRVorjuRpk80oAFCKrusxHYgev0VwyMmv31GknMlwbSPEBNvVK3A64byKzZKsKi6aFcFqVREyXgTNw30regVzVVjwXItby61o2z8egrw3tvbOBYP8AOVAzg/jirOxjAJgtWxFD12+JDFGMQlVRfwJgdZSI791l5YpmayRANeLGOquCQHOnLOzMZ3cRknCDragMSUwNUGyDB219uuEgCK0S/1g/IWT5b9Q7pjjvuTPfce2+6du3aRW5OTiaRn0xf/t2TS6f/+Qff/8g79xPNnZtfjPyjAIj4cqcB3/ItD91zdvX07Sebkz+7GU4mms2uf795a18ITO6C+65iULLBartMzatnQ3VLQkhIJ3sa+h2KJK+fqFvFvwoA04AwTWVKXLd1lzC3xkqNPVU474DW+3Ka32JCa31rujB2Gv92AEKzs+4Y8sj1iwIvUpDHhGUtjB2ihC6ghVVUfwH2mZXqKRLgOkcQqAHAOe67XUNJaSy1iElB7yhomfkSYzKiYwGdWhqgMYhaVmQqdaIjIORYXvdpFVaAq14oanDfWFlrWCIMn98dWEGvaGqSpvalEGuXQZqELe9hDMJiAMqVYLH2nTAh29x3ZOGe9II77tiB/K5fv36xzR3/ZrOZsEkZ5r/5q887v/SX3/HYO34/uv4oACLSVwYb8NrXvv51w+np2zM24Lunt+mWWWMzv7vPL843WVI4FwI3d1W65ngnJYuThIb9mAzc33TlpKWMUd/k7mTRLAJanvu8C4XK9B1kNXmEaIpJ114necQUwXcZpvBRkI8bZkzOYrEw2PG3zIyWJicFfIzkjUKMCyJ5LeDQCudYlaJxQXRrJHy7z29BnHU9DS1QJESkJD0UphBalblpCiK0ryFaX0OmjlNg0tiC3kqnFQDyTBtXhHmNx0Or3ihRmdSTKd+rr5kuqCQuxjw072GoOzVfY4BCnhRRICTlg2EdRTEr+SmB4OXPzWP+ac00YYzyeH8n5vOiu+5iVvTLR86YNX022cAng5I3ePTaldO3Z5Dfb4iuP3b9UQBEPMcx5EJgWAqBb3/oTX8iGzr+F3n09vphV6Xv4GRTMb555uYzyB+7Pd1ysg5Snc6IB41JG+ooOj01hG7p/NmzY6GjclPh2YZBIEbd9NB+cFQALcjPAKmcjhAOgh0KF8F2+U2dOOXQuFnZWvmBFitfgX+iu69+L96AmDNSHTrJURAXKW1b9W5eKRAqpUIK0FwSgESRdLQsoqkAk8BbUAhGWfqehC14lFCrBEjXepcQOgLlV6FEqjSR02Ru+tgDqCE7GhZJKZhQiy+Ly6BE26NdgYBYTf5EMq6aUpaiUhrhKQslOTGpIwLpfonkqABK8OUgvD0XLNFEO5q0R7JO/7Wr1/KO/0VT1z9ZmGcQ0jh3/BeTCuCPnZ6evP3RR9/9v9cm5WPbfTkcEQVAxFdwLfBgfpPtebTf9h1v+Fcz6Pbfz84a/+Lm5GQnHJQT4kWu3IeMDxhuPnNzhxPILIIyJrQAMTIZuKBJxrSaNHQlXGm4AnDmzJZDoNiJRsiXhEBf091Fq6ICtDixZIn9ZcRr1Q6XDl8q6Dn304oaIll5ZjPStao7qD8xCkoaJY2s0V9AI+LvmQd5hQikm69A0KvH57TuUyIYrMAOzMMRqwGZOyFAdIspjno+lA4AlfbSnsUiZhU4JJcLZUDlPaymkCGMej/16sfWA9AThl0xsEy+lM0vE61kNVPDDEVaLxalmc+i1qeFkrS8YIECQj73SdNZxVpAsjYKLmjcjY7SpUuXMo3v+emOF9w5ifhsM6hvGgTkzeMwTRm3p8Pwo/lrf+V973vP31vOowcffJDB648CIOIPHh9Q3LO+7dte93qcXvp3srjHv3Z6cnZlauszToB73M44ZNDgcCuvB87Pz3fOXHu3WypX+UVauIx2zYrZ6gWkNv2UCQMllxs9O1joqYHFXY3J6ex90xt6MrIzurvxGEBLciMdTIGjzsZld2pRd6K4AVVNIUbH7PrG0j5P1FBG9qAMFHQ0lWkguPPovFptArfkAzo3yXkyYZF+vl2voA/aDhymcEKjG2Q8C9DCFdHKUfjUR7FQgLC+tk879FRn1XkQqSXFimK3PiNC81Ci80GxxhCFTIM5ENemsAgGDDAR0OUn9Jaj/IVxZxu2+3eaHk5JPyf77NL3gqnrHzPrKI8TeTK5+G32Tn6fPTkbHr18NrzjkUce+UfL+TP9G3v+KAAi/pALAVmBv+Y1b3j55tLZn85v9j+dnQa/ZbMZ9t72nKd73E57glwM3MLFrfO8JjjfjfykGt0A3b2MYhBeE2Zr2qJc4eCM+q3dKnuWJ2Ycag7aIknbka9nj6Mn1/KCfnis5WDtShd1Oah5dzX/8UDkrVoAvQM+uXWImrigGUfIBIQuMA0NxU1j2auuTjU4agbXcDiDPXaBXo/XkbccssPcB6l2KOcpwqeisQtO7tAqN+h7Lj/rQrwwVUrh0SMAGGyKZ+DnT/irFgaMHdVyjQwtnNXIBXeuOzHQgsjuVMZH9f8J4SQ67pVDp1H/aUbsX75ydQLypes3rvPKlWvj2dnJ9GMnCwNgGvPno+MXchHwyAtfeOPDP/RDP/T5SPxRAER8FRcC9o35mu9483flMv5fzwfVvzJsTl457e92c+e9P8B293/jdshvdpxf5I/zi11BwAk7MHcJVn8PnkS9BaJLyWFAyZwymX0vWxl1cv2CZbfrT1o2V/u3WKXUPjcJBrVGK2cMTXH0OOaouAoaFUEIaibRdrqL3DOFqVKRlpX7cLnzbex667iYcvVAXzZ5aXdpaG5qgC8rLqXUtGR6rWSn5KKlDr4oUpYCAGjlERUSnmbKwZYfTyWqP4vYKM3/OktHUcBE6azJ6va37NfLtaukgQV2YLnvxvdJiiVVYKm0+F0+N7rQKbWCVbqNnx8ehN0Di4Knfj9lubDMyz/LinyXL11OV3LSzyC+nPAv8+zs0jhgM/3WCWY6YB7xT3Tif3jp7PSnzs5Of+y9733nryUBRH7rW986xqg/CoCI9LUDFpzigQceuHTjjhc/lMU5/kR+0f9Y1ur61owXuLQT9ZiUBMfdETLBCCfXrulrQ0b4YnsxTp0AppXB1BFMqF+S5UMC6GjBXQZIVo1QHAlas1iXinPKhQ3oGqYq+qBj1Tqa7byvDCjodRbVTx/NDcdlvuyRfbsYo8YrrIwApdZoVXpUl27XA4qGh1ZUGCsUd+lE5NZC1Ij0JFYB3gviLLoptf2xluTkC6g9FVRyFvdBuVjKVcEgxyYQRpQtC0Gx9go1ta53eleNLvzQslOROuMCziY/rceG3SpQ+GhAei0M+893o/pc3G9OTtMkv3vp0lm6khN+Bu7lRH82JXuenpwsFdFmX6/sy/m8ErwFjH9vc3ryv+Jk/KnH3v/+X3X0SILLHwVAxNeiv8BnPvMZWNet17zm9Q+MJ8NDJzh5S94BPpTf2n8k03quZG6PSoTjbnWwoxeMe3zAFjvd73HMZ/H0MXVNk0Lh9Dl3muC1QNinXI7SspjOSNioCUrPdYsg741svUUEjQa94VQvsrVw9PYd7GBqFXWgax2L4FeDbuvo3n7iJRL1YNnjNHh8RrTTEkgzIgFqFAVFeTkGrVmwCO1Iyd09W2BU3SmSs8OHBrnVJl/YLhdb6tnkCaags00/qs2xrTmTITCsJmIDGoWx5qOQMi6PXz3VwvVAWvESrd0CJRBv9i5QBSOU6M7075TYpx399O9k3LPJHXuW2st8/NOMyhs4gX5zd5/l93Yf+esnzPLhy8u8wQL4LXbG4yTdmxM+/p/NgF+5dGnzC1evXv7FH/7hH/7HNulHtx8FQMTXZzHQVPMTbiCfKP9cPmhenYHN/3w+Lb45f9yXv/XC3FlsUP0Ha+cvuc/7M22s5yB2Z/hYkv6ok1gZN0+rZq5YqMKQ8IQwC5ZubjYkQcsikFSrAVIBTfzcSGMlaztzzN3akpgE3xpa2AdCOKdQ01DV8ti0xTQALWHaIrUblpWARLDD+g4s3H85q26NbJYlMxb52/ITg1CNs2JJcGsO5v16LeagZGVbb4K9fjw7uvqN1nBBqEO7IApTIFiUm6gnFAURgi0iiw/Q6AJqukRJ4Nh3zEx13J5Yr03KVC7U9pjqGmFwnkOI63BnCriZ3jeoTn1CnneWE57VeIf5S/n/NsMsz1u9DKZr4CJP7PJnX8jf+u1c2P+/GcX/6+D4+NWrl379ne985yfze512ajgnfUa3HwVAxDfAmuDuu+9mD8zz6le/+gVXr77g3gumV+QD5BUZOPjK3Om/Ih/5L8lHx535YLkjnxLX81V0OR9Fp9NpNWCY/cLRygIgNeK8jeGJ+FRZnHrEtnLQ9xFhGAzCGoIKhap0RLQJWfuiy0RUOd5wp+bQTnCQeITW0AdKjlXseanXEmgEB4RjXIPNoAGKVQc+lvtDZfACyJGAZIgkhVxfUOSAB1irssYVa4CSBJMCqlVvhXY+Av06FwnreXBNqr0+lPudItJppkcRL9JqQL4UhCgLyvUxFv2FfVEptASWQmkQdZU034U2JYJloShdi/Z0Xh7zbsq2FwHNZHx+PgN9v5Bv4/eyZ9jvIG1+O3/jk5mx96mzs80n87Tgt9/5znf/s2FoE/qEGZoaguj0owCIiOtgmhBgOhDWigJZQLzxjW+8ltLVG+fnz1zfDulGPhyfN2xO78nn6vV8gl3Nh3X+Pq/kMeTl/Acu59+ZYMZn+dA8y4f5Jn9/6nFOdptaAYfnLE84SC0gVT9AMp5StTfbTROwn1RMo9N54aBAUXPbZAxZxcMqve1OIXUUTb6j4IZqhz6L7mHn0rgfThCjUA3c/2rGpc8qTKP6i/MIBZVavmv2aMqLYdJknUcrw8wUH1aRkjP+b+FNDLpzX9DqOabtz+5n9kqCu5nNBvDPiYkzPnvJKwmJxUqPEI+r6shLo8idvs3uIS73ayw3NM7d+mZ5EFO3Oi477/3fnx9SffEHS+cTUspFTWr/gCZne4iXemrup7WWvgKWcm16nEP+j+n74+413glt7q+x5RKr24f8k8PsuAMUf71R2hrutizYfw2byT1vR1XY5pc019vZ+RO4yLee13bj0znhfynfgy/mv/X7+eeeyDf/+1nT47MZ0Pf5Ybj47I0bN558xzvecZ4OAIR/8zd/c8iof87vb4onPCIKgIgI7/p4Wy4MPrErDKYvzIfHGCPCiIivPvOwJ598ElOSF+9VC2FF3xoqIgqAiIjbu3b2/77tbel7PlELhV5Mh9I30pM06TNM/34iPzdfzu/34tne7u3c30P34cu9L97tT7c1ff25fnxfS9F7Ly3voVn7gys+lBERUQBERERERERE6BjiKYiIiIiIiIgCICIiIiIiIiIKgIiIiIiIiIgoACIiIiIiIiKiAIiIiIiIiIiIAiAiIiIiIiLiayQ28RRERERERESkbzi6fegAREREREREpFgBRERERERERKRYAURERERERESkr78Je0wAIiIiIiIivgELhZgAREREREREBAgwIiIiIiIiIgUGICIiIiIiIuI5brYRBUBERERERESsBKIAiIiIiIiIiEQfdzAiIiIiIiIiBQ0wIiIiIiIiIgqAiIiIiIiIiCgAIiIiIiIiIqIAiIiIiIiIiEjBAoiIiIiIiEgBtk/BAoiIiIiIiEixAoiIiIiIiIhIsQKIiIiIiIiISF+/k/VYAURERERERKRYAUREREREREREARARERERERGRAgMQERERERGRYnUdT2REREREREREihVARERERERERBQAERERERERESkwABERERERESlW5PEAIyIiIiIiIlKsACIiIiIiIiJSrAAiIiIiIiIi0ldieh8TgIiIiIiIiKgiIiIiIiIiIlKsACIiIiIiIiK+HhvqmABERERERESkYAFERERERERERAEQEREREREREQVARERERERERBQAERERERERESlYABERERERESnA8FEAREREREREfJ0mfoh/EZVPRERERERERAoMQERERERERESKFUBERERERET6uph8I56IiIiIiIiIiBQrgIiIiIiIiIgoACIiIiIiIiJSYAAiIiIiIiJSYAniAURERERERESkWAFERERERERERAEQEREREREREQVARERERERERBQAEREREREREVEAREREREREREQBEBEREREREREFQEREREREREQUABEREREREVEAREREREREREQBEBEREREREZHCCyAihaxzRERc0xHfkNcVvl6vxf8f5OSLOa/cfzgAAAAASUVORK5CYII=");
/* === YTM_LIMUSIC_SIMPMUSIC_UI_END === */

/* === DMUSIC_LEFT_SIDEBAR_START === */
;(function leftSidebarBoot() {
  try {
    if (window.top !== window.self) return;
    const host = (window.location && window.location.hostname) || "";
    if (/(^|\.)(accounts|myaccount)\.(google|youtube)\./i.test(host)) return;
    if (window.__dmusicLeftSidebarInstalled) return;
    window.__dmusicLeftSidebarInstalled = true;

    const STORAGE_KEY = "dmusic-left-sidebar-collapsed";
    const OLD_THUMB_CACHE_KEY = "dmusic-playlist-thumbs-v1";
    const THUMB_CACHE_KEY = "dmusic-playlist-thumbs-v2";
    const THUMB_TTL_MS = 12 * 60 * 60 * 1000;
    const LEFT_EXPANDED_W = 232;
    const LEFT_COLLAPSED_W = 72;
    const SIDE_GAP = 10;
    const HOME_SIDE_PAD = 22;
    const HOME_RIGHT_PAD = 36;
    const DESIRED_TOP_GAP = 20;
    const FALLBACK_RIGHT_BAR_RESERVE = 388;

    try {
      localStorage.removeItem(OLD_THUMB_CACHE_KEY);
    } catch (_) {}

    const EN_LABEL_MAP = {
      beranda: "Home",
      eksplorasi: "Explore",
      koleksi: "Library",
      "musik yang disukai": "Liked Music",
      "lagu yang disukai": "Liked Music",
      "playlist otomatis": "Auto playlist",
      "episode untuk nanti": "Episodes for Later",
    };

    function toEnglishLabel(str) {
      const s = String(str || "").trim();
      return EN_LABEL_MAP[s.toLowerCase()] || s;
    }

    const ICON_PATHS = {
      home: '<path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V19a2 2 0 0 0 2 2h3.5v-5.5a1.5 1.5 0 0 1 3 0V21H17a2 2 0 0 0 2-2V9.5"/>',
      homeFill:
        '<path fill="#000000" stroke="none" d="M12 2.4L2.6 10.1a.9.9 0 0 0 .57 1.6H5v7.6A2.2 2.2 0 0 0 7.2 21.5h2.6a.6.6 0 0 0 .6-.6v-5a1.6 1.6 0 0 1 3.2 0v5a.6.6 0 0 0 .6.6h2.6a2.2 2.2 0 0 0 2.2-2.2v-7.6h1.83a.9.9 0 0 0 .57-1.6L12 2.4z"/>',
      explore:
        '<circle cx="12" cy="12" r="9.2"/><polygon points="16.1 7.9 13.7 13.7 7.9 16.1 10.3 10.3 16.1 7.9"/>',
      library:
        '<path d="M4 5.5v13"/><path d="M8.2 4.5v15"/><path d="M12.4 6.5l3.2 12"/><path d="M16.5 5l3.6 13.5"/>',
      libraryFill:
        '<rect x="3.2" y="4.8" width="2.4" height="14.4" rx="1.2" fill="#000000" stroke="none"/><rect x="7.6" y="3.8" width="2.4" height="16.4" rx="1.2" fill="#000000" stroke="none"/><path d="M12.5 5.8l3.7 13.4a1.2 1.2 0 0 0 2.32-.62L14.82 5.18a1.2 1.2 0 0 0-2.32.62z" fill="#000000" stroke="none"/>',
      plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
      heartFill:
        '<path fill="#000000" stroke="none" d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>',
      episodes:
        '<path d="M6 4.5a1.5 1.5 0 0 1 1.5-1.5h9A1.5 1.5 0 0 1 18 4.5V21l-6-3.8L6 21V4.5z"/>',
      musicNote:
        '<path d="M9 18V6.2l10.5-2.2v11.8"/><circle cx="6.5" cy="18" r="2.6"/><circle cx="17" cy="15.8" r="2.6"/>',
      panelClose:
        '<rect x="3" y="4" width="18" height="16" rx="3"/><line x1="9" y1="4" x2="9" y2="20"/><polyline points="15.5 9.5 13 12 15.5 14.5"/>',
      panelOpen:
        '<rect x="3" y="4" width="18" height="16" rx="3"/><line x1="9" y1="4" x2="9" y2="20"/><polyline points="13.5 9.5 16 12 13.5 14.5"/>',
      disc: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.6"/><path d="M12 3a9 9 0 0 1 6.4 2.6"/>',
    };

    const MASK_CACHE = Object.create(null);

    function makeIcon(name, size = 17, color = null) {
      const span = document.createElement("span");
      span.dataset.dmLeftIcon = name;
      span.style.width = size + "px";
      span.style.height = size + "px";
      span.style.minWidth = size + "px";
      span.style.minHeight = size + "px";
      span.style.display = "inline-block";
      span.style.flexShrink = "0";
      span.style.pointerEvents = "none";
      span.style.backgroundColor = color || "currentColor";
      let uri = MASK_CACHE[name];
      if (!uri) {
        const inner = ICON_PATHS[name] || ICON_PATHS.musicNote;
        const svg =
          '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
          inner +
          "</svg>";
        uri = 'url("data:image/svg+xml;utf8,' + encodeURIComponent(svg) + '")';
        MASK_CACHE[name] = uri;
      }
      span.style.webkitMaskImage = uri;
      span.style.maskImage = uri;
      span.style.webkitMaskSize = "contain";
      span.style.maskSize = "contain";
      span.style.webkitMaskRepeat = "no-repeat";
      span.style.maskRepeat = "no-repeat";
      span.style.webkitMaskPosition = "center";
      span.style.maskPosition = "center";
      return span;
    }

    function setIcon(node, name, color = null) {
      if (!node) return;
      if (node.dataset.dmLeftIcon !== name) {
        node.dataset.dmLeftIcon = name;
        let uri = MASK_CACHE[name];
        if (!uri) {
          const inner = ICON_PATHS[name] || ICON_PATHS.musicNote;
          const svg =
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
            inner +
            "</svg>";
          uri =
            'url("data:image/svg+xml;utf8,' + encodeURIComponent(svg) + '")';
          MASK_CACHE[name] = uri;
        }
        node.style.webkitMaskImage = uri;
        node.style.maskImage = uri;
      }
      node.style.backgroundColor = color || "currentColor";
    }

    function clearEl(node) {
      while (node && node.firstChild) node.removeChild(node.firstChild);
    }

    function el(tag, styles, props, children) {
      const node = document.createElement(tag);
      if (styles) Object.assign(node.style, styles);
      if (props) {
        for (const k of Object.keys(props)) {
          if (k === "className") node.className = props[k];
          else if (k === "textContent") node.textContent = props[k];
          else if (k === "title") node.title = props[k];
          else node.setAttribute(k, props[k]);
        }
      }
      if (Array.isArray(children)) {
        children.forEach((c) => {
          if (c) node.appendChild(c);
        });
      }
      return node;
    }

    function normText(s) {
      return String(s || "")
        .toLowerCase()
        .replace(/\s+/g, " ")
        .trim();
    }

    function loadThumbCache() {
      try {
        const raw = localStorage.getItem(THUMB_CACHE_KEY);
        const obj = raw ? JSON.parse(raw) : {};
        return obj && typeof obj === "object" ? obj : {};
      } catch (_) {
        return {};
      }
    }

    function saveThumbCache() {
      try {
        const keys = Object.keys(thumbCache);
        if (keys.length > 260) {
          keys.sort(
            (a, b) =>
              ((thumbCache[a] && thumbCache[a].ts) || 0) -
              ((thumbCache[b] && thumbCache[b].ts) || 0),
          );
          for (let i = 0; i < keys.length - 260; i++) {
            delete thumbCache[keys[i]];
          }
        }
        localStorage.setItem(THUMB_CACHE_KEY, JSON.stringify(thumbCache));
      } catch (_) {}
    }

    let collapsed = false;
    try {
      collapsed = localStorage.getItem(STORAGE_KEY) === "1";
    } catch (_) {}

    const thumbCache = loadThumbCache();
    const failedThumbKeys = new Set();
    const imgSoftRetries = new Set();
    const perPlaylistAttempts = Object.create(null);
    const homeSavedStyles = new Map();
    const injectedShadowRoots = new WeakSet();

    let batchFetchInFlight = false;
    let lastBatchSuccessAt = 0;
    let lastBatchAttemptAt = 0;
    let libraryLandingTried = false;
    let perPlaylistWaveInFlight = false;
    let lastPerPlaylistWaveAt = 0;
    let thumbRetryTimer = 0;

    let lastSig = "";
    let guideSeedAttempted = false;
    let guideSeededAfterSignIn = false;
    let seedingInProgress = false;
    let lastUrlKey = "";
    let refreshTimer = 0;
    let animTimer = 0;
    let rightAnimTimer = 0;
    let singleClickTimer = 0;
    let lastPlayTriggerAt = 0;
    let carouselTimer = 0;
    let isDispatchingResize = false;
    let neutralizedCount = 0;
    let lastWinW = window.innerWidth;
    let lastSplitState = false;
    let lastModeKey = "";

    let classObserverInstalled = false;
    let layoutStyleObserverInstalled = false;
    let applyingLayoutInline = false;
    let pendingLayoutRaf = 0;

    // Tetap anggap Home meski URL berubah menjadi /watch?v=...&list=... saat playback aktif
    function isOnHome() {
      const p = window.location.pathname || "/";
      const s = window.location.search || "";
      if ((p === "/" || p === "") && !/[?&]list=/.test(s)) return true;
      if (p === "/watch") {
        const browse = getActiveBrowse();
        if (browse) {
          const hasHomeChips = Boolean(
            deepQueryFirst(browse, "ytmusic-chip-cloud-renderer"),
          );
          if (hasHomeChips) return true;
        }
      }
      return false;
    }

    function isSidebarHiddenByUser() {
      if (window.__dmusicHideSidebar === true) return true;
      const drawer = document.getElementById("ytm-studio-drawer");
      if (drawer) {
        const boxes = drawer.querySelectorAll('input[type="checkbox"]');
        for (let i = 0; i < boxes.length; i++) {
          const txt =
            (boxes[i].parentElement && boxes[i].parentElement.textContent) ||
            "";
          if (/hide left sidebar/i.test(txt)) {
            return boxes[i].checked;
          }
        }
      }
      return false;
    }

    function getRightSidebarCandidates() {
      const list = [];
      const nodes = document.querySelectorAll("aside, section, div");
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      for (let i = 0; i < nodes.length; i++) {
        const node = nodes[i];
        if (
          !node ||
          node.id === "dmusic-left-sidebar-panel" ||
          node.id === "ytm-studio-drawer"
        ) {
          continue;
        }
        if (
          node.closest &&
          node.closest("#dmusic-left-sidebar-panel, #ytm-studio-drawer")
        ) {
          continue;
        }
        const tag = node.tagName || "";
        if (/^YTMUSIC-|^TP-YT-/i.test(tag)) continue;
        const cs = getComputedStyle(node);
        if (
          cs.position !== "fixed" ||
          cs.display === "none" ||
          cs.visibility === "hidden" ||
          cs.opacity === "0" ||
          cs.pointerEvents === "none"
        ) {
          continue;
        }
        const r = node.getBoundingClientRect();
        if (
          r.width >= 240 &&
          r.width <= 580 &&
          r.height >= vh * 0.4 &&
          r.right >= vw - 40 &&
          r.left >= vw * 0.45 &&
          r.left < vw - 120
        ) {
          const txt = (node.textContent || "").slice(0, 600);
          const isLyricsPanel =
            /\bLyrics\b/i.test(txt) && /\bUp Next\b/i.test(txt);
          list.push({ el: node, rect: r, isLyricsPanel });
        }
      }
      list.sort((a, b) => {
        if (a.isLyricsPanel !== b.isLyricsPanel)
          return a.isLyricsPanel ? -1 : 1;
        if (Math.abs(b.rect.height - a.rect.height) > 20)
          return b.rect.height - a.rect.height;
        return a.rect.left - b.rect.left;
      });
      return list;
    }

    function getEffectiveSidebarMetrics() {
      const root = document.documentElement;
      const rightPanels = getRightSidebarCandidates();
      const hasSplitClass = Boolean(
        root && root.classList.contains("dmusic-mode-split"),
      );
      const activeRightPanel = hasSplitClass
        ? rightPanels[0] || null
        : rightPanels.find((p) => p.isLyricsPanel) || null;
      const isSplit = hasSplitClass || Boolean(activeRightPanel);
      const hidden = isSidebarHiddenByUser();
      const leftW = hidden ? 0 : collapsed ? LEFT_COLLAPSED_W : LEFT_EXPANDED_W;
      const leftReserve = hidden ? 0 : leftW + SIDE_GAP + SIDE_GAP;

      let rightReserveBar = 10;
      if (isSplit) {
        if (activeRightPanel) {
          const rawReserve = Math.round(
            window.innerWidth - activeRightPanel.rect.left + SIDE_GAP,
          );
          rightReserveBar = Math.max(260, Math.min(580, rawReserve));
        } else {
          rightReserveBar = FALLBACK_RIGHT_BAR_RESERVE;
        }
      }

      return {
        hidden,
        isSplit,
        leftW,
        leftReserve,
        rightReserveApp: 0,
        rightReserveBar,
        rightPanels,
        activeRightPanel,
      };
    }

    function setImp(node, prop, val) {
      if (!node || node.nodeType !== 1 || !node.style) return;
      const cur = node.style.getPropertyValue(prop);
      const prio = node.style.getPropertyPriority(prop);
      if (cur !== val || prio !== "important") {
        node.style.setProperty(prop, val, "important");
      }
    }

    function clearImp(node, props) {
      if (!node || node.nodeType !== 1 || !node.style) return;
      for (let i = 0; i < props.length; i++) {
        node.style.removeProperty(props[i]);
      }
    }

    function saveHomeStyle(node, prop, val) {
      if (!node || node.nodeType !== 1 || !node.style) return;
      let rec = homeSavedStyles.get(node);
      if (!rec) {
        rec = Object.create(null);
        homeSavedStyles.set(node, rec);
      }
      if (!Object.prototype.hasOwnProperty.call(rec, prop)) {
        rec[prop] = {
          val: node.style.getPropertyValue(prop),
          prio: node.style.getPropertyPriority(prop),
        };
      }
      setImp(node, prop, val);
    }

    function restoreHomeStyles() {
      homeSavedStyles.forEach((rec, node) => {
        if (!node || !node.style) return;
        Object.keys(rec).forEach((prop) => {
          const prev = rec[prop];
          if (prev.val) {
            node.style.setProperty(prop, prev.val, prev.prio || "");
          } else {
            node.style.removeProperty(prop);
          }
        });
      });
      homeSavedStyles.clear();
    }

    function getParentCrossShadow(node) {
      if (!node) return null;
      if (node.parentElement) return node.parentElement;
      const root =
        typeof node.getRootNode === "function" ? node.getRootNode() : null;
      if (root && root.host) return root.host;
      return null;
    }

    function deepQueryAll(root, selector) {
      const out = [];
      const seen = new Set();
      function walk(scope) {
        if (!scope || !scope.querySelectorAll) return;
        let found = [];
        try {
          found = scope.querySelectorAll(selector);
        } catch (_) {}
        for (let i = 0; i < found.length; i++) {
          if (!seen.has(found[i])) {
            seen.add(found[i]);
            out.push(found[i]);
          }
        }
        const all = scope.querySelectorAll("*");
        for (let i = 0; i < all.length; i++) {
          if (all[i].shadowRoot) walk(all[i].shadowRoot);
        }
      }
      walk(root);
      return out;
    }

    function deepQueryFirst(root, selector) {
      const arr = deepQueryAll(root, selector);
      return arr.length ? arr[0] : null;
    }

    function injectShadowCss(shadowRoot) {
      if (!shadowRoot || injectedShadowRoots.has(shadowRoot)) return;
      injectedShadowRoots.add(shadowRoot);
      const style = document.createElement("style");
      style.setAttribute("data-dm-left-push-shadow", "1");
      style.textContent = [
        ":host {",
        "  --ytmusic-guide-width: 0px !important;",
        "  --ytmusic-mini-guide-width: 0px !important;",
        "  --ytmusic-content-padding: 0px !important;",
        "  --ytmusic-browse-response-side-padding: 0px !important;",
        "}",
      ].join("\n");
      shadowRoot.appendChild(style);
    }

    // Netralkan aturan dmusic-mode-split DAN dmusic-mode-full yang merusak lebar konten/nav bar
    function neutralizeModeStyleRules() {
      const sheets = document.styleSheets;
      if (!sheets) return;
      const mainTargetRe =
        /(ytmusic-app|ytmusic-app-layout|ytmusic-browse-response|ytmusic-search-page|ytmusic-nav-bar|#nav-bar-background|#content\b)/i;
      const rightPanelRe =
        /dmusic-(?:right|side|lyrics|panel|queue|cover|drawer|split-panel)|ytm-studio|#dmusic-|lyrics|queue|cover|drawer|overlay/i;

      function walkRules(rules) {
        if (!rules) return;
        for (let i = 0; i < rules.length; i++) {
          const rule = rules[i];
          if (rule.cssRules && rule.cssRules.length) {
            walkRules(rule.cssRules);
            continue;
          }
          if (rule.type !== 1 || !rule.selectorText || !rule.style) continue;
          const sel = rule.selectorText;
          if (!/dmusic-mode-(?:split|full)/i.test(sel)) continue;
          if (/ytmusic-player-bar|#player-bar/i.test(sel)) continue;
          if (rightPanelRe.test(sel)) continue;
          if (!mainTargetRe.test(sel)) continue;

          [
            "margin-right",
            "padding-right",
            "right",
            "width",
            "max-width",
            "transform",
          ].forEach((prop) => {
            if (rule.style.getPropertyValue(prop)) {
              rule.style.removeProperty(prop);
              neutralizedCount++;
            }
          });
        }
      }

      for (let s = 0; s < sheets.length; s++) {
        const sheet = sheets[s];
        const owner = sheet.ownerNode;
        if (owner && owner.id === "dmusic-left-sidebar-css") continue;
        try {
          walkRules(sheet.cssRules);
        } catch (_) {}
      }
    }

    function elevateRightSidebarOverlay(rightPanels) {
      for (let i = 0; i < rightPanels.length; i++) {
        const p = rightPanels[i].el;
        setImp(p, "z-index", "9996");
        setImp(p, "pointer-events", "auto");
      }
    }

    function scheduleLayoutSync() {
      if (pendingLayoutRaf) return;
      pendingLayoutRaf = requestAnimationFrame(() => {
        pendingLayoutRaf = 0;
        syncMainLayoutShift();
      });
    }

    function syncMainLayoutShift() {
      if (applyingLayoutInline) return;
      applyingLayoutInline = true;
      try {
        neutralizeModeStyleRules();

        const m = getEffectiveSidebarMetrics();
        elevateRightSidebarOverlay(m.rightPanels);

        const root = document.documentElement;
        if (root) {
          root.style.setProperty(
            "--dm-right-reserve-bar",
            m.rightReserveBar + "px",
          );
          if (m.isSplit !== lastSplitState) {
            lastSplitState = m.isSplit;
            root.classList.add("dmusic-right-animating");
            clearTimeout(rightAnimTimer);
            rightAnimTimer = setTimeout(() => {
              root.classList.remove("dmusic-right-animating");
              syncMainLayoutShift();
            }, 280);
            setTimeout(syncMainLayoutShift, 90);
          }

          const modeKey =
            (root.classList.contains("dmusic-mode-idle") ? "I" : "") +
            (root.classList.contains("dmusic-mode-full") ? "F" : "") +
            (root.classList.contains("dmusic-mode-split") ? "S" : "");
          if (modeKey !== lastModeKey) {
            lastModeKey = modeKey;
            setTimeout(() => {
              anchorHomeContent(true);
              wakeMainContentImages();
            }, 80);
            setTimeout(() => {
              anchorHomeContent(false);
              wakeMainContentImages();
            }, 320);
          }
        }

        const animating = Boolean(
          root && root.classList.contains("dmusic-left-animating"),
        );
        const app = document.querySelector("ytmusic-app");
        const layout = document.querySelector("ytmusic-app-layout");
        const content = layout
          ? layout.querySelector(":scope > #content")
          : null;
        const browse = getActiveBrowse();
        const navBar = document.querySelector("ytmusic-app ytmusic-nav-bar");
        const navBg = document.querySelector("ytmusic-app #nav-bar-background");
        const playerBar = document.querySelector(
          "ytmusic-app ytmusic-player-bar",
        );

        if (m.hidden) {
          clearImp(app, [
            "margin-left",
            "margin-right",
            "padding-left",
            "padding-right",
            "width",
            "max-width",
            "transform",
          ]);
          clearImp(layout, [
            "margin-left",
            "margin-right",
            "padding-left",
            "padding-right",
            "width",
            "min-width",
            "max-width",
            "box-sizing",
            "transform",
            "align-items",
            "justify-content",
            "justify-items",
          ]);
          clearImp(content, [
            "margin-left",
            "margin-right",
            "padding-left",
            "padding-right",
            "left",
            "right",
            "width",
            "min-width",
            "max-width",
            "box-sizing",
            "transform",
          ]);
          clearImp(navBar, ["left", "right", "width", "max-width"]);
          clearImp(navBg, ["left", "right", "width", "max-width"]);
          clearImp(playerBar, [
            "left",
            "right",
            "width",
            "max-width",
            "margin-right",
            "box-sizing",
          ]);
          restoreHomeStyles();
          return;
        }

        if (app) {
          setImp(app, "margin-left", "0px");
          setImp(app, "margin-right", "0px");
          setImp(app, "padding-left", "0px");
          setImp(app, "padding-right", "0px");
          setImp(app, "width", "100%");
          setImp(app, "max-width", "none");
          setImp(app, "transform", "none");
        }

        if (layout) {
          setImp(layout, "--ytmusic-guide-width", "0px");
          setImp(layout, "--ytmusic-mini-guide-width", "0px");
          setImp(layout, "--ytmusic-app-layout-mini-guide-width", "0px");
          setImp(layout, "--ytmusic-content-padding", "0px");
          setImp(layout, "--ytmusic-browse-response-side-padding", "0px");
          setImp(layout, "margin-left", m.leftReserve + "px");
          setImp(layout, "margin-right", "0px");
          setImp(layout, "padding-left", "0px");
          setImp(layout, "padding-right", "0px");
          setImp(layout, "width", "auto");
          setImp(layout, "min-width", "0px");
          setImp(layout, "max-width", "none");
          setImp(layout, "transform", "none");
          setImp(layout, "box-sizing", "border-box");

          const lcs = getComputedStyle(layout);
          if (lcs.display === "flex" || lcs.display === "inline-flex") {
            setImp(layout, "align-items", "stretch");
            setImp(layout, "justify-content", "flex-start");
          } else if (lcs.display === "grid" || lcs.display === "inline-grid") {
            setImp(layout, "justify-content", "stretch");
            setImp(layout, "justify-items", "stretch");
          }

          if (
            !layoutStyleObserverInstalled &&
            typeof MutationObserver !== "undefined"
          ) {
            layoutStyleObserverInstalled = true;
            const styleObs = new MutationObserver(() => {
              if (!applyingLayoutInline) scheduleLayoutSync();
            });
            styleObs.observe(layout, {
              attributes: true,
              attributeFilter: ["style"],
            });
          }
        }

        if (content) {
          setImp(content, "margin-left", "0px");
          setImp(content, "margin-right", "0px");
          setImp(content, "padding-left", "0px");
          setImp(content, "padding-right", "0px");
          setImp(content, "width", "100%");
          setImp(content, "min-width", "0px");
          setImp(content, "max-width", "none");
          setImp(content, "box-sizing", "border-box");

          if (!animating) {
            const ccs = getComputedStyle(content);
            if (ccs.position === "fixed" || ccs.position === "absolute") {
              setImp(content, "left", m.leftReserve + "px");
              setImp(content, "right", "0px");
              setImp(content, "width", "auto");
            }
          }
        }

        if (browse && !animating) {
          const bcs = getComputedStyle(browse);
          const br = browse.getBoundingClientRect();
          if (
            (bcs.position === "fixed" || bcs.position === "absolute") &&
            br.height > 0 &&
            Math.abs(br.left - m.leftReserve) > 3
          ) {
            setImp(browse, "left", m.leftReserve + "px");
            setImp(browse, "right", "0px");
            setImp(browse, "width", "auto");
          }
        }

        [navBar, navBg].forEach((node) => {
          if (!node) return;
          setImp(node, "left", m.leftReserve + "px");
          setImp(node, "right", "0px");
          setImp(node, "width", "auto");
          setImp(node, "max-width", "none");
          setImp(node, "margin-right", "0px");
        });

        if (
          playerBar &&
          (root.classList.contains("dmusic-mode-full") || m.isSplit)
        ) {
          setImp(playerBar, "left", m.leftReserve + "px");
          setImp(playerBar, "right", m.rightReserveBar + "px");
          setImp(playerBar, "width", "auto");
          setImp(playerBar, "max-width", "none");
          setImp(playerBar, "margin-right", "0px");
          setImp(playerBar, "box-sizing", "border-box");
        }
      } finally {
        applyingLayoutInline = false;
      }
    }

    function getActiveBrowse() {
      const list = deepQueryAll(document, "ytmusic-browse-response");
      let best = null;
      let bestScore = -1;
      for (let i = 0; i < list.length; i++) {
        const el = list[i];
        if (el.hasAttribute("hidden")) continue;
        const cs = getComputedStyle(el);
        if (cs.display === "none" || cs.visibility === "hidden") continue;
        const r = el.getBoundingClientRect();
        if (r.height <= 0 || r.width <= 0) continue;
        let score = r.width * r.height;
        if (
          deepQueryFirst(
            el,
            "ytmusic-chip-cloud-renderer, ytmusic-carousel-shelf-renderer",
          )
        ) {
          score += 1e9;
        }
        if (score > bestScore) {
          bestScore = score;
          best = el;
        }
      }
      return best;
    }

    function getHeaderBottomBaseline() {
      const navBar = document.querySelector("ytmusic-app ytmusic-nav-bar");
      if (navBar) {
        const r = navBar.getBoundingClientRect();
        if (r.height > 0 && r.height <= 120 && r.bottom > 0) return r.bottom;
      }
      const searchBox = document.querySelector("ytmusic-search-box");
      if (searchBox) {
        const sr = searchBox.getBoundingClientRect();
        if (sr.bottom > 0) return sr.bottom + 14;
      }
      return 0;
    }

    function resetBoxAlignment(node, leftPadPx, rightPadPx) {
      if (!node || node.nodeType !== 1 || !node.style) return;
      const cs = getComputedStyle(node);
      if (cs.position === "fixed") return;

      const pl = leftPadPx > 0 ? leftPadPx + "px" : "0px";
      const pr = rightPadPx > 0 ? rightPadPx + "px" : "0px";
      saveHomeStyle(node, "--ytmusic-guide-width", "0px");
      saveHomeStyle(node, "--ytmusic-mini-guide-width", "0px");
      saveHomeStyle(node, "--ytmusic-content-padding", "0px");
      saveHomeStyle(node, "--ytmusic-browse-response-side-padding", "0px");
      saveHomeStyle(
        node,
        "--ytmusic-browse-response-content-max-width",
        "none",
      );

      saveHomeStyle(node, "margin-left", "0px");
      saveHomeStyle(node, "margin-right", "0px");
      saveHomeStyle(node, "margin-inline-start", "0px");
      saveHomeStyle(node, "margin-inline-end", "0px");
      saveHomeStyle(node, "padding-left", pl);
      saveHomeStyle(node, "padding-right", pr);
      saveHomeStyle(node, "padding-inline-start", pl);
      saveHomeStyle(node, "padding-inline-end", pr);
      saveHomeStyle(node, "max-width", "none");
      saveHomeStyle(node, "max-inline-size", "none");
      saveHomeStyle(node, "width", "100%");
      saveHomeStyle(node, "min-width", "0px");
      saveHomeStyle(node, "box-sizing", "border-box");
      saveHomeStyle(node, "align-self", "stretch");
      saveHomeStyle(node, "justify-self", "stretch");

      if (
        cs.position === "relative" &&
        Math.abs(parseFloat(cs.left) || 0) > 1
      ) {
        saveHomeStyle(node, "left", "0px");
      }
      if (
        cs.position === "relative" &&
        Math.abs(parseFloat(cs.right) || 0) > 1
      ) {
        saveHomeStyle(node, "right", "0px");
      }

      if (cs.display === "flex" || cs.display === "inline-flex") {
        const isRow = !cs.flexDirection || cs.flexDirection.startsWith("row");
        if (
          isRow &&
          (cs.justifyContent === "center" || cs.justifyContent === "flex-end")
        ) {
          saveHomeStyle(node, "justify-content", "flex-start");
        }
        if (
          !isRow &&
          (cs.alignItems === "center" || cs.alignItems === "flex-end")
        ) {
          saveHomeStyle(node, "align-items", "stretch");
        }
      }

      if (cs.display === "grid" || cs.display === "inline-grid") {
        if (cs.justifyContent === "center" || cs.justifyContent === "end") {
          saveHomeStyle(node, "justify-content", "stretch");
        }
        if (cs.justifyItems === "center" || cs.justifyItems === "end") {
          saveHomeStyle(node, "justify-items", "stretch");
        }
        const gtc = (cs.gridTemplateColumns || "").trim();
        const tag = node.tagName || "";
        const hasVisibleSecondary = Boolean(
          node.querySelector &&
          node.querySelector(":scope > #secondary:not([hidden])"),
        );
        if (
          gtc &&
          gtc.includes(" ") &&
          !hasVisibleSecondary &&
          /^(YTMUSIC-BROWSE-RESPONSE|YTMUSIC-SECTION-LIST-RENDERER|YTMUSIC-SINGLE-COLUMN-BROWSE-RESULTS-RENDERER|YTMUSIC-CHIP-CLOUD-SHELF-RENDERER|DIV|MAIN)$/i.test(
            tag,
          )
        ) {
          saveHomeStyle(node, "grid-template-columns", "minmax(0, 1fr)");
        }
      }

      const tf = cs.transform;
      if (tf && tf !== "none") {
        const m = tf.match(/^matrix\(([^)]+)\)$/);
        if (m) {
          const parts = m[1].split(",").map(Number);
          if (parts.length === 6 && Math.abs(parts[4] || 0) > 4) {
            saveHomeStyle(node, "transform", "none");
          }
        }
      }
    }

    function anchorHomeContent(triggerCarouselResize) {
      const root = document.documentElement;
      const onHome = isOnHome();
      const wasHome = root.classList.contains("dmusic-on-home");
      root.classList.toggle("dmusic-on-home", onHome);

      if (!onHome) {
        if (wasHome) restoreHomeStyles();
        return;
      }

      const m = getEffectiveSidebarMetrics();
      if (m.hidden) {
        restoreHomeStyles();
        return;
      }

      const layout = document.querySelector("ytmusic-app-layout");
      const browse = getActiveBrowse();
      const searchScope = browse || layout || document;
      const chipBar = deepQueryFirst(
        searchScope,
        "ytmusic-chip-cloud-renderer",
      );
      const shelves = deepQueryAll(
        searchScope,
        "ytmusic-carousel-shelf-renderer",
      );
      const anchor = chipBar || shelves[0];
      if (!anchor) return;

      const padOwner = browse || getParentCrossShadow(anchor);

      function walkUpToLayout(startEl) {
        let cur = startEl;
        let guard = 0;
        while (
          cur &&
          cur !== layout &&
          cur !== document.body &&
          cur !== document.documentElement &&
          guard < 24
        ) {
          guard++;
          if (cur.nodeType === 1) {
            const rn =
              typeof cur.getRootNode === "function" ? cur.getRootNode() : null;
            if (rn && rn.host && rn.host.shadowRoot) {
              injectShadowCss(rn.host.shadowRoot);
            }
            if (cur === padOwner) {
              resetBoxAlignment(cur, HOME_SIDE_PAD, HOME_RIGHT_PAD);
            } else {
              resetBoxAlignment(cur, 0, 0);
            }
          }
          cur = getParentCrossShadow(cur);
        }
      }

      if (chipBar) {
        walkUpToLayout(chipBar);
        const chipsInner = deepQueryAll(
          chipBar,
          "#chips, #chip-cloud-container, #scroll-container",
        );
        for (let i = 0; i < chipsInner.length; i++) {
          saveHomeStyle(chipsInner[i], "margin-left", "0px");
          saveHomeStyle(chipsInner[i], "padding-left", "0px");
          saveHomeStyle(chipsInner[i], "padding-inline-start", "0px");
          if (chipsInner[i].id === "chips") {
            saveHomeStyle(chipsInner[i], "justify-content", "flex-start");
          }
        }
      }

      if (shelves.length) {
        walkUpToLayout(shelves[0]);
        for (let i = 0; i < shelves.length; i++) {
          resetBoxAlignment(shelves[i], 0, 0);
          const hdrs = deepQueryAll(
            shelves[i],
            "ytmusic-carousel-shelf-basic-header-renderer, ytmusic-carousel-shelf-basic-header-renderer #header, ytmusic-carousel",
          );
          for (let j = 0; j < hdrs.length; j++) {
            resetBoxAlignment(hdrs[j], 0, 0);
          }
        }
      }

      let checkCur = anchor;
      let fixGuard = 0;
      while (
        checkCur &&
        checkCur !== layout &&
        checkCur !== document.body &&
        fixGuard < 20
      ) {
        fixGuard++;
        const parent = getParentCrossShadow(checkCur);
        if (checkCur.nodeType === 1 && parent && parent.nodeType === 1) {
          const r = checkCur.getBoundingClientRect();
          const pr = parent.getBoundingClientRect();
          const expectedDelta = parent === padOwner ? HOME_SIDE_PAD : 0;
          if (r.left - pr.left > expectedDelta + 6) {
            const pcs = getComputedStyle(parent);
            if (pcs.display.includes("grid") || pcs.display.includes("flex")) {
              saveHomeStyle(parent, "display", "block");
            }
            saveHomeStyle(checkCur, "margin-left", "0px");
            saveHomeStyle(checkCur, "margin-right", "0px");
            saveHomeStyle(
              checkCur,
              "padding-left",
              checkCur === padOwner ? HOME_SIDE_PAD + "px" : "0px",
            );
            saveHomeStyle(
              checkCur,
              "padding-right",
              checkCur === padOwner ? HOME_RIGHT_PAD + "px" : "0px",
            );
            saveHomeStyle(checkCur, "width", "100%");
            saveHomeStyle(checkCur, "max-width", "none");
          }
        }
        checkCur = parent;
      }

      const scrollEl = document.scrollingElement || document.documentElement;
      const scrollY = (scrollEl && scrollEl.scrollTop) || window.scrollY || 0;
      const browseScroll = browse ? browse.scrollTop || 0 : 0;
      const baseline = getHeaderBottomBaseline();
      if (baseline > 0 && scrollY <= 2 && browseScroll <= 2) {
        const curGap = anchor.getBoundingClientRect().top - baseline;
        if (curGap > DESIRED_TOP_GAP + 8) {
          let excess = Math.round(curGap - DESIRED_TOP_GAP);
          let cur = anchor;
          let guard = 0;
          while (cur && cur !== document.body && excess > 4 && guard < 22) {
            guard++;
            if (cur.nodeType === 1 && cur.tagName !== "YTMUSIC-APP") {
              const cs = getComputedStyle(cur);
              if (cs.position !== "fixed") {
                const pt = Math.round(parseFloat(cs.paddingTop) || 0);
                if (pt > 0) {
                  const cut = Math.min(pt, excess);
                  saveHomeStyle(
                    cur,
                    "padding-top",
                    Math.max(0, pt - cut) + "px",
                  );
                  excess -= cut;
                }
                if (excess > 4) {
                  const mt = Math.round(parseFloat(cs.marginTop) || 0);
                  if (mt > 0) {
                    const cut = Math.min(mt, excess);
                    saveHomeStyle(
                      cur,
                      "margin-top",
                      Math.max(0, mt - cut) + "px",
                    );
                    excess -= cut;
                  }
                }
              }
            }
            if (cur === layout) break;
            cur = getParentCrossShadow(cur);
          }

          const afterGap = anchor.getBoundingClientRect().top - baseline;
          if (afterGap < 16 && padOwner && padOwner.nodeType === 1) {
            const bump = Math.round(DESIRED_TOP_GAP - afterGap);
            const curPt = Math.round(
              parseFloat(getComputedStyle(padOwner).paddingTop) || 0,
            );
            saveHomeStyle(padOwner, "padding-top", curPt + bump + "px");
          }
        }
      }

      if (triggerCarouselResize) {
        clearTimeout(carouselTimer);
        carouselTimer = setTimeout(() => {
          if (isDispatchingResize) return;
          isDispatchingResize = true;
          try {
            const scope = browse || document;
            const nodes = deepQueryAll(
              scope,
              "ytmusic-carousel-shelf-renderer, ytmusic-carousel, ytmusic-section-list-renderer, ytmusic-grid-renderer",
            );
            for (let i = 0; i < nodes.length; i++) {
              const n = nodes[i];
              saveHomeStyle(n, "width", "100%");
              saveHomeStyle(n, "max-width", "none");
              if (typeof n.notifyResize === "function") {
                try {
                  n.notifyResize();
                } catch (_) {}
              }
              if (typeof n.recalculateLayout_ === "function") {
                try {
                  n.recalculateLayout_();
                } catch (_) {}
              }
              try {
                n.dispatchEvent(
                  new CustomEvent("iron-resize", {
                    bubbles: true,
                    composed: true,
                  }),
                );
              } catch (_) {}
            }
            window.dispatchEvent(new Event("resize"));
          } finally {
            isDispatchingResize = false;
          }
          wakeMainContentImages();
        }, 120);
      }
    }

    function checkHomeAlignDrift() {
      if (!isOnHome() || document.hidden) return;
      const m = getEffectiveSidebarMetrics();
      if (m.hidden) return;
      const browse = getActiveBrowse();
      const anchor = deepQueryFirst(
        browse || document,
        "ytmusic-chip-cloud-renderer, ytmusic-carousel-shelf-renderer",
      );
      if (!anchor) return;
      const expectedLeft = m.leftReserve + HOME_SIDE_PAD;
      const curLeft = anchor.getBoundingClientRect().left;
      if (Math.abs(curLeft - expectedLeft) > 12) {
        anchorHomeContent(true);
      }
      ensureCarouselCardsSized(browse || document);
      fixCarouselArrowClip(browse || document);
    }

    // Paksa kartu & gambar yt-img-shadow pada konten utama segera tampil sejak launch

    function ensureCarouselCardsSized(scope) {
      const carousels = deepQueryAll(scope || document, "ytmusic-carousel");
      for (let i = 0; i < carousels.length; i++) {
        const car = carousels[i];
        const carW = Math.floor(car.getBoundingClientRect().width);
        if (carW < 280) continue;
        const items = car.querySelector("#items");
        const cards = car.querySelectorAll("ytmusic-two-row-item-renderer");
        if (!cards.length) continue;

        let firstW = cards[0].getBoundingClientRect().width;
        const prevW = car.dataset.dmSizedW || "";
        if (prevW && prevW !== String(carW)) {
          if (items) items.style.removeProperty("grid-auto-columns");
          for (let j = 0; j < cards.length; j++) {
            cards[j].style.removeProperty("width");
            cards[j].style.removeProperty("min-width");
          }
          delete car.dataset.dmSizedW;
          firstW = cards[0].getBoundingClientRect().width;
        }
        if (firstW >= 80) continue;

        // 1) Pastikan --ytmusic-content-width dalam px konkret (bukan %)
        saveHomeStyle(car, "--ytmusic-content-width", carW + "px");
        if (typeof car.notifyResize === "function") {
          try { car.notifyResize(); } catch (_) {}
        }
        if (typeof car.recalculateLayout_ === "function") {
          try { car.recalculateLayout_(); } catch (_) {}
        }

        // 2) Fallback bila kalkulasi YTM masih kolaps (< 80px)
        const afterW = cards[0].getBoundingClientRect().width;
        if (afterW < 80) {
          const gap = 24;
          const cols = Math.max(3, Math.min(7, Math.floor((carW + gap) / 196)));
          const cardW = Math.max(140, Math.floor((carW - (cols - 1) * gap) / cols));
          if (items) {
            items.style.setProperty("grid-auto-columns", cardW + "px", "important");
          }
          for (let j = 0; j < cards.length; j++) {
            cards[j].style.setProperty("width", cardW + "px", "important");
            cards[j].style.setProperty("min-width", cardW + "px", "important");
          }
          car.dataset.dmSizedW = String(carW);
        }
      }
    }

    function fixCarouselArrowClip(scope) {
      const maxRight = window.innerWidth - 28;
      const shelves = deepQueryAll(scope || document, "ytmusic-carousel-shelf-renderer");
      for (let i = 0; i < shelves.length; i++) {
        const shelf = shelves[i];
        const nb = deepQueryFirst(shelf, ".next-items-button, #next-items-button");
        const pb = deepQueryFirst(shelf, ".previous-items-button, #previous-items-button");
        const more = deepQueryFirst(shelf, ".more-content-button");
        if (!nb) continue;
        nb.style.removeProperty("transform");
        if (pb) pb.style.removeProperty("transform");
        if (more) more.style.removeProperty("transform");
        const r = nb.getBoundingClientRect();
        if (r.width <= 0 || r.height <= 0) continue;
        const clip = Math.ceil(r.right - maxRight);
        if (clip > 0 && clip < 120) {
          saveHomeStyle(nb, "transform", "translateX(-" + clip + "px)");
          if (pb) saveHomeStyle(pb, "transform", "translateX(-" + clip + "px)");
          if (more) saveHomeStyle(more, "transform", "translateX(-" + clip + "px)");
        }
      }
    }

    function wakeMainContentImages() {
      const browse = getActiveBrowse();
      const scope = browse || document;
      ensureCarouselCardsSized(scope);
      fixCarouselArrowClip(scope);

      const cards = deepQueryAll(scope, "ytmusic-two-row-item-renderer");
      for (let i = 0; i < cards.length; i++) {
        const c = cards[i];
        c.style.setProperty("visibility", "visible", "important");
        c.style.setProperty("opacity", "1", "important");
        c.style.setProperty("content-visibility", "visible", "important");
      }

      const shadows = deepQueryAll(scope, "yt-img-shadow");
      let hydrated = 0;
      const viewBottom = window.innerHeight + 800;

      for (let i = 0; i < shadows.length; i++) {
        const sh = shadows[i];
        const r = sh.getBoundingClientRect();
        if (r.width <= 0 && r.height <= 0) continue;
        if (r.top > viewBottom || r.bottom < -300) continue;

        const img = sh.querySelector("img#img, img");
        if (!img) continue;
        if (img.getAttribute("loading") === "lazy") {
          img.setAttribute("loading", "eager");
        }
        img.decoding = "async";
        img.style.setProperty("visibility", "visible", "important");
        img.style.setProperty("opacity", "1", "important");
        sh.style.setProperty("visibility", "visible", "important");
        sh.style.setProperty("opacity", "1", "important");

        const rawSrc = img.getAttribute("src") || "";
        const needsHydrate =
          !rawSrc ||
          /^data:image\/gif/i.test(rawSrc) ||
          (img.complete && img.naturalWidth === 0);

        if (!needsHydrate) continue;

        const card = sh.closest
          ? sh.closest(
              "ytmusic-two-row-item-renderer, ytmusic-responsive-list-item-renderer, ytmusic-carousel-shelf-basic-header-renderer",
            )
          : null;
        const dataCandidates = [
          sh.data,
          sh.__data && sh.__data.data,
          card && card.data,
          card && card.__data && card.__data.data,
          card && card.polymerController && card.polymerController.data,
        ];

        let url = "";
        for (let j = 0; j < dataCandidates.length; j++) {
          const u = readObjThumbUrl(dataCandidates[j]);
          if (u) {
            url = u;
            break;
          }
        }
        if (url && img.src !== url) {
          img.src = url;
          img.removeAttribute("hidden");
          sh.setAttribute("loaded", "");
          sh.classList.remove("empty");
          hydrated++;
        } else if (typeof sh.loadImage_ === "function") {
          try {
            sh.loadImage_();
          } catch (_) {}
        }
      }

      if (hydrated > 0) {
        try {
          window.dispatchEvent(new Event("resize"));
        } catch (_) {}
      }
    }

    function injectLeftSidebarStyles() {
      if (document.getElementById("dmusic-left-sidebar-css")) return;
      const style = document.createElement("style");
      style.id = "dmusic-left-sidebar-css";
      style.appendChild(
        document.createTextNode(
          [
            "html.dmusic-has-left-panel {",
            "  --dm-left-w: " + LEFT_EXPANDED_W + "px;",
            "  --dm-left-gap: " + SIDE_GAP + "px;",
            "  --dm-left-reserve: calc(var(--dm-left-w) + var(--dm-left-gap) + 10px);",
            "  --dm-right-reserve-bar: 10px;",
            "  --ytmusic-guide-width: 0px !important;",
            "  --ytmusic-mini-guide-width: 0px !important;",
            "  --ytmusic-app-layout-mini-guide-width: 0px !important;",
            "  --ytmusic-content-padding: 0px !important;",
            "  --ytmusic-browse-response-side-padding: 0px !important;",
            "}",
            "html.dmusic-has-left-panel.dmusic-left-collapsed {",
            "  --dm-left-w: " + LEFT_COLLAPSED_W + "px;",
            "}",
            "html.dmusic-has-left-panel.dmusic-on-home {",
            "}",

            /* Pastikan kartu & gambar Home selalu visible sejak cold launch (mode idle maupun full) */
            "html.dmusic-has-left-panel.dmusic-on-home ytmusic-two-row-item-renderer,",
            "html.dmusic-has-left-panel.dmusic-on-home ytmusic-two-row-item-renderer .image-wrapper,",
            "html.dmusic-has-left-panel.dmusic-on-home ytmusic-two-row-item-renderer ytmusic-thumbnail-renderer,",
            "html.dmusic-has-left-panel.dmusic-on-home ytmusic-two-row-item-renderer yt-img-shadow,",
            "html.dmusic-has-left-panel.dmusic-on-home ytmusic-two-row-item-renderer img,",
            "html.dmusic-has-left-panel.dmusic-on-home ytmusic-two-row-item-renderer .details,",
            "html.dmusic-has-left-panel.dmusic-on-home ytmusic-two-row-item-renderer .title,",
            "html.dmusic-has-left-panel.dmusic-on-home ytmusic-two-row-item-renderer .subtitle {",
            "  visibility: visible !important;",
            "  opacity: 1 !important;",
            "  content-visibility: visible !important;",
            "  clip-path: none !important;",
            "  filter: none !important;",
            "}",

            /* Sembunyikan guide & mini-guide asli di luar layar agar DOM playlist tetap hidup */
            "html.dmusic-has-left-panel #guide,",
            "html.dmusic-has-left-panel #guide-wrapper,",
            "html.dmusic-has-left-panel ytmusic-guide-renderer,",
            "html.dmusic-has-left-panel #mini-guide,",
            "html.dmusic-has-left-panel tp-yt-app-drawer#guide,",
            "html.dmusic-has-left-panel #guide-spacer {",
            "  visibility: hidden !important;",
            "  opacity: 0 !important;",
            "  pointer-events: none !important;",
            "  position: fixed !important;",
            "  top: 0 !important;",
            "  left: -200vw !important;",
            "  width: 240px !important;",
            "  height: 100vh !important;",
            "  z-index: -9999 !important;",
            "}",
            "html.dmusic-has-left-panel #mini-guide-background {",
            "  display: none !important;",
            "}",
            "html.dmusic-has-left-panel ytmusic-nav-bar .left-content,",
            "html.dmusic-has-left-panel ytmusic-nav-bar .left-content #guide-button,",
            "html.dmusic-has-left-panel ytmusic-nav-bar .left-content tp-yt-paper-icon-button {",
            "  visibility: hidden !important;",
            "  opacity: 0 !important;",
            "  pointer-events: none !important;",
            "  position: fixed !important;",
            "  left: -200vw !important;",
            "  width: 0 !important;",
            "  height: 0 !important;",
            "  overflow: hidden !important;",
            "}",
            "html.dmusic-seeding-guide tp-yt-iron-overlay-backdrop {",
            "  opacity: 0 !important;",
            "  pointer-events: none !important;",
            "}",

            /* Sidebar KIRI mendorong konten utama; sidebar kanan overlay */
            "html.dmusic-has-left-panel body ytmusic-app,",
            "html.dmusic-has-left-panel.dmusic-mode-idle body ytmusic-app,",
            "html.dmusic-has-left-panel.dmusic-mode-full body ytmusic-app,",
            "html.dmusic-has-left-panel.dmusic-mode-split body ytmusic-app {",
            "  margin-left: 0 !important;",
            "  margin-right: 0 !important;",
            "  padding-left: 0 !important;",
            "  padding-right: 0 !important;",
            "  width: 100% !important;",
            "  max-width: none !important;",
            "  transform: none !important;",
            "}",
            "html.dmusic-has-left-panel body ytmusic-app-layout,",
            "html.dmusic-has-left-panel.dmusic-mode-idle body ytmusic-app-layout,",
            "html.dmusic-has-left-panel.dmusic-mode-full body ytmusic-app-layout,",
            "html.dmusic-has-left-panel.dmusic-mode-split body ytmusic-app-layout {",
            "  margin-left: var(--dm-left-reserve) !important;",
            "  margin-right: 0 !important;",
            "  padding-left: 0 !important;",
            "  padding-right: 0 !important;",
            "  width: auto !important;",
            "  min-width: 0 !important;",
            "  max-width: none !important;",
            "  transform: none !important;",
            "  box-sizing: border-box !important;",
            "}",
            "html.dmusic-has-left-panel body ytmusic-app-layout > #content {",
            "  margin-left: 0 !important;",
            "  margin-right: 0 !important;",
            "  padding-left: 0 !important;",
            "  padding-right: 0 !important;",
            "  width: 100% !important;",
            "  min-width: 0 !important;",
            "  max-width: none !important;",
            "  box-sizing: border-box !important;",
            "}",

            /* Home: buka lebar penuh, rata kiri, ruang kanan cukup agar tombol '>' tidak terpotong scrollbar */
            "html.dmusic-has-left-panel.dmusic-on-home ytmusic-browse-response {",
            "  display: block !important;",
            "  width: 100% !important;",
            "  max-width: none !important;",
            "  min-width: 0 !important;",
            "  margin-left: 0 !important;",
            "  margin-right: 0 !important;",
            "  padding-left: " + HOME_SIDE_PAD + "px !important;",
            "  padding-right: " + HOME_RIGHT_PAD + "px !important;",
            "  box-sizing: border-box !important;",
            "}",
            "html.dmusic-has-left-panel.dmusic-on-home ytmusic-browse-response #header,",
            "html.dmusic-has-left-panel.dmusic-on-home ytmusic-browse-response #primary,",
            "html.dmusic-has-left-panel.dmusic-on-home ytmusic-browse-response #contents,",
            "html.dmusic-has-left-panel.dmusic-on-home ytmusic-browse-response ytmusic-single-column-browse-results-renderer,",
            "html.dmusic-has-left-panel.dmusic-on-home ytmusic-browse-response ytmusic-section-list-renderer,",
            "html.dmusic-has-left-panel.dmusic-on-home ytmusic-browse-response ytmusic-chip-cloud-shelf-renderer,",
            "html.dmusic-has-left-panel.dmusic-on-home ytmusic-browse-response ytmusic-chip-cloud-renderer,",
            "html.dmusic-has-left-panel.dmusic-on-home ytmusic-browse-response ytmusic-carousel-shelf-renderer,",
            "html.dmusic-has-left-panel.dmusic-on-home ytmusic-browse-response ytmusic-carousel {",
            "  width: 100% !important;",
            "  max-width: none !important;",
            "  min-width: 0 !important;",
            "  margin-left: 0 !important;",
            "  margin-right: 0 !important;",
            "  padding-left: 0 !important;",
            "  padding-right: 0 !important;",
            "  box-sizing: border-box !important;",
            "}",
            "html.dmusic-has-left-panel.dmusic-on-home ytmusic-chip-cloud-renderer #chips {",
            "  justify-content: flex-start !important;",
            "  margin-left: 0 !important;",
            "  margin-right: 0 !important;",
            "  padding-left: 0 !important;",
            "  padding-right: 0 !important;",
            "  width: 100% !important;",
            "  max-width: 100% !important;",
            "}",
            "html.dmusic-has-left-panel.dmusic-on-home ytmusic-carousel-shelf-basic-header-renderer #header {",
            "  display: flex !important;",
            "  align-items: flex-end !important;",
            "  justify-content: space-between !important;",
            "  width: 100% !important;",
            "  max-width: none !important;",
            "}",
            "html.dmusic-has-left-panel.dmusic-on-home ytmusic-carousel-shelf-basic-header-renderer .more-content-button {",
            "  margin-right: 0 !important;",
            "  flex-shrink: 0 !important;",
            "}",

            /* Nav bar tetap penuh; right sidebar overlay di atasnya */
            "html.dmusic-has-left-panel body ytmusic-app ytmusic-nav-bar,",
            "html.dmusic-has-left-panel.dmusic-mode-idle body ytmusic-app ytmusic-nav-bar,",
            "html.dmusic-has-left-panel.dmusic-mode-full body ytmusic-app ytmusic-nav-bar,",
            "html.dmusic-has-left-panel.dmusic-mode-split body ytmusic-app ytmusic-nav-bar,",
            "html.dmusic-has-left-panel body ytmusic-app #nav-bar-background,",
            "html.dmusic-has-left-panel.dmusic-mode-idle body ytmusic-app #nav-bar-background,",
            "html.dmusic-has-left-panel.dmusic-mode-full body ytmusic-app #nav-bar-background,",
            "html.dmusic-has-left-panel.dmusic-mode-split body ytmusic-app #nav-bar-background {",
            "  left: var(--dm-left-reserve) !important;",
            "  right: 0 !important;",
            "  width: auto !important;",
            "  max-width: none !important;",
            "  margin-right: 0 !important;",
            "  box-sizing: border-box !important;",
            "  padding-left: 14px !important;",
            "  padding-right: 14px !important;",
            "}",

            /* Player bar penuh saat sidebar kanan tertutup, mengecil saat sidebar kanan terbuka */
            "html.dmusic-has-left-panel.dmusic-mode-full body ytmusic-app ytmusic-player-bar#player-bar,",
            "html.dmusic-has-left-panel.dmusic-mode-full body ytmusic-app ytmusic-player-bar.ytmusic-app {",
            "  left: var(--dm-left-reserve) !important;",
            "  right: 10px !important;",
            "  width: auto !important;",
            "  max-width: none !important;",
            "  margin-right: 0 !important;",
            "  box-sizing: border-box !important;",
            "}",
            "html.dmusic-has-left-panel.dmusic-mode-split body ytmusic-app ytmusic-player-bar#player-bar,",
            "html.dmusic-has-left-panel.dmusic-mode-split body ytmusic-app ytmusic-player-bar.ytmusic-app {",
            "  left: var(--dm-left-reserve) !important;",
            "  right: var(--dm-right-reserve-bar, " +
              FALLBACK_RIGHT_BAR_RESERVE +
              "px) !important;",
            "  width: auto !important;",
            "  max-width: none !important;",
            "  margin-right: 0 !important;",
            "  box-sizing: border-box !important;",
            "}",

            /* Animasi transisi singkat saat toggle sidebar kiri / kanan */
            "html.dmusic-has-left-panel.dmusic-left-animating body ytmusic-app-layout,",
            "html.dmusic-has-left-panel.dmusic-left-animating body ytmusic-app-layout > #content,",
            "html.dmusic-has-left-panel.dmusic-left-animating body ytmusic-app ytmusic-nav-bar,",
            "html.dmusic-has-left-panel.dmusic-left-animating body ytmusic-app #nav-bar-background,",
            "html.dmusic-has-left-panel.dmusic-left-animating body ytmusic-app ytmusic-player-bar#player-bar,",
            "html.dmusic-has-left-panel.dmusic-left-animating #dmusic-left-sidebar-panel {",
            "  transition: left 0.2s cubic-bezier(0.22, 1, 0.36, 1), right 0.2s cubic-bezier(0.22, 1, 0.36, 1), margin-left 0.2s cubic-bezier(0.22, 1, 0.36, 1), width 0.2s cubic-bezier(0.22, 1, 0.36, 1) !important;",
            "}",
            "html.dmusic-has-left-panel.dmusic-right-animating body ytmusic-app ytmusic-player-bar#player-bar,",
            "html.dmusic-has-left-panel.dmusic-right-animating body ytmusic-app ytmusic-player-bar.ytmusic-app {",
            "  transition: right 0.2s cubic-bezier(0.22, 1, 0.36, 1), left 0.2s cubic-bezier(0.22, 1, 0.36, 1) !important;",
            "}",

            /* Panel Kiri */
            "#dmusic-left-sidebar-panel {",
            "  position: fixed !important;",
            "  top: 38px !important;",
            "  left: 10px !important;",
            "  bottom: 12px !important;",
            "  width: var(--dm-left-w) !important;",
            "  z-index: 9992 !important;",
            "  display: none !important;",
            "  flex-direction: column !important;",
            "  border-radius: 16px !important;",
            "  background: var(--dm-glass-strong) !important;",
            "  border: 1px solid var(--dm-border) !important;",
            "  box-shadow: var(--dm-shadow) !important;",
            "  color: var(--dm-text) !important;",
            "  overflow: hidden !important;",
            "  box-sizing: border-box !important;",
            "  contain: layout paint;",
            "  font-family: 'Roboto', 'YouTube Sans', -apple-system, BlinkMacSystemFont, sans-serif !important;",
            "}",
            "html.dmusic-has-left-panel #dmusic-left-sidebar-panel {",
            "  display: flex !important;",
            "}",
            ".dmusic-left-header {",
            "  display: flex;",
            "  align-items: center;",
            "  justify-content: space-between;",
            "  gap: 8px;",
            "  padding: 13px 12px 9px 14px;",
            "  flex-shrink: 0;",
            "}",
            ".dmusic-left-header-title {",
            "  font-size: 13.5px;",
            "  font-weight: 700;",
            "  color: var(--dm-text);",
            "  letter-spacing: 0.15px;",
            "  white-space: nowrap;",
            "  overflow: hidden;",
            "  text-overflow: ellipsis;",
            "}",
            ".dmusic-left-nav-list {",
            "  display: flex;",
            "  flex-direction: column;",
            "  gap: 4px;",
            "  padding: 0 10px 10px 10px;",
            "  flex-shrink: 0;",
            "}",
            ".dmusic-left-nav-btn {",
            "  display: flex;",
            "  align-items: center;",
            "  gap: 11px;",
            "  width: 100%;",
            "  height: 38px;",
            "  padding: 0 12px;",
            "  border-radius: 11px;",
            "  border: 1px solid transparent;",
            "  background: transparent;",
            "  color: var(--dm-text-muted);",
            "  font-size: 13px;",
            "  font-weight: 600;",
            "  cursor: pointer;",
            "  text-align: left;",
            "  box-sizing: border-box;",
            "  transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease, transform 0.08s ease;",
            "}",
            ".dmusic-left-nav-btn:hover {",
            "  background: var(--dm-accent-soft);",
            "  border-color: var(--dm-border);",
            "  color: var(--dm-text);",
            "}",
            ".dmusic-left-nav-btn:active {",
            "  transform: scale(0.97);",
            "}",
            ".dmusic-left-nav-btn.is-active {",
            "  background: var(--dm-accent);",
            "  border-color: var(--dm-accent);",
            "  color: #ffffff;",
            "  font-weight: 700;",
            "  box-shadow: 0 3px 10px var(--dm-accent-glow);",
            "}",
            ".dmusic-left-nav-btn.is-active .dmusic-left-label {",
            "  color: #ffffff;",
            "}",
            ".dmusic-left-label {",
            "  white-space: nowrap;",
            "  overflow: hidden;",
            "  text-overflow: ellipsis;",
            "  flex: 1;",
            "  min-width: 0;",
            "}",

            /* Card Playlist */
            ".dmusic-left-pl-card {",
            "  flex: 1;",
            "  min-height: 0;",
            "  margin: 0 10px 10px 10px;",
            "  border-radius: 14px;",
            "  background: var(--dm-surface);",
            "  border: 1px solid var(--dm-border-subtle);",
            "  display: flex;",
            "  flex-direction: column;",
            "  overflow: hidden;",
            "}",
            ".dmusic-left-pl-head {",
            "  display: flex;",
            "  align-items: center;",
            "  justify-content: space-between;",
            "  gap: 8px;",
            "  padding: 10px 10px 8px 12px;",
            "  border-bottom: 1px solid var(--dm-border-subtle);",
            "  flex-shrink: 0;",
            "}",
            ".dmusic-left-section-title {",
            "  font-size: 11.5px;",
            "  font-weight: 700;",
            "  letter-spacing: 0.4px;",
            "  text-transform: uppercase;",
            "  color: var(--dm-text-muted);",
            "  white-space: nowrap;",
            "}",
            ".dmusic-left-pl-scroll {",
            "  flex: 1;",
            "  min-height: 0;",
            "  overflow-y: auto;",
            "  overflow-x: hidden;",
            "  padding: 6px;",
            "  display: flex;",
            "  flex-direction: column;",
            "  gap: 3px;",
            "  scrollbar-width: thin;",
            "  scrollbar-color: var(--dm-border) transparent;",
            "}",
            ".dmusic-left-pl-scroll::-webkit-scrollbar {",
            "  width: 5px;",
            "  display: block;",
            "}",
            ".dmusic-left-pl-scroll::-webkit-scrollbar-track {",
            "  background: transparent;",
            "}",
            ".dmusic-left-pl-scroll::-webkit-scrollbar-thumb {",
            "  background: var(--dm-border);",
            "  border-radius: 999px;",
            "}",
            ".dmusic-left-pl-scroll::-webkit-scrollbar-thumb:hover {",
            "  background: var(--dm-accent);",
            "}",
            ".dmusic-left-pl-item {",
            "  display: flex;",
            "  align-items: center;",
            "  gap: 10px;",
            "  width: 100%;",
            "  padding: 6px 7px;",
            "  border-radius: 10px;",
            "  border: 1px solid transparent;",
            "  background: transparent;",
            "  color: var(--dm-text);",
            "  cursor: pointer;",
            "  text-align: left;",
            "  box-sizing: border-box;",
            "  transition: background-color 0.1s ease, border-color 0.1s ease, transform 0.08s ease;",
            "}",
            ".dmusic-left-pl-item:hover {",
            "  background: var(--dm-surface-hover);",
            "  border-color: var(--dm-border-subtle);",
            "}",
            ".dmusic-left-pl-item:active {",
            "  transform: scale(0.98);",
            "}",
            ".dmusic-left-pl-item.is-active {",
            "  background: var(--dm-accent-soft);",
            "  border-color: var(--dm-border);",
            "}",
            ".dmusic-left-pl-item.is-active .dmusic-left-pl-title {",
            "  color: var(--dm-accent);",
            "}",
            ".dmusic-left-pl-item.is-playing-req {",
            "  background: var(--dm-accent-soft) !important;",
            "  border-color: var(--dm-accent) !important;",
            "}",
            ".dmusic-left-pl-badge {",
            "  width: 36px;",
            "  height: 36px;",
            "  min-width: 36px;",
            "  border-radius: 9px;",
            "  display: inline-flex;",
            "  align-items: center;",
            "  justify-content: center;",
            "  overflow: hidden;",
            "  background: var(--dm-surface-elevated);",
            "  border: 1px solid var(--dm-border-subtle);",
            "  flex-shrink: 0;",
            "}",
            ".dmusic-left-pl-badge img {",
            "  width: 100%;",
            "  height: 100%;",
            "  object-fit: cover;",
            "  display: block;",
            "  pointer-events: none;",
            "}",
            ".dmusic-left-pl-badge.is-liked {",
            "  background: linear-gradient(135deg, #e11d48 0%, #ff2a6d 100%);",
            "  border-color: transparent;",
            "  box-shadow: 0 2px 8px var(--dm-accent-glow);",
            "}",
            ".dmusic-left-pl-badge.is-episodes {",
            "  background: var(--dm-accent-soft);",
            "  border-color: var(--dm-border);",
            "}",
            ".dmusic-left-meta {",
            "  flex: 1;",
            "  min-width: 0;",
            "  display: flex;",
            "  flex-direction: column;",
            "  gap: 1px;",
            "}",
            ".dmusic-left-pl-title {",
            "  font-size: 12.5px;",
            "  font-weight: 600;",
            "  color: var(--dm-text);",
            "  white-space: nowrap;",
            "  overflow: hidden;",
            "  text-overflow: ellipsis;",
            "  line-height: 1.25;",
            "}",
            ".dmusic-left-pl-sub {",
            "  font-size: 10.5px;",
            "  color: var(--dm-text-muted);",
            "  white-space: nowrap;",
            "  overflow: hidden;",
            "  text-overflow: ellipsis;",
            "  line-height: 1.2;",
            "}",
            ".dmusic-left-empty {",
            "  padding: 14px 10px;",
            "  text-align: center;",
            "  font-size: 11.5px;",
            "  line-height: 1.45;",
            "  color: var(--dm-text-muted);",
            "}",
            ".dmusic-left-mini-btn {",
            "  background: var(--dm-surface-elevated);",
            "  border: 1px solid var(--dm-border-subtle);",
            "  color: var(--dm-text);",
            "  width: 28px;",
            "  height: 28px;",
            "  min-width: 28px;",
            "  padding: 0;",
            "  border-radius: 50%;",
            "  display: inline-flex;",
            "  align-items: center;",
            "  justify-content: center;",
            "  cursor: pointer;",
            "  flex-shrink: 0;",
            "  transition: background-color 0.1s ease, border-color 0.1s ease, color 0.1s ease, transform 0.08s ease;",
            "}",
            ".dmusic-left-mini-btn:hover {",
            "  background: var(--dm-accent-soft);",
            "  border-color: var(--dm-accent);",
            "  color: var(--dm-accent);",
            "}",
            ".dmusic-left-mini-btn:active {",
            "  transform: scale(0.92);",
            "}",
            ".dmusic-left-signin-btn {",
            "  margin-top: 8px;",
            "  height: 28px;",
            "  padding: 0 12px;",
            "  border-radius: 999px;",
            "  border: none;",
            "  background: var(--dm-accent);",
            "  color: #ffffff;",
            "  font-size: 11px;",
            "  font-weight: 700;",
            "  cursor: pointer;",
            "}",
            ".dmusic-left-signin-btn:hover {",
            "  background: var(--dm-accent-hover);",
            "}",

            /* Mode Collapsed (Compact Rail 72px) — scrollbar disembunyikan */
            "html.dmusic-left-collapsed .dmusic-left-header { justify-content: center; padding: 12px 0 8px 0; }",
            "html.dmusic-left-collapsed .dmusic-left-header-title,",
            "html.dmusic-left-collapsed .dmusic-left-label,",
            "html.dmusic-left-collapsed .dmusic-left-meta,",
            "html.dmusic-left-collapsed .dmusic-left-section-title,",
            "html.dmusic-left-collapsed .dmusic-left-empty { display: none !important; }",
            "html.dmusic-left-collapsed .dmusic-left-nav-list { padding: 0 12px 10px 12px; align-items: center; }",
            "html.dmusic-left-collapsed .dmusic-left-nav-btn { width: 42px; height: 40px; padding: 0; justify-content: center; }",
            "html.dmusic-left-collapsed .dmusic-left-pl-card { margin: 0 8px 8px 8px; }",
            "html.dmusic-left-collapsed .dmusic-left-pl-head { justify-content: center; padding: 8px 0; }",
            "html.dmusic-left-collapsed .dmusic-left-pl-scroll {",
            "  padding: 6px 4px;",
            "  align-items: center;",
            "  scrollbar-width: none !important;",
            "  -ms-overflow-style: none !important;",
            "}",
            "html.dmusic-left-collapsed .dmusic-left-pl-scroll::-webkit-scrollbar {",
            "  display: none !important;",
            "  width: 0 !important;",
            "  height: 0 !important;",
            "}",
            "html.dmusic-left-collapsed .dmusic-left-pl-item { width: 44px; height: 44px; padding: 3px; justify-content: center; }",
          ].join("\n"),
        ),
      );
      (document.head || document.documentElement).appendChild(style);
    }

    function applySidebarClasses() {
      const root = document.documentElement;
      if (!root) return;
      const shouldShow = !isSidebarHiddenByUser();
      root.classList.toggle("dmusic-has-left-panel", shouldShow);
      root.classList.toggle("dmusic-left-collapsed", shouldShow && collapsed);
      const toggleIcon = document.getElementById("dmusic-left-toggle-icon");
      const toggleBtn = document.getElementById("dmusic-left-toggle-btn");
      if (toggleIcon) {
        setIcon(
          toggleIcon,
          collapsed ? "panelOpen" : "panelClose",
          "currentColor",
        );
      }
      if (toggleBtn) {
        toggleBtn.title = collapsed ? "Expand sidebar" : "Collapse sidebar";
      }
      scheduleLayoutSync();
    }

    function ensureLeftPanelDom() {
      let panel = document.getElementById("dmusic-left-sidebar-panel");
      if (panel) return panel;

      const toggleIcon = makeIcon(collapsed ? "panelOpen" : "panelClose", 15);
      toggleIcon.id = "dmusic-left-toggle-icon";
      const toggleBtn = el(
        "button",
        null,
        {
          id: "dmusic-left-toggle-btn",
          className: "dmusic-left-mini-btn",
          type: "button",
          title: collapsed ? "Expand sidebar" : "Collapse sidebar",
        },
        [toggleIcon],
      );
      toggleBtn.onclick = () => {
        collapsed = !collapsed;
        try {
          localStorage.setItem(STORAGE_KEY, collapsed ? "1" : "0");
        } catch (_) {}
        const root = document.documentElement;
        if (root) {
          root.classList.add("dmusic-left-animating");
          clearTimeout(animTimer);
          animTimer = setTimeout(() => {
            root.classList.remove("dmusic-left-animating");
            syncMainLayoutShift();
            anchorHomeContent(true);
            wakeMainContentImages();
          }, 260);
        }
        applySidebarClasses();
      };

      const header = el("div", null, { className: "dmusic-left-header" }, [
        el("span", null, {
          className: "dmusic-left-header-title",
          textContent: "Navigation",
        }),
        toggleBtn,
      ]);

      const navList = el("nav", null, {
        id: "dmusic-left-nav-list",
        className: "dmusic-left-nav-list",
      });

      const newPlBtn = el(
        "button",
        null,
        {
          id: "dmusic-left-new-pl-btn",
          className: "dmusic-left-mini-btn",
          type: "button",
          title: "New playlist",
        },
        [makeIcon("plus", 14)],
      );
      newPlBtn.onclick = () => {
        const found = findNewPlaylistNativeButton();
        if (found) found.click();
      };

      const plHead = el("div", null, { className: "dmusic-left-pl-head" }, [
        el("span", null, {
          className: "dmusic-left-section-title",
          textContent: "Playlists",
        }),
        newPlBtn,
      ]);

      const plScroll = el("div", null, {
        id: "dmusic-left-pl-scroll",
        className: "dmusic-left-pl-scroll",
      });

      const plCard = el("div", null, { className: "dmusic-left-pl-card" }, [
        plHead,
        plScroll,
      ]);

      panel = el("aside", null, { id: "dmusic-left-sidebar-panel" }, [
        header,
        navList,
        plCard,
      ]);

      (document.body || document.documentElement).appendChild(panel);
      return panel;
    }

    function extractListId(href, data) {
      if (href) {
        const m = String(href).match(/[?&]list=([A-Za-z0-9_-]+)/);
        if (m && m[1]) return m[1];
      }
      if (
        data &&
        data.navigationEndpoint &&
        data.navigationEndpoint.browseEndpoint
      ) {
        const bid = String(
          data.navigationEndpoint.browseEndpoint.browseId || "",
        );
        if (bid.startsWith("VL") && bid.length > 2) return bid.slice(2);
      }
      return "";
    }

    function isSpecialPlaylist(pl) {
      const lowTitle = normText(pl.title);
      const lowHref = (pl.href || "").toLowerCase();
      const id = pl.listId || "";
      const isLiked =
        id === "LM" ||
        /list=lm\b/.test(lowHref) ||
        /liked\s*music|musik\s*yang\s*disukai|lagu\s*yang\s*disukai/.test(
          lowTitle,
        );
      const isEpisodes =
        id === "SE" ||
        /list=se\b/.test(lowHref) ||
        /episodes?\s*(for\s*later|untuk\s*nanti)/.test(lowTitle);
      return { isLiked, isEpisodes };
    }

    function readEntryData(entryEl) {
      const data =
        entryEl.data ||
        (entryEl.__data && entryEl.__data.data) ||
        (entryEl.polymerController && entryEl.polymerController.data) ||
        null;

      const anchor = entryEl.querySelector("a#endpoint, a[href]") || null;
      let href = anchor ? anchor.getAttribute("href") || "" : "";
      if (
        !href &&
        data &&
        data.navigationEndpoint &&
        data.navigationEndpoint.browseEndpoint
      ) {
        const bid = data.navigationEndpoint.browseEndpoint.browseId || "";
        if (bid === "FEmusic_home") href = "/";
        else if (bid === "FEmusic_explore") href = "/explore";
        else if (bid === "FEmusic_library_landing") href = "/library";
        else if (bid.startsWith("VL")) href = "/playlist?list=" + bid.slice(2);
      }

      const listId = extractListId(href, data);

      let title = "";
      const titleNode = entryEl.querySelector(
        "yt-formatted-string.title, .title, #title",
      );
      if (titleNode)
        title = (titleNode.textContent || "").replace(/\s+/g, " ").trim();
      if (!title && data && data.formattedTitle) {
        if (Array.isArray(data.formattedTitle.runs)) {
          title = data.formattedTitle.runs
            .map((r) => r.text || "")
            .join("")
            .trim();
        } else if (data.formattedTitle.simpleText) {
          title = String(data.formattedTitle.simpleText).trim();
        }
      }
      if (!title && anchor && anchor.getAttribute("title")) {
        title = anchor.getAttribute("title").trim();
      }

      let subtitle = "";
      const subNode = entryEl.querySelector(
        "yt-formatted-string.subtitle, .subtitle",
      );
      if (subNode)
        subtitle = (subNode.textContent || "").replace(/\s+/g, " ").trim();
      if (!subtitle && data && data.subtitle) {
        if (Array.isArray(data.subtitle.runs)) {
          subtitle = data.subtitle.runs
            .map((r) => r.text || "")
            .join("")
            .trim();
        } else if (data.subtitle.simpleText) {
          subtitle = String(data.subtitle.simpleText).trim();
        }
      }

      let thumb = "";
      const imgEl = entryEl.querySelector(
        "yt-img-shadow img#img, img#img, img",
      );
      if (imgEl && imgEl.src && /^https?:\/\//i.test(imgEl.src)) {
        thumb = imgEl.src;
      }
      if (
        !thumb &&
        data &&
        data.thumbnail &&
        Array.isArray(data.thumbnail.thumbnails)
      ) {
        thumb = pickBestThumb(data.thumbnail.thumbnails);
      }

      const active =
        entryEl.hasAttribute("active") ||
        (anchor && anchor.getAttribute("aria-current") === "page");

      return { title, subtitle, href, listId, thumb, active, el: entryEl };
    }

    function pickBestThumb(list) {
      if (!Array.isArray(list) || !list.length) return "";
      const valid = list.filter(
        (t) => t && typeof t.url === "string" && /^https?:\/\//i.test(t.url),
      );
      if (!valid.length) return "";
      const crisp = valid
        .filter((t) => Number(t.width || 0) >= 96)
        .sort((a, b) => Number(a.width || 0) - Number(b.width || 0));
      if (crisp.length) return crisp[0].url;
      valid.sort((a, b) => Number(b.width || 0) - Number(a.width || 0));
      return valid[0].url;
    }

    function getCachedThumb(pl) {
      const id = pl.listId || "";
      if (
        id &&
        !failedThumbKeys.has(id) &&
        thumbCache[id] &&
        thumbCache[id].url
      ) {
        return thumbCache[id].url;
      }
      const tKey = "t:" + normText(pl.title);
      if (
        tKey.length > 2 &&
        !failedThumbKeys.has(tKey) &&
        thumbCache[tKey] &&
        thumbCache[tKey].url
      ) {
        return thumbCache[tKey].url;
      }
      return "";
    }

    function isCacheFresh(key) {
      if (
        !key ||
        !thumbCache[key] ||
        !thumbCache[key].url ||
        failedThumbKeys.has(key)
      ) {
        return false;
      }
      return Date.now() - Number(thumbCache[key].ts || 0) < THUMB_TTL_MS;
    }

    function storeThumb(listId, title, url) {
      if (!url || !/^https?:\/\//i.test(url)) return false;
      let changed = false;
      const now = Date.now();
      if (listId && listId !== "LM" && listId !== "SE") {
        failedThumbKeys.delete(listId);
        if (!thumbCache[listId] || thumbCache[listId].url !== url) {
          changed = true;
        }
        thumbCache[listId] = { url, ts: now };
      }
      const tNorm = normText(title);
      if (tNorm) {
        const tKey = "t:" + tNorm;
        failedThumbKeys.delete(tKey);
        if (!thumbCache[tKey] || thumbCache[tKey].url !== url) {
          changed = true;
        }
        thumbCache[tKey] = { url, ts: now };
      }
      return changed;
    }

    function scrapeThumbsFromDom() {
      let changed = false;

      if (window.location.pathname === "/playlist") {
        const curListId = extractListId(window.location.search || "", null);
        if (curListId && curListId !== "LM" && curListId !== "SE") {
          const headers = document.querySelectorAll(
            "ytmusic-responsive-header-renderer, ytmusic-detail-header-renderer, ytmusic-editable-playlist-detail-header-renderer",
          );
          for (let i = 0; i < headers.length; i++) {
            const h = headers[i];
            const imgs = h.querySelectorAll(
              "ytmusic-thumbnail-renderer img#img, .thumbnail yt-img-shadow img#img, #thumbnail img#img",
            );
            let picked = "";
            for (let j = 0; j < imgs.length; j++) {
              const img = imgs[j];
              if (
                img.closest(
                  ".strapline, .strapline-container, .strapline-thumbnail, ytmusic-avatar-stack-renderer",
                )
              ) {
                continue;
              }
              if (
                img.src &&
                /^https?:\/\//i.test(img.src) &&
                /googleusercontent\.com|ggpht\.com|ytimg\.com/i.test(img.src)
              ) {
                const r = img.getBoundingClientRect();
                if (r.width === 0 || r.width >= 60) {
                  picked = img.src;
                  break;
                }
              }
            }
            if (picked) {
              const titleNode = h.querySelector(
                ".title, yt-formatted-string.title, h1",
              );
              const title = titleNode ? titleNode.textContent || "" : "";
              if (storeThumb(curListId, title, picked)) changed = true;
              break;
            }
          }
        }
      }

      const cards = document.querySelectorAll(
        "ytmusic-two-row-item-renderer, ytmusic-responsive-list-item-renderer",
      );
      for (let i = 0; i < cards.length; i++) {
        const card = cards[i];
        const link = card.querySelector(
          'a[href*="playlist?list="], a[href*="/playlist?list="]',
        );
        if (!link) continue;
        const href = link.getAttribute("href") || "";
        if (/watch\?|&v=|\?v=/i.test(href)) continue;
        const listId = extractListId(href, null);
        if (!listId || listId === "LM" || listId === "SE") continue;
        const img = card.querySelector("yt-img-shadow img#img, img#img, img");
        if (!img || !img.src || !/^https?:\/\//i.test(img.src)) continue;
        if (/googleusercontent\.com|ggpht\.com|ytimg\.com/i.test(img.src)) {
          const titleNode = card.querySelector(
            ".title, yt-formatted-string.title",
          );
          const title = titleNode ? titleNode.textContent || "" : "";
          if (storeThumb(listId, title, img.src)) changed = true;
        }
      }

      if (changed) saveThumbCache();
      return changed;
    }

    function readYtCfg(key) {
      try {
        const cfg = window.ytcfg;
        if (!cfg) return undefined;
        if (typeof cfg.get === "function") return cfg.get(key);
        if (cfg.data_ && Object.prototype.hasOwnProperty.call(cfg.data_, key)) {
          return cfg.data_[key];
        }
      } catch (_) {}
      return undefined;
    }

    async function getSapisidAuthHeader() {
      try {
        const match = document.cookie.match(
          /(?:^|;\s*)(?:__Secure-3PAPISID|__Secure-1PAPISID|SAPISID)=([^;]+)/,
        );
        if (!match || !match[1] || !window.crypto || !window.crypto.subtle)
          return "";
        const sapisid = decodeURIComponent(match[1]);
        const ts = Math.floor(Date.now() / 1000);
        const rawStr = ts + " " + sapisid + " " + window.location.origin;
        const enc = new TextEncoder().encode(rawStr);
        const digest = await window.crypto.subtle.digest("SHA-1", enc);
        const hex = Array.from(new Uint8Array(digest))
          .map((b) => b.toString(16).padStart(2, "0"))
          .join("");
        return "SAPISIDHASH " + ts + "_" + hex;
      } catch (_) {
        return "";
      }
    }

    async function innertubeBrowse(browseId) {
      const apiKey = readYtCfg("INNERTUBE_API_KEY");
      const context = readYtCfg("INNERTUBE_CONTEXT");
      if (!apiKey || !context) return null;

      const headers = {
        "Content-Type": "application/json",
        "X-Origin": window.location.origin,
        "X-YouTube-Client-Name": String(
          readYtCfg("INNERTUBE_CONTEXT_CLIENT_NAME") || 67,
        ),
        "X-YouTube-Client-Version": String(
          readYtCfg("INNERTUBE_CONTEXT_CLIENT_VERSION") || "",
        ),
        "X-Goog-AuthUser": String(
          readYtCfg("SESSION_INDEX") != null ? readYtCfg("SESSION_INDEX") : "0",
        ),
      };
      const auth = await getSapisidAuthHeader();
      if (auth) headers.Authorization = auth;

      const res = await fetch(
        "/youtubei/v1/browse?key=" +
          encodeURIComponent(apiKey) +
          "&prettyPrint=false",
        {
          method: "POST",
          credentials: "same-origin",
          headers,
          body: JSON.stringify({ context, browseId }),
        },
      );
      if (!res.ok) return null;
      return await res.json();
    }

    function readObjThumbUrl(obj) {
      if (!obj || typeof obj !== "object") return "";
      const candidates = [
        obj.thumbnailRenderer &&
          obj.thumbnailRenderer.musicThumbnailRenderer &&
          obj.thumbnailRenderer.musicThumbnailRenderer.thumbnail &&
          obj.thumbnailRenderer.musicThumbnailRenderer.thumbnail.thumbnails,
        obj.thumbnail &&
          obj.thumbnail.musicThumbnailRenderer &&
          obj.thumbnail.musicThumbnailRenderer.thumbnail &&
          obj.thumbnail.musicThumbnailRenderer.thumbnail.thumbnails,
        obj.thumbnail &&
          obj.thumbnail.croppedSquareThumbnailRenderer &&
          obj.thumbnail.croppedSquareThumbnailRenderer.thumbnail &&
          obj.thumbnail.croppedSquareThumbnailRenderer.thumbnail.thumbnails,
        obj.thumbnail && obj.thumbnail.thumbnails,
        obj.thumbnails,
      ];
      for (let i = 0; i < candidates.length; i++) {
        const u = pickBestThumb(candidates[i]);
        if (u) return u;
      }
      return "";
    }

    function readObjBrowseId(obj) {
      if (!obj || typeof obj !== "object") return "";
      const epList = [
        obj.navigationEndpoint,
        obj.onTap,
        obj.endpoint,
        obj.title &&
          obj.title.runs &&
          obj.title.runs[0] &&
          obj.title.runs[0].navigationEndpoint,
        obj.text &&
          obj.text.runs &&
          obj.text.runs[0] &&
          obj.text.runs[0].navigationEndpoint,
        obj.flexColumns &&
          obj.flexColumns[0] &&
          obj.flexColumns[0].musicResponsiveListItemFlexColumnRenderer &&
          obj.flexColumns[0].musicResponsiveListItemFlexColumnRenderer.text &&
          obj.flexColumns[0].musicResponsiveListItemFlexColumnRenderer.text
            .runs &&
          obj.flexColumns[0].musicResponsiveListItemFlexColumnRenderer.text
            .runs[0] &&
          obj.flexColumns[0].musicResponsiveListItemFlexColumnRenderer.text
            .runs[0].navigationEndpoint,
      ];
      for (let i = 0; i < epList.length; i++) {
        const ep = epList[i];
        const bid = ep && ep.browseEndpoint && ep.browseEndpoint.browseId;
        if (typeof bid === "string" && bid.startsWith("VL") && bid.length > 2) {
          return bid.slice(2);
        }
      }
      return "";
    }

    function readObjTitle(obj) {
      if (!obj || typeof obj !== "object") return "";
      const t = obj.title;
      if (t && Array.isArray(t.runs))
        return t.runs
          .map((r) => r.text || "")
          .join("")
          .trim();
      if (t && t.simpleText) return String(t.simpleText).trim();
      if (
        obj.flexColumns &&
        obj.flexColumns[0] &&
        obj.flexColumns[0].musicResponsiveListItemFlexColumnRenderer
      ) {
        const tx =
          obj.flexColumns[0].musicResponsiveListItemFlexColumnRenderer.text;
        if (tx && Array.isArray(tx.runs))
          return tx.runs
            .map((r) => r.text || "")
            .join("")
            .trim();
      }
      return "";
    }

    function extractPlaylistThumbsFromJson(root) {
      const found = [];
      if (!root || typeof root !== "object") return found;
      const seen = new WeakSet();
      const stack = [root];
      while (stack.length) {
        const cur = stack.pop();
        if (!cur || typeof cur !== "object" || seen.has(cur)) continue;
        seen.add(cur);

        if (Array.isArray(cur)) {
          for (let i = cur.length - 1; i >= 0; i--) stack.push(cur[i]);
          continue;
        }

        const itemObj =
          cur.musicTwoRowItemRenderer ||
          cur.musicResponsiveListItemRenderer ||
          null;
        if (
          itemObj &&
          !(
            itemObj.navigationEndpoint &&
            itemObj.navigationEndpoint.watchEndpoint
          )
        ) {
          const listId = readObjBrowseId(itemObj);
          const url = readObjThumbUrl(itemObj);
          if (listId && url && listId !== "LM" && listId !== "SE") {
            found.push({ listId, title: readObjTitle(itemObj), url });
          }
        }

        const keys = Object.keys(cur);
        for (let i = keys.length - 1; i >= 0; i--) {
          const val = cur[keys[i]];
          if (val && typeof val === "object") stack.push(val);
        }
      }
      return found;
    }

    function extractHeaderThumbFromPlaylistJson(root) {
      if (!root || typeof root !== "object") return "";
      const directNodes = [
        root.header && root.header.musicResponsiveHeaderRenderer,
        root.header && root.header.musicDetailHeaderRenderer,
        root.header &&
          root.header.musicEditablePlaylistDetailHeaderRenderer &&
          root.header.musicEditablePlaylistDetailHeaderRenderer.header &&
          root.header.musicEditablePlaylistDetailHeaderRenderer.header
            .musicResponsiveHeaderRenderer,
        root.background,
      ];
      try {
        const tabs =
          root.contents &&
          root.contents.twoColumnBrowseResultsRenderer &&
          root.contents.twoColumnBrowseResultsRenderer.tabs;
        if (
          Array.isArray(tabs) &&
          tabs[0] &&
          tabs[0].tabRenderer &&
          tabs[0].tabRenderer.content
        ) {
          const sc =
            tabs[0].tabRenderer.content.sectionListRenderer &&
            tabs[0].tabRenderer.content.sectionListRenderer.contents;
          if (Array.isArray(sc)) {
            for (let i = 0; i < Math.min(3, sc.length); i++) {
              const row = sc[i];
              if (!row) continue;
              directNodes.push(row.musicResponsiveHeaderRenderer);
              directNodes.push(row.musicDetailHeaderRenderer);
              if (
                row.musicEditablePlaylistDetailHeaderRenderer &&
                row.musicEditablePlaylistDetailHeaderRenderer.header
              ) {
                directNodes.push(
                  row.musicEditablePlaylistDetailHeaderRenderer.header
                    .musicResponsiveHeaderRenderer,
                );
              }
            }
          }
        }
      } catch (_) {}

      for (let i = 0; i < directNodes.length; i++) {
        const u = readObjThumbUrl(directNodes[i]);
        if (u) return u;
      }
      return "";
    }

    async function fetchHtmlOgImage(listId) {
      try {
        const res = await fetch(
          "/playlist?list=" + encodeURIComponent(listId),
          {
            credentials: "same-origin",
          },
        );
        if (!res.ok) return "";
        const html = await res.text();
        const ogMatch = html.match(
          /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i,
        );
        if (ogMatch && ogMatch[1] && /^https?:\/\//i.test(ogMatch[1])) {
          return ogMatch[1].replace(/&amp;/g, "&");
        }
      } catch (_) {}
      return "";
    }

    function scheduleThumbRetry(delayMs) {
      clearTimeout(thumbRetryTimer);
      thumbRetryTimer = setTimeout(() => {
        if (!document.hidden) renderLeftSidebar(true);
      }, delayMs);
    }

    async function fetchMissingPlaylistThumbs(playlists) {
      const signedOut = Boolean(
        document.querySelector("ytmusic-nav-bar .sign-in-link"),
      );
      if (signedOut || !playlists.length) return;

      const missing = playlists.filter((pl) => {
        const sp = isSpecialPlaylist(pl);
        if (sp.isLiked || sp.isEpisodes) return false;
        if (pl.thumb) return false;
        const idOk = pl.listId && isCacheFresh(pl.listId);
        const titleOk = isCacheFresh("t:" + normText(pl.title));
        return !(idOk || titleOk);
      });

      if (!missing.length) return;
      if (!readYtCfg("INNERTUBE_API_KEY")) {
        scheduleThumbRetry(900);
        return;
      }

      const now = Date.now();
      const canBatch =
        !batchFetchInFlight &&
        ((lastBatchSuccessAt === 0 && now - lastBatchAttemptAt > 2500) ||
          (lastBatchSuccessAt > 0 && now - lastBatchSuccessAt > 60000));

      if (canBatch) {
        batchFetchInFlight = true;
        lastBatchAttemptAt = now;
        try {
          const browseIds = ["FEmusic_liked_playlists"];
          if (!libraryLandingTried) {
            browseIds.push("FEmusic_library_landing");
            libraryLandingTried = true;
          }
          let totalFound = 0;
          let changed = false;
          for (let b = 0; b < browseIds.length; b++) {
            const data = await innertubeBrowse(browseIds[b]);
            if (data) {
              const list = extractPlaylistThumbsFromJson(data);
              totalFound += list.length;
              for (let i = 0; i < list.length; i++) {
                if (storeThumb(list[i].listId, list[i].title, list[i].url)) {
                  changed = true;
                }
              }
            }
          }
          if (totalFound > 0) {
            lastBatchSuccessAt = Date.now();
          }
          if (changed) {
            saveThumbCache();
            renderLeftSidebar(true);
          }
        } catch (_) {
        } finally {
          batchFetchInFlight = false;
        }
      }

      if (perPlaylistWaveInFlight || Date.now() - lastPerPlaylistWaveAt < 1200)
        return;
      const stillMissing = missing.filter((pl) => {
        if (!pl.listId || getCachedThumb(pl) || failedThumbKeys.has(pl.listId))
          return false;
        const tries = perPlaylistAttempts[pl.listId] || 0;
        return tries < 2;
      });
      if (!stillMissing.length) return;

      perPlaylistWaveInFlight = true;
      lastPerPlaylistWaveAt = Date.now();
      const batch = stillMissing.slice(0, 6);
      batch.forEach((pl) => {
        perPlaylistAttempts[pl.listId] =
          (perPlaylistAttempts[pl.listId] || 0) + 1;
      });

      Promise.all(
        batch.map(async (pl) => {
          let url = "";
          try {
            const pData = await innertubeBrowse("VL" + pl.listId);
            url = extractHeaderThumbFromPlaylistJson(pData);
          } catch (_) {}
          if (!url) {
            url = await fetchHtmlOgImage(pl.listId);
          }
          if (url) {
            return storeThumb(pl.listId, pl.title, url);
          }
          return false;
        }),
      )
        .then((results) => {
          if (results.some(Boolean)) {
            saveThumbCache();
            renderLeftSidebar(true);
          }
        })
        .finally(() => {
          perPlaylistWaveInFlight = false;
          if (stillMissing.length > batch.length) {
            scheduleThumbRetry(1300);
          }
        });
    }

    function findPlaylistPlayEndpointInJson(root, listId) {
      if (!root || typeof root !== "object") return null;
      const headerCandidates = [
        root.header && root.header.musicResponsiveHeaderRenderer,
        root.header && root.header.musicDetailHeaderRenderer,
        root.header &&
          root.header.musicEditablePlaylistDetailHeaderRenderer &&
          root.header.musicEditablePlaylistDetailHeaderRenderer.header &&
          root.header.musicEditablePlaylistDetailHeaderRenderer.header
            .musicResponsiveHeaderRenderer,
      ];
      const seen = new WeakSet();
      for (let i = 0; i < headerCandidates.length; i++) {
        const h = headerCandidates[i];
        if (!h || typeof h !== "object") continue;
        const stack = [h];
        while (stack.length) {
          const cur = stack.pop();
          if (!cur || typeof cur !== "object" || seen.has(cur)) continue;
          seen.add(cur);
          if (Array.isArray(cur)) {
            for (let j = cur.length - 1; j >= 0; j--) stack.push(cur[j]);
            continue;
          }
          if (cur.playNavigationEndpoint) return cur.playNavigationEndpoint;
          if (cur.watchPlaylistEndpoint && cur.watchPlaylistEndpoint.playlistId)
            return cur;
          if (
            cur.watchEndpoint &&
            (cur.watchEndpoint.playlistId || cur.watchEndpoint.videoId)
          ) {
            return cur;
          }
          const keys = Object.keys(cur);
          for (let j = keys.length - 1; j >= 0; j--) {
            const v = cur[keys[j]];
            if (v && typeof v === "object") stack.push(v);
          }
        }
      }

      const stack2 = [root.contents || root];
      const seen2 = new WeakSet();
      while (stack2.length) {
        const cur = stack2.pop();
        if (!cur || typeof cur !== "object" || seen2.has(cur)) continue;
        seen2.add(cur);
        if (Array.isArray(cur)) {
          for (let j = cur.length - 1; j >= 0; j--) stack2.push(cur[j]);
          continue;
        }
        if (cur.watchEndpoint && cur.watchEndpoint.videoId) {
          const ep = Object.assign({}, cur.watchEndpoint);
          if (!ep.playlistId && listId) ep.playlistId = listId;
          return { watchEndpoint: ep };
        }
        const keys = Object.keys(cur);
        for (let j = keys.length - 1; j >= 0; j--) {
          const v = cur[keys[j]];
          if (v && typeof v === "object") stack2.push(v);
        }
      }
      return null;
    }

    function dispatchWatchEndpoint(endpoint, listId) {
      const app = document.querySelector("ytmusic-app");
      const target = app || document;
      if (endpoint) {
        try {
          target.dispatchEvent(
            new CustomEvent("yt-navigate", {
              bubbles: true,
              composed: true,
              detail: { endpoint },
            }),
          );
          return true;
        } catch (_) {}
      }
      const player = document.getElementById("movie_player");
      if (player && typeof player.loadPlaylist === "function" && listId) {
        try {
          player.loadPlaylist({ list: listId, listType: "playlist", index: 0 });
          return true;
        } catch (_) {}
      }
      return false;
    }

    function findVisibleHeaderPlayButton() {
      const selectors = [
        "ytmusic-responsive-header-renderer ytmusic-play-button-renderer button",
        "ytmusic-detail-header-renderer ytmusic-play-button-renderer button",
        "ytmusic-editable-playlist-detail-header-renderer ytmusic-play-button-renderer button",
        "ytmusic-responsive-header-renderer #play-button button",
        "ytmusic-detail-header-renderer #play-button button",
      ];
      for (let i = 0; i < selectors.length; i++) {
        const btn = document.querySelector(selectors[i]);
        if (!btn) continue;
        const r = btn.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) return btn;
      }
      return null;
    }

    function findNativeEntryElement(item) {
      if (item.el && item.el.isConnected) return item.el;
      const all = document.querySelectorAll("ytmusic-guide-entry-renderer");
      for (let i = 0; i < all.length; i++) {
        const info = readEntryData(all[i]);
        if (
          (item.listId && info.listId === item.listId) ||
          (item.href && info.href === item.href) ||
          (item.title && info.title === item.title)
        ) {
          return all[i];
        }
      }
      return null;
    }

    async function triggerPlaylistAutoPlay(pl, row) {
      const now = Date.now();
      if (now - lastPlayTriggerAt < 500) return;
      lastPlayTriggerAt = now;

      if (row) {
        row.classList.add("is-playing-req");
        setTimeout(() => row.classList.remove("is-playing-req"), 700);
      }

      const curPath = window.location.pathname || "";
      const curListId = extractListId(window.location.search || "", null);
      if (pl.listId && curPath === "/playlist" && curListId === pl.listId) {
        const headerPlay = findVisibleHeaderPlayButton();
        if (headerPlay) {
          headerPlay.click();
          return;
        }
      }

      const matchedEntry = findNativeEntryElement(pl);
      if (matchedEntry) {
        const guidePlayBtn = matchedEntry.querySelector(
          "ytmusic-play-button-renderer button, #play-button button, button.play-button",
        );
        if (guidePlayBtn) {
          guidePlayBtn.click();
          return;
        }
        const entryData =
          matchedEntry.data ||
          (matchedEntry.__data && matchedEntry.__data.data) ||
          (matchedEntry.polymerController &&
            matchedEntry.polymerController.data) ||
          null;
        const directEp =
          entryData &&
          entryData.playButton &&
          entryData.playButton.buttonRenderer &&
          entryData.playButton.buttonRenderer.navigationEndpoint;
        if (directEp && dispatchWatchEndpoint(directEp, pl.listId)) {
          return;
        }
      }

      const sp = isSpecialPlaylist(pl);
      const listId =
        pl.listId || (sp.isLiked ? "LM" : sp.isEpisodes ? "SE" : "");
      if (!listId) return;

      let endpoint = null;
      try {
        if (readYtCfg("INNERTUBE_API_KEY")) {
          const data = await innertubeBrowse("VL" + listId);
          endpoint = findPlaylistPlayEndpointInJson(data, listId);
        }
      } catch (_) {}

      if (!endpoint) {
        endpoint = { watchPlaylistEndpoint: { playlistId: listId } };
      }

      dispatchWatchEndpoint(endpoint, listId);
    }

    function classifyNavIcon(item) {
      const t = normText(item.title);
      const h = (item.href || "").toLowerCase();
      if (h === "/" || /^(home|beranda)$/.test(t)) {
        return { base: "home", active: "homeFill", key: "home" };
      }
      if (h.startsWith("/explore") || /^(explore|eksplorasi)$/.test(t)) {
        return { base: "explore", active: "explore", key: "explore" };
      }
      if (h.startsWith("/library") || /^(library|koleksi)$/.test(t)) {
        return { base: "library", active: "libraryFill", key: "library" };
      }
      if (
        h.includes("music_premium") ||
        h.includes("/upgrade") ||
        /^(upgrade|premium|music premium|dapatkan music premium|langganan)$/.test(
          t,
        )
      ) {
        return { base: "disc", active: "disc", key: "upgrade" };
      }
      return { base: "disc", active: "disc", key: "other" };
    }

    function isUrlMatch(itemHref) {
      if (!itemHref) return false;
      const curPath = window.location.pathname || "/";
      const curSearch = window.location.search || "";
      if (itemHref === "/")
        return curPath === "/" && !curSearch.includes("list=");
      if (itemHref.includes("list=")) {
        const m = itemHref.match(/[?&]list=([^&]+)/);
        return Boolean(m && curSearch.includes("list=" + m[1]));
      }
      return (
        curPath === itemHref ||
        (itemHref.length > 1 && curPath.startsWith(itemHref))
      );
    }

    function findNewPlaylistNativeButton() {
      const candidates = document.querySelectorAll(
        "ytmusic-guide-renderer button, ytmusic-guide-renderer tp-yt-paper-button, ytmusic-guide-renderer a, ytmusic-guide-section-renderer button, ytmusic-guide-section-renderer a",
      );
      for (let i = 0; i < candidates.length; i++) {
        const c = candidates[i];
        const sig = (
          (c.textContent || "") +
          " " +
          (c.getAttribute("aria-label") || "") +
          " " +
          (c.getAttribute("title") || "")
        ).toLowerCase();
        if (/new\s*playlist|playlist\s*baru|buat\s*playlist/.test(sig)) {
          return c;
        }
      }
      return null;
    }

    function collectSidebarEntries() {
      const navItems = [];
      const playlists = [];
      const seenNav = new Set();
      const seenPl = new Set();

      const guideSections = Array.from(
        document.querySelectorAll(
          "ytmusic-guide-renderer ytmusic-guide-section-renderer",
        ),
      );

      guideSections.forEach((sec, secIdx) => {
        const entries = Array.from(
          sec.querySelectorAll("ytmusic-guide-entry-renderer"),
        );
        entries.forEach((entryEl) => {
          const item = readEntryData(entryEl);
          if (!item.title) return;

          const lowTitle = normText(item.title);
          const lowHref = (item.href || "").toLowerCase();
          const isPrimaryNav =
            secIdx === 0 ||
            lowHref === "/" ||
            lowHref.startsWith("/explore") ||
            lowHref.startsWith("/library") ||
            lowHref.includes("music_premium") ||
            /^(home|beranda|explore|eksplorasi|library|koleksi|upgrade|premium|music premium|dapatkan music premium)$/.test(
              lowTitle,
            );

          if (isPrimaryNav) {
            const meta = classifyNavIcon(item);
            if (meta.key === "upgrade") return;
            const dedupeKey =
              meta.key !== "other" ? meta.key : lowHref || lowTitle;
            if (seenNav.has(dedupeKey)) return;
            seenNav.add(dedupeKey);
            navItems.push({ ...item, iconMeta: meta });
          } else {
            const dedupeKey = item.listId || lowHref || lowTitle;
            if (seenPl.has(dedupeKey)) return;
            seenPl.add(dedupeKey);
            const cachedUrl = item.thumb || getCachedThumb(item);
            playlists.push({ ...item, resolvedThumb: cachedUrl });
          }
        });
      });

      if (navItems.length === 0) {
        const miniEntries = Array.from(
          document.querySelectorAll("#mini-guide ytmusic-guide-entry-renderer"),
        );
        miniEntries.forEach((entryEl) => {
          const item = readEntryData(entryEl);
          if (!item.title) return;
          const meta = classifyNavIcon(item);
          if (meta.key === "upgrade") return;
          const dedupeKey =
            meta.key !== "other" ? meta.key : item.href || normText(item.title);
          if (seenNav.has(dedupeKey)) return;
          seenNav.add(dedupeKey);
          navItems.push({ ...item, iconMeta: meta });
        });
      }

      return { navItems, playlists };
    }

    function clickNativeEntry(item) {
      const targetEntry = findNativeEntryElement(item);
      if (!targetEntry) return;
      const target =
        targetEntry.querySelector(
          "a#endpoint, a[href], tp-yt-paper-item, button",
        ) || targetEntry;
      target.click();
    }

    function seedGuideOnceIfNeeded(playlistCount) {
      const signedOut = Boolean(
        document.querySelector("ytmusic-nav-bar .sign-in-link"),
      );
      if (signedOut || playlistCount > 0 || seedingInProgress) return;
      if (guideSeededAfterSignIn && guideSeedAttempted) return;

      const guideBtn = document.querySelector(
        "ytmusic-nav-bar #guide-button button, ytmusic-nav-bar #guide-button, ytmusic-nav-bar tp-yt-paper-icon-button.guide-icon, ytmusic-nav-bar yt-icon-button#guide-button",
      );
      if (!guideBtn) return;

      guideSeedAttempted = true;
      guideSeededAfterSignIn = true;
      seedingInProgress = true;
      document.documentElement.classList.add("dmusic-seeding-guide");

      try {
        guideBtn.click();
      } catch (_) {}

      setTimeout(() => {
        renderLeftSidebar(true);
        const drawer = document.querySelector("tp-yt-app-drawer#guide");
        const isPersistent =
          drawer &&
          (drawer.hasAttribute("persistent") ||
            Boolean(
              document.querySelector(
                "ytmusic-app-layout[guide-persistent-and-visible]",
              ),
            ));
        if (drawer && drawer.hasAttribute("opened") && !isPersistent) {
          try {
            guideBtn.click();
          } catch (_) {}
        }
        setTimeout(() => {
          document.documentElement.classList.remove("dmusic-seeding-guide");
          seedingInProgress = false;
          renderLeftSidebar(true);
        }, 250);
      }, 650);
    }

    function translateSearchPlaceholder() {
      const searchInput = document.querySelector(
        "ytmusic-search-box input#input",
      );
      if (!searchInput) return;
      const ph = (searchInput.getAttribute("placeholder") || "").trim();
      if (/telusuri lagu/i.test(ph)) {
        searchInput.setAttribute(
          "placeholder",
          "Search songs, albums, artists, podcasts",
        );
      }
    }

    function renderLeftSidebar(force = false) {
      applySidebarClasses();
      translateSearchPlaceholder();
      if (isSidebarHiddenByUser()) return;

      const panel = ensureLeftPanelDom();
      const navList = document.getElementById("dmusic-left-nav-list");
      const plScroll = document.getElementById("dmusic-left-pl-scroll");
      const newPlBtn = document.getElementById("dmusic-left-new-pl-btn");
      if (!panel || !navList || !plScroll) return;

      scrapeThumbsFromDom();

      const signedOut = Boolean(
        document.querySelector("ytmusic-nav-bar .sign-in-link"),
      );
      const { navItems, playlists } = collectSidebarEntries();

      if (!signedOut && playlists.length === 0) {
        seedGuideOnceIfNeeded(0);
      }
      if (signedOut) {
        guideSeededAfterSignIn = false;
      } else if (playlists.length > 0) {
        fetchMissingPlaylistThumbs(playlists);
      }

      const curUrl = window.location.pathname + window.location.search;
      const sig =
        (signedOut ? "OUT|" : "IN|") +
        curUrl +
        "|" +
        navItems
          .map((n) => n.title + (n.active || isUrlMatch(n.href) ? "*" : ""))
          .join(",") +
        "|" +
        playlists
          .map(
            (p) =>
              p.title +
              "::" +
              (p.resolvedThumb || "") +
              (p.active || isUrlMatch(p.href) ? "*" : ""),
          )
          .join(";");

      if (!force && sig === lastSig && curUrl === lastUrlKey) return;
      lastSig = sig;
      lastUrlKey = curUrl;

      if (newPlBtn) {
        newPlBtn.style.display =
          !signedOut && findNewPlaylistNativeButton() ? "inline-flex" : "none";
      }

      const navFrag = document.createDocumentFragment();
      navItems.forEach((item) => {
        const displayTitle = toEnglishLabel(item.title);
        const isActive = item.active || isUrlMatch(item.href);
        const iconName = isActive ? item.iconMeta.active : item.iconMeta.base;
        const iconColor = isActive ? "#ffffff" : "var(--dm-accent)";
        const btn = el(
          "button",
          null,
          {
            type: "button",
            className: "dmusic-left-nav-btn" + (isActive ? " is-active" : ""),
            title: displayTitle,
          },
          [
            makeIcon(iconName, 17, iconColor),
            el("span", null, {
              className: "dmusic-left-label",
              textContent: displayTitle,
            }),
          ],
        );
        btn.onclick = () => {
          clickNativeEntry(item);
          Array.from(navList.querySelectorAll(".dmusic-left-nav-btn")).forEach(
            (b) => b.classList.remove("is-active"),
          );
          btn.classList.add("is-active");
          clearTimeout(refreshTimer);
          refreshTimer = setTimeout(() => {
            renderLeftSidebar(true);
            anchorHomeContent(true);
            wakeMainContentImages();
          }, 220);
          setTimeout(() => {
            renderLeftSidebar(true);
            anchorHomeContent(true);
            wakeMainContentImages();
          }, 680);
        };
        navFrag.appendChild(btn);
      });
      clearEl(navList);
      navList.appendChild(navFrag);

      const plFrag = document.createDocumentFragment();
      if (signedOut) {
        const signBtn = el("button", null, {
          type: "button",
          className: "dmusic-left-signin-btn",
          textContent: "Sign in",
        });
        signBtn.onclick = () => {
          const proxy = document.getElementById("dmusic-titlebar-signin-btn");
          if (proxy) proxy.click();
        };
        plFrag.appendChild(
          el("div", null, { className: "dmusic-left-empty" }, [
            el("div", null, { textContent: "Sign in to see your playlists." }),
            signBtn,
          ]),
        );
      } else if (playlists.length === 0) {
        plFrag.appendChild(
          el("div", null, {
            className: "dmusic-left-empty",
            textContent: seedingInProgress
              ? "Loading playlists..."
              : "No playlists found yet.",
          }),
        );
      } else {
        playlists.forEach((pl) => {
          const isActive = pl.active || isUrlMatch(pl.href);
          const sp = isSpecialPlaylist(pl);
          const displayTitle = toEnglishLabel(pl.title);
          const displaySub = toEnglishLabel(pl.subtitle);

          let badge;
          if (sp.isLiked) {
            badge = el(
              "div",
              null,
              { className: "dmusic-left-pl-badge is-liked" },
              [makeIcon("heartFill", 16, "#ffffff")],
            );
          } else if (pl.resolvedThumb) {
            const img = el("img", null, {
              src: pl.resolvedThumb,
              alt: "",
              loading: "eager",
              decoding: "async",
              referrerpolicy: "no-referrer",
            });
            badge = el("div", null, { className: "dmusic-left-pl-badge" }, [
              img,
            ]);
            img.onerror = () => {
              const retryKey =
                (pl.listId || normText(pl.title)) + "::" + pl.resolvedThumb;
              if (!imgSoftRetries.has(retryKey)) {
                imgSoftRetries.add(retryKey);
                setTimeout(() => {
                  if (img.isConnected) img.src = pl.resolvedThumb;
                }, 3500);
                return;
              }
              if (pl.listId) {
                failedThumbKeys.add(pl.listId);
                delete thumbCache[pl.listId];
              }
              const tKey = "t:" + normText(pl.title);
              failedThumbKeys.add(tKey);
              delete thumbCache[tKey];
              saveThumbCache();
              clearEl(badge);
              badge.appendChild(
                makeIcon(
                  sp.isEpisodes ? "episodes" : "musicNote",
                  16,
                  "var(--dm-accent)",
                ),
              );
            };
          } else if (sp.isEpisodes) {
            badge = el(
              "div",
              null,
              { className: "dmusic-left-pl-badge is-episodes" },
              [makeIcon("episodes", 16, "var(--dm-accent)")],
            );
          } else {
            badge = el("div", null, { className: "dmusic-left-pl-badge" }, [
              makeIcon("musicNote", 16, "var(--dm-accent)"),
            ]);
          }

          const meta = el("div", null, { className: "dmusic-left-meta" }, [
            el("div", null, {
              className: "dmusic-left-pl-title",
              textContent: displayTitle,
            }),
            displaySub
              ? el("div", null, {
                  className: "dmusic-left-pl-sub",
                  textContent: displaySub,
                })
              : null,
          ]);

          const row = el(
            "button",
            null,
            {
              type: "button",
              className: "dmusic-left-pl-item" + (isActive ? " is-active" : ""),
              "data-list-id": pl.listId || "",
              title:
                (displaySub
                  ? displayTitle + " — " + displaySub
                  : displayTitle) + " (Double-click to play)",
            },
            [badge, meta],
          );

          row.onclick = (ev) => {
            if (ev && ev.detail >= 2) {
              ev.preventDefault();
              ev.stopPropagation();
              clearTimeout(singleClickTimer);
              triggerPlaylistAutoPlay(pl, row);
              return;
            }
            clearTimeout(singleClickTimer);
            singleClickTimer = setTimeout(() => {
              clickNativeEntry(pl);
              Array.from(
                plScroll.querySelectorAll(".dmusic-left-pl-item"),
              ).forEach((b) => b.classList.remove("is-active"));
              row.classList.add("is-active");
              clearTimeout(refreshTimer);
              refreshTimer = setTimeout(() => renderLeftSidebar(true), 220);
              setTimeout(() => renderLeftSidebar(true), 600);
            }, 250);
          };

          row.ondblclick = (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            clearTimeout(singleClickTimer);
            triggerPlaylistAutoPlay(pl, row);
          };

          plFrag.appendChild(row);
        });
      }

      clearEl(plScroll);
      plScroll.appendChild(plFrag);
    }

    function installObservers() {
      if (classObserverInstalled || typeof MutationObserver === "undefined")
        return;
      classObserverInstalled = true;
      const rootObs = new MutationObserver(() => {
        scheduleLayoutSync();
      });
      if (document.documentElement) {
        rootObs.observe(document.documentElement, {
          attributes: true,
          attributeFilter: ["class"],
        });
      }
      window.addEventListener(
        "resize",
        () => {
          if (isDispatchingResize) return;
          if (Math.abs(window.innerWidth - lastWinW) > 6) {
            lastWinW = window.innerWidth;
            scheduleLayoutSync();
            setTimeout(() => {
              anchorHomeContent(true);
              wakeMainContentImages();
            }, 160);
          }
        },
        { passive: true },
      );
      window.addEventListener("yt-navigate-finish", () => {
        if (!isOnHome()) restoreHomeStyles();
        setTimeout(() => {
          syncMainLayoutShift();
          anchorHomeContent(true);
          wakeMainContentImages();
        }, 200);
        setTimeout(() => {
          anchorHomeContent(true);
          wakeMainContentImages();
        }, 850);
      });
      window.addEventListener("popstate", () => {
        if (!isOnHome()) restoreHomeStyles();
        setTimeout(() => {
          syncMainLayoutShift();
          anchorHomeContent(true);
          wakeMainContentImages();
        }, 200);
      });
    }

    window.__dmusicSyncLeftSidebar = () => {
      injectLeftSidebarStyles();
      ensureLeftPanelDom();
      installObservers();
      renderLeftSidebar(true);
      syncMainLayoutShift();
      anchorHomeContent(true);
      wakeMainContentImages();
    };

    function boot() {
      injectLeftSidebarStyles();
      ensureLeftPanelDom();
      installObservers();
      applySidebarClasses();
      renderLeftSidebar(true);

      [450, 1200, 2200, 3500].forEach((ms) => {
        setTimeout(() => {
          syncMainLayoutShift();
          anchorHomeContent(true);
          wakeMainContentImages();
          renderLeftSidebar(true);
        }, ms);
      });

      setInterval(() => {
        if (!document.hidden) {
          renderLeftSidebar(false);
          checkHomeAlignDrift();
        }
      }, 900);
    }

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", boot);
    } else {
      boot();
    }
  } catch (err) {
    console.error("[D-Music Left Sidebar Error]", err);
  }
})();
/* === DMUSIC_LEFT_SIDEBAR_END === */

/* === DMUSIC_HOME_FLUSH_FIX_START === */
;(function homeFlushFixBoot() {
  try {
    if (window.top !== window.self) return;
    const host = (window.location && window.location.hostname) || "";
    if (/(^|\.)(accounts|myaccount)\.(google|youtube)\./i.test(host)) return;
    if (window.__dmusicHomeFlushFixInstalled) return;
    window.__dmusicHomeFlushFixInstalled = true;

    const SAFE_VARS = {
      "--ytmusic-browse-response-content-max-width": "none",
      "--ytmusic-horizontal-padding": "0px",
      "--ytmusic-page-horizontal-margin": "0px",
      "--ytmusic-grid-margin": "0px",
      "--ytmusic-section-list-padding": "0px",
      "--ytmusic-section-list-margin": "0px",
    };

    const saved = new Map();
    const patchedRoots = new WeakSet();
    let isApplying = false;
    let lastInnerW = 0;

    function injectFlushStyles() {
      const old = document.getElementById("dmusic-home-flush-fix-css");
      if (old) old.remove();
      const st = document.createElement("style");
      st.id = "dmusic-home-flush-fix-css";
      const varLines = Object.keys(SAFE_VARS)
        .map((k) => `  ${k}: ${SAFE_VARS[k]} !important;`)
        .join("\n");
      st.textContent = [
        "html.dmusic-has-left-panel.dmusic-on-home,",
        "html.dmusic-has-left-panel.dmusic-on-home ytmusic-browse-response,",
        "html.dmusic-has-left-panel.dmusic-on-home ytmusic-single-column-browse-results-renderer,",
        "html.dmusic-has-left-panel.dmusic-on-home ytmusic-section-list-renderer,",
        "html.dmusic-has-left-panel.dmusic-on-home ytmusic-item-section-renderer,",
        "html.dmusic-has-left-panel.dmusic-on-home ytmusic-carousel-shelf-renderer {",
        varLines,
        "}",
        "html.dmusic-has-left-panel.dmusic-on-home ytmusic-browse-response > .background-gradient,",
        "html.dmusic-has-left-panel.dmusic-on-home ytmusic-browse-response > div.background-gradient {",
        "  position: relative !important;",
        "  left: 0 !important;",
        "  right: 0 !important;",
        "  width: 100% !important;",
        "  max-width: 100% !important;",
        "  margin-left: 0 !important;",
        "  margin-right: 0 !important;",
        "  padding-left: 0 !important;",
        "  padding-right: 0 !important;",
        "  box-sizing: border-box !important;",
        "}",
        "html.dmusic-has-left-panel.dmusic-on-home ytmusic-browse-response #primary,",
        "html.dmusic-has-left-panel.dmusic-on-home ytmusic-browse-response #contents,",
        "html.dmusic-has-left-panel.dmusic-on-home ytmusic-single-column-browse-results-renderer,",
        "html.dmusic-has-left-panel.dmusic-on-home ytmusic-section-list-renderer,",
        "html.dmusic-has-left-panel.dmusic-on-home ytmusic-section-list-renderer > #contents,",
        "html.dmusic-has-left-panel.dmusic-on-home ytmusic-item-section-renderer,",
        "html.dmusic-has-left-panel.dmusic-on-home ytmusic-carousel-shelf-renderer,",
        "html.dmusic-has-left-panel.dmusic-on-home ytmusic-carousel-shelf-renderer > #header,",
        "html.dmusic-has-left-panel.dmusic-on-home ytmusic-carousel-shelf-renderer > div.header,",
        "html.dmusic-has-left-panel.dmusic-on-home ytmusic-carousel-shelf-renderer > div#header,",
        "html.dmusic-has-left-panel.dmusic-on-home ytmusic-carousel,",
        "html.dmusic-has-left-panel.dmusic-on-home ytmusic-carousel #items,",
        "html.dmusic-has-left-panel.dmusic-on-home ytmusic-carousel ul#items {",
        "  width: 100% !important;",
        "  max-width: none !important;",
        "  max-inline-size: none !important;",
        "  min-width: 0 !important;",
        "  margin-left: 0 !important;",
        "  margin-right: 0 !important;",
        "  margin-inline-start: 0 !important;",
        "  margin-inline-end: 0 !important;",
        "  padding-left: 0 !important;",
        "  padding-right: 0 !important;",
        "  padding-inline-start: 0 !important;",
        "  padding-inline-end: 0 !important;",
        "  box-sizing: border-box !important;",
        "  justify-self: stretch !important;",
        "  align-self: stretch !important;",
        "}",
        "html.dmusic-has-left-panel.dmusic-on-home ytmusic-carousel-shelf-basic-header-renderer {",
        "  margin-left: 0 !important;",
        "  margin-right: 0 !important;",
        "  margin-inline-start: 0 !important;",
        "  margin-inline-end: 0 !important;",
        "  max-width: none !important;",
        "  min-width: 0 !important;",
        "  flex: 1 1 auto !important;",
        "  width: auto !important;",
        "  box-sizing: border-box !important;",
        "}",
      ].join("\n");
      (document.head || document.documentElement).appendChild(st);
    }

    function injectShadowSafeVars(sr) {
      if (!sr || patchedRoots.has(sr)) return;
      patchedRoots.add(sr);
      const st = document.createElement("style");
      st.setAttribute("data-dm-home-flush-shadow", "1");
      const varLines = Object.keys(SAFE_VARS)
        .map((k) => `  ${k}: ${SAFE_VARS[k]} !important;`)
        .join("\n");
      st.textContent = ":host {\n" + varLines + "\n}";
      sr.appendChild(st);
    }

    function saveProp(el, prop, val) {
      if (!el || el.nodeType !== 1 || !el.style) return;
      let rec = saved.get(el);
      if (!rec) {
        rec = Object.create(null);
        saved.set(el, rec);
      }
      if (!Object.prototype.hasOwnProperty.call(rec, prop)) {
        rec[prop] = [
          el.style.getPropertyValue(prop),
          el.style.getPropertyPriority(prop),
        ];
      }
      if (
        el.style.getPropertyValue(prop) !== val ||
        el.style.getPropertyPriority(prop) !== "important"
      ) {
        el.style.setProperty(prop, val, "important");
      }
    }

    function restoreAll() {
      saved.forEach((rec, el) => {
        if (!el || !el.style) return;
        Object.keys(rec).forEach((prop) => {
          const [v, p] = rec[prop];
          if (v) el.style.setProperty(prop, v, p || "");
          else el.style.removeProperty(prop);
        });
      });
      saved.clear();
      lastInnerW = 0;
    }

    function getParentX(node) {
      if (!node) return null;
      if (node.parentElement) return node.parentElement;
      const rn =
        typeof node.getRootNode === "function" ? node.getRootNode() : null;
      return rn && rn.host ? rn.host : null;
    }

    function getVisibleBrowse() {
      const list = document.querySelectorAll("ytmusic-browse-response");
      let best = null;
      let bestArea = 0;
      for (let i = 0; i < list.length; i++) {
        const el = list[i];
        if (el.hasAttribute("hidden")) continue;
        const r = el.getBoundingClientRect();
        if (r.width > 100 && r.height > 100 && r.width * r.height > bestArea) {
          bestArea = r.width * r.height;
          best = el;
        }
      }
      return best;
    }

    function isInteractiveControl(el) {
      if (!el || !el.tagName) return false;
      const tag = el.tagName.toUpperCase();
      if (
        /BUTTON|YT-BUTTON|YTMUSIC-PLAY-BUTTON|TP-YT-PAPER-ICON-BUTTON/.test(tag)
      ) {
        return true;
      }
      const cls = typeof el.className === "string" ? el.className : "";
      return /more-content-button|previous-items-button|next-items-button/.test(
        cls,
      );
    }

    function flattenBox(el, contentPx) {
      if (!el || el.nodeType !== 1 || isInteractiveControl(el)) return;
      Object.keys(SAFE_VARS).forEach((k) => saveProp(el, k, SAFE_VARS[k]));
      if (contentPx > 280) {
        saveProp(el, "--ytmusic-content-width", contentPx + "px");
      }
      saveProp(el, "width", "100%");
      saveProp(el, "max-width", "none");
      saveProp(el, "max-inline-size", "none");
      saveProp(el, "min-width", "0px");
      saveProp(el, "margin-left", "0px");
      saveProp(el, "margin-right", "0px");
      saveProp(el, "margin-inline-start", "0px");
      saveProp(el, "margin-inline-end", "0px");
      saveProp(el, "padding-left", "0px");
      saveProp(el, "padding-right", "0px");
      saveProp(el, "padding-inline-start", "0px");
      saveProp(el, "padding-inline-end", "0px");
      saveProp(el, "box-sizing", "border-box");
      saveProp(el, "justify-self", "stretch");
      saveProp(el, "align-self", "stretch");

      const cs = getComputedStyle(el);
      if (
        cs.position === "relative" &&
        Math.abs(parseFloat(cs.left) || 0) > 1
      ) {
        saveProp(el, "left", "0px");
      }
      if (
        cs.position === "relative" &&
        Math.abs(parseFloat(cs.right) || 0) > 1
      ) {
        saveProp(el, "right", "0px");
      }
      if (cs.display.includes("grid")) {
        if (cs.justifyContent === "center" || cs.justifyContent === "end") {
          saveProp(el, "justify-content", "stretch");
        }
        if (cs.justifyItems === "center" || cs.justifyItems === "end") {
          saveProp(el, "justify-items", "stretch");
        }
        const gtc = (cs.gridTemplateColumns || "").trim();
        const hasSecondary =
          el.querySelector &&
          el.querySelector(":scope > #secondary:not([hidden])");
        if (
          gtc &&
          gtc.includes(" ") &&
          !hasSecondary &&
          el.id !== "items" &&
          el.tagName !== "YTMUSIC-CAROUSEL"
        ) {
          saveProp(el, "grid-template-columns", "minmax(0, 1fr)");
        }
      } else if (cs.display.includes("flex")) {
        const isRow = !cs.flexDirection || cs.flexDirection.startsWith("row");
        if (isRow && cs.justifyContent === "center") {
          saveProp(el, "justify-content", "flex-start");
        }
        if (!isRow && cs.alignItems === "center") {
          saveProp(el, "align-items", "stretch");
        }
      }
    }

    function guardCardsAndArrows(browse, innerW) {
      const carousels = browse.querySelectorAll("ytmusic-carousel");
      for (let i = 0; i < carousels.length; i++) {
        const car = carousels[i];
        saveProp(car, "--ytmusic-content-width", innerW + "px");
        const carW = Math.floor(car.getBoundingClientRect().width) || innerW;
        if (carW < 280) continue;

        const items = car.querySelector("#items");
        if (items) {
          saveProp(items, "margin-left", "0px");
          saveProp(items, "margin-right", "0px");
          saveProp(items, "margin-inline-start", "0px");
          saveProp(items, "margin-inline-end", "0px");
          saveProp(items, "padding-left", "0px");
          saveProp(items, "padding-right", "0px");
          saveProp(items, "width", "100%");
          saveProp(items, "max-width", "none");
          saveProp(items, "box-sizing", "border-box");
        }

        const cards = car.querySelectorAll("ytmusic-two-row-item-renderer");
        if (!cards.length) continue;

        const prevW = car.dataset.dmFlushCardW || "";
        if (prevW && Math.abs(Number(prevW) - carW) > 12) {
          if (items) {
            items.style.removeProperty("grid-template-columns");
            items.style.removeProperty("grid-auto-columns");
          }
          for (let j = 0; j < cards.length; j++) {
            cards[j].style.removeProperty("width");
            cards[j].style.removeProperty("min-width");
          }
          delete car.dataset.dmFlushCardW;
        }

        const firstW = cards[0].getBoundingClientRect().width;
        const needsResize = firstW < 80 || (carW >= 960 && firstW < 150);
        if (needsResize) {
          if (typeof car.notifyResize === "function") {
            try {
              car.notifyResize();
            } catch (_) {}
          }
          if (typeof car.recalculateLayout_ === "function") {
            try {
              car.recalculateLayout_();
            } catch (_) {}
          }
          const afterW = cards[0].getBoundingClientRect().width;
          if (afterW < 80 || (carW >= 960 && afterW < 150)) {
            const gap = 24;
            const cols = Math.max(
              4,
              Math.min(7, Math.floor((carW + gap) / 200)),
            );
            const cardW = Math.max(
              150,
              Math.floor((carW - (cols - 1) * gap) / cols),
            );
            if (items) {
              saveProp(items, "grid-template-columns", "none");
              saveProp(items, "grid-auto-columns", cardW + "px");
              saveProp(items, "column-gap", gap + "px");
            }
            for (let j = 0; j < cards.length; j++) {
              saveProp(cards[j], "width", cardW + "px");
              saveProp(cards[j], "min-width", cardW + "px");
            }
            car.dataset.dmFlushCardW = String(carW);
          }
        }
      }

      const maxRight = window.innerWidth - 28;
      const shelves = browse.querySelectorAll(
        "ytmusic-carousel-shelf-renderer",
      );
      for (let i = 0; i < shelves.length; i++) {
        const shelf = shelves[i];
        const nb = shelf.querySelector(
          ".next-items-button, #next-items-button",
        );
        const pb = shelf.querySelector(
          ".previous-items-button, #previous-items-button",
        );
        const more = shelf.querySelector(".more-content-button");
        if (!nb) continue;
        nb.style.removeProperty("transform");
        if (pb) pb.style.removeProperty("transform");
        if (more) more.style.removeProperty("transform");
        const r = nb.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) {
          const clip = Math.ceil(r.right - maxRight);
          if (clip > 0 && clip < 120) {
            nb.style.setProperty(
              "transform",
              "translateX(-" + clip + "px)",
              "important",
            );
            if (pb)
              pb.style.setProperty(
                "transform",
                "translateX(-" + clip + "px)",
                "important",
              );
            if (more)
              more.style.setProperty(
                "transform",
                "translateX(-" + clip + "px)",
                "important",
              );
          }
        }
      }
    }

    function enforceFlushLeft() {
      if (isApplying) return;
      const root = document.documentElement;
      if (
        !root ||
        !root.classList.contains("dmusic-has-left-panel") ||
        !root.classList.contains("dmusic-on-home")
      ) {
        if (saved.size) restoreAll();
        return;
      }
      if (root.classList.contains("dmusic-left-animating")) return;

      isApplying = true;
      try {
        injectFlushStyles();
        const browse = getVisibleBrowse();
        if (!browse) return;

        // 1) Hentikan overflow DIV.background-gradient keluar dari browse-page
        const bg = browse.querySelector(":scope > .background-gradient");
        if (bg) {
          saveProp(bg, "position", "relative");
          saveProp(bg, "left", "0px");
          saveProp(bg, "right", "0px");
          saveProp(bg, "width", "100%");
          saveProp(bg, "max-width", "100%");
          saveProp(bg, "margin-left", "0px");
          saveProp(bg, "margin-right", "0px");
          saveProp(bg, "padding-left", "0px");
          saveProp(bg, "padding-right", "0px");
          saveProp(bg, "box-sizing", "border-box");
        }

        const bcs = getComputedStyle(browse);
        const padL = parseFloat(bcs.paddingLeft) || 0;
        const padR = parseFloat(bcs.paddingRight) || 0;
        const innerW = Math.floor(
          (browse.clientWidth || browse.getBoundingClientRect().width) -
            padL -
            padR,
        );
        if (innerW < 280) return;

        Object.keys(SAFE_VARS).forEach((k) =>
          saveProp(browse, k, SAFE_VARS[k]),
        );
        saveProp(browse, "--ytmusic-content-width", innerW + "px");
        if (browse.shadowRoot) injectShadowSafeVars(browse.shadowRoot);

        const chipBar = browse.querySelector("ytmusic-chip-cloud-renderer");
        const shelves = browse.querySelectorAll(
          "ytmusic-carousel-shelf-renderer",
        );
        if (!shelves.length) return;

        const targetLeft = chipBar
          ? Math.round(chipBar.getBoundingClientRect().left)
          : Math.round(browse.getBoundingClientRect().left + padL);
        const widthChanged = Math.abs(innerW - lastInnerW) > 8;
        lastInnerW = innerW;

        let resizedAny = widthChanged;
        for (let i = 0; i < shelves.length; i++) {
          const shelf = shelves[i];
          const sr = shelf.getBoundingClientRect();
          if (sr.height <= 0) continue;

          const shelfHeader = shelf.querySelector(
            "ytmusic-carousel-shelf-basic-header-renderer",
          );
          const items = shelf.querySelector("#items");
          const headerOff =
            shelfHeader &&
            Math.abs(
              Math.round(shelfHeader.getBoundingClientRect().left) - targetLeft,
            ) > 4;
          const itemsOff =
            items &&
            (Math.abs(
              Math.round(items.getBoundingClientRect().left) - targetLeft,
            ) > 4 ||
              (parseFloat(getComputedStyle(items).marginLeft) || 0) > 2);
          const shelfOff =
            Math.abs(Math.round(sr.left) - targetLeft) > 4 ||
            Math.abs(Math.round(sr.width) - innerW) > 12;

          if (
            widthChanged ||
            headerOff ||
            itemsOff ||
            shelfOff ||
            shelf.dataset.dmFlushV2 !== "1"
          ) {
            shelf.dataset.dmFlushV2 = "1";

            // Ratakan semua ancestor shelf sampai browse
            let cur = shelf;
            let guard = 0;
            while (
              cur &&
              cur !== browse &&
              cur !== document.body &&
              guard < 18
            ) {
              guard++;
              if (cur.nodeType === 1) {
                flattenBox(cur, innerW);
                if (cur.shadowRoot) injectShadowSafeVars(cur.shadowRoot);
                const rn =
                  typeof cur.getRootNode === "function"
                    ? cur.getRootNode()
                    : null;
                if (rn && rn.host && rn.host.shadowRoot)
                  injectShadowSafeVars(rn.host.shadowRoot);
              }
              cur = getParentX(cur);
            }

            // Ratakan SEMUA wrapper di antara shelfHeader dan shelf (penyebab DFUK di left:287)
            if (shelfHeader) {
              saveProp(shelfHeader, "margin-left", "0px");
              saveProp(shelfHeader, "margin-right", "0px");
              saveProp(shelfHeader, "margin-inline-start", "0px");
              saveProp(shelfHeader, "margin-inline-end", "0px");
              saveProp(shelfHeader, "max-width", "none");
              saveProp(shelfHeader, "min-width", "0px");
              saveProp(shelfHeader, "flex", "1 1 auto");
              saveProp(shelfHeader, "width", "auto");
              let hCur = getParentX(shelfHeader);
              let hGuard = 0;
              while (
                hCur &&
                hCur !== shelf &&
                hCur !== document.body &&
                hGuard < 10
              ) {
                hGuard++;
                if (hCur.nodeType === 1) flattenBox(hCur, innerW);
                hCur = getParentX(hCur);
              }
            }

            // Ratakan ytmusic-carousel & ul#items (hapus margin 172.5px)
            const car = shelf.querySelector("ytmusic-carousel");
            if (car) {
              flattenBox(car, innerW);
              const carItems = car.querySelector("#items");
              if (carItems) {
                saveProp(carItems, "margin-left", "0px");
                saveProp(carItems, "margin-right", "0px");
                saveProp(carItems, "margin-inline-start", "0px");
                saveProp(carItems, "margin-inline-end", "0px");
                saveProp(carItems, "padding-left", "0px");
                saveProp(carItems, "padding-right", "0px");
                saveProp(carItems, "width", "100%");
                saveProp(carItems, "max-width", "none");
                saveProp(carItems, "box-sizing", "border-box");
              }
            }
            resizedAny = true;
          }
        }

        if (resizedAny) {
          for (let i = 0; i < shelves.length; i++) {
            const car = shelves[i].querySelector("ytmusic-carousel");
            if (car && typeof car.notifyResize === "function") {
              try {
                car.notifyResize();
              } catch (_) {}
            }
            if (car && typeof car.recalculateLayout_ === "function") {
              try {
                car.recalculateLayout_();
              } catch (_) {}
            }
          }
        }

        guardCardsAndArrows(browse, innerW);
      } finally {
        isApplying = false;
      }
    }

    function schedule() {
      [80, 260, 750, 1600].forEach((ms) => setTimeout(enforceFlushLeft, ms));
    }

    window.addEventListener("yt-navigate-finish", schedule);
    window.addEventListener("popstate", schedule);
    window.addEventListener("resize", () => setTimeout(enforceFlushLeft, 150), {
      passive: true,
    });
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", schedule);
    } else {
      schedule();
    }
    setInterval(() => {
      if (!document.hidden) enforceFlushLeft();
    }, 800);
  } catch (err) {
    console.error("[D-Music Home Flush Fix Error]", err);
  }
})();
/* === DMUSIC_HOME_FLUSH_FIX_END === */

/* === DMUSIC_HIDE_LIBRARY_YTM_BTNS_START === */
;(function hideLibraryYtmBtnsBoot() {
  try {
    if (window.top !== window.self) return;
    const host = (window.location && window.location.hostname) || "";
    if (!/(^|\.)music\.youtube\.com$/i.test(host)) return;
    if (window.__dmusicHideLibBtnsInstalled) return;
    window.__dmusicHideLibBtnsInstalled = true;

    function injectCss() {
      if (document.getElementById("dmusic-hide-lib-btns-css")) return;
      const st = document.createElement("style");
      st.id = "dmusic-hide-lib-btns-css";
      st.textContent = [
        "html.dmusic-on-library ytmusic-nav-bar ytmusic-settings-button:not([id^='dmusic-']):not([id^='ytm-']),",
        "html.dmusic-on-library ytmusic-nav-bar ytmusic-history-button:not([id^='dmusic-']):not([id^='ytm-']),",
        "html.dmusic-on-library ytmusic-nav-bar a[href='/history']:not([id^='dmusic-']):not([id^='ytm-']),",
        "html.dmusic-on-library ytmusic-nav-bar a[href^='/history?']:not([id^='dmusic-']):not([id^='ytm-']),",
        "html.dmusic-on-library ytmusic-nav-bar [data-dm-hide-on-library='1'] {",
        "  display: none !important;",
        "}",
      ].join("\n");
      (document.head || document.documentElement).appendChild(st);
    }

    function isLibraryPage() {
      const p = (window.location.pathname || "/").toLowerCase();
      return p === "/library" || p.startsWith("/library/");
    }

    function isDmusicElement(el) {
      let cur = el;
      let guard = 0;
      while (cur && cur.nodeType === 1 && guard < 6) {
        if (cur.tagName === "YTMUSIC-NAV-BAR") break;
        guard++;
        const id = (cur.id || "").toLowerCase();
        const cls =
          typeof cur.className === "string" ? cur.className.toLowerCase() : "";
        const aria = (
          (cur.getAttribute && cur.getAttribute("aria-label")) ||
          ""
        ).toLowerCase();
        const title = (
          (cur.getAttribute && cur.getAttribute("title")) ||
          ""
        ).toLowerCase();
        if (
          id.startsWith("dmusic-") ||
          id.startsWith("ytm-") ||
          cls.includes("dmusic-") ||
          cls.includes("ytm-studio") ||
          cls.includes("played-history") ||
          cur.hasAttribute("data-dm-btn") ||
          cur.hasAttribute("data-dmusic") ||
          aria.includes("played history") ||
          title.includes("played history") ||
          aria.includes("d-music") ||
          title.includes("d-music")
        ) {
          return true;
        }
        cur = cur.parentElement;
      }
      return false;
    }

    function matchesNativeHistoryOrMenu(el) {
      const tag = (el.tagName || "").toUpperCase();
      if (tag === "YTMUSIC-SETTINGS-BUTTON" || tag === "YTMUSIC-HISTORY-BUTTON")
        return true;

      const href = (
        (el.getAttribute && el.getAttribute("href")) ||
        ""
      ).toLowerCase();
      if (
        /^\/history(\b|\?|$)/.test(href) ||
        href.includes("music.youtube.com/history")
      ) {
        return true;
      }

      const label = (
        ((el.getAttribute && el.getAttribute("aria-label")) || "") +
        " " +
        ((el.getAttribute && el.getAttribute("title")) || "")
      )
        .trim()
        .toLowerCase();

      if (
        /^(history|riwayat|histori|settings|setelan|more|more options|more actions|opsi lainnya|lainnya|menu)$/.test(
          label,
        ) ||
        /\b(listening history|watch history|riwayat tontonan|riwayat pemutaran|riwayat mendengarkan)\b/.test(
          label,
        )
      ) {
        return true;
      }

      const iconAttr = (
        (el.getAttribute && el.getAttribute("icon")) ||
        ""
      ).toLowerCase();
      const childIcon =
        el.querySelector && el.querySelector("yt-icon, iron-icon");
      const childIconAttr = (
        (childIcon &&
          childIcon.getAttribute &&
          childIcon.getAttribute("icon")) ||
        ""
      ).toLowerCase();
      if (
        /(more_vert|history)/.test(iconAttr) ||
        /(more_vert|history)/.test(childIconAttr)
      ) {
        return true;
      }

      return false;
    }

    function tagNativeButtons() {
      const nav = document.querySelector("ytmusic-nav-bar");
      if (!nav) return;
      const scope = nav.querySelector(".right-content") || nav;
      const nodes = scope.querySelectorAll(
        "ytmusic-settings-button, ytmusic-history-button, a, button, tp-yt-paper-icon-button, yt-icon-button",
      );
      for (let i = 0; i < nodes.length; i++) {
        const el = nodes[i];
        if (
          el.closest(
            ".left-content, ytmusic-search-box, .search-box, #search-box",
          )
        )
          continue;
        if (isDmusicElement(el)) continue;
        if (!matchesNativeHistoryOrMenu(el)) continue;
        const wrap =
          el.closest(
            "ytmusic-settings-button, ytmusic-history-button, yt-button-renderer",
          ) || el;
        if (
          wrap &&
          wrap !== nav &&
          wrap !== scope &&
          !isDmusicElement(wrap) &&
          !wrap.querySelector(
            "[id^='dmusic-'], [id^='ytm-'], [class*='dmusic-']",
          )
        ) {
          wrap.setAttribute("data-dm-hide-on-library", "1");
        }
      }
    }

    function sync() {
      const root = document.documentElement;
      if (!root) return;
      injectCss();
      const onLib = isLibraryPage();
      root.classList.toggle("dmusic-on-library", onLib);
      if (onLib) tagNativeButtons();
    }

    window.addEventListener("yt-navigate-finish", () => setTimeout(sync, 60));
    window.addEventListener("yt-page-data-updated", () => setTimeout(sync, 60));
    window.addEventListener("popstate", () => setTimeout(sync, 60));
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", sync, { once: true });
    } else {
      sync();
    }
    setInterval(() => {
      if (!document.hidden) sync();
    }, 500);
  } catch (err) {
    console.warn("[D-Music Hide Library Buttons Error]", err);
  }
})();
/* === DMUSIC_HIDE_LIBRARY_YTM_BTNS_END === */

/* === DMUSIC_LOCAL_PLAYLISTS_START === */
;(function localPlaylistsBoot() {
  try {
    if (window.top !== window.self) return;
    const host = (window.location && window.location.hostname) || "";
    if (!/(^|\.)music\.youtube\.com$/i.test(host)) return;
    if (window.__dmusicLocalPlaylistsInstalled) return;
    window.__dmusicLocalPlaylistsInstalled = true;

    const FALLBACK_KEY = "dm_local_playlists_backup_v1";
    const QUEUE_KEY = "dm_local_queue_v1";

    let store = { version: 1, playlists: [] };
    let loaded = false;
    let saveChain = Promise.resolve();
    let activeQueue = readQueue();
    let selectedId = null;
    let modalOpen = false;
    let popoverOpen = false;
    let showCreateInline = false;
    let showAddLinkInline = false;
    let pendingDeleteId = null;
    let editingNameId = null;
    let statusMsg = "";
    let statusTimer = 0;
    let lastAdvanceAt = 0;
    let lastNavAttemptAt = 0;

    function getInvoke() {
      if (
        window.__TAURI__ &&
        window.__TAURI__.core &&
        typeof window.__TAURI__.core.invoke === "function"
      ) {
        return window.__TAURI__.core.invoke;
      }
      if (
        window.__TAURI_INTERNALS__ &&
        typeof window.__TAURI_INTERNALS__.invoke === "function"
      ) {
        return window.__TAURI_INTERNALS__.invoke;
      }
      return null;
    }

    function el(tag, className, text) {
      const n = document.createElement(tag);
      if (className) n.className = className;
      if (text !== undefined && text !== null) n.textContent = String(text);
      return n;
    }

    function safeThumb(url, videoId) {
      const s = String(url || "").trim();
      if (/^https?:\/\//i.test(s)) return s;
      if (/^[A-Za-z0-9_-]{11}$/.test(videoId || "")) {
        return "https://i.ytimg.com/vi/" + videoId + "/hqdefault.jpg";
      }
      return "";
    }

    function makeId(prefix) {
      return (
        prefix +
        "_" +
        Date.now().toString(36) +
        "_" +
        Math.random().toString(36).slice(2, 7)
      );
    }

    function extractVideoId(raw) {
      const s = String(raw || "").trim();
      if (!s) return "";
      if (/^[A-Za-z0-9_-]{11}$/.test(s)) return s;
      let m = s.match(/[?&]v=([A-Za-z0-9_-]{11})/);
      if (m) return m[1];
      m = s.match(/youtu\.be\/([A-Za-z0-9_-]{11})/);
      if (m) return m[1];
      m = s.match(/\/(?:shorts|embed)\/([A-Za-z0-9_-]{11})/);
      if (m) return m[1];
      return "";
    }

    function normalizeTrack(t) {
      if (!t || typeof t !== "object") return null;
      const videoId = extractVideoId(t.videoId || t.id || t.url || "");
      if (!videoId) return null;
      return {
        videoId,
        title: String(t.title || "Track " + videoId)
          .trim()
          .slice(0, 180),
        artist: String(t.artist || "Unknown artist")
          .trim()
          .slice(0, 140),
        thumbnail: safeThumb(t.thumbnail, videoId),
        duration: String(t.duration || "")
          .trim()
          .slice(0, 20),
        addedAt: Number(t.addedAt) || Date.now(),
      };
    }

    function normalizeStore(raw) {
      const out = { version: 1, playlists: [] };
      const list =
        raw && Array.isArray(raw.playlists)
          ? raw.playlists
          : Array.isArray(raw)
            ? raw
            : [];
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        if (!p || typeof p !== "object") continue;
        const name = String(p.name || "")
          .trim()
          .slice(0, 80);
        if (!name) continue;
        const tracks = [];
        const srcTracks = Array.isArray(p.tracks) ? p.tracks : [];
        for (let j = 0; j < srcTracks.length; j++) {
          const nt = normalizeTrack(srcTracks[j]);
          if (nt) tracks.push(nt);
        }
        out.playlists.push({
          id: String(p.id || makeId("lp")),
          name,
          createdAt: Number(p.createdAt) || Date.now(),
          updatedAt: Number(p.updatedAt) || Date.now(),
          tracks,
        });
      }
      return out;
    }

    function readQueue() {
      try {
        const raw = localStorage.getItem(QUEUE_KEY);
        if (!raw) return null;
        const q = JSON.parse(raw);
        if (!q || !q.playlistId || !Array.isArray(q.order)) return null;
        return q;
      } catch (_) {
        return null;
      }
    }

    function writeQueue(q) {
      activeQueue = q;
      try {
        if (q) localStorage.setItem(QUEUE_KEY, JSON.stringify(q));
        else localStorage.removeItem(QUEUE_KEY);
      } catch (_) {}
      renderSidebarSection();
      if (modalOpen) renderModal();
    }

    function getPlaylist(id) {
      return store.playlists.find((p) => p.id === id) || null;
    }

    function flashStatus(msg) {
      statusMsg = msg;
      clearTimeout(statusTimer);
      statusTimer = setTimeout(() => {
        statusMsg = "";
        if (modalOpen) renderModal();
        if (popoverOpen) renderPopover();
      }, 2800);
      if (modalOpen) renderModal();
      if (popoverOpen) renderPopover();
    }

    async function loadStore() {
      const inv = getInvoke();
      if (inv) {
        try {
          const rawStr = await inv("get_local_playlists");
          const parsed = JSON.parse(rawStr || '{"version":1,"playlists":[]}');
          store = normalizeStore(parsed);
          try {
            localStorage.setItem(FALLBACK_KEY, JSON.stringify(store));
          } catch (_) {}
          loaded = true;
          afterStoreChanged();
          return;
        } catch (err) {
          console.warn("[D-Music Local Playlists Load Error]", err);
        }
      }
      try {
        const raw = localStorage.getItem(FALLBACK_KEY);
        if (raw) store = normalizeStore(JSON.parse(raw));
      } catch (_) {}
      loaded = true;
      afterStoreChanged();
    }

    function persistStore() {
      const payload = JSON.stringify(store);
      try {
        localStorage.setItem(FALLBACK_KEY, payload);
      } catch (_) {}
      const inv = getInvoke();
      if (inv) {
        saveChain = saveChain
          .then(() => inv("save_local_playlists", { data: payload }))
          .catch((err) =>
            console.warn("[D-Music Local Playlists Save Error]", err),
          );
      }
      afterStoreChanged();
    }

    function afterStoreChanged() {
      if (selectedId && !getPlaylist(selectedId)) {
        selectedId = store.playlists.length ? store.playlists[0].id : null;
      }
      if (!selectedId && store.playlists.length) {
        selectedId = store.playlists[0].id;
      }
      if (activeQueue && !getPlaylist(activeQueue.playlistId)) {
        writeQueue(null);
      }
      renderSidebarSection();
      if (modalOpen) renderModal();
      if (popoverOpen) renderPopover();
      syncLibraryBanner();
    }

    function getCurrentVideoId() {
      try {
        const mp = document.getElementById("movie_player");
        if (mp && typeof mp.getVideoData === "function") {
          const vd = mp.getVideoData();
          if (vd && vd.video_id && /^[A-Za-z0-9_-]{11}$/.test(vd.video_id)) {
            return vd.video_id;
          }
        }
      } catch (_) {}
      try {
        const sp = new URLSearchParams(window.location.search || "");
        const v = sp.get("v") || "";
        if (/^[A-Za-z0-9_-]{11}$/.test(v)) return v;
      } catch (_) {}
      const link = document.querySelector(
        "ytmusic-player-bar a[href*='watch?v='], a.ytp-title-link",
      );
      if (link) {
        const id = extractVideoId(link.getAttribute("href") || "");
        if (id) return id;
      }
      return "";
    }

    function getCurrentTrack() {
      const videoId = getCurrentVideoId();
      if (!videoId) return null;

      let title = "";
      let artist = "";
      let thumbnail = "";
      let duration = "";

      const bar = document.querySelector("ytmusic-player-bar");
      if (bar) {
        const tEl = bar.querySelector(".title, yt-formatted-string.title");
        if (tEl) title = (tEl.textContent || "").trim();
        const bEl = bar.querySelector(".byline, yt-formatted-string.byline");
        if (bEl) {
          const rawByline = (bEl.textContent || "").replace(/\s+/g, " ").trim();
          artist = rawByline.split("•")[0].trim();
        }
        const img = bar.querySelector("img.image, img#img");
        if (img && img.src) thumbnail = img.src;
        const ti = bar.querySelector(".time-info");
        if (ti) {
          const parts = (ti.textContent || "").split("/");
          if (parts.length === 2) duration = parts[1].trim();
        }
      }

      if (!title || !artist) {
        try {
          const md = navigator.mediaSession && navigator.mediaSession.metadata;
          if (md) {
            if (!title && md.title) title = md.title;
            if (!artist && md.artist) artist = md.artist;
            if (!thumbnail && md.artwork && md.artwork.length) {
              thumbnail = md.artwork[md.artwork.length - 1].src || "";
            }
          }
        } catch (_) {}
      }

      if (!title || !artist) {
        try {
          const mp = document.getElementById("movie_player");
          const vd =
            mp && typeof mp.getVideoData === "function"
              ? mp.getVideoData()
              : null;
          if (vd) {
            if (!title && vd.title) title = vd.title;
            if (!artist && vd.author) artist = vd.author;
          }
        } catch (_) {}
      }

      return normalizeTrack({
        videoId,
        title,
        artist,
        thumbnail,
        duration,
        addedAt: Date.now(),
      });
    }

    function isQueueActive() {
      if (!activeQueue) return false;
      const pl = getPlaylist(activeQueue.playlistId);
      if (!pl || !pl.tracks.length || !activeQueue.order.length) return false;
      const curId = getCurrentVideoId();
      if (Date.now() - (activeQueue.startedAt || 0) < 20000) return true;
      return Boolean(curId && curId === activeQueue.videoId);
    }

    function navigateWatch(videoId) {
      lastNavAttemptAt = Date.now();
      const targetUrl =
        "https://music.youtube.com/watch?v=" + encodeURIComponent(videoId);
      try {
        const ytmApp = document.querySelector("ytmusic-app");
        if (ytmApp) {
          ytmApp.dispatchEvent(
            new CustomEvent("yt-navigate", {
              bubbles: true,
              composed: true,
              detail: {
                endpoint: {
                  watchEndpoint: { videoId },
                },
              },
            }),
          );
          setTimeout(() => {
            if (
              getCurrentVideoId() !== videoId &&
              Date.now() - lastNavAttemptAt >= 850
            ) {
              window.location.assign(targetUrl);
            }
          }, 950);
          return;
        }
      } catch (_) {}
      window.location.assign(targetUrl);
    }

    function shuffledIndices(len, firstIdx) {
      const rest = [];
      for (let i = 0; i < len; i++) {
        if (i !== firstIdx) rest.push(i);
      }
      for (let i = rest.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = rest[i];
        rest[i] = rest[j];
        rest[j] = tmp;
      }
      return firstIdx >= 0 && firstIdx < len ? [firstIdx].concat(rest) : rest;
    }

    function playPlaylist(playlistId, startIndex, shuffle) {
      const pl = getPlaylist(playlistId);
      if (!pl || !pl.tracks.length) {
        flashStatus("This playlist is empty.");
        return;
      }
      const len = pl.tracks.length;
      const safeStart = Math.max(0, Math.min(len - 1, startIndex || 0));
      const order = shuffle
        ? shuffledIndices(
            len,
            startIndex !== undefined && startIndex !== null
              ? safeStart
              : Math.floor(Math.random() * len),
          )
        : Array.from({ length: len }, (_, i) => i);
      const pos = shuffle ? 0 : safeStart;
      const track = pl.tracks[order[pos]];
      if (!track) return;

      writeQueue({
        playlistId: pl.id,
        order,
        pos,
        shuffle: Boolean(shuffle),
        videoId: track.videoId,
        startedAt: Date.now(),
      });
      navigateWatch(track.videoId);
    }

    function stepQueue(delta) {
      if (!activeQueue) return false;
      const pl = getPlaylist(activeQueue.playlistId);
      if (!pl || !pl.tracks.length) {
        writeQueue(null);
        return false;
      }
      const order = activeQueue.order.filter(
        (idx) => idx >= 0 && idx < pl.tracks.length,
      );
      if (!order.length) {
        writeQueue(null);
        return false;
      }
      const nextPos = (activeQueue.pos + delta + order.length) % order.length;
      const track = pl.tracks[order[nextPos]];
      if (!track) return false;
      writeQueue({
        playlistId: pl.id,
        order,
        pos: nextPos,
        shuffle: Boolean(activeQueue.shuffle),
        videoId: track.videoId,
        startedAt: Date.now(),
      });
      navigateWatch(track.videoId);
      return true;
    }

    function createPlaylist(name) {
      const clean = String(name || "")
        .trim()
        .slice(0, 80);
      if (!clean) {
        flashStatus("Playlist name cannot be empty.");
        return null;
      }
      const pl = {
        id: makeId("lp"),
        name: clean,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        tracks: [],
      };
      store.playlists.unshift(pl);
      selectedId = pl.id;
      persistStore();
      flashStatus('Playlist "' + clean + '" created.');
      return pl;
    }

    function addTrack(playlistId, track, allowDup) {
      const pl = getPlaylist(playlistId);
      const nt = normalizeTrack(track);
      if (!pl || !nt) return false;
      if (!allowDup && pl.tracks.some((t) => t.videoId === nt.videoId)) {
        flashStatus('"' + nt.title + '" is already in ' + pl.name + ".");
        return false;
      }
      pl.tracks.push(nt);
      pl.updatedAt = Date.now();
      if (activeQueue && activeQueue.playlistId === pl.id) {
        activeQueue.order.push(pl.tracks.length - 1);
        writeQueue(activeQueue);
      }
      persistStore();
      flashStatus('Added to "' + pl.name + '".');
      return true;
    }

    function removeTrack(playlistId, idx) {
      const pl = getPlaylist(playlistId);
      if (!pl || idx < 0 || idx >= pl.tracks.length) return;
      pl.tracks.splice(idx, 1);
      pl.updatedAt = Date.now();
      if (activeQueue && activeQueue.playlistId === pl.id) {
        writeQueue(null);
      }
      persistStore();
    }

    function moveTrack(playlistId, idx, dir) {
      const pl = getPlaylist(playlistId);
      if (!pl) return;
      const target = idx + dir;
      if (target < 0 || target >= pl.tracks.length) return;
      const tmp = pl.tracks[idx];
      pl.tracks[idx] = pl.tracks[target];
      pl.tracks[target] = tmp;
      pl.updatedAt = Date.now();
      persistStore();
    }

    function renamePlaylist(playlistId, newName) {
      const pl = getPlaylist(playlistId);
      const clean = String(newName || "")
        .trim()
        .slice(0, 80);
      if (!pl || !clean) return;
      pl.name = clean;
      pl.updatedAt = Date.now();
      editingNameId = null;
      persistStore();
      flashStatus("Playlist renamed.");
    }

    function deletePlaylist(playlistId) {
      const idx = store.playlists.findIndex((p) => p.id === playlistId);
      if (idx === -1) return;
      const removed = store.playlists[idx].name;
      store.playlists.splice(idx, 1);
      pendingDeleteId = null;
      if (activeQueue && activeQueue.playlistId === playlistId)
        writeQueue(null);
      persistStore();
      flashStatus('Playlist "' + removed + '" deleted.');
    }

    function exportPlaylists() {
      const blob = new Blob([JSON.stringify(store, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "d-music-local-playlists.json";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      flashStatus("Local playlists exported to JSON.");
    }

    function triggerImport() {
      const inp = document.createElement("input");
      inp.type = "file";
      inp.accept = ".json,application/json";
      inp.onchange = () => {
        const file = inp.files && inp.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const incoming = normalizeStore(
              JSON.parse(String(reader.result || "{}")),
            );
            if (!incoming.playlists.length) {
              flashStatus("JSON file does not contain valid playlists.");
              return;
            }
            incoming.playlists.forEach((p) => {
              p.id = makeId("lp");
              store.playlists.unshift(p);
            });
            selectedId = incoming.playlists[0].id;
            persistStore();
            flashStatus(
              incoming.playlists.length + " playlist berhasil diimpor.",
            );
          } catch (_) {
            flashStatus("Failed to read JSON file.");
          }
        };
        reader.readAsText(file);
      };
      inp.click();
    }

    function injectStyles() {
      if (document.getElementById("dm-lp-styles")) return;
      const st = document.createElement("style");
      st.id = "dm-lp-styles";
      st.textContent = [
        "#dm-lp-sidebar-box {",
        "  margin: 8px 6px 10px;",
        "  padding: 8px;",
        "  border-radius: 12px;",
        "  border: 1px solid var(--dm-border-subtle, rgba(255,255,255,0.1));",
        "  background: color-mix(in srgb, var(--dm-surface, #12101a) 82%, transparent);",
        "  box-sizing: border-box;",
        "  flex-shrink: 0;",
        "  max-height: 230px;",
        "  display: flex;",
        "  flex-direction: column;",
        "  gap: 6px;",
        "}",
        "html.dmusic-left-collapsed #dm-lp-sidebar-box {",
        "  margin: 6px auto;",
        "  padding: 0;",
        "  border: none;",
        "  background: transparent;",
        "  align-items: center;",
        "}",
        "html.dmusic-left-collapsed #dm-lp-sidebar-box .dm-lp-sb-full { display: none !important; }",
        "html:not(.dmusic-left-collapsed) #dm-lp-sidebar-box .dm-lp-sb-compact { display: none !important; }",
        ".dm-lp-sb-compact {",
        "  width: 40px; height: 40px; border-radius: 12px;",
        "  border: 1px solid var(--dm-border-subtle, rgba(255,255,255,0.14));",
        "  background: var(--dm-surface-elevated, rgba(255,255,255,0.06));",
        "  color: var(--dm-text, #f5f5f8);",
        "  cursor: pointer; font-size: 16px; font-weight: 700;",
        "  display: inline-flex; align-items: center; justify-content: center;",
        "}",
        ".dm-lp-sb-compact:hover { border-color: var(--dm-accent, #ff2a6d); color: var(--dm-accent, #ff2a6d); }",
        ".dm-lp-sb-head {",
        "  display: flex; align-items: center; justify-content: space-between; gap: 6px;",
        "}",
        ".dm-lp-sb-title {",
        "  font-size: 10.5px; font-weight: 700; letter-spacing: 0.7px; text-transform: uppercase;",
        "  color: var(--dm-text-dim, rgba(245,245,248,0.68));",
        "  display: flex; align-items: center; gap: 5px; cursor: pointer;",
        "}",
        ".dm-lp-badge {",
        "  font-size: 9px; font-weight: 700; letter-spacing: 0.4px; padding: 1px 5px; border-radius: 999px;",
        "  background: color-mix(in srgb, var(--dm-accent, #ff2a6d) 20%, transparent);",
        "  color: var(--dm-accent, #ff2a6d);",
        "}",
        ".dm-lp-sb-add {",
        "  width: 22px; height: 22px; border-radius: 7px; border: 1px solid var(--dm-border-subtle, rgba(255,255,255,0.14));",
        "  background: transparent; color: var(--dm-text, #f5f5f8); cursor: pointer;",
        "  font-size: 14px; line-height: 1; display: inline-flex; align-items: center; justify-content: center;",
        "}",
        ".dm-lp-sb-add:hover { background: var(--dm-accent, #ff2a6d); border-color: var(--dm-accent, #ff2a6d); color: #fff; }",
        ".dm-lp-sb-list { overflow-y: auto; display: flex; flex-direction: column; gap: 3px; }",
        ".dm-lp-sb-item {",
        "  display: flex; align-items: center; justify-content: space-between; gap: 6px;",
        "  padding: 5px 7px; border-radius: 8px; border: none; background: transparent;",
        "  color: var(--dm-text, #f5f5f8); cursor: pointer; text-align: left; font-size: 12px;",
        "}",
        ".dm-lp-sb-item:hover, .dm-lp-sb-item.is-active {",
        "  background: color-mix(in srgb, var(--dm-accent, #ff2a6d) 16%, transparent);",
        "}",
        ".dm-lp-sb-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1; }",
        ".dm-lp-sb-count { font-size: 10.5px; color: var(--dm-text-dim, rgba(245,245,248,0.58)); }",
        ".dm-lp-sb-empty { font-size: 11px; color: var(--dm-text-dim, rgba(245,245,248,0.58)); padding: 2px 2px 4px; }",
        ".dm-lp-sb-queue {",
        "  margin-top: 2px; padding-top: 6px; border-top: 1px solid var(--dm-border-subtle, rgba(255,255,255,0.08));",
        "  display: flex; align-items: center; justify-content: space-between; gap: 4px; font-size: 10.5px;",
        "  color: var(--dm-text-dim, rgba(245,245,248,0.72));",
        "}",
        ".dm-lp-mini-btn {",
        "  padding: 2px 5px; border-radius: 6px; border: 1px solid var(--dm-border-subtle, rgba(255,255,255,0.14));",
        "  background: transparent; color: var(--dm-text, #f5f5f8); cursor: pointer; font-size: 10px;",
        "}",
        ".dm-lp-mini-btn:hover { border-color: var(--dm-accent, #ff2a6d); color: var(--dm-accent, #ff2a6d); }",
        "#dm-lp-add-current-btn {",
        "  width: 32px; height: 32px; border-radius: 50%; margin-left: 6px; flex-shrink: 0;",
        "  border: 1px solid var(--dm-border-subtle, rgba(255,255,255,0.2));",
        "  background: rgba(255,255,255,0.05); color: var(--dm-text, #f5f5f8);",
        "  cursor: pointer; font-size: 17px; font-weight: 600; line-height: 1;",
        "  display: inline-flex; align-items: center; justify-content: center;",
        "}",
        "#dm-lp-add-current-btn:hover { border-color: var(--dm-accent, #ff2a6d); background: color-mix(in srgb, var(--dm-accent, #ff2a6d) 20%, transparent); }",
        "#dm-lp-lib-card {",
        "  margin: 18px auto 0; max-width: 520px; padding: 16px 20px; border-radius: 16px;",
        "  border: 1px solid var(--dm-border-subtle, rgba(255,255,255,0.12));",
        "  background: #14121d; color: var(--dm-text, #f5f5f8);",
        "  display: flex; align-items: center; justify-content: space-between; gap: 14px;",
        "  font-family: 'Segoe UI', system-ui, sans-serif;",
        "}",
        "#dm-lp-modal-backdrop {",
        "  position: fixed; inset: 32px 0 0 0; z-index: 2147483640;",
        "  background: rgba(8, 8, 12, 0.72);",
        "  display: flex; align-items: center; justify-content: center; padding: 20px;",
        "  font-family: 'Segoe UI', system-ui, sans-serif;",
        "}",
        "#dm-lp-modal {",
        "  width: min(860px, 94vw); height: min(600px, 84vh); border-radius: 18px;",
        "  background: #14121d; color: var(--dm-text, #f5f5f8);",
        "  border: 1px solid var(--dm-border, rgba(255,255,255,0.14));",
        "  box-shadow: 0 24px 64px rgba(0,0,0,0.5);",
        "  display: flex; flex-direction: column; overflow: hidden;",
        "}",
        ".dm-lp-mhead {",
        "  display: flex; align-items: center; justify-content: space-between; gap: 10px;",
        "  padding: 14px 18px; border-bottom: 1px solid var(--dm-border-subtle, rgba(255,255,255,0.1));",
        "}",
        ".dm-lp-mbody { flex: 1; display: grid; grid-template-columns: 240px 1fr; min-height: 0; }",
        ".dm-lp-mleft {",
        "  border-right: 1px solid var(--dm-border-subtle, rgba(255,255,255,0.1));",
        "  padding: 12px; display: flex; flex-direction: column; gap: 8px; overflow-y: auto;",
        "}",
        ".dm-lp-mright { padding: 14px 18px; display: flex; flex-direction: column; gap: 10px; min-height: 0; overflow-y: auto; }",
        ".dm-lp-btn {",
        "  padding: 6px 12px; border-radius: 9px; font-size: 12px; font-weight: 600; cursor: pointer;",
        "  border: 1px solid var(--dm-border-subtle, rgba(255,255,255,0.16));",
        "  background: var(--dm-surface-elevated, rgba(255,255,255,0.06)); color: var(--dm-text, #f5f5f8);",
        "}",
        ".dm-lp-btn:hover { border-color: var(--dm-accent, #ff2a6d); }",
        ".dm-lp-btn-accent {",
        "  background: var(--dm-accent, #ff2a6d); border-color: var(--dm-accent, #ff2a6d); color: #fff;",
        "}",
        ".dm-lp-btn-accent:hover { filter: brightness(1.08); }",
        ".dm-lp-input {",
        "  width: 100%; box-sizing: border-box; padding: 7px 10px; border-radius: 8px; font-size: 12.5px;",
        "  border: 1px solid var(--dm-border-subtle, rgba(255,255,255,0.16));",
        "  background: var(--dm-bg, #0b0910); color: var(--dm-text, #f5f5f8); outline: none;",
        "}",
        ".dm-lp-input:focus { border-color: var(--dm-accent, #ff2a6d); }",
        ".dm-lp-track {",
        "  display: flex; align-items: center; gap: 10px; padding: 7px 8px; border-radius: 10px;",
        "  border: 1px solid transparent;",
        "}",
        ".dm-lp-track:hover { background: rgba(255,255,255,0.05); border-color: var(--dm-border-subtle, rgba(255,255,255,0.08)); }",
        ".dm-lp-track.is-playing { background: color-mix(in srgb, var(--dm-accent, #ff2a6d) 14%, transparent); }",
        ".dm-lp-thumb { width: 42px; height: 42px; border-radius: 8px; object-fit: cover; flex-shrink: 0; background: #222; }",
        ".dm-lp-tinfo { flex: 1; min-width: 0; cursor: pointer; }",
        ".dm-lp-ttitle { font-size: 13px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }",
        ".dm-lp-tartist { font-size: 11.5px; color: var(--dm-text-dim, rgba(245,245,248,0.62)); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }",
        ".dm-lp-row { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; }",
        ".dm-lp-status { font-size: 11.5px; color: var(--dm-accent, #ff2a6d); min-height: 16px; }",
        "#dm-lp-popover {",
        "  position: fixed; z-index: 2147483641; width: 250px; padding: 10px; border-radius: 12px;",
        "  background: #14121d; color: var(--dm-text, #f5f5f8);",
        "  border: 1px solid var(--dm-border, rgba(255,255,255,0.16));",
        "  box-shadow: 0 14px 36px rgba(0,0,0,0.48); font-family: 'Segoe UI', system-ui, sans-serif;",
        "  display: flex; flex-direction: column; gap: 6px;",
        "}",
      ].join("\n");
      (document.head || document.documentElement).appendChild(st);
    }

    function findSidebarHost() {
      const panel = document.getElementById("dmusic-left-sidebar-panel");
      if (!panel) return null;
      const all = panel.querySelectorAll("div, section, nav");
      for (let i = 0; i < all.length; i++) {
        const node = all[i];
        if (node.id === "dm-lp-sidebar-box") continue;
        const txt = (node.textContent || "").trim();
        if (
          /^playlists$/i.test(txt) &&
          node.parentElement &&
          node.parentElement !== panel
        ) {
          return { parent: node.parentElement, after: node };
        }
      }
      return { parent: panel, after: null };
    }

    function renderSidebarSection() {
      injectStyles();
      const host = findSidebarHost();
      if (!host) return;

      let box = document.getElementById("dm-lp-sidebar-box");
      if (!box) {
        box = el("div", null);
        box.id = "dm-lp-sidebar-box";
      }
      if (box.parentElement !== host.parent) {
        if (host.after && host.after.nextSibling) {
          host.parent.insertBefore(box, host.after.nextSibling);
        } else {
          host.parent.appendChild(box);
        }
      }

      box.textContent = "";

      const compact = el("button", "dm-lp-sb-compact", "♫");
      compact.type = "button";
      compact.title = "Local Playlists (" + store.playlists.length + ")";
      compact.onclick = () => openModal(selectedId);
      box.appendChild(compact);

      const full = el("div", "dm-lp-sb-full");
      full.style.display = "flex";
      full.style.flexDirection = "column";
      full.style.gap = "5px";
      full.style.minHeight = "0";

      const head = el("div", "dm-lp-sb-head");
      const title = el("div", "dm-lp-sb-title");
      title.appendChild(el("span", null, "Local"));
      title.appendChild(
        el("span", "dm-lp-badge", String(store.playlists.length)),
      );
      title.onclick = () => openModal(selectedId);

      const addBtn = el("button", "dm-lp-sb-add", "+");
      addBtn.type = "button";
      addBtn.title = "Create Local Playlist";
      addBtn.onclick = () => {
        showCreateInline = true;
        openModal(selectedId);
      };
      head.appendChild(title);
      head.appendChild(addBtn);
      full.appendChild(head);

      const list = el("div", "dm-lp-sb-list");
      if (!store.playlists.length) {
        list.appendChild(
          el(
            "div",
            "dm-lp-sb-empty",
            "No local playlists yet. Click + to create one.",
          ),
        );
      } else {
        store.playlists.forEach((pl) => {
          const row = el(
            "button",
            "dm-lp-sb-item" +
              (activeQueue &&
              activeQueue.playlistId === pl.id &&
              isQueueActive()
                ? " is-active"
                : ""),
          );
          row.type = "button";
          row.appendChild(el("span", "dm-lp-sb-name", pl.name));
          row.appendChild(
            el("span", "dm-lp-sb-count", String(pl.tracks.length)),
          );
          row.onclick = () => openModal(pl.id);
          list.appendChild(row);
        });
      }
      full.appendChild(list);

      if (isQueueActive()) {
        const pl = getPlaylist(activeQueue.playlistId);
        if (pl) {
          const qbar = el("div", "dm-lp-sb-queue");
          const qlabel = el("span", "dm-lp-sb-name", "Playing: " + pl.name);
          const ctrls = el("div", "dm-lp-row");
          const prevB = el("button", "dm-lp-mini-btn", "‹");
          prevB.onclick = () => stepQueue(-1);
          const nextB = el("button", "dm-lp-mini-btn", "›");
          nextB.onclick = () => stepQueue(1);
          const stopB = el("button", "dm-lp-mini-btn", "×");
          stopB.title = "Stop local queue";
          stopB.onclick = () => writeQueue(null);
          ctrls.appendChild(prevB);
          ctrls.appendChild(nextB);
          ctrls.appendChild(stopB);
          qbar.appendChild(qlabel);
          qbar.appendChild(ctrls);
          full.appendChild(qbar);
        }
      }

      box.appendChild(full);
    }

    function openModal(plId) {
      if (plId && getPlaylist(plId)) selectedId = plId;
      else if (!selectedId && store.playlists.length)
        selectedId = store.playlists[0].id;
      modalOpen = true;
      closePopover();
      renderModal();
    }

    function closeModal() {
      modalOpen = false;
      pendingDeleteId = null;
      editingNameId = null;
      showAddLinkInline = false;
      const bd = document.getElementById("dm-lp-modal-backdrop");
      if (bd) bd.remove();
    }

    function renderModal() {
      injectStyles();
      let bd = document.getElementById("dm-lp-modal-backdrop");
      if (!bd) {
        bd = el("div");
        bd.id = "dm-lp-modal-backdrop";
        bd.onclick = (e) => {
          if (e.target === bd) closeModal();
        };
        document.body.appendChild(bd);
      }
      bd.textContent = "";

      const modal = el("div");
      modal.id = "dm-lp-modal";

      const mhead = el("div", "dm-lp-mhead");
      const hLeft = el("div", "dm-lp-row");
      hLeft.appendChild(el("strong", null, "Local Playlists"));
      hLeft.appendChild(el("span", "dm-lp-badge", "SAVED ON THIS PC"));
      const hRight = el("div", "dm-lp-row");
      const expBtn = el("button", "dm-lp-btn", "Export JSON");
      expBtn.onclick = exportPlaylists;
      const impBtn = el("button", "dm-lp-btn", "Import JSON");
      impBtn.onclick = triggerImport;
      const closeBtn = el("button", "dm-lp-btn", "×");
      closeBtn.onclick = closeModal;
      hRight.appendChild(expBtn);
      hRight.appendChild(impBtn);
      hRight.appendChild(closeBtn);
      mhead.appendChild(hLeft);
      mhead.appendChild(hRight);
      modal.appendChild(mhead);

      const mbody = el("div", "dm-lp-mbody");

      // LEFT: daftar playlist + create
      const mleft = el("div", "dm-lp-mleft");
      const newBtn = el(
        "button",
        "dm-lp-btn dm-lp-btn-accent",
        "+ New Playlist",
      );
      newBtn.onclick = () => {
        showCreateInline = !showCreateInline;
        renderModal();
      };
      mleft.appendChild(newBtn);

      if (showCreateInline) {
        const box = el("div");
        box.style.display = "flex";
        box.style.flexDirection = "column";
        box.style.gap = "6px";
        const inp = el("input", "dm-lp-input");
        inp.placeholder = "Playlist name...";
        const ok = el("button", "dm-lp-btn dm-lp-btn-accent", "Create");
        const submit = () => {
          const created = createPlaylist(inp.value);
          if (created) showCreateInline = false;
          renderModal();
        };
        ok.onclick = submit;
        inp.onkeydown = (e) => {
          if (e.key === "Enter") submit();
        };
        box.appendChild(inp);
        box.appendChild(ok);
        mleft.appendChild(box);
        setTimeout(() => inp.focus(), 20);
      }

      store.playlists.forEach((pl) => {
        const item = el(
          "button",
          "dm-lp-sb-item" + (pl.id === selectedId ? " is-active" : ""),
        );
        item.type = "button";
        item.appendChild(el("span", "dm-lp-sb-name", pl.name));
        item.appendChild(
          el("span", "dm-lp-sb-count", String(pl.tracks.length)),
        );
        item.onclick = () => {
          selectedId = pl.id;
          pendingDeleteId = null;
          editingNameId = null;
          renderModal();
        };
        mleft.appendChild(item);
      });

      if (!store.playlists.length) {
        mleft.appendChild(
          el(
            "div",
            "dm-lp-sb-empty",
            "Stored locally on this PC even if you sign in or out of Google.",
          ),
        );
      }

      // RIGHT: isi playlist terpilih
      const mright = el("div", "dm-lp-mright");
      const pl = getPlaylist(selectedId);
      const status = el("div", "dm-lp-status", statusMsg);

      if (!pl) {
        mright.appendChild(
          el(
            "div",
            "dm-lp-sb-empty",
            "Select or create a local playlist on the left to start adding tracks.",
          ),
        );
        mright.appendChild(status);
      } else {
        const topRow = el("div", "dm-lp-row");
        topRow.style.justifyContent = "space-between";
        if (editingNameId === pl.id) {
          const inp = el("input", "dm-lp-input");
          inp.style.maxWidth = "280px";
          inp.value = pl.name;
          const saveB = el("button", "dm-lp-btn dm-lp-btn-accent", "Save");
          const doSave = () => renamePlaylist(pl.id, inp.value);
          saveB.onclick = doSave;
          inp.onkeydown = (e) => {
            if (e.key === "Enter") doSave();
          };
          const cancelB = el("button", "dm-lp-btn", "Cancel");
          cancelB.onclick = () => {
            editingNameId = null;
            renderModal();
          };
          const wrap = el("div", "dm-lp-row");
          wrap.appendChild(inp);
          wrap.appendChild(saveB);
          wrap.appendChild(cancelB);
          topRow.appendChild(wrap);
          setTimeout(() => inp.focus(), 20);
        } else {
          const tWrap = el("div", "dm-lp-row");
          const heading = el("strong", null, pl.name);
          heading.style.fontSize = "17px";
          tWrap.appendChild(heading);
          tWrap.appendChild(
            el("span", "dm-lp-sb-count", pl.tracks.length + (pl.tracks.length === 1 ? " track" : " tracks")),
          );
          topRow.appendChild(tWrap);
        }

        const rActions = el("div", "dm-lp-row");
        const renB = el("button", "dm-lp-btn", "Rename");
        renB.onclick = () => {
          editingNameId = pl.id;
          renderModal();
        };
        rActions.appendChild(renB);
        if (pendingDeleteId === pl.id) {
          const confB = el(
            "button",
            "dm-lp-btn dm-lp-btn-accent",
            "Confirm Delete",
          );
          confB.onclick = () => deletePlaylist(pl.id);
          const cancB = el("button", "dm-lp-btn", "Cancel");
          cancB.onclick = () => {
            pendingDeleteId = null;
            renderModal();
          };
          rActions.appendChild(confB);
          rActions.appendChild(cancB);
        } else {
          const delB = el("button", "dm-lp-btn", "Delete");
          delB.onclick = () => {
            pendingDeleteId = pl.id;
            renderModal();
          };
          rActions.appendChild(delB);
        }
        topRow.appendChild(rActions);
        mright.appendChild(topRow);

        const ctrlRow = el("div", "dm-lp-row");
        const playB = el("button", "dm-lp-btn dm-lp-btn-accent", "▶ Play All");
        playB.onclick = () => playPlaylist(pl.id, 0, false);
        const shufB = el("button", "dm-lp-btn", "⇄ Shuffle");
        shufB.onclick = () => playPlaylist(pl.id, null, true);
        const addCurB = el("button", "dm-lp-btn", "+ Current Track");
        addCurB.onclick = () => {
          const cur = getCurrentTrack();
          if (!cur) {
            flashStatus(
              "Play a track first, or use + Link / ID.",
            );
            return;
          }
          addTrack(pl.id, cur, false);
        };
        const addLinkB = el("button", "dm-lp-btn", "+ Link / ID");
        addLinkB.onclick = () => {
          showAddLinkInline = !showAddLinkInline;
          renderModal();
        };
        ctrlRow.appendChild(playB);
        ctrlRow.appendChild(shufB);
        ctrlRow.appendChild(addCurB);
        ctrlRow.appendChild(addLinkB);
        mright.appendChild(ctrlRow);

        if (showAddLinkInline) {
          const form = el("div");
          form.style.display = "grid";
          form.style.gridTemplateColumns = "1.4fr 1fr 1fr auto";
          form.style.gap = "6px";
          const urlInp = el("input", "dm-lp-input");
          urlInp.placeholder = "YouTube Music URL or Video ID...";
          const titleInp = el("input", "dm-lp-input");
          titleInp.placeholder = "Title (optional)";
          const artistInp = el("input", "dm-lp-input");
          artistInp.placeholder = "Artist (optional)";
          const saveTrackB = el(
            "button",
            "dm-lp-btn dm-lp-btn-accent",
            "Add",
          );
          saveTrackB.onclick = async () => {
            const vid = extractVideoId(urlInp.value);
            if (!vid) {
              flashStatus("Invalid YouTube URL or Video ID.");
              return;
            }
            let tName = titleInp.value.trim();
            let aName = artistInp.value.trim();
            if (!tName) {
              try {
                const res = await fetch(
                  "https://www.youtube.com/oembed?url=" +
                    encodeURIComponent(
                      "https://www.youtube.com/watch?v=" + vid,
                    ) +
                    "&format=json",
                );
                if (res.ok) {
                  const meta = await res.json();
                  if (meta && meta.title) tName = meta.title;
                  if (!aName && meta && meta.author_name)
                    aName = meta.author_name;
                }
              } catch (_) {}
            }
            addTrack(
              pl.id,
              {
                videoId: vid,
                title: tName || "YouTube Track (" + vid + ")",
                artist: aName || "YouTube Music",
                thumbnail: "https://i.ytimg.com/vi/" + vid + "/hqdefault.jpg",
              },
              false,
            );
            urlInp.value = "";
            titleInp.value = "";
            artistInp.value = "";
          };
          form.appendChild(urlInp);
          form.appendChild(titleInp);
          form.appendChild(artistInp);
          form.appendChild(saveTrackB);
          mright.appendChild(form);
        }

        mright.appendChild(status);

        const curVid = getCurrentVideoId();
        if (!pl.tracks.length) {
          mright.appendChild(
            el(
              "div",
              "dm-lp-sb-empty",
              "No tracks yet. Play a song and click '+ Current Track' (or the Add button on the player bar).",
            ),
          );
        } else {
          pl.tracks.forEach((tr, idx) => {
            const row = el(
              "div",
              "dm-lp-track" +
                (isQueueActive() &&
                activeQueue.playlistId === pl.id &&
                curVid === tr.videoId
                  ? " is-playing"
                  : ""),
            );
            const img = el("img", "dm-lp-thumb");
            if (tr.thumbnail) img.src = tr.thumbnail;
            img.alt = "";
            const info = el("div", "dm-lp-tinfo");
            info.appendChild(el("div", "dm-lp-ttitle", tr.title));
            info.appendChild(
              el(
                "div",
                "dm-lp-tartist",
                tr.artist + (tr.duration ? " • " + tr.duration : ""),
              ),
            );
            info.onclick = () => playPlaylist(pl.id, idx, false);

            const btns = el("div", "dm-lp-row");
            const pB = el("button", "dm-lp-mini-btn", "▶");
            pB.onclick = () => playPlaylist(pl.id, idx, false);
            const upB = el("button", "dm-lp-mini-btn", "↑");
            upB.onclick = () => moveTrack(pl.id, idx, -1);
            const dnB = el("button", "dm-lp-mini-btn", "↓");
            dnB.onclick = () => moveTrack(pl.id, idx, 1);
            const rmB = el("button", "dm-lp-mini-btn", "×");
            rmB.onclick = () => removeTrack(pl.id, idx);
            btns.appendChild(pB);
            btns.appendChild(upB);
            btns.appendChild(dnB);
            btns.appendChild(rmB);

            row.appendChild(img);
            row.appendChild(info);
            row.appendChild(btns);
            mright.appendChild(row);
          });
        }
      }

      mbody.appendChild(mleft);
      mbody.appendChild(mright);
      modal.appendChild(mbody);
      bd.appendChild(modal);
    }

    function closePopover() {
      popoverOpen = false;
      const pop = document.getElementById("dm-lp-popover");
      if (pop) pop.remove();
    }

    function renderPopover() {
      const btn = document.getElementById("dm-lp-add-current-btn");
      if (!btn || !popoverOpen) return;
      injectStyles();
      let pop = document.getElementById("dm-lp-popover");
      if (!pop) {
        pop = el("div");
        pop.id = "dm-lp-popover";
        document.body.appendChild(pop);
      }
      const r = btn.getBoundingClientRect();
      pop.style.left =
        Math.max(12, Math.min(window.innerWidth - 266, r.left - 110)) + "px";
      pop.style.bottom = Math.max(16, window.innerHeight - r.top + 10) + "px";

      pop.textContent = "";
      const head = el("div", "dm-lp-sb-head");
      head.appendChild(el("strong", null, "Save to Local Playlist"));
      const xB = el("button", "dm-lp-mini-btn", "×");
      xB.onclick = closePopover;
      head.appendChild(xB);
      pop.appendChild(head);

      const cur = getCurrentTrack();
      if (!cur) {
        pop.appendChild(
          el("div", "dm-lp-sb-empty", "No track is currently playing."),
        );
      } else {
        pop.appendChild(el("div", "dm-lp-tartist", cur.title));
        store.playlists.forEach((pl) => {
          const exists = pl.tracks.some((t) => t.videoId === cur.videoId);
          const item = el("button", "dm-lp-sb-item");
          item.type = "button";
          item.appendChild(
            el("span", "dm-lp-sb-name", (exists ? "✓ " : "+ ") + pl.name),
          );
          item.appendChild(
            el("span", "dm-lp-sb-count", String(pl.tracks.length)),
          );
          item.onclick = () => addTrack(pl.id, cur, false);
          pop.appendChild(item);
        });

        const quickWrap = el("div", "dm-lp-row");
        quickWrap.style.flexWrap = "nowrap";
        const qInp = el("input", "dm-lp-input");
        qInp.placeholder = "New playlist...";
        const qBtn = el("button", "dm-lp-btn dm-lp-btn-accent", "+");
        const submit = () => {
          const pl = createPlaylist(qInp.value);
          if (pl) {
            addTrack(pl.id, cur, false);
            qInp.value = "";
          }
        };
        qBtn.onclick = submit;
        qInp.onkeydown = (e) => {
          if (e.key === "Enter") submit();
        };
        quickWrap.appendChild(qInp);
        quickWrap.appendChild(qBtn);
        pop.appendChild(quickWrap);
      }

      if (statusMsg) pop.appendChild(el("div", "dm-lp-status", statusMsg));
      const manageB = el("button", "dm-lp-btn", "Manage Local Playlists");
      manageB.onclick = () => openModal(selectedId);
      pop.appendChild(manageB);
    }

    function ensurePlayerButton() {
      const bar = document.querySelector("ytmusic-player-bar");
      if (!bar) return;
      if (document.getElementById("dm-lp-add-current-btn")) return;
      injectStyles();
      const target =
        bar.querySelector(".middle-controls-buttons") ||
        bar.querySelector(".right-controls-buttons") ||
        bar;
      const btn = el("button", null, "");
      btn.id = "dm-lp-add-current-btn";
      btn.type = "button";
      btn.title = "Save to Local Playlist";
      btn.onclick = (e) => {
        e.stopPropagation();
        popoverOpen = !popoverOpen;
        if (popoverOpen) renderPopover();
        else closePopover();
      };
      target.appendChild(btn);
    }

    function syncLibraryBanner() {
      const p = (window.location.pathname || "/").toLowerCase();
      const onLib = p === "/library" || p.startsWith("/library/");
      const signedOut = Boolean(
        document.querySelector("ytmusic-nav-bar .sign-in-link"),
      );
      const old = document.getElementById("dm-lp-lib-card");

      if (!onLib || !signedOut) {
        if (old) old.remove();
        return;
      }

      if (old && old.isConnected) return;
      injectStyles();
      const host =
        document.querySelector(
          "ytmusic-browse-response ytmusic-message-renderer",
        ) ||
        document.querySelector("ytmusic-browse-response #contents") ||
        document.querySelector("ytmusic-browse-response");
      if (!host) return;

      const card = el("div");
      card.id = "dm-lp-lib-card";
      const txtWrap = el("div");
      txtWrap.appendChild(
        el("strong", null, "Local Playlists (" + store.playlists.length + ")"),
      );
      txtWrap.appendChild(
        el(
          "div",
          "dm-lp-tartist",
          "Create & play playlists without signing in. Stored safely on this PC.",
        ),
      );
      const act = el(
        "button",
        "dm-lp-btn dm-lp-btn-accent",
        "Open Local Playlists",
      );
      act.onclick = () => openModal(selectedId);
      card.appendChild(txtWrap);
      card.appendChild(act);
      host.appendChild(card);
    }

    function checkAutoAdvance() {
      if (!isQueueActive()) return;
      const video = document.querySelector("video");
      if (!video || !video.duration || video.duration < 5) return;
      const remain = video.duration - video.currentTime;
      if (!video.paused && video.currentTime > 1 && remain <= 0.65) {
        const now = Date.now();
        if (now - lastAdvanceAt > 3000) {
          lastAdvanceAt = now;
          stepQueue(1);
        }
      }
    }

    document.addEventListener(
      "ended",
      (ev) => {
        if (ev.target && ev.target.tagName === "VIDEO" && isQueueActive()) {
          const now = Date.now();
          if (now - lastAdvanceAt > 3000) {
            lastAdvanceAt = now;
            stepQueue(1);
          }
        }
      },
      true,
    );

    document.addEventListener(
      "click",
      (ev) => {
        if (!isQueueActive()) return;
        const btn =
          ev.target && ev.target.closest
            ? ev.target.closest(
                "ytmusic-player-bar .next-button, ytmusic-player-bar .previous-button",
              )
            : null;
        if (!btn) return;
        ev.preventDefault();
        ev.stopImmediatePropagation();
        stepQueue(btn.classList.contains("previous-button") ? -1 : 1);
      },
      true,
    );

    document.addEventListener("keydown", (ev) => {
      if (ev.key === "Escape") {
        if (popoverOpen) closePopover();
        else if (modalOpen) closeModal();
      }
    });

    document.addEventListener("click", (ev) => {
      if (!popoverOpen) return;
      const pop = document.getElementById("dm-lp-popover");
      const btn = document.getElementById("dm-lp-add-current-btn");
      if (
        pop &&
        !pop.contains(ev.target) &&
        (!btn || !btn.contains(ev.target))
      ) {
        closePopover();
      }
    });

    function tick() {
      if (document.hidden) return;
      if (!loaded) loadStore();
      renderSidebarSection();
      ensurePlayerButton();
      syncLibraryBanner();
    }

    window.addEventListener("yt-navigate-finish", () => setTimeout(tick, 120));
    window.addEventListener("popstate", () => setTimeout(tick, 120));
    if (document.readyState === "loading") {
      document.addEventListener(
        "DOMContentLoaded",
        () => {
          loadStore();
          tick();
        },
        { once: true },
      );
    } else {
      loadStore();
      tick();
    }
    setInterval(tick, 1200);
    setInterval(() => {
      if (!document.hidden && activeQueue) checkAutoAdvance();
    }, 450);

    window.__dmusicLocalPlaylists = {
      open: openModal,
      reload: loadStore,
      getStore: () => store,
      getQueue: () => activeQueue,
    };
  } catch (err) {
    console.warn("[D-Music Local Playlists Error]", err);
  }
})();
/* === DMUSIC_LOCAL_PLAYLISTS_END === */

/* === DMUSIC_PLAYER_BAR_POLISH_START === */
;(function playerBarPolishBoot() {
  try {
    if (window.top !== window.self) return;
    const host = (window.location && window.location.hostname) || "";
    if (!/(^|\.)music\.youtube\.com$/i.test(host)) return;
    if (window.__dmusicPlayerBarPolishInstalled) return;
    window.__dmusicPlayerBarPolishInstalled = true;

    const SVG_NS = "http://www.w3.org/2000/svg";

    const ICONS = {
      heart: [
        {
          d: "M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z",
          sw: "1.8",
        },
      ],
      heartFilled: [
        {
          d: "M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z",
          fill: "currentColor",
          sw: "1.8",
        },
      ],
      listPlus: [
        { d: "M11 12H3", sw: "1.9" },
        { d: "M16 6H3", sw: "1.9" },
        { d: "M16 18H3", sw: "1.9" },
        { d: "M18 9v6", sw: "1.9" },
        { d: "M21 12h-6", sw: "1.9" },
      ],
      play: [
        {
          d: "M8 5.2v13.6L19 12 8 5.2Z",
          fill: "currentColor",
          sw: "1.2",
        },
      ],
      pause: [
        {
          tag: "rect",
          x: "7",
          y: "5",
          width: "3.7",
          height: "14",
          rx: "1.2",
          fill: "currentColor",
          stroke: "none",
        },
        {
          tag: "rect",
          x: "13.3",
          y: "5",
          width: "3.7",
          height: "14",
          rx: "1.2",
          fill: "currentColor",
          stroke: "none",
        },
      ],
      prev: [
        { d: "M18 6 9.5 12 18 18V6Z", fill: "currentColor", sw: "1.3" },
        { d: "M6 6v12", sw: "2" },
      ],
      next: [
        { d: "M6 6l8.5 6L6 18V6Z", fill: "currentColor", sw: "1.3" },
        { d: "M18 6v12", sw: "2" },
      ],
      volHigh: [
        { d: "M11 5 6 9H2v6h4l5 4V5Z", sw: "1.8" },
        { d: "M15.54 8.46a5 5 0 0 1 0 7.07", sw: "1.8" },
        { d: "M19.07 4.93a10 10 0 0 1 0 14.14", sw: "1.8" },
      ],
      volLow: [
        { d: "M11 5 6 9H2v6h4l5 4V5Z", sw: "1.8" },
        { d: "M15.54 8.46a5 5 0 0 1 0 7.07", sw: "1.8" },
      ],
      volMute: [
        { d: "M11 5 6 9H2v6h4l5 4V5Z", sw: "1.8" },
        { d: "m22 9-6 6", sw: "1.8" },
        { d: "m16 9 6 6", sw: "1.8" },
      ],
      repeat: [
        { d: "m17 2 4 4-4 4", sw: "1.8" },
        { d: "M3 11v-1a4 4 0 0 1 4-4h14", sw: "1.8" },
        { d: "m7 22-4-4 4-4", sw: "1.8" },
        { d: "M21 13v1a4 4 0 0 1-4 4H3", sw: "1.8" },
      ],
      repeatOne: [
        { d: "m17 2 4 4-4 4", sw: "1.8" },
        { d: "M3 11v-1a4 4 0 0 1 4-4h14", sw: "1.8" },
        { d: "m7 22-4-4 4-4", sw: "1.8" },
        { d: "M21 13v1a4 4 0 0 1-4 4H3", sw: "1.8" },
        { d: "M11 10h1.4v4.5", sw: "1.8" },
      ],
      shuffle: [
        {
          d: "M2 18h1.4c1.3 0 2.5-.6 3.3-1.7l6.1-8.6c.7-1.1 2-1.7 3.3-1.7H22",
          sw: "1.8",
        },
        { d: "m18 2 4 4-4 4", sw: "1.8" },
        { d: "M2 6h1.9c1.5 0 2.9.9 3.6 2.2", sw: "1.8" },
        { d: "M22 18h-5.9c-1.3 0-2.6-.7-3.3-1.8l-.5-.8", sw: "1.8" },
        { d: "m18 14 4 4-4 4", sw: "1.8" },
      ],
    };

    function createSvg(iconKey, size) {
      const specs = ICONS[iconKey] || ICONS.heart;
      const svg = document.createElementNS(SVG_NS, "svg");
      svg.setAttribute("viewBox", "0 0 24 24");
      svg.setAttribute("width", String(size || 18));
      svg.setAttribute("height", String(size || 18));
      svg.setAttribute("fill", "none");
      svg.setAttribute("stroke", "currentColor");
      svg.setAttribute("stroke-linecap", "round");
      svg.setAttribute("stroke-linejoin", "round");
      svg.setAttribute("data-dm-pb-svg", "1");
      svg.setAttribute("aria-hidden", "true");
      svg.style.display = "block";
      svg.style.pointerEvents = "none";

      for (let i = 0; i < specs.length; i++) {
        const sp = specs[i];
        const tag = sp.tag || "path";
        const node = document.createElementNS(SVG_NS, tag);
        if (tag === "path") {
          node.setAttribute("d", sp.d);
        } else if (tag === "rect") {
          node.setAttribute("x", sp.x);
          node.setAttribute("y", sp.y);
          node.setAttribute("width", sp.width);
          node.setAttribute("height", sp.height);
          if (sp.rx) node.setAttribute("rx", sp.rx);
        }
        node.setAttribute("fill", sp.fill || "none");
        node.setAttribute("stroke", sp.stroke || "currentColor");
        if (sp.sw) node.setAttribute("stroke-width", sp.sw);
        svg.appendChild(node);
      }
      return svg;
    }

    function injectMainCss() {
      if (document.getElementById("dm-pb-polish-css")) return;
      const st = document.createElement("style");
      st.id = "dm-pb-polish-css";
      st.textContent = [
        /* Sembunyikan tombol like & dislike bawaan YouTube Music secara permanen */
        "ytmusic-player-bar ytmusic-like-button-renderer,",
        "ytmusic-player-bar #button-shape-dislike,",
        "ytmusic-player-bar .dislike,",
        "ytmusic-player-bar tp-yt-paper-icon-button.dislike,",
        "ytmusic-player-bar [data-dm-hide-pb='1'] {",
        "  display: none !important;",
        "}",
        /* Wrapper rapi untuk Love + Add to Local Playlist */
        "#dm-pb-actions-group {",
        "  display: inline-flex !important;",
        "  align-items: center !important;",
        "  gap: 8px !important;",
        "  margin-left: 12px !important;",
        "  flex-shrink: 0 !important;",
        "  vertical-align: middle !important;",
        "}",
        "ytmusic-player-bar .middle-controls-buttons {",
        "  display: inline-flex !important;",
        "  align-items: center !important;",
        "}",
        /* Gaya identik dengan tombol Love di header panel kanan */
        "#dm-pb-like-btn,",
        "#dm-lp-add-current-btn {",
        "  width: 34px !important;",
        "  height: 34px !important;",
        "  min-width: 34px !important;",
        "  min-height: 34px !important;",
        "  padding: 0 !important;",
        "  margin: 0 !important;",
        "  border-radius: 50% !important;",
        "  border: 1px solid var(--dm-border-subtle, rgba(255, 255, 255, 0.14)) !important;",
        "  background: var(--dm-surface-elevated, rgba(255, 255, 255, 0.05)) !important;",
        "  color: var(--dm-text, #f5f5f8) !important;",
        "  display: inline-flex !important;",
        "  align-items: center !important;",
        "  justify-content: center !important;",
        "  cursor: pointer !important;",
        "  outline: none !important;",
        "  font-size: 0 !important;",
        "  line-height: 0 !important;",
        "  box-sizing: border-box !important;",
        "  flex-shrink: 0 !important;",
        "  transition: transform 0.14s ease, border-color 0.16s ease, background 0.16s ease, color 0.16s ease !important;",
        "}",
        "#dm-pb-like-btn:hover,",
        "#dm-lp-add-current-btn:hover {",
        "  border-color: var(--dm-accent, #ff2a6d) !important;",
        "  background: color-mix(in srgb, var(--dm-accent, #ff2a6d) 16%, transparent) !important;",
        "  color: var(--dm-accent, #ff2a6d) !important;",
        "}",
        "#dm-pb-like-btn:active,",
        "#dm-lp-add-current-btn:active {",
        "  transform: scale(0.94) !important;",
        "}",
        "#dm-pb-like-btn.is-liked {",
        "  color: var(--dm-accent, #ff2a6d) !important;",
        "  border-color: color-mix(in srgb, var(--dm-accent, #ff2a6d) 55%, transparent) !important;",
        "  background: color-mix(in srgb, var(--dm-accent, #ff2a6d) 18%, transparent) !important;",
        "}",
        /* Sembunyikan ikon bawaan di kontrol playback & kanan yang sudah dioverlay */
        "ytmusic-player-bar [data-dm-pb-swapped='1'] yt-icon,",
        "ytmusic-player-bar [data-dm-pb-swapped='1'] iron-icon,",
        "ytmusic-player-bar [data-dm-pb-swapped='1'] tp-yt-iron-icon,",
        "ytmusic-player-bar [data-dm-pb-swapped='1'] svg:not([data-dm-pb-svg='1']) {",
        "  opacity: 0 !important;",
        "  visibility: hidden !important;",
        "  pointer-events: none !important;",
        "}",
        "ytmusic-player-bar [data-dm-pb-swapped='1'] {",
        "  position: relative !important;",
        "}",
        "ytmusic-player-bar .dm-pb-icon-overlay {",
        "  position: absolute !important;",
        "  inset: 0 !important;",
        "  display: flex !important;",
        "  align-items: center !important;",
        "  justify-content: center !important;",
        "  pointer-events: none !important;",
        "  z-index: 2 !important;",
        "  color: var(--dm-text, #f5f5f8) !important;",
        "  transition: color 0.16s ease, transform 0.14s ease !important;",
        "}",
        "ytmusic-player-bar .dm-pb-icon-overlay.is-active {",
        "  color: var(--dm-accent, #ff2a6d) !important;",
        "}",
        "ytmusic-player-bar [data-dm-pb-swapped='1']:hover .dm-pb-icon-overlay {",
        "  color: var(--dm-accent, #ff2a6d) !important;",
        "}",
      ].join("\n");
      (document.head || document.documentElement).appendChild(st);
    }

    function ensureShadowStyle(sr) {
      if (!sr || sr.querySelector("style[data-dm-pb-shadow='1']")) return;
      const st = document.createElement("style");
      st.setAttribute("data-dm-pb-shadow", "1");
      st.textContent = [
        ":host { position: relative !important; }",
        "iron-icon, yt-icon, tp-yt-iron-icon, #icon, svg:not([data-dm-pb-svg='1']) {",
        "  opacity: 0 !important;",
        "  visibility: hidden !important;",
        "  pointer-events: none !important;",
        "}",
        ".dm-pb-icon-overlay {",
        "  position: absolute !important;",
        "  inset: 0 !important;",
        "  display: flex !important;",
        "  align-items: center !important;",
        "  justify-content: center !important;",
        "  pointer-events: none !important;",
        "  z-index: 3 !important;",
        "  color: var(--dm-text, #f5f5f8) !important;",
        "  transition: color 0.16s ease !important;",
        "}",
        ".dm-pb-icon-overlay.is-active {",
        "  color: var(--dm-accent, #ff2a6d) !important;",
        "}",
        ":host(:hover) .dm-pb-icon-overlay {",
        "  color: var(--dm-accent, #ff2a6d) !important;",
        "}",
      ].join("\n");
      sr.appendChild(st);
    }

    function getNativeLikeElements(bar) {
      const renderer = bar.querySelector("ytmusic-like-button-renderer");
      if (!renderer) return { renderer: null, btn: null };
      let btn =
        renderer.querySelector("#button-shape-like button") ||
        renderer.querySelector("button.like") ||
        renderer.querySelector("tp-yt-paper-icon-button.like");
      if (!btn) {
        const candidates = renderer.querySelectorAll(
          "button, tp-yt-paper-icon-button",
        );
        for (let i = 0; i < candidates.length; i++) {
          const b = candidates[i];
          const label = (
            (b.getAttribute("aria-label") || "") +
            " " +
            (b.getAttribute("title") || "")
          ).toLowerCase();
          if (
            /\b(like|unlike|suka)\b/.test(label) &&
            !/dislike|tidak suka/.test(label)
          ) {
            btn = b;
            break;
          }
        }
      }
      return { renderer, btn };
    }

    function tagDislikeButtons(bar) {
      const buttons = bar.querySelectorAll(
        "button, tp-yt-paper-icon-button, yt-button-shape",
      );
      for (let i = 0; i < buttons.length; i++) {
        const el = buttons[i];
        if (el.id === "dm-pb-like-btn" || el.id === "dm-lp-add-current-btn")
          continue;
        const label = (
          (el.getAttribute("aria-label") || "") +
          " " +
          (el.getAttribute("title") || "")
        ).toLowerCase();
        const idCls = (
          (el.id || "") +
          " " +
          (typeof el.className === "string" ? el.className : "")
        ).toLowerCase();
        if (
          idCls.includes("dislike") ||
          /\b(dislike|tidak suka|thumbs down)\b/.test(label)
        ) {
          el.setAttribute("data-dm-hide-pb", "1");
        }
      }
    }

    function isTrackLiked(bar) {
      const { renderer, btn } = getNativeLikeElements(bar);
      if (renderer) {
        const status = (
          renderer.getAttribute("like-status") || ""
        ).toUpperCase();
        if (status === "LIKE") return true;
        if (status === "DISLIKE" || status === "INDIFFERENT") return false;
      }
      if (btn && btn.getAttribute("aria-pressed") === "true") return true;
      return false;
    }

    function ensureActionsGroup(bar) {
      const parent =
        bar.querySelector(".middle-controls-buttons") ||
        bar.querySelector(".middle-controls") ||
        bar;

      let group = document.getElementById("dm-pb-actions-group");
      if (!group) {
        group = document.createElement("div");
        group.id = "dm-pb-actions-group";
      }
      if (group.parentElement !== parent) {
        parent.appendChild(group);
      }

      // Tombol Love (Like) custom
      let likeBtn = document.getElementById("dm-pb-like-btn");
      if (!likeBtn) {
        likeBtn = document.createElement("button");
        likeBtn.id = "dm-pb-like-btn";
        likeBtn.type = "button";
        likeBtn.title = "Like";
        likeBtn.setAttribute("aria-label", "Like");
        likeBtn.onclick = (e) => {
          e.stopPropagation();
          e.preventDefault();
          const { btn } = getNativeLikeElements(bar);
          if (btn && typeof btn.click === "function") {
            btn.click();
          }
          [80, 260, 650].forEach(() => {});
          setTimeout(() => syncLikeButton(bar), 80);
          setTimeout(() => syncLikeButton(bar), 260);
          setTimeout(() => syncLikeButton(bar), 650);
        };
      }
      if (likeBtn.parentElement !== group) {
        group.insertBefore(likeBtn, group.firstChild);
      }
      syncLikeButton(bar);

      // Rapikan tombol + (Local Playlist) -> ikon SVG list-plus
      const addBtn = document.getElementById("dm-lp-add-current-btn");
      if (addBtn) {
        if (addBtn.parentElement !== group) {
          group.appendChild(addBtn);
        }
        if (
          addBtn.dataset.dmIconReplaced !== "1" ||
          !addBtn.querySelector("svg[data-dm-pb-svg='1']")
        ) {
          addBtn.textContent = "";
          addBtn.appendChild(createSvg("listPlus", 17));
          addBtn.dataset.dmIconReplaced = "1";
          addBtn.setAttribute("aria-label", "Save to Local Playlist");
        }
      }
    }

    function syncLikeButton(bar) {
      const likeBtn = document.getElementById("dm-pb-like-btn");
      if (!likeBtn) return;
      const liked = isTrackLiked(bar);
      const wantKey = liked ? "heartFilled" : "heart";
      likeBtn.classList.toggle("is-liked", liked);
      likeBtn.setAttribute("aria-pressed", liked ? "true" : "false");
      likeBtn.title = liked ? "Unlike" : "Like";
      likeBtn.setAttribute("aria-label", liked ? "Unlike" : "Like");
      if (
        likeBtn.dataset.dmIconKey !== wantKey ||
        !likeBtn.querySelector("svg[data-dm-pb-svg='1']")
      ) {
        likeBtn.textContent = "";
        likeBtn.appendChild(createSvg(wantKey, 17));
        likeBtn.dataset.dmIconKey = wantKey;
      }
    }

    function applyControlOverlay(hostEl, iconKey, size, isActive) {
      if (!hostEl) return;
      const sr = hostEl.shadowRoot || null;
      const container = sr || hostEl;
      if (sr) ensureShadowStyle(sr);
      else hostEl.setAttribute("data-dm-pb-swapped", "1");

      let overlay = container.querySelector(".dm-pb-icon-overlay");
      if (!overlay) {
        overlay = document.createElement("span");
        overlay.className = "dm-pb-icon-overlay";
        overlay.setAttribute("aria-hidden", "true");
        container.appendChild(overlay);
      }
      overlay.classList.toggle("is-active", Boolean(isActive));

      if (
        overlay.dataset.dmIconKey !== iconKey ||
        !overlay.querySelector("svg[data-dm-pb-svg='1']")
      ) {
        overlay.textContent = "";
        overlay.appendChild(createSvg(iconKey, size));
        overlay.dataset.dmIconKey = iconKey;
      }
    }

    function findControl(bar, selector) {
      const nodes = bar.querySelectorAll(selector);
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const idCls = (
          (n.id || "") +
          " " +
          (typeof n.className === "string" ? n.className : "")
        ).toLowerCase();
        if (idCls.includes("slider")) continue;
        return n;
      }
      return null;
    }

    function syncPlaybackIcons(bar) {
      const video = document.querySelector("video");

      const prevBtn = findControl(
        bar,
        "tp-yt-paper-icon-button.previous-button, yt-icon-button.previous-button, button.previous-button",
      );
      if (prevBtn) applyControlOverlay(prevBtn, "prev", 18, false);

      const playBtn = findControl(
        bar,
        "tp-yt-paper-icon-button.play-pause-button, yt-icon-button.play-pause-button, button.play-pause-button",
      );
      if (playBtn) {
        let isPlaying = false;
        if (video && !video.ended) {
          isPlaying = !video.paused;
        } else {
          const lbl = (
            (playBtn.getAttribute("aria-label") || "") +
            " " +
            (playBtn.getAttribute("title") || "")
          ).toLowerCase();
          if (/\b(pause|jeda)\b/.test(lbl)) isPlaying = true;
        }
        applyControlOverlay(playBtn, isPlaying ? "pause" : "play", 20, false);
      }

      const nextBtn = findControl(
        bar,
        "tp-yt-paper-icon-button.next-button, yt-icon-button.next-button, button.next-button",
      );
      if (nextBtn) applyControlOverlay(nextBtn, "next", 18, false);

      const volBtn = findControl(
        bar,
        "tp-yt-paper-icon-button.volume, yt-icon-button.volume, button.volume",
      );
      if (volBtn) {
        const lbl = (
          (volBtn.getAttribute("aria-label") || "") +
          " " +
          (volBtn.getAttribute("title") || "")
        ).toLowerCase();
        const isMuted = Boolean(
          (video && (video.muted || video.volume === 0)) ||
          /\b(unmute|bunyikan|muted|bisu)\b/.test(lbl),
        );
        const isLow = Boolean(
          !isMuted && video && video.volume > 0 && video.volume < 0.5,
        );
        applyControlOverlay(
          volBtn,
          isMuted ? "volMute" : isLow ? "volLow" : "volHigh",
          18,
          false,
        );
      }

      const repBtn = findControl(
        bar,
        "tp-yt-paper-icon-button.repeat, yt-icon-button.repeat, button.repeat",
      );
      if (repBtn) {
        const mode = (bar.getAttribute("repeat-mode") || "").toUpperCase();
        let repKey = "repeat";
        let repActive = false;
        if (mode === "ONE") {
          repKey = "repeatOne";
          repActive = true;
        } else if (mode === "ALL") {
          repKey = "repeat";
          repActive = true;
        } else if (mode !== "NONE") {
          const lbl = (
            (repBtn.getAttribute("aria-label") || "") +
            " " +
            (repBtn.getAttribute("title") || "")
          ).toLowerCase();
          if (/repeat one|ulangi satu/.test(lbl)) {
            repKey = "repeatOne";
            repActive = true;
          } else if (/repeat off|nonaktifkan/.test(lbl)) {
            repActive = true;
          }
        }
        applyControlOverlay(repBtn, repKey, 18, repActive);
      }

      const shufBtn = findControl(
        bar,
        "tp-yt-paper-icon-button.shuffle, yt-icon-button.shuffle, button.shuffle",
      );
      if (shufBtn) {
        const shufActive = shufBtn.getAttribute("aria-pressed") === "true";
        applyControlOverlay(shufBtn, "shuffle", 18, shufActive);
      }
    }

    let boundVideo = null;
    function bindVideoEvents() {
      const video = document.querySelector("video");
      if (!video || video === boundVideo) return;
      boundVideo = video;
      ["play", "pause", "volumechange", "ended"].forEach((ev) => {
        video.addEventListener(
          ev,
          () => {
            const bar = document.querySelector("ytmusic-player-bar");
            if (bar) syncPlaybackIcons(bar);
          },
          { passive: true },
        );
      });
    }

    function syncAll() {
      if (document.hidden) return;
      injectMainCss();
      const bar = document.querySelector("ytmusic-player-bar");
      if (!bar) return;
      tagDislikeButtons(bar);
      ensureActionsGroup(bar);
      syncPlaybackIcons(bar);
      bindVideoEvents();
    }

    document.addEventListener(
      "click",
      (ev) => {
        if (
          ev.target &&
          ev.target.closest &&
          ev.target.closest("ytmusic-player-bar")
        ) {
          setTimeout(syncAll, 60);
          setTimeout(syncAll, 240);
        }
      },
      true,
    );

    window.addEventListener("yt-navigate-finish", () =>
      setTimeout(syncAll, 100),
    );
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", syncAll, { once: true });
    } else {
      syncAll();
    }
    setInterval(syncAll, 450);
  } catch (err) {
    console.warn("[D-Music Player Bar Polish Error]", err);
  }
})();
/* === DMUSIC_PLAYER_BAR_POLISH_END === */

/* === DMUSIC_ABOUT_AND_CLEANUP_START === */
;(function aboutAndCleanupBoot() {
  try {
    if (window.top !== window.self) return;
    const host = (window.location && window.location.hostname) || "";
    if (!/(^|\.)music\.youtube\.com$/i.test(host)) return;
    if (window.__dmusicAboutCleanupInstalled) return;
    window.__dmusicAboutCleanupInstalled = true;

    const APP_VERSION = "2.0.0";
    const RELEASES_URL = "https://github.com/DffSM/d-music/releases";
    const REPO_URL = "https://github.com/DffSM/d-music";
    const DONATE_URL = "https://github.com/sponsors/DffSM";

    // Paksa nonaktifkan plugin Album-Motion-FX secara permanen
    try {
      const KEY = "ytm_studio_config_cache_v1";
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const cfg = JSON.parse(raw);
        if (cfg && Array.isArray(cfg.enabledPlugins)) {
          cfg.enabledPlugins = cfg.enabledPlugins.filter(
            (n) => !/album-motion-fx/i.test(n),
          );
          localStorage.setItem(KEY, JSON.stringify(cfg));
        }
      }
    } catch (_) {}

    function injectStyles() {
      if (document.getElementById("dm-about-cleanup-css")) return;
      const st = document.createElement("style");
      st.id = "dm-about-cleanup-css";
      st.textContent = [
        /* Sembunyikan Album Motion FX canvas/overlay jika sempat terpasang */
        "[id*='album-motion'], [class*='album-motion'], #ytm-album-motion-canvas { display: none !important; opacity: 0 !important; }",
        /* Sembunyikan semua tab/panel plugin, tema, add-on di dalam drawer studio lama */
        "#ytm-studio-drawer .ytm-studio-tabs,",
        "#ytm-studio-drawer .ytm-studio-body,",
        "#ytm-studio-drawer > *:not(.ytm-studio-header):not(#dm-about-panel) {",
        "  display: none !important;",
        "}",
        "#dm-about-panel {",
        "  padding: 16px;",
        "  display: flex;",
        "  flex-direction: column;",
        "  gap: 12px;",
        "  color: var(--dm-text, #f5f5f8);",
        "  font-family: 'Segoe UI', system-ui, sans-serif;",
        "}",
        ".dm-about-card {",
        "  padding: 12px 14px;",
        "  border-radius: 12px;",
        "  border: 1px solid var(--dm-border-subtle, rgba(255,255,255,0.12));",
        "  background: var(--dm-surface-elevated, rgba(255,255,255,0.04));",
        "  display: flex;",
        "  flex-direction: column;",
        "  gap: 6px;",
        "}",
        ".dm-about-title { font-size: 16px; font-weight: 700; }",
        ".dm-about-sub { font-size: 12px; color: var(--dm-text-dim, rgba(245,245,248,0.68)); line-height: 1.45; }",
        ".dm-about-badge {",
        "  display: inline-block; align-self: flex-start; font-size: 11px; font-weight: 700;",
        "  padding: 2px 8px; border-radius: 999px;",
        "  background: color-mix(in srgb, var(--dm-accent, #ff2a6d) 20%, transparent);",
        "  color: var(--dm-accent, #ff2a6d);",
        "}",
        ".dm-about-btn {",
        "  display: inline-flex; align-items: center; justify-content: center; gap: 6px;",
        "  padding: 8px 12px; border-radius: 9px; font-size: 12.5px; font-weight: 600;",
        "  cursor: pointer; text-decoration: none;",
        "  border: 1px solid var(--dm-border-subtle, rgba(255,255,255,0.16));",
        "  background: var(--dm-surface, #14121d); color: var(--dm-text, #f5f5f8);",
        "}",
        ".dm-about-btn:hover { border-color: var(--dm-accent, #ff2a6d); color: var(--dm-accent, #ff2a6d); }",
        ".dm-about-btn-accent {",
        "  background: var(--dm-accent, #ff2a6d); border-color: var(--dm-accent, #ff2a6d); color: #fff;",
        "}",
        ".dm-about-btn-accent:hover { filter: brightness(1.08); color: #fff; }",
      ].join("\n");
      (document.head || document.documentElement).appendChild(st);
    }

    function openExternal(url) {
      try {
        if (
          window.__TAURI__ &&
          window.__TAURI__.opener &&
          typeof window.__TAURI__.opener.openUrl === "function"
        ) {
          window.__TAURI__.opener.openUrl(url);
          return;
        }
      } catch (_) {}
      window.open(url, "_blank", "noopener,noreferrer");
    }

    function buildAboutPanel(drawer) {
      if (!drawer || drawer.querySelector("#dm-about-panel")) return;
      const hdr = drawer.querySelector(
        ".ytm-studio-header span, .ytm-studio-header strong, .ytm-studio-header h3",
      );
      if (hdr) hdr.textContent = "About D-Music";

      const panel = document.createElement("div");
      panel.id = "dm-about-panel";

      const infoCard = document.createElement("div");
      infoCard.className = "dm-about-card";
      const t = document.createElement("div");
      t.className = "dm-about-title";
      t.textContent = "D-Music Desktop";
      const badge = document.createElement("span");
      badge.className = "dm-about-badge";
      badge.textContent = "Version " + APP_VERSION;
      const desc = document.createElement("div");
      desc.className = "dm-about-sub";
      desc.textContent =
        "Built-in desktop experience for YouTube Music with local playlists, synced lyrics, ad blocking, and Discord RPC.";
      infoCard.appendChild(t);
      infoCard.appendChild(badge);
      infoCard.appendChild(desc);

      const updateCard = document.createElement("div");
      updateCard.className = "dm-about-card";
      const uTitle = document.createElement("div");
      uTitle.style.fontSize = "13px";
      uTitle.style.fontWeight = "600";
      uTitle.textContent = "Updates";
      const uStatus = document.createElement("div");
      uStatus.className = "dm-about-sub";
      uStatus.textContent = "Check GitHub Releases for the latest version.";
      const uBtn = document.createElement("button");
      uBtn.type = "button";
      uBtn.className = "dm-about-btn dm-about-btn-accent";
      uBtn.textContent = "Check for Updates";
      uBtn.onclick = async () => {
        uStatus.textContent = "Checking for updates...";
        try {
          const res = await fetch(
            "https://api.github.com/repos/DffSM/d-music/releases/latest",
          );
          if (res.ok) {
            const data = await res.json();
            const latest = String(data.tag_name || "").replace(/^v/i, "");
            if (latest && latest !== APP_VERSION) {
              uStatus.textContent = "New version available: v" + latest;
              openExternal(data.html_url || RELEASES_URL);
              return;
            }
            uStatus.textContent =
              "You are on the latest version (v" + APP_VERSION + ").";
            return;
          }
        } catch (_) {}
        uStatus.textContent = "Opening GitHub Releases...";
        openExternal(RELEASES_URL);
      };
      updateCard.appendChild(uTitle);
      updateCard.appendChild(uStatus);
      updateCard.appendChild(uBtn);

      const supportCard = document.createElement("div");
      supportCard.className = "dm-about-card";
      const sTitle = document.createElement("div");
      sTitle.style.fontSize = "13px";
      sTitle.style.fontWeight = "600";
      sTitle.textContent = "Support & Links";
      const ghBtn = document.createElement("button");
      ghBtn.type = "button";
      ghBtn.className = "dm-about-btn";
      ghBtn.textContent = "GitHub Repository";
      ghBtn.onclick = () => openExternal(REPO_URL);
      const donateBtn = document.createElement("button");
      donateBtn.type = "button";
      donateBtn.className = "dm-about-btn";
      donateBtn.textContent = "Donate for Support";
      donateBtn.onclick = () => openExternal(DONATE_URL);
      supportCard.appendChild(sTitle);
      supportCard.appendChild(ghBtn);
      supportCard.appendChild(donateBtn);

      panel.appendChild(infoCard);
      panel.appendChild(updateCard);
      panel.appendChild(supportCard);
      drawer.appendChild(panel);
    }

    function relabelStudioButton() {
      const btn = document.getElementById("ytm-studio-trigger");
      if (btn) {
        btn.title = "About D-Music";
        btn.setAttribute("aria-label", "About D-Music");
      }
    }

    function sync() {
      if (document.hidden) return;
      injectStyles();
      relabelStudioButton();
      const drawer = document.getElementById("ytm-studio-drawer");
      if (drawer) buildAboutPanel(drawer);
    }

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", sync, { once: true });
    } else {
      sync();
    }
    setInterval(sync, 900);
  } catch (err) {
    console.warn("[D-Music About & Cleanup Error]", err);
  }
})();
/* === DMUSIC_ABOUT_AND_CLEANUP_END === */

/* === DMUSIC_TOPBAR_AND_MODAL_FIX_START === */
;(function topbarAndModalFixBoot() {
  try {
    if (window.top !== window.self) return;
    const host = (window.location && window.location.hostname) || "";
    if (!/(^|\.)music\.youtube\.com$/i.test(host)) return;
    if (window.__dmusicTopbarModalFixInstalled) return;
    window.__dmusicTopbarModalFixInstalled = true;

    const SVG_NS = "http://www.w3.org/2000/svg";

    function createInfoSvg() {
      const svg = document.createElementNS(SVG_NS, "svg");
      svg.setAttribute("viewBox", "0 0 24 24");
      svg.setAttribute("width", "16");
      svg.setAttribute("height", "16");
      svg.setAttribute("fill", "none");
      svg.setAttribute("stroke", "currentColor");
      svg.setAttribute("stroke-width", "1.9");
      svg.setAttribute("stroke-linecap", "round");
      svg.setAttribute("stroke-linejoin", "round");
      svg.setAttribute("data-dm-info-svg", "1");
      svg.style.display = "block";
      svg.style.pointerEvents = "none";

      const circle = document.createElementNS(SVG_NS, "circle");
      circle.setAttribute("cx", "12");
      circle.setAttribute("cy", "12");
      circle.setAttribute("r", "9.5");

      const line = document.createElementNS(SVG_NS, "path");
      line.setAttribute("d", "M12 16v-4");

      const dot = document.createElementNS(SVG_NS, "path");
      dot.setAttribute("d", "M12 8h.01");

      svg.appendChild(circle);
      svg.appendChild(line);
      svg.appendChild(dot);
      return svg;
    }

    function injectCss() {
      if (document.getElementById("dm-topbar-modal-fix-css")) return;
      const st = document.createElement("style");
      st.id = "dm-topbar-modal-fix-css";
      st.textContent = [
        /* Sembunyikan tombol Full Screen Lyrics (ikon mikrofon) di Windows top bar */
        "#ytm-custom-titlebar [data-dm-hide-topbar-lyric='1'],",
        "ytmusic-nav-bar [data-dm-hide-topbar-lyric='1'],",
        "#ytm-lyrics-toggle-btn,",
        "#ytm-fullscreen-lyrics-btn,",
        "#dmusic-fullscreen-lyrics-btn,",
        "#dmusic-lyrics-topbar-btn {",
        "  display: none !important;",
        "}",
        /* Pastikan modal Local Playlists selalu paling depan */
        "#dm-lp-modal-backdrop {",
        "  z-index: 2147483640 !important;",
        "}",
        "#dm-lp-popover {",
        "  z-index: 2147483641 !important;",
        "}",
      ].join("\n");
      (document.head || document.documentElement).appendChild(st);
    }

    function hideTopbarLyricsButton() {
      const bar = document.getElementById("ytm-custom-titlebar");
      if (!bar) return;
      const buttons = bar.querySelectorAll("button, a, div[role='button']");
      for (let i = 0; i < buttons.length; i++) {
        const b = buttons[i];
        if (
          b.id === "ytm-studio-trigger" ||
          b.id === "ytm-titlebar-back-btn"
        )
          continue;
        const label = (
          (b.getAttribute("title") || "") +
          " " +
          (b.getAttribute("aria-label") || "") +
          " " +
          (b.id || "")
        ).toLowerCase();
        if (
          /\b(lyric|lirik|fullscreen lyric|full screen lyric|karaoke|mic)\b/.test(
            label,
          )
        ) {
          b.setAttribute("data-dm-hide-topbar-lyric", "1");
        }
      }
    }

    function swapInfoIcon() {
      const btn = document.getElementById("ytm-studio-trigger");
      if (!btn) return;
      if (
        btn.dataset.dmInfoIconSet === "1" &&
        btn.querySelector("svg[data-dm-info-svg='1']")
      ) {
        return;
      }
      btn.textContent = "";
      btn.appendChild(createInfoSvg());
      btn.dataset.dmInfoIconSet = "1";
      btn.title = "About D-Music";
      btn.setAttribute("aria-label", "About D-Music");
    }

    function sync() {
      if (document.hidden) return;
      injectCss();
      hideTopbarLyricsButton();
      swapInfoIcon();
    }

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", sync, { once: true });
    } else {
      sync();
    }
    setInterval(sync, 600);
  } catch (err) {
    console.warn("[D-Music Topbar & Modal Fix Error]", err);
  }
})();
/* === DMUSIC_TOPBAR_AND_MODAL_FIX_END === */

/* === DMUSIC_FINAL_IDS_FIX_START === */
;(function finalIdsFixBoot() {
  try {
    if (window.top !== window.self) return;
    const host = (window.location && window.location.hostname) || "";
    if (!/(^|\.)music\.youtube\.com$/i.test(host)) return;
    if (window.__dmusicFinalIdsFixInstalled) return;
    window.__dmusicFinalIdsFixInstalled = true;

    const SVG_NS = "http://www.w3.org/2000/svg";

    function createInfoSvg() {
      const svg = document.createElementNS(SVG_NS, "svg");
      svg.setAttribute("viewBox", "0 0 24 24");
      svg.setAttribute("width", "16");
      svg.setAttribute("height", "16");
      svg.setAttribute("fill", "none");
      svg.setAttribute("stroke", "currentColor");
      svg.setAttribute("stroke-width", "1.9");
      svg.setAttribute("stroke-linecap", "round");
      svg.setAttribute("stroke-linejoin", "round");
      svg.setAttribute("data-dm-info-svg", "1");
      svg.style.display = "block";
      svg.style.pointerEvents = "none";

      const circle = document.createElementNS(SVG_NS, "circle");
      circle.setAttribute("cx", "12");
      circle.setAttribute("cy", "12");
      circle.setAttribute("r", "9.5");

      const line = document.createElementNS(SVG_NS, "path");
      line.setAttribute("d", "M12 16v-4");

      const dot = document.createElementNS(SVG_NS, "path");
      dot.setAttribute("d", "M12 8h.01");

      svg.appendChild(circle);
      svg.appendChild(line);
      svg.appendChild(dot);
      return svg;
    }

    function injectCss() {
      let st = document.getElementById("dm-final-ids-fix-css");
      if (!st) {
        st = document.createElement("style");
        st.id = "dm-final-ids-fix-css";
        st.textContent = [
          /* Hilangkan kotak hitam fallback lyrics */
          "html body #ytm-fallback-synced-lyrics-box {",
          "  display: none !important;",
          "  visibility: hidden !important;",
          "  pointer-events: none !important;",
          "}",
          /* Hilangkan permanen tombol Fullscreen Synced Lyrics di Windows top bar */
          "html body #ytm-custom-titlebar #ytm-fullscreen-lyrics-btn,",
          "html body #ytm-custom-titlebar button#ytm-fullscreen-lyrics-btn.dmusic-top-tool-btn,",
          "#ytm-fullscreen-lyrics-btn {",
          "  display: none !important;",
          "  visibility: hidden !important;",
          "  opacity: 0 !important;",
          "  width: 0 !important;",
          "  height: 0 !important;",
          "  min-width: 0 !important;",
          "  padding: 0 !important;",
          "  margin: 0 !important;",
          "  border: 0 !important;",
          "  overflow: hidden !important;",
          "  pointer-events: none !important;",
          "  position: fixed !important;",
          "  left: -9999px !important;",
          "}",
          /* Hilangkan tombol titik tiga / settings bawaan di top bar YTM pada SEMUA halaman */
          "ytmusic-nav-bar ytmusic-settings-button:not([id^='dmusic-']):not([id^='ytm-']),",
          "ytmusic-nav-bar a[href='/settings']:not([id^='dmusic-']):not([id^='ytm-']),",
          "ytmusic-nav-bar a[href^='/settings?']:not([id^='dmusic-']):not([id^='ytm-']),",
          "ytmusic-nav-bar [data-dm-hide-topbar-dots='1'] {",
          "  display: none !important;",
          "  visibility: hidden !important;",
          "  pointer-events: none !important;",
          "}",
        ].join("\n");
        (document.head || document.documentElement).appendChild(st);
      }
    }

    let observedLyricBtn = null;
    let lyricObs = null;
    let hidingLyricBtn = false;

    function forceHideFullscreenLyricsBtn() {
      const btn = document.getElementById("ytm-fullscreen-lyrics-btn");
      if (!btn || hidingLyricBtn) return;
      hidingLyricBtn = true;
      try {
        const props = [
          ["display", "none"],
          ["visibility", "hidden"],
          ["opacity", "0"],
          ["width", "0px"],
          ["height", "0px"],
          ["min-width", "0px"],
          ["padding", "0px"],
          ["margin", "0px"],
          ["border", "0px"],
          ["overflow", "hidden"],
          ["pointer-events", "none"],
          ["position", "fixed"],
          ["left", "-9999px"],
        ];
        for (let i = 0; i < props.length; i++) {
          const [k, v] = props[i];
          if (
            btn.style.getPropertyValue(k) !== v ||
            btn.style.getPropertyPriority(k) !== "important"
          ) {
            btn.style.setProperty(k, v, "important");
          }
        }
        btn.setAttribute("aria-hidden", "true");
        btn.tabIndex = -1;
      } finally {
        hidingLyricBtn = false;
      }

      if (observedLyricBtn !== btn && typeof MutationObserver !== "undefined") {
        if (lyricObs) {
          try {
            lyricObs.disconnect();
          } catch (_) {}
        }
        observedLyricBtn = btn;
        lyricObs = new MutationObserver(() => {
          if (!hidingLyricBtn) forceHideFullscreenLyricsBtn();
        });
        lyricObs.observe(btn, {
          attributes: true,
          attributeFilter: ["style", "class", "hidden"],
        });
      }
    }

    function isDmusicElement(el) {
      let cur = el;
      let guard = 0;
      while (cur && cur.nodeType === 1 && guard < 6) {
        if (cur.tagName === "YTMUSIC-NAV-BAR") break;
        guard++;
        const id = (cur.id || "").toLowerCase();
        const cls =
          typeof cur.className === "string" ? cur.className.toLowerCase() : "";
        const aria = (
          (cur.getAttribute && cur.getAttribute("aria-label")) ||
          ""
        ).toLowerCase();
        const title = (
          (cur.getAttribute && cur.getAttribute("title")) ||
          ""
        ).toLowerCase();
        if (
          id.startsWith("dmusic-") ||
          id.startsWith("ytm-") ||
          id.startsWith("dm-") ||
          cls.includes("dmusic-") ||
          cls.includes("ytm-studio") ||
          cls.includes("played-history") ||
          cur.hasAttribute("data-dm-btn") ||
          cur.hasAttribute("data-dmusic") ||
          aria.includes("played history") ||
          title.includes("played history") ||
          aria.includes("d-music") ||
          title.includes("d-music") ||
          aria.includes("local playlist") ||
          title.includes("local playlist")
        ) {
          return true;
        }
        cur = cur.parentElement;
      }
      return false;
    }

    function hasMoreVertSvg(root) {
      if (!root) return false;
      const svgs = [];
      if (root.querySelectorAll) {
        const list = root.querySelectorAll("svg");
        for (let i = 0; i < list.length; i++) svgs.push(list[i]);
      }
      if (root.shadowRoot && root.shadowRoot.querySelectorAll) {
        const sl = root.shadowRoot.querySelectorAll("svg");
        for (let i = 0; i < sl.length; i++) svgs.push(sl[i]);
      }
      const iconHosts = root.querySelectorAll
        ? root.querySelectorAll("yt-icon, iron-icon, tp-yt-iron-icon")
        : [];
      for (let i = 0; i < iconHosts.length; i++) {
        const sr = iconHosts[i].shadowRoot;
        if (sr && sr.querySelectorAll) {
          const isl = sr.querySelectorAll("svg");
          for (let j = 0; j < isl.length; j++) svgs.push(isl[j]);
        }
      }

      for (let i = 0; i < svgs.length; i++) {
        const svg = svgs[i];
        const circles = svg.querySelectorAll("circle");
        if (circles.length === 3) {
          const xs = [];
          const ys = [];
          for (let j = 0; j < 3; j++) {
            xs.push(parseFloat(circles[j].getAttribute("cx") || "0"));
            ys.push(parseFloat(circles[j].getAttribute("cy") || "0"));
          }
          if (
            Math.max(xs[0], xs[1], xs[2]) - Math.min(xs[0], xs[1], xs[2]) <=
              1.5 &&
            Math.max(ys[0], ys[1], ys[2]) - Math.min(ys[0], ys[1], ys[2]) >= 4
          ) {
            return true;
          }
        }
        const paths = svg.querySelectorAll("path");
        let dAll = "";
        for (let j = 0; j < paths.length; j++) {
          dAll += " " + (paths[j].getAttribute("d") || "");
        }
        const subpaths = (dAll.match(/[Mm]/g) || []).length;
        if (
          subpaths >= 3 &&
          /12[\s,]+(?:16\.5|16|17|18|19|20)/.test(dAll) &&
          /12[\s,]+(?:4\.5|4|5|6|8|10|10\.5|12)/.test(dAll)
        ) {
          return true;
        }
      }
      return false;
    }

    function matchesNativeDots(el) {
      const tag = (el.tagName || "").toUpperCase();
      if (tag === "YTMUSIC-SETTINGS-BUTTON") return true;

      const href = (
        (el.getAttribute && el.getAttribute("href")) ||
        ""
      ).toLowerCase();
      if (/^\/settings(\b|\?|$)/.test(href)) return true;

      const label = (
        ((el.getAttribute && el.getAttribute("aria-label")) || "") +
        " " +
        ((el.getAttribute && el.getAttribute("title")) || "")
      )
        .trim()
        .toLowerCase();

      if (
        label &&
        /\b(history|riwayat|search|cari|voice|suara|cast)\b/.test(label)
      ) {
        return false;
      }
      if (
        /^(settings|setelan|more|more options|more actions|opsi lainnya|lainnya|menu|action menu|settings menu)$/.test(
          label,
        )
      ) {
        return true;
      }

      const iconAttr = (
        (el.getAttribute && el.getAttribute("icon")) ||
        ""
      ).toLowerCase();
      const childIcon =
        el.querySelector &&
        el.querySelector("yt-icon, iron-icon, tp-yt-iron-icon");
      const childIconAttr = (
        (childIcon &&
          childIcon.getAttribute &&
          childIcon.getAttribute("icon")) ||
        ""
      ).toLowerCase();
      if (/more_vert/.test(iconAttr) || /more_vert/.test(childIconAttr))
        return true;

      return hasMoreVertSvg(el);
    }

    function hideTopbarDots() {
      const nav = document.querySelector("ytmusic-nav-bar");
      if (!nav) return;
      const scope = nav.querySelector(".right-content, #right-content") || nav;
      const nodes = scope.querySelectorAll(
        "ytmusic-settings-button, tp-yt-paper-menu-button, ytmusic-menu-renderer, a, button, tp-yt-paper-icon-button, yt-icon-button",
      );
      for (let i = 0; i < nodes.length; i++) {
        const el = nodes[i];
        if (
          el.closest(
            ".left-content, ytmusic-search-box, .search-box, #search-box",
          )
        )
          continue;
        if (isDmusicElement(el)) continue;
        if (!matchesNativeDots(el)) continue;
        const wrap =
          el.closest(
            "ytmusic-settings-button, tp-yt-paper-menu-button, ytmusic-menu-renderer, yt-button-renderer",
          ) || el;
        if (
          wrap &&
          wrap !== nav &&
          wrap !== scope &&
          !isDmusicElement(wrap) &&
          !wrap.querySelector(
            "[id^='dmusic-'], [id^='ytm-'], [id^='dm-'], [class*='dmusic-'], [class*='played-history']",
          )
        ) {
          wrap.setAttribute("data-dm-hide-topbar-dots", "1");
        }
      }
    }

    function swapTriggerIcon() {
      const btn = document.getElementById("ytm-studio-trigger");
      if (!btn) return;
      if (
        btn.dataset.dmInfoIconSet === "1" &&
        btn.querySelector("svg[data-dm-info-svg='1']")
      ) {
        return;
      }
      btn.textContent = "";
      btn.appendChild(createInfoSvg());
      btn.dataset.dmInfoIconSet = "1";
      btn.title = "About D-Music";
      btn.setAttribute("aria-label", "About D-Music");
    }

    function sync() {
      if (document.hidden) return;
      injectCss();
      forceHideFullscreenLyricsBtn();
      hideTopbarDots();
      swapTriggerIcon();
    }

    window.addEventListener("yt-navigate-finish", () => setTimeout(sync, 60));
    window.addEventListener("yt-page-data-updated", () => setTimeout(sync, 60));
    window.addEventListener("popstate", () => setTimeout(sync, 60));
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", sync, { once: true });
    } else {
      sync();
    }
    setInterval(sync, 450);
  } catch (err) {
    console.warn("[D-Music Final IDs Fix Error]", err);
  }
})();
/* === DMUSIC_FINAL_IDS_FIX_END === */

/* === DMUSIC_THEME_TOGGLE_START === */
;(function themeToggleBoot() {
  try {
    if (window.top !== window.self) return;
    const host = (window.location && window.location.hostname) || "";
    if (!/(^|\.)music\.youtube\.com$/i.test(host)) return;
    if (window.__dmusicThemeToggleInstalled) return;
    window.__dmusicThemeToggleInstalled = true;

    const SVG_NS = "http://www.w3.org/2000/svg";

    function createIconSvg(kind, size) {
      const svg = document.createElementNS(SVG_NS, "svg");
      svg.setAttribute("viewBox", "0 0 24 24");
      svg.setAttribute("width", String(size));
      svg.setAttribute("height", String(size));
      svg.setAttribute("fill", "none");
      svg.setAttribute("stroke", "currentColor");
      svg.setAttribute("stroke-width", "2.1");
      svg.setAttribute("stroke-linecap", "round");
      svg.setAttribute("stroke-linejoin", "round");
      svg.setAttribute("aria-hidden", "true");
      svg.style.display = "block";
      svg.style.pointerEvents = "none";

      if (kind === "moon") {
        const p = document.createElementNS(SVG_NS, "path");
        p.setAttribute("d", "M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z");
        svg.appendChild(p);
      } else {
        const c = document.createElementNS(SVG_NS, "circle");
        c.setAttribute("cx", "12");
        c.setAttribute("cy", "12");
        c.setAttribute("r", "4");
        svg.appendChild(c);
        const rays = [
          "M12 2v2",
          "M12 20v2",
          "m4.93 4.93 1.41 1.41",
          "m17.66 17.66 1.41 1.41",
          "M2 12h2",
          "M20 12h2",
          "m6.34 17.66-1.41 1.41",
          "m19.07 4.93-1.41 1.41",
        ];
        for (let i = 0; i < rays.length; i++) {
          const p = document.createElementNS(SVG_NS, "path");
          p.setAttribute("d", rays[i]);
          svg.appendChild(p);
        }
      }
      return svg;
    }

    function injectCss() {
      if (document.getElementById("dm-theme-toggle-css")) return;
      const st = document.createElement("style");
      st.id = "dm-theme-toggle-css";
      st.textContent = [
        "html body #ytm-custom-titlebar #dmusic-theme-toggle-btn {",
        "  width: 46px !important;",
        "  height: 22px !important;",
        "  min-width: 46px !important;",
        "  min-height: 22px !important;",
        "  max-width: 46px !important;",
        "  padding: 0 !important;",
        "  margin-right: 4px !important;",
        "  border: none !important;",
        "  border-radius: 999px !important;",
        "  background: transparent !important;",
        "  box-shadow: none !important;",
        "  font-size: 0 !important;",
        "  line-height: 0 !important;",
        "  color: transparent !important;",
        "  display: inline-flex !important;",
        "  align-items: center !important;",
        "  justify-content: center !important;",
        "  vertical-align: middle !important;",
        "  flex-shrink: 0 !important;",
        "  cursor: pointer !important;",
        "  outline: none !important;",
        "  box-sizing: border-box !important;",
        "  -webkit-app-region: no-drag !important;",
        "}",
        "html body #ytm-custom-titlebar #dmusic-theme-toggle-btn > :not(.dm-theme-toggle-track) {",
        "  display: none !important;",
        "}",
        ".dm-theme-toggle-track {",
        "  position: relative;",
        "  display: block;",
        "  width: 46px;",
        "  height: 22px;",
        "  box-sizing: border-box;",
        "  border-radius: 999px;",
        "  border: 1px solid color-mix(in srgb, var(--dm-accent, #ff2a6d) 45%, rgba(255, 255, 255, 0.16));",
        "  background: color-mix(in srgb, var(--dm-accent, #ff2a6d) 14%, #12101a);",
        "  pointer-events: none;",
        "  transition: background-color 0.22s ease, border-color 0.22s ease, box-shadow 0.2s ease;",
        "}",
        ".dm-theme-toggle-track[data-mode='light'] {",
        "  border-color: rgba(180, 120, 40, 0.38);",
        "  background: #efe3cf;",
        "}",
        "html body #ytm-custom-titlebar #dmusic-theme-toggle-btn:hover .dm-theme-toggle-track {",
        "  border-color: var(--dm-accent, #ff2a6d);",
        "  box-shadow: 0 0 0 2px color-mix(in srgb, var(--dm-accent, #ff2a6d) 20%, transparent);",
        "}",
        ".dm-theme-toggle-slot {",
        "  position: absolute;",
        "  top: 4px;",
        "  width: 12px;",
        "  height: 12px;",
        "  display: flex;",
        "  align-items: center;",
        "  justify-content: center;",
        "  pointer-events: none;",
        "  transition: opacity 0.2s ease, color 0.2s ease;",
        "}",
        ".dm-theme-toggle-slot-moon {",
        "  left: 4px;",
        "  color: rgba(90, 70, 50, 0.52);",
        "  opacity: 0;",
        "}",
        ".dm-theme-toggle-slot-sun {",
        "  right: 4px;",
        "  color: rgba(255, 255, 255, 0.52);",
        "  opacity: 1;",
        "}",
        ".dm-theme-toggle-track[data-mode='light'] .dm-theme-toggle-slot-moon {",
        "  opacity: 1;",
        "}",
        ".dm-theme-toggle-track[data-mode='light'] .dm-theme-toggle-slot-sun {",
        "  opacity: 0;",
        "}",
        ".dm-theme-toggle-thumb {",
        "  position: absolute;",
        "  top: 2px;",
        "  left: 2px;",
        "  width: 16px;",
        "  height: 16px;",
        "  border-radius: 50%;",
        "  display: flex;",
        "  align-items: center;",
        "  justify-content: center;",
        "  background: var(--dm-accent, #ff2a6d);",
        "  color: #ffffff;",
        "  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.35);",
        "  transform: translateX(0);",
        "  transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), background-color 0.2s ease, color 0.2s ease;",
        "  pointer-events: none;",
        "}",
        ".dm-theme-toggle-track[data-mode='light'] .dm-theme-toggle-thumb {",
        "  transform: translateX(24px);",
        "  background: #ffffff;",
        "  color: #d97706;",
        "  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.22);",
        "}",
        "#dmusic-theme-toggle-btn:focus-visible .dm-theme-toggle-track {",
        "  outline: 2px solid var(--dm-accent, #ff2a6d);",
        "  outline-offset: 2px;",
        "}",
      ].join("\n");
      (document.head || document.documentElement).appendChild(st);
    }

    function readOriginalText(btn) {
      let txt = "";
      for (let i = 0; i < btn.childNodes.length; i++) {
        const n = btn.childNodes[i];
        if (n.nodeType === 3) {
          txt += " " + (n.textContent || "");
        } else if (
          n.nodeType === 1 &&
          (!n.classList || !n.classList.contains("dm-theme-toggle-track"))
        ) {
          txt += " " + (n.textContent || "");
        }
      }
      return txt.trim().toLowerCase();
    }

    function detectIsLight(btn) {
      if (btn) {
        const title = (btn.getAttribute("title") || "").toLowerCase();
        if (title.includes("switch to dark")) return true;
        if (title.includes("switch to light")) return false;
        const txt = readOriginalText(btn);
        if (/\blight\b/.test(txt) && !/\bdark\b/.test(txt)) return true;
        if (/\bdark\b/.test(txt) && !/\blight\b/.test(txt)) return false;
      }
      try {
        if (typeof window.__ytmReadCachedStudioCfg === "function") {
          const cfg = window.__ytmReadCachedStudioCfg();
          const t = String(
            (cfg && cfg.layout && cfg.layout.theme) || (cfg && cfg.theme) || "",
          ).toLowerCase();
          if (t === "light") return true;
          if (t === "dark") return false;
        }
      } catch (_) {}
      try {
        const raw = localStorage.getItem("ytm_studio_config_cache_v1");
        if (raw) {
          const cfg = JSON.parse(raw);
          const t = String(
            (cfg && cfg.layout && cfg.layout.theme) || (cfg && cfg.theme) || "",
          ).toLowerCase();
          if (t === "light") return true;
          if (t === "dark") return false;
        }
      } catch (_) {}
      return false;
    }

    function setStyleIfNeeded(el, prop, val) {
      if (
        el.style.getPropertyValue(prop) !== val ||
        el.style.getPropertyPriority(prop) !== "important"
      ) {
        el.style.setProperty(prop, val, "important");
      }
    }

    function buildTrack() {
      const track = document.createElement("span");
      track.className = "dm-theme-toggle-track";
      track.setAttribute("aria-hidden", "true");

      const moonSlot = document.createElement("span");
      moonSlot.className = "dm-theme-toggle-slot dm-theme-toggle-slot-moon";
      moonSlot.appendChild(createIconSvg("moon", 10));

      const sunSlot = document.createElement("span");
      sunSlot.className = "dm-theme-toggle-slot dm-theme-toggle-slot-sun";
      sunSlot.appendChild(createIconSvg("sun", 10));

      const thumb = document.createElement("span");
      thumb.className = "dm-theme-toggle-thumb";

      track.appendChild(moonSlot);
      track.appendChild(sunSlot);
      track.appendChild(thumb);
      return track;
    }

    let observedBtn = null;
    let toggleObs = null;
    let syncing = false;

    function syncButton() {
      const btn = document.getElementById("dmusic-theme-toggle-btn");
      if (!btn || syncing) return;
      syncing = true;
      try {
        const isLight = detectIsLight(btn);
        const mode = isLight ? "light" : "dark";

        const stylePairs = [
          ["width", "46px"],
          ["height", "22px"],
          ["min-width", "46px"],
          ["max-width", "46px"],
          ["padding", "0px"],
          ["border", "none"],
          ["background", "transparent"],
          ["box-shadow", "none"],
          ["font-size", "0px"],
          ["line-height", "0"],
          ["color", "transparent"],
        ];
        for (let i = 0; i < stylePairs.length; i++) {
          setStyleIfNeeded(btn, stylePairs[i][0], stylePairs[i][1]);
        }

        if (btn.getAttribute("role") !== "switch") {
          btn.setAttribute("role", "switch");
        }
        const checkedStr = isLight ? "true" : "false";
        if (btn.getAttribute("aria-checked") !== checkedStr) {
          btn.setAttribute("aria-checked", checkedStr);
        }
        if (btn.getAttribute("aria-label") !== "Toggle Light and Dark theme") {
          btn.setAttribute("aria-label", "Toggle Light and Dark theme");
        }

        let track = btn.querySelector(".dm-theme-toggle-track");
        if (!track) {
          track = buildTrack();
          btn.appendChild(track);
        }
        if (track.getAttribute("data-mode") !== mode) {
          track.setAttribute("data-mode", mode);
        }

        const thumb = track.querySelector(".dm-theme-toggle-thumb");
        if (thumb && thumb.getAttribute("data-icon") !== mode) {
          thumb.textContent = "";
          thumb.appendChild(createIconSvg(isLight ? "sun" : "moon", 10));
          thumb.setAttribute("data-icon", mode);
        }

        if (observedBtn !== btn && typeof MutationObserver !== "undefined") {
          if (toggleObs) {
            try {
              toggleObs.disconnect();
            } catch (_) {}
          }
          observedBtn = btn;
          toggleObs = new MutationObserver(() => {
            if (!syncing) syncButton();
          });
          toggleObs.observe(btn, {
            childList: true,
            characterData: true,
            subtree: true,
            attributes: true,
            attributeFilter: ["title", "style", "class"],
          });
        }
      } finally {
        if (toggleObs) {
          try {
            toggleObs.takeRecords();
          } catch (_) {}
        }
        syncing = false;
      }
    }

    function sync() {
      if (document.hidden) return;
      injectCss();
      syncButton();
    }

    document.addEventListener(
      "click",
      (ev) => {
        if (
          ev.target &&
          ev.target.closest &&
          ev.target.closest("#dmusic-theme-toggle-btn")
        ) {
          setTimeout(syncButton, 15);
          setTimeout(syncButton, 90);
          setTimeout(syncButton, 260);
        }
      },
      false,
    );

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", sync, { once: true });
    } else {
      sync();
    }
    setInterval(sync, 700);
  } catch (err) {
    console.warn("[D-Music Theme Toggle Error]", err);
  }
})();
/* === DMUSIC_THEME_TOGGLE_END === */
