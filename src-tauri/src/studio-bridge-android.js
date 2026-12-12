(function () {
  // 1. Jaga audio tetap jalan saat aplikasi di-minimize
  try {
    Object.defineProperty(document, "hidden", { get: () => false, configurable: true });
    Object.defineProperty(document, "visibilityState", { get: () => "visible", configurable: true });
    const blockVisibility = (e) => e.stopImmediatePropagation();
    document.addEventListener("visibilitychange", blockVisibility, true);
    window.addEventListener("visibilitychange", blockVisibility, true);
    window.addEventListener("pagehide", blockVisibility, true);
  } catch (_) {}

  window.__dmusicUserPaused = false;
  document.addEventListener(
    "click",
    (e) => {
      if (e.target && e.target.closest("#play-pause-button, .play-pause-button, #dmusic-fs-play-btn")) {
        const v = document.querySelector("video");
        if (v) window.__dmusicUserPaused = !v.paused;
      }
    },
    true
  );

  let lyricSources = [];
  let activeSourceIdx = 0;
  let currentLyrics = [];
  let currentTrackKey = "";
  let pendingTrackKey = "";
  let pendingTrackSince = 0;
  let isSyncedLyrics = false;
  let lastNotifState = "";
  let userScrollingUntil = 0;
  let lastActiveIdx = -1;

  function getPlaybackTime() {
    const player = document.getElementById("movie_player");
    if (player && typeof player.getCurrentTime === "function") {
      const t = player.getCurrentTime();
      if (isFinite(t) && t >= 0) return t;
    }
    const v = document.querySelector("video");
    return v && isFinite(v.currentTime) ? v.currentTime : 0;
  }

  function getPlaybackDuration() {
    const player = document.getElementById("movie_player");
    if (player && typeof player.getDuration === "function") {
      const d = player.getDuration();
      if (isFinite(d) && d > 0) return d;
    }
    const v = document.querySelector("video");
    return v && isFinite(v.duration) && v.duration > 0 ? v.duration : 0;
  }

  function seekToSeconds(sec) {
    if (!isFinite(sec) || sec < 0) return;
    const player = document.getElementById("movie_player");
    if (player && typeof player.seekTo === "function") {
      player.seekTo(sec, true);
      if (!window.__dmusicUserPaused && typeof player.playVideo === "function") {
        player.playVideo();
      }
      return;
    }
    const v = document.querySelector("video");
    if (v) {
      v.currentTime = sec;
      if (!window.__dmusicUserPaused) {
        v.play().catch(() => {});
      }
    }
  }

  function clickYtmButton(selector) {
    const hosts = document.querySelectorAll(selector);
    let clickedAny = false;
    hosts.forEach((host) => {
      if (!host) return;
      const inner =
        (host.shadowRoot && host.shadowRoot.querySelector("button, [role='button']")) ||
        host.querySelector("button, tp-yt-paper-icon-button, yt-icon-button") ||
        host;
      ["pointerdown", "mousedown", "pointerup", "mouseup", "click"].forEach((type) => {
        inner.dispatchEvent(
          new MouseEvent(type, { bubbles: true, cancelable: true, composed: true, view: window })
        );
      });
      if (typeof inner.click === "function") inner.click();
      if (inner !== host && typeof host.click === "function") host.click();
      clickedAny = true;
    });
    return clickedAny;
  }

  function sendYtmShortcut(key, code) {
    const target = document.querySelector("ytmusic-app") || document.body;
    if (!target) return;
    ["keydown", "keyup"].forEach((type) => {
      target.dispatchEvent(
        new KeyboardEvent(type, {
          key,
          code,
          shiftKey: true,
          bubbles: true,
          cancelable: true,
          composed: true
        })
      );
    });
  }

  function getCurrentTrackSig() {
    const player = document.getElementById("movie_player");
    const vd = player && typeof player.getVideoData === "function" ? player.getVideoData() : null;
    const vid = vd && vd.video_id ? vd.video_id : "";
    return `${vid}|${getNowPlaying().title}`;
  }

  function clickQueueSibling(direction) {
    const selected = document.querySelector(
      "ytmusic-player-queue #contents ytmusic-player-queue-item[selected], ytmusic-player-queue-item[selected]"
    );
    if (!selected) return false;
    const sibling =
      direction > 0 ? selected.nextElementSibling : selected.previousElementSibling;
    if (!sibling) return false;
    const playTarget =
      sibling.querySelector("ytmusic-play-button-renderer, #play-button, .song-title") || sibling;
    const innerBtn =
      (playTarget.shadowRoot && playTarget.shadowRoot.querySelector("button, [role='button']")) ||
      playTarget;
    if (typeof innerBtn.click === "function") innerBtn.click();
    if (typeof playTarget.click === "function") playTarget.click();
    return true;
  }

  function triggerPlayPause() {
    const v = document.querySelector("video");
    const player = document.getElementById("movie_player");
    const wasPaused = v ? v.paused : true;
    window.__dmusicUserPaused = !wasPaused;

    clickYtmButton("ytmusic-player-bar #play-pause-button, #play-pause-button, .play-pause-button");

    setTimeout(() => {
      const vid = document.querySelector("video");
      if (!vid) return;
      if (wasPaused && vid.paused) {
        if (player && typeof player.playVideo === "function") player.playVideo();
        vid.play().catch(() => {});
      } else if (!wasPaused && !vid.paused) {
        if (player && typeof player.pauseVideo === "function") player.pauseVideo();
        vid.pause();
      }
    }, 60);
  }

  function triggerPrev() {
    window.__dmusicUserPaused = false;
    const beforeSig = getCurrentTrackSig();
    const curTime = getPlaybackTime();

    clickYtmButton("ytmusic-player-bar .previous-button, .previous-button, #previous-button");

    setTimeout(() => {
      if (getCurrentTrackSig() !== beforeSig) return;
      if (curTime > 4 && getPlaybackTime() < 2) return;
      sendYtmShortcut("P", "KeyP");

      setTimeout(() => {
        if (getCurrentTrackSig() !== beforeSig) return;
        if (curTime > 4) {
          seekToSeconds(0);
          return;
        }
        if (clickQueueSibling(-1)) return;
        const player = document.getElementById("movie_player");
        if (player && typeof player.previousVideo === "function") {
          player.previousVideo();
        }
      }, 160);
    }, 180);
  }

  function triggerNext() {
    window.__dmusicUserPaused = false;
    const beforeSig = getCurrentTrackSig();

    clickYtmButton("ytmusic-player-bar .next-button, .next-button, #next-button");

    setTimeout(() => {
      if (getCurrentTrackSig() !== beforeSig) return;
      sendYtmShortcut("N", "KeyN");

      setTimeout(() => {
        if (getCurrentTrackSig() !== beforeSig) return;
        if (clickQueueSibling(1)) return;
        const player = document.getElementById("movie_player");
        if (player && typeof player.nextVideo === "function") {
          player.nextVideo();
        }
      }, 160);
    }, 180);
  }

  function el(tag, props = {}, children = []) {
    const node = document.createElement(tag);
    Object.entries(props).forEach(([k, v]) => {
      if (k === "style") node.style.cssText = v;
      else if (k === "text") node.textContent = v;
      else if (k === "onclick") node.onclick = v;
      else node.setAttribute(k, v);
    });
    children.forEach((c) => node.appendChild(c));
    return node;
  }

  function svgIcon(pathD, size = 18) {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", String(size));
    svg.setAttribute("height", String(size));
    svg.setAttribute("fill", "currentColor");
    svg.style.pointerEvents = "none";
    const path = document.createElementNS(ns, "path");
    path.setAttribute("d", pathD);
    svg.appendChild(path);
    return svg;
  }

  function formatTime(sec) {
    if (!isFinite(sec) || sec < 0) return "0:00";
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  }

  function getNowPlaying() {
    const meta = navigator.mediaSession && navigator.mediaSession.metadata;
    const titleEl = document.querySelector(
      "ytmusic-player-page .song-title, ytmusic-player-bar .title, .content-info-wrapper .title"
    );
    const artistEl = document.querySelector(
      "ytmusic-player-page .subtitle yt-formatted-string, ytmusic-player-page .byline, ytmusic-player-bar .byline, .content-info-wrapper .byline"
    );
    const imgEl = document.querySelector(
      "ytmusic-player-page #song-image img, ytmusic-player-bar img"
    );

    const domTitle = titleEl ? titleEl.textContent.trim() : "";
    const metaTitle = meta && meta.title ? meta.title.trim() : "";
    const title = domTitle || metaTitle || "D-Music";

    const rawDomArtist = artistEl ? artistEl.textContent.split("•")[0].trim() : "";
    const rawMetaArtist = meta && meta.artist ? meta.artist.trim() : "";
    const invalidNames = ["youtube music", "unknown artist", ""];

    let artist = "";
    if (!invalidNames.includes(rawDomArtist.toLowerCase())) {
      artist = rawDomArtist;
    } else if (!invalidNames.includes(rawMetaArtist.toLowerCase())) {
      artist = rawMetaArtist;
    }

    const artwork =
      (meta && meta.artwork && meta.artwork.length
        ? meta.artwork[meta.artwork.length - 1].src
        : imgEl && imgEl.src) || "";

    return { title, artist, artwork };
  }

  function scrapeNativeYtmLyrics() {
    const desc = document.querySelector(
      "ytmusic-description-shelf-renderer .description, ytmusic-section-list-renderer[page-type='MUSIC_PAGE_TYPE_TRACK_LYRICS'] .description"
    );
    if (!desc) return "";
    const text = (desc.innerText || desc.textContent || "").trim();
    if (text.length < 30 || /lyrics not available|lirik tidak tersedia/i.test(text)) {
      return "";
    }
    return text;
  }

  function parseLrc(raw) {
    if (!raw) return { lines: [], synced: false };
    const rows = raw.split(/\r?\n/);
    const parsed = [];
    let syncedCount = 0;
    let fileOffsetSec = 0;

    for (const row of rows) {
      const offMatch = row.trim().match(/^\[offset:\s*([+-]?\d+)\s*\]$/i);
      if (offMatch) {
        fileOffsetSec = parseInt(offMatch[1], 10) / 1000;
      }
    }

    const tagRegex = /\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\]/g;

    for (const row of rows) {
      const trimmed = row.trim();
      if (!trimmed) continue;
      if (/^\[(ar|ti|al|by|offset|length|re|ve):/i.test(trimmed)) continue;

      const matches = [...trimmed.matchAll(tagRegex)];
      if (matches.length > 0) {
        const text = trimmed.replace(tagRegex, "").trim();
        if (!text) continue;

        for (const m of matches) {
          const min = parseInt(m[1], 10);
          const sec = parseInt(m[2], 10);
          const frac = m[3] ? parseInt(m[3].padEnd(3, "0"), 10) : 0;
          const time = Math.max(0, min * 60 + sec + frac / 1000 + fileOffsetSec);
          parsed.push({ time, text });
          syncedCount++;
        }
      } else {
        parsed.push({ time: -1, text: trimmed });
      }
    }

    if (syncedCount > 0) {
      parsed.sort((a, b) => {
        if (a.time < 0) return 1;
        if (b.time < 0) return -1;
        return a.time - b.time;
      });
    }

    return { lines: parsed, synced: syncedCount > 0 };
  }

  function applyActiveSource(index) {
    if (!lyricSources.length) {
      currentLyrics = [{ time: -1, text: "Lirik tidak ditemukan untuk lagu ini." }];
      isSyncedLyrics = false;
      renderLyricsList();
      return;
    }

    activeSourceIdx = ((index % lyricSources.length) + lyricSources.length) % lyricSources.length;
    const src = lyricSources[activeSourceIdx];
    const parsed = parseLrc(src.lyrics);
    currentLyrics = parsed.lines;
    isSyncedLyrics = parsed.synced;
    userScrollingUntil = 0;
    renderLyricsList();
  }

  function syncHeaderMeta() {
    const { title, artist, artwork } = getNowPlaying();
    const fsTitle = document.getElementById("dmusic-fs-title");
    const fsArtist = document.getElementById("dmusic-fs-artist");
    const fsCover = document.getElementById("dmusic-fs-cover");
    const fsBg = document.getElementById("dmusic-fs-bg");
    const sourceBtn = document.getElementById("dmusic-fs-source-btn");
    const sourceLabel = document.getElementById("dmusic-fs-source-label");
    const sourceSwap = document.getElementById("dmusic-fs-source-swap");

    if (fsTitle && title && title !== "D-Music") fsTitle.textContent = title;
    if (fsArtist) fsArtist.textContent = artist || "YouTube Music";
    if (artwork) {
      if (fsCover && fsCover.src !== artwork) fsCover.src = artwork;
      if (fsBg) fsBg.style.backgroundImage = `url("${artwork}")`;
    }
    if (sourceBtn && sourceLabel) {
      if (lyricSources.length > 0) {
        const active = lyricSources[activeSourceIdx] || lyricSources[0];
        sourceLabel.textContent = active.label;
        sourceBtn.style.display = "inline-flex";
        if (sourceSwap) {
          sourceSwap.style.display = lyricSources.length > 1 ? "inline-flex" : "none";
        }
      } else {
        sourceBtn.style.display = "none";
      }
    }
  }

  async function requestLyricsIfNeeded() {
    syncHeaderMeta();
    const { title, artist } = getNowPlaying();
    if (!title || title === "D-Music" || !artist) return;

    const key = `${artist}::${title}`;
    if (key === currentTrackKey) return;

    if (pendingTrackKey !== key) {
      pendingTrackKey = key;
      pendingTrackSince = Date.now();
    }

    const dur = getPlaybackDuration();
    if (dur <= 0 && Date.now() - pendingTrackSince < 1600) {
      return;
    }

    currentTrackKey = key;
    lastActiveIdx = -1;
    lyricSources = [];
    activeSourceIdx = 0;
    isSyncedLyrics = false;
    currentLyrics = [{ time: -1, text: "Mencari lirik..." }];
    renderLyricsList();

    if (window.__TAURI__ && window.__TAURI__.event) {
      await window.__TAURI__.event.emit("ytm-req-lyrics", {
        reqId: key,
        artist,
        track: title,
        duration: dur > 0 ? dur : null
      });
    }
  }

  function renderLyricsList() {
    const box = document.getElementById("dmusic-fs-lyrics-body");
    if (!box) return;
    while (box.firstChild) box.removeChild(box.firstChild);
    lastActiveIdx = -1;

    currentLyrics.forEach((line, idx) => {
      const p = el("div", {
        class: "dmusic-lrc-line",
        "data-idx": String(idx),
        text: line.text,
        onclick: () => {
          if (line.time >= 0) {
            userScrollingUntil = 0;
            seekToSeconds(line.time);
          }
        }
      });
      box.appendChild(p);
    });
    syncHeaderMeta();
  }

  function initMobileUI() {
    if (!document.body) {
      setTimeout(initMobileUI, 100);
      return;
    }
    if (document.getElementById("dmusic-lyrics-trigger")) return;

    document.documentElement.classList.add("dmusic-android");

    const style = document.createElement("style");
    style.id = "dmusic-android-style";
    style.textContent = `
      html, body, ytmusic-app {
        background-color: #030303 !important;
        color-scheme: dark !important;
      }
      ytmusic-mealbar-promo-renderer, ytmusic-statement-banner-renderer {
        display: none !important;
      }
      tp-yt-iron-overlay-backdrop:not([opened]) {
        pointer-events: none !important;
        display: none !important;
      }
      ytmusic-nav-bar {
        padding-top: env(safe-area-inset-top, 24px) !important;
      }

      /* Ganti logo YouTube Music di header beranda & sidebar menjadi [Logo D-Music] Music */
      ytmusic-nav-bar .left-content a[href="/"] > :not(.dmusic-brand-wrap),
      ytmusic-guide-renderer .header a[href="/"] > :not(.dmusic-brand-wrap),
      tp-yt-app-drawer .header a[href="/"] > :not(.dmusic-brand-wrap) {
        display: none !important;
      }
      ytmusic-nav-bar .left-content a[href="/"],
      ytmusic-guide-renderer .header a[href="/"],
      tp-yt-app-drawer .header a[href="/"] {
        display: inline-flex !important;
        align-items: center !important;
        text-decoration: none !important;
      }
      .dmusic-brand-wrap {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        user-select: none;
      }
      .dmusic-brand-icon {
        width: 24px;
        height: 24px;
        border-radius: 6px;
        object-fit: cover;
        flex-shrink: 0;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.45);
      }
      .dmusic-brand-text {
        font-family: "YouTube Sans", "Roboto", -apple-system, BlinkMacSystemFont, sans-serif;
        font-size: 20px;
        font-weight: 700;
        letter-spacing: -0.6px;
        color: #ffffff;
        line-height: 1;
      }

      /* Tombol Lyrics samar di pojok kanan atas saat layar pemutar dibuka */
      #dmusic-lyrics-trigger {
        position: fixed;
        right: 44px;
        top: 35px;
        z-index: 9999;
        display: none;
        align-items: center;
        gap: 5px;
        height: 28px;
        padding: 0 10px;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.035);
        border: 1px solid rgba(255, 255, 255, 0.05);
        color: rgba(255, 255, 255, 0.48);
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        font-size: 11px;
        font-weight: 500;
        touch-action: manipulation;
      }
      #dmusic-lyrics-trigger > * {
        pointer-events: none;
      }
      #dmusic-lyrics-trigger:active {
        background: rgba(255, 255, 255, 0.1);
        color: rgba(255, 255, 255, 0.9);
      }

      /* Full-Screen Lyrics Overlay */
      #dmusic-fs-lyrics {
        position: fixed;
        inset: 0;
        z-index: 2147483647;
        display: none;
        flex-direction: column;
        background: #030303;
        color: #fff;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        overflow: hidden;
      }
      #dmusic-fs-lyrics.open {
        display: flex;
      }
      #dmusic-fs-bg {
        position: absolute;
        inset: -40px;
        background-size: cover;
        background-position: center;
        filter: blur(52px) saturate(1.5) brightness(0.32);
        transform: scale(1.15);
        z-index: 0;
        pointer-events: none;
      }
      #dmusic-fs-scrim {
        position: absolute;
        inset: 0;
        background: linear-gradient(180deg, rgba(3,3,3,0.58) 0%, rgba(3,3,3,0.44) 50%, rgba(3,3,3,0.9) 100%);
        z-index: 1;
        pointer-events: none;
      }
      #dmusic-fs-content {
        position: relative;
        z-index: 2;
        display: flex;
        flex-direction: column;
        height: 100%;
        padding: 44px 22px 26px;
        box-sizing: border-box;
      }
      #dmusic-fs-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding-bottom: 14px;
        border-bottom: 1px solid rgba(255, 255, 255, 0.08);
      }
      #dmusic-fs-track-box {
        display: flex;
        align-items: center;
        gap: 12px;
        min-width: 0;
        flex: 1;
      }
      #dmusic-fs-cover {
        width: 44px;
        height: 44px;
        border-radius: 10px;
        object-fit: cover;
        background: rgba(255, 255, 255, 0.08);
        flex-shrink: 0;
      }
      #dmusic-fs-title {
        font-size: 15px;
        font-weight: 700;
        color: #ffffff;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      #dmusic-fs-artist {
        font-size: 12.5px;
        color: rgba(255, 255, 255, 0.65);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        margin-top: 2px;
      }
      #dmusic-fs-source-btn {
        display: none;
        align-items: center;
        gap: 5px;
        height: 28px;
        padding: 0 10px;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.08);
        border: 1px solid rgba(255, 255, 255, 0.12);
        color: rgba(255, 255, 255, 0.85);
        font-size: 10.5px;
        font-weight: 700;
        letter-spacing: 0.4px;
        flex-shrink: 0;
        touch-action: manipulation;
      }
      #dmusic-fs-source-btn > * {
        pointer-events: none;
      }
      #dmusic-fs-source-btn:active {
        background: rgba(255, 255, 255, 0.18);
      }
      #dmusic-fs-close {
        width: 36px;
        height: 36px;
        border-radius: 999px;
        border: 1px solid rgba(255, 255, 255, 0.1);
        background: rgba(255, 255, 255, 0.08);
        color: rgba(255, 255, 255, 0.85);
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        touch-action: manipulation;
      }
      #dmusic-fs-close > * {
        pointer-events: none;
      }
      #dmusic-fs-lyrics-body {
        flex: 1;
        overflow-y: auto;
        display: flex;
        flex-direction: column;
        gap: 20px;
        padding: 36px 4px 80px;
        scroll-behavior: smooth;
      }
      .dmusic-lrc-line {
        font-size: 24px;
        line-height: 1.38;
        font-weight: 700;
        color: rgba(255, 255, 255, 0.34);
        transition: color 0.18s ease, transform 0.18s ease;
        cursor: pointer;
      }
      .dmusic-lrc-line.active {
        color: #ffffff;
        transform: scale(1.03);
        transform-origin: left center;
      }
      #dmusic-fs-footer {
        position: relative;
        z-index: 10;
        padding-top: 12px;
        border-top: 1px solid rgba(255, 255, 255, 0.08);
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
      #dmusic-fs-progress-hit {
        padding: 12px 0;
        cursor: pointer;
        touch-action: manipulation;
      }
      #dmusic-fs-progress-wrap {
        width: 100%;
        height: 4px;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.18);
        overflow: hidden;
        pointer-events: none;
      }
      #dmusic-fs-progress-bar {
        width: 0%;
        height: 100%;
        background: #ffffff;
        border-radius: 999px;
        pointer-events: none;
      }
      #dmusic-fs-times {
        display: flex;
        justify-content: space-between;
        font-size: 11px;
        color: rgba(255, 255, 255, 0.55);
        margin-top: -10px;
        pointer-events: none;
      }
      #dmusic-fs-controls {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 32px;
      }
      .dmusic-fs-ctrl-btn {
        background: transparent;
        border: none;
        color: #ffffff;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 10px;
        cursor: pointer;
        touch-action: manipulation;
        transition: transform 0.12s ease, opacity 0.12s ease;
      }
      .dmusic-fs-ctrl-btn:active {
        transform: scale(0.9);
        opacity: 0.72;
      }
      .dmusic-fs-ctrl-btn > * {
        pointer-events: none;
      }
      #dmusic-fs-play-btn {
        width: 54px;
        height: 54px;
        border-radius: 999px;
        background: #ffffff;
        color: #09090d;
      }
    `;
    (document.head || document.documentElement).appendChild(style);

    const fsBg = el("div", { id: "dmusic-fs-bg" });
    const fsScrim = el("div", { id: "dmusic-fs-scrim" });
    const fsCover = el("img", { id: "dmusic-fs-cover" });
    const fsTitle = el("div", { id: "dmusic-fs-title", text: "D-Music" });
    const fsArtist = el("div", { id: "dmusic-fs-artist", text: "" });
    const sourceLabel = el("span", { id: "dmusic-fs-source-label", text: "LRCLIB" });
    const sourceSwap = el(
      "span",
      { id: "dmusic-fs-source-swap", style: "display:inline-flex;align-items:center;" },
      [
        svgIcon(
          "M6.99 11L3 15l3.99 4v-3H14v-2H6.99v-3zM21 9l-3.99-4v3H10v2h7.01v3L21 9z",
          13
        )
      ]
    );

    const sourceBtn = el(
      "button",
      {
        id: "dmusic-fs-source-btn",
        type: "button",
        onclick: () => {
          if (lyricSources.length > 1) {
            applyActiveSource(activeSourceIdx + 1);
          }
        }
      },
      [sourceLabel, sourceSwap]
    );

    const closeBtn = el(
      "button",
      {
        id: "dmusic-fs-close",
        type: "button",
        onclick: () => overlay.classList.remove("open")
      },
      [svgIcon("M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6 1.41-1.41z", 22)]
    );

    const lyricsBody = el("div", { id: "dmusic-fs-lyrics-body" });
    lyricsBody.addEventListener(
      "touchstart",
      () => {
        userScrollingUntil = Date.now() + 4000;
      },
      { passive: true }
    );

    const progressBar = el("div", { id: "dmusic-fs-progress-bar" });
    const progressWrap = el("div", { id: "dmusic-fs-progress-wrap" }, [progressBar]);
    const progressHit = el(
      "div",
      {
        id: "dmusic-fs-progress-hit",
        onclick: (e) => {
          const dur = getPlaybackDuration();
          if (!isFinite(dur) || dur <= 0) return;
          const rect = progressWrap.getBoundingClientRect();
          const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
          seekToSeconds(ratio * dur);
        }
      },
      [progressWrap]
    );

    const curTimeEl = el("span", { id: "dmusic-fs-cur", text: "0:00" });
    const durTimeEl = el("span", { id: "dmusic-fs-dur", text: "0:00" });

    const prevBtn = el(
      "button",
      {
        class: "dmusic-fs-ctrl-btn",
        type: "button",
        onclick: triggerPrev
      },
      [svgIcon("M6 6h2v12H6zm3.5 6l8.5 6V6z", 26)]
    );

    const playIcon = svgIcon("M8 5v14l11-7z", 26);
    const pauseIcon = svgIcon("M6 19h4V5H6v14zm8-14v14h4V5h-4z", 26);
    const playBtn = el(
      "button",
      {
        id: "dmusic-fs-play-btn",
        class: "dmusic-fs-ctrl-btn",
        type: "button",
        onclick: triggerPlayPause
      },
      [playIcon]
    );

    const nextBtn = el(
      "button",
      {
        class: "dmusic-fs-ctrl-btn",
        type: "button",
        onclick: triggerNext
      },
      [svgIcon("M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z", 26)]
    );

    const overlay = el("div", { id: "dmusic-fs-lyrics" }, [
      fsBg,
      fsScrim,
      el("div", { id: "dmusic-fs-content" }, [
        el("div", { id: "dmusic-fs-header" }, [
          el("div", { id: "dmusic-fs-track-box" }, [
            fsCover,
            el("div", { style: "min-width:0;flex:1;" }, [fsTitle, fsArtist])
          ]),
          sourceBtn,
          closeBtn
        ]),
        lyricsBody,
        el("div", { id: "dmusic-fs-footer" }, [
          progressHit,
          el("div", { id: "dmusic-fs-times" }, [curTimeEl, durTimeEl]),
          el("div", { id: "dmusic-fs-controls" }, [prevBtn, playBtn, nextBtn])
        ])
      ])
    ]);
    document.body.appendChild(overlay);

    const triggerBtn = el(
      "button",
      {
        id: "dmusic-lyrics-trigger",
        type: "button",
        onclick: () => {
          syncHeaderMeta();
          overlay.classList.add("open");
          lastActiveIdx = -1;
          requestLyricsIfNeeded();
        }
      },
      [
        svgIcon(
          "M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z",
          13
        ),
        el("span", { text: "Lyrics" })
      ]
    );
    document.body.appendChild(triggerBtn);

    function replaceBrandLogos() {
      const selectors = [
        'ytmusic-nav-bar .left-content a[href="/"]',
        'ytmusic-guide-renderer .header a[href="/"]',
        'tp-yt-app-drawer .header a[href="/"]'
      ];
      const anchors = document.querySelectorAll(selectors.join(", "));
      anchors.forEach((anchor) => {
        if (anchor.querySelector(".dmusic-brand-wrap")) return;

        const iconNode = window.__DMUSIC_ICON_DATA__
          ? el("img", {
              class: "dmusic-brand-icon",
              src: window.__DMUSIC_ICON_DATA__,
              alt: "D-Music"
            })
          : el("span", {
              class: "dmusic-brand-icon",
              style:
                "display:inline-flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#e11d48,#9333ea);color:#fff;font-weight:800;font-size:14px;",
              text: "D"
            });

        const brandWrap = el("span", { class: "dmusic-brand-wrap" }, [
          iconNode,
          el("span", { class: "dmusic-brand-text", text: "Music" })
        ]);
        anchor.appendChild(brandWrap);
      });
    }
    replaceBrandLogos();

    function isPlayerPageOpen() {
      const playerPage = document.querySelector(
        "ytmusic-app-layout[player-page-open] ytmusic-player-page, ytmusic-app[player-page-open] ytmusic-player-page, ytmusic-player-page[player-page-open]"
      );
      if (!playerPage) return false;

      const style = window.getComputedStyle(playerPage);
      if (
        style.display === "none" ||
        style.visibility === "hidden" ||
        parseFloat(style.opacity || "1") < 0.5
      ) {
        return false;
      }

      const rect = playerPage.getBoundingClientRect();
      return rect.top >= -10 && rect.top < 120 && rect.height > window.innerHeight * 0.6;
    }

    function updateLyricsTriggerVisibility() {
      triggerBtn.style.display = isPlayerPageOpen() ? "inline-flex" : "none";
    }

    const layoutObserver = new MutationObserver(updateLyricsTriggerVisibility);
    const startObserveLayout = () => {
      const target =
        document.querySelector("ytmusic-app-layout") ||
        document.querySelector("ytmusic-app");
      if (target) {
        layoutObserver.observe(target, {
          attributes: true,
          subtree: true,
          attributeFilter: ["player-page-open"]
        });
        updateLyricsTriggerVisibility();
      } else {
        setTimeout(startObserveLayout, 300);
      }
    };
    startObserveLayout();

    if (window.__TAURI__ && window.__TAURI__.event) {
      window.__TAURI__.event.listen("ytm-res-lyrics", (event) => {
        const payload = event.payload || {};
        if (payload.reqId !== currentTrackKey) return;

        const sources = Array.isArray(payload.sources) ? [...payload.sources] : [];
        if (!sources.length && payload.lyrics) {
          sources.push({
            id: "default",
            label: "AUTO",
            lyrics: payload.lyrics,
            synced: /\[\d{1,3}:\d{2}/.test(payload.lyrics)
          });
        }

        const nativeYtm = scrapeNativeYtmLyrics();
        if (nativeYtm && !sources.some((s) => s.id === "ytm")) {
          sources.push({
            id: "ytm",
            label: "YTM",
            lyrics: nativeYtm,
            synced: false
          });
        }

        lyricSources = sources;
        activeSourceIdx = 0;
        applyActiveSource(0);
      });
    }

    // Auto-sync 60fps via requestAnimationFrame seperti versi desktop
    function syncLyricsFrame() {
      if (overlay.classList.contains("open") && isSyncedLyrics && currentLyrics.length > 0) {
        const now = getPlaybackTime();
        let activeIdx = -1;
        for (let i = 0; i < currentLyrics.length; i++) {
          if (currentLyrics[i].time >= 0 && now >= currentLyrics[i].time) {
            activeIdx = i;
          } else if (currentLyrics[i].time > now) {
            break;
          }
        }

        if (activeIdx !== lastActiveIdx) {
          lastActiveIdx = activeIdx;
          const nodes = lyricsBody.children;
          for (let idx = 0; idx < nodes.length; idx++) {
            const node = nodes[idx];
            if (idx === activeIdx) {
              node.classList.add("active");
              if (Date.now() > userScrollingUntil) {
                node.scrollIntoView({ behavior: "smooth", block: "center" });
              }
            } else {
              node.classList.remove("active");
            }
          }
        }
      }
      requestAnimationFrame(syncLyricsFrame);
    }
    requestAnimationFrame(syncLyricsFrame);

    setInterval(() => {
      replaceBrandLogos();
      updateLyricsTriggerVisibility();
      requestLyricsIfNeeded();
      const v = document.querySelector("video");
      const info = getNowPlaying();

      if (v) {
        const playing = !v.paused && !v.ended;
        const stateSig = `${info.title}|${info.artist}|${playing}`;
        if (
          stateSig !== lastNotifState &&
          window.DMusicAndroid &&
          window.DMusicAndroid.updatePlayback
        ) {
          lastNotifState = stateSig;
          window.DMusicAndroid.updatePlayback(info.title, info.artist, playing);
        }

        const cur = getPlaybackTime();
        const dur = getPlaybackDuration();
        curTimeEl.textContent = formatTime(cur);
        durTimeEl.textContent = formatTime(dur);
        if (dur > 0) {
          progressBar.style.width = `${Math.min(100, (cur / dur) * 100)}%`;
        }
        const desiredIcon = playing ? pauseIcon : playIcon;
        if (playBtn.firstChild !== desiredIcon) {
          while (playBtn.firstChild) playBtn.removeChild(playBtn.firstChild);
          playBtn.appendChild(desiredIcon);
        }

        if (
          v.paused &&
          !window.__dmusicUserPaused &&
          !v.seeking &&
          v.readyState >= 3 &&
          v.currentTime > 0 &&
          !v.ended
        ) {
          v.play().catch(() => {});
        }
      }
    }, 350);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initMobileUI);
  } else {
    initMobileUI();
  }
})();