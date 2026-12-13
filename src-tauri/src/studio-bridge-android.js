(function () {
  // 1. Jaga visibilitas halaman tetap "visible" agar audio tidak dimatikan saat minimize
  try {
    Object.defineProperty(document, "hidden", { get: () => false, configurable: true });
    Object.defineProperty(document, "visibilityState", { get: () => "visible", configurable: true });
    const blockVisibility = (e) => e.stopImmediatePropagation();
    document.addEventListener("visibilitychange", blockVisibility, true);
    window.addEventListener("visibilitychange", blockVisibility, true);
    window.addEventListener("pagehide", blockVisibility, true);
  } catch (_) {}

  // Helper menembus Shadow DOM milik Polymer / YouTube Music Mobile
  function queryDeep(selector, root = document) {
    if (!root) return null;
    const direct = root.querySelector(selector);
    if (direct) return direct;
    const all = root.querySelectorAll("*");
    for (let i = 0; i < all.length; i++) {
      if (all[i].shadowRoot) {
        const found = queryDeep(selector, all[i].shadowRoot);
        if (found) return found;
      }
    }
    return null;
  }

  function queryAllDeep(selector, root = document, acc = []) {
    if (!root) return acc;
    root.querySelectorAll(selector).forEach((el) => acc.push(el));
    const all = root.querySelectorAll("*");
    for (let i = 0; i < all.length; i++) {
      if (all[i].shadowRoot) {
        queryAllDeep(selector, all[i].shadowRoot, acc);
      }
    }
    return acc;
  }

  function findActiveVideo() {
    const videos = queryAllDeep("video");
    if (!videos.length) return null;
    return (
      videos.find((v) => !v.paused && !v.ended && v.readyState >= 2) ||
      videos.find((v) => Boolean(v.currentSrc || v.src)) ||
      videos[0]
    );
  }

  function findMoviePlayer() {
    return document.getElementById("movie_player") || queryDeep("#movie_player, .html5-video-player");
  }

  function isAudioActivelyPlaying() {
    if (window.__dmusicLockedPaused) return false;
    const v = findActiveVideo();
    if (v && !v.paused && !v.ended && v.readyState >= 2) return true;
    const player = findMoviePlayer();
    if (player && typeof player.getPlayerState === "function" && player.getPlayerState() === 1) {
      return true;
    }
    return false;
  }

  // 2. Algoritma Prototype Gatekeeper untuk mengunci status Pause secara deterministik
  window.__dmusicLockedPaused = false;
  window.__dmusicInBackground = false;
  window.__dmusicHasPlayedOnce = false;

  const origPlay = HTMLMediaElement.prototype.play;
  const origPause = HTMLMediaElement.prototype.pause;

  HTMLMediaElement.prototype.play = function (...args) {
    if (window.__dmusicLockedPaused) {
      this.muted = true;
      this.__dmusicMutedByGuard = true;
      try {
        origPause.call(this);
      } catch (_) {}
      return Promise.resolve();
    }
    if (this.__dmusicMutedByGuard) {
      this.muted = false;
      this.__dmusicMutedByGuard = false;
    }
    return origPlay.apply(this, args);
  };

  HTMLMediaElement.prototype.pause = function (...args) {
    return origPause.apply(this, args);
  };

  function setLockedPausedState(locked) {
    window.__dmusicLockedPaused = locked;
    const videos = queryAllDeep("video");
    videos.forEach((vid) => {
      if (locked) {
        vid.muted = true;
        vid.__dmusicMutedByGuard = true;
        try {
          origPause.call(vid);
        } catch (_) {}
      } else {
        if (vid.__dmusicMutedByGuard) {
          vid.muted = false;
          vid.__dmusicMutedByGuard = false;
        }
      }
    });
  }

  // Penerima spektrum FFT real-time dari native Android Visualizer (jika tersedia di device)
  let nativeSpectrumBands = [0.16, 0.16, 0.16, 0.16, 0.16];
  let lastNativeSpectrumAt = 0;
  let nativeSpectrumHasSignal = false;

  window.__dmusicOnAudioSpectrum = function (bands) {
    if (!Array.isArray(bands) || bands.length < 5) return;
    lastNativeSpectrumAt = performance.now();
    let maxVal = 0;
    for (let i = 0; i < 5; i++) {
      const val = Math.max(0.15, Math.min(1.0, Number(bands[i]) || 0.15));
      nativeSpectrumBands[i] = val;
      if (val > maxVal) maxVal = val;
    }
    if (maxVal > 0.22) {
      nativeSpectrumHasSignal = true;
    }
  };

  // Web Audio AnalyserNode langsung dari MSE blob <video> (same-origin)
  let audioCtx = null;
  let audioAnalyser = null;
  let freqData = null;
  let attachedMediaVideo = null;
  let analyserHasSignal = false;

  function unlockAudioContext() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!audioCtx) {
      try {
        audioCtx = new Ctx();
      } catch (_) {
        return null;
      }
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function ensureWebAudioAnalyser(v) {
    if (!v || attachedMediaVideo === v) return;
    const srcUrl = v.currentSrc || v.src || "";
    // Hanya sambungkan ke stream MSE blob (same-origin) agar tidak pernah membisukan stream non-CORS
    if (!srcUrl.startsWith("blob:")) return;

    const ctx = unlockAudioContext();
    if (!ctx || ctx.state !== "running") return;

    try {
      const source = ctx.createMediaElementSource(v);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = 0.55;
      source.connect(analyser);
      analyser.connect(ctx.destination);
      audioAnalyser = analyser;
      freqData = new Uint8Array(analyser.frequencyBinCount);
      attachedMediaVideo = v;
    } catch (_) {
      // Sudah terpasang atau dibatasi WebView
    }
  }

  // Tangkap interaksi pada tombol bawaan YTM & buka kunci AudioContext saat sentuhan pertama
  document.addEventListener(
    "pointerdown",
    (e) => {
      unlockAudioContext();
      if (!e.isTrusted) return;
      const path = typeof e.composedPath === "function" ? e.composedPath() : [e.target];

      const hitCustomBtn = path.some(
        (node) =>
          node &&
          node.matches &&
          node.matches("#dmusic-bar-play, #dmusic-fs-play-btn, #dmusic-bar-prev, #dmusic-bar-next")
      );
      if (hitCustomBtn) return;

      const hitNativePlayPause = path.some(
        (node) =>
          node &&
          node.matches &&
          node.matches("#play-pause-button, .play-pause-button")
      );

      if (hitNativePlayPause) {
        window.__dmusicHasPlayedOnce = true;
        const isPlayingNow = isAudioActivelyPlaying();
        setLockedPausedState(isPlayingNow);
        return;
      }

      const hitTrackStarter = path.some(
        (node) =>
          node &&
          node.matches &&
          node.matches(
            "ytmusic-two-row-item-renderer, ytmusic-responsive-list-item-renderer, ytmusic-player-queue-item, ytmusic-playlist-panel-video-renderer, .next-button, #next-button, .previous-button, #previous-button, ytmusic-play-button-renderer, a[href*='watch']"
          )
      );

      if (hitTrackStarter) {
        window.__dmusicHasPlayedOnce = true;
        if (window.__dmusicLockedPaused) {
          setLockedPausedState(false);
        }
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
    const player = findMoviePlayer();
    if (player && typeof player.getCurrentTime === "function") {
      const t = player.getCurrentTime();
      if (isFinite(t) && t >= 0) return t;
    }
    const v = findActiveVideo();
    return v && isFinite(v.currentTime) ? v.currentTime : 0;
  }

  function getPlaybackDuration() {
    const player = findMoviePlayer();
    if (player && typeof player.getDuration === "function") {
      const d = player.getDuration();
      if (isFinite(d) && d > 0) return d;
    }
    const v = findActiveVideo();
    return v && isFinite(v.duration) && v.duration > 0 ? v.duration : 0;
  }

  function seekToSeconds(sec) {
    if (!isFinite(sec) || sec < 0) return;
    const player = findMoviePlayer();
    if (player && typeof player.seekTo === "function") {
      player.seekTo(sec, true);
      return;
    }
    const v = findActiveVideo();
    if (v) {
      v.currentTime = sec;
    }
  }

  function clickSingleYtmButton(selector) {
    const hosts = queryAllDeep(selector).filter((h) => !h.closest(".left-controls"));
    if (!hosts.length) return false;
    const visible = hosts.find((h) => {
      const r = h.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    });
    const host = visible || hosts[0];
    const inner =
      (host.shadowRoot && host.shadowRoot.querySelector("button, [role='button']")) ||
      host.querySelector("button, tp-yt-paper-icon-button, yt-icon-button") ||
      host;
    if (typeof inner.click === "function") {
      inner.click();
    } else {
      inner.dispatchEvent(
        new MouseEvent("click", { bubbles: true, cancelable: true, composed: true, view: window })
      );
    }
    return true;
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
    const player = findMoviePlayer();
    const vd = player && typeof player.getVideoData === "function" ? player.getVideoData() : null;
    const vid = vd && vd.video_id ? vd.video_id : "";
    return `${vid}|${getNowPlaying().title}`;
  }

  function clickQueueSibling(direction) {
    const selected = queryDeep("ytmusic-player-queue-item[selected]");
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
    else if (typeof playTarget.click === "function") playTarget.click();
    return true;
  }

  function triggerPlayPause(mode = "toggle") {
    unlockAudioContext();
    window.__dmusicHasPlayedOnce = true;
    const v = findActiveVideo();
    const player = findMoviePlayer();
    const isCurrentlyPlaying = isAudioActivelyPlaying();

    let wantPause = isCurrentlyPlaying;
    if (mode === "pause") wantPause = true;
    else if (mode === "play") wantPause = false;

    if (wantPause === !isCurrentlyPlaying) return;

    setLockedPausedState(wantPause);

    if (wantPause) {
      if (player && typeof player.pauseVideo === "function") {
        player.pauseVideo();
      }
      if (v) {
        try {
          origPause.call(v);
        } catch (_) {}
      }
    } else {
      if (player && typeof player.playVideo === "function") {
        player.playVideo();
      }
      if (v) {
        origPlay.call(v).catch(() => {
          clickSingleYtmButton("#play-pause-button");
        });
      }
    }
  }

  function triggerPrev() {
    unlockAudioContext();
    window.__dmusicHasPlayedOnce = true;
    setLockedPausedState(false);
    const beforeSig = getCurrentTrackSig();
    const curTime = getPlaybackTime();

    clickSingleYtmButton(".previous-button, #previous-button");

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
        const player = findMoviePlayer();
        if (player && typeof player.previousVideo === "function") {
          player.previousVideo();
        }
      }, 160);
    }, 180);
  }

  function triggerNext() {
    unlockAudioContext();
    window.__dmusicHasPlayedOnce = true;
    setLockedPausedState(false);
    const beforeSig = getCurrentTrackSig();

    clickSingleYtmButton(".next-button, #next-button");

    setTimeout(() => {
      if (getCurrentTrackSig() !== beforeSig) return;
      sendYtmShortcut("N", "KeyN");

      setTimeout(() => {
        if (getCurrentTrackSig() !== beforeSig) return;
        if (clickQueueSibling(1)) return;
        const player = findMoviePlayer();
        if (player && typeof player.nextVideo === "function") {
          player.nextVideo();
        }
      }, 160);
    }, 180);
  }

  window.__dmusicMediaAction = function (cmd) {
    if (cmd === "prev") triggerPrev();
    else if (cmd === "next") triggerNext();
    else if (cmd === "pause") triggerPlayPause("pause");
    else if (cmd === "play") triggerPlayPause("play");
    else if (cmd === "toggle") triggerPlayPause("toggle");
  };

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
    svg.style.cssText = `width:${size}px;height:${size}px;fill:currentColor;display:block;pointer-events:none;flex-shrink:0;`;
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

  function isValidArtworkUrl(url) {
    if (!url || typeof url !== "string") return false;
    const trimmed = url.trim();
    if (!trimmed || trimmed.startsWith("data:image/gif")) return false;
    if (trimmed === "https://music.youtube.com/" || trimmed === "https://music.youtube.com") {
      return false;
    }
    return /^https?:\/\/.+(\.(jpg|jpeg|png|webp|avif)(\?.*)?$|googleusercontent\.com|ytimg\.com|ggpht\.com)|^data:image\//i.test(
      trimmed
    );
  }

  function queryFirstByPriority(selectors) {
    for (const sel of selectors) {
      const found = queryDeep(sel);
      if (found && found.textContent && found.textContent.trim()) {
        return found;
      }
    }
    return null;
  }

  function getNowPlaying() {
    const meta = navigator.mediaSession && navigator.mediaSession.metadata;
    const player = findMoviePlayer();
    const vd = player && typeof player.getVideoData === "function" ? player.getVideoData() : null;
    const videoId = vd && vd.video_id ? vd.video_id : "";

    const titleEl = queryFirstByPriority([
      "ytmusic-player-bar .song-title",
      "ytmusic-player-bar .content-info-wrapper .title",
      "ytmusic-player-bar .title",
      "ytmusic-player-page[player-page-open] .song-title"
    ]);
    const artistEl = queryFirstByPriority([
      "ytmusic-player-bar .byline",
      "ytmusic-player-bar .content-info-wrapper .byline",
      "ytmusic-player-page[player-page-open] .subtitle yt-formatted-string"
    ]);

    const domTitle = titleEl ? titleEl.textContent.trim() : "";
    const metaTitle = meta && meta.title ? meta.title.trim() : "";
    const vdTitle = vd && vd.title ? vd.title.trim() : "";
    const title = domTitle || metaTitle || vdTitle || "D-Music";

    const rawDomArtist = artistEl ? artistEl.textContent.split("•")[0].trim() : "";
    const rawMetaArtist = meta && meta.artist ? meta.artist.trim() : "";
    const rawVdArtist = vd && vd.author ? vd.author.replace(/\s*-\s*Topic$/i, "").trim() : "";
    const invalidNames = ["youtube music", "unknown artist", ""];

    let artist = "";
    if (!invalidNames.includes(rawDomArtist.toLowerCase())) {
      artist = rawDomArtist;
    } else if (!invalidNames.includes(rawMetaArtist.toLowerCase())) {
      artist = rawMetaArtist;
    } else if (!invalidNames.includes(rawVdArtist.toLowerCase())) {
      artist = rawVdArtist;
    }

    let artwork = "";
    if (meta && meta.artwork && meta.artwork.length) {
      for (let i = meta.artwork.length - 1; i >= 0; i--) {
        if (isValidArtworkUrl(meta.artwork[i].src)) {
          artwork = meta.artwork[i].src;
          break;
        }
      }
    }

    if (!artwork) {
      const activeCard = queryDeep(
        "ytmusic-two-row-item-renderer[play-button-state='playing'] img, ytmusic-responsive-list-item-renderer[play-button-state='playing'] img"
      );
      const imgList = [
        ...(activeCard ? [activeCard] : []),
        ...queryAllDeep("ytmusic-player-page #song-image img, #song-image img")
      ];
      for (const img of imgList) {
        const candidates = [img.currentSrc, img.src, img.getAttribute("src") || ""];
        for (const c of candidates) {
          if (isValidArtworkUrl(c)) {
            artwork = c;
            break;
          }
        }
        if (artwork) break;
      }
    }

    if (!artwork && videoId) {
      artwork = `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
    }

    return { title, artist, artwork, videoId };
  }

  function hasActiveTrack() {
    const playerBar = document.querySelector("ytmusic-player-bar");
    if (!playerBar || playerBar.hasAttribute("hidden")) return false;

    const info = getNowPlaying();
    if (info.videoId) return true;
    if (info.title && info.title !== "D-Music") return true;

    const barText = (playerBar.textContent || "").trim();
    if (barText.length > 0) return true;

    const v = findActiveVideo();
    if (v && (v.currentSrc || (isFinite(v.duration) && v.duration > 0))) return true;
    return false;
  }

  function scrapeNativeYtmLyrics() {
    const desc = queryDeep(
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

  function attachVideoBackgroundGuard(v) {
    if (!v || v.__dmusicGuardAttached) return;
    v.__dmusicGuardAttached = true;

    v.addEventListener("play", () => {
      if (window.__dmusicLockedPaused) {
        v.muted = true;
        v.__dmusicMutedByGuard = true;
        try {
          origPause.call(v);
        } catch (_) {}
      } else {
        ensureWebAudioAnalyser(v);
      }
    });

    v.addEventListener("pause", () => {
      if (!window.__dmusicLockedPaused && window.__dmusicInBackground && !v.ended && v.currentTime > 0) {
        setTimeout(() => {
          if (!window.__dmusicLockedPaused && window.__dmusicInBackground && v.paused && !v.ended) {
            const player = findMoviePlayer();
            if (player && typeof player.playVideo === "function") player.playVideo();
            origPlay.call(v).catch(() => {});
          }
        }, 40);
      }
    });

    if (navigator.mediaSession && navigator.mediaSession.setActionHandler) {
      try {
        navigator.mediaSession.setActionHandler("play", () => triggerPlayPause("play"));
        navigator.mediaSession.setActionHandler("pause", () => triggerPlayPause("pause"));
        navigator.mediaSession.setActionHandler("previoustrack", triggerPrev);
        navigator.mediaSession.setActionHandler("nexttrack", triggerNext);
      } catch (_) {}
    }
  }

  function patchPlayerBarShadowDOM() {
    const playerBar = document.querySelector("ytmusic-player-bar");
    if (!playerBar || !playerBar.shadowRoot) return;
    if (playerBar.shadowRoot.getElementById("dmusic-playerbar-shadow-style")) return;

    const s = document.createElement("style");
    s.id = "dmusic-playerbar-shadow-style";
    s.textContent = `
      .left-controls,
      .middle-controls,
      .right-controls,
      #progress-bar {
        opacity: 0 !important;
      }
      .left-controls,
      .right-controls,
      #play-pause-button,
      .play-pause-button,
      .next-button,
      #next-button,
      .previous-button,
      #previous-button {
        pointer-events: none !important;
      }
    `;
    playerBar.shadowRoot.appendChild(s);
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
      :root {
        --dm-bg: #08080C;
        --dm-surface: #121118;
        --dm-surface-elevated: #1B1824;
        --dm-crimson: #F43F5E;
        --dm-magenta: #EC4899;
        --dm-grad: linear-gradient(135deg, #F43F5E 0%, #EC4899 100%);
        --dm-border: rgba(244, 63, 94, 0.34);
        --dm-safe-top: max(env(safe-area-inset-top, 0px), 34px);
        --dm-safe-bottom: max(env(safe-area-inset-bottom, 0px), 12px);
      }

      html, body, ytmusic-app, ytmusic-browse-response {
        background-color: var(--dm-bg) !important;
        color-scheme: dark !important;
      }

      /* Sembunyikan promo, banner Upgrade, dan tombol Buka Aplikasi di Top Bar & Sidebar */
      ytmusic-mealbar-promo-renderer,
      ytmusic-statement-banner-renderer,
      ytmusic-open-app-button,
      .open-app-button,
      ytmusic-nav-bar .right-content ytmusic-button-renderer,
      ytmusic-nav-bar .right-content yt-button-shape,
      ytmusic-nav-bar a[href*="get_app"],
      ytmusic-guide-entry-renderer:has(a[href*="get_app"]),
      ytmusic-guide-entry-renderer:has(a[href*="music_premium"]),
      ytmusic-guide-entry-renderer:has(a[href*="upgrade"]) {
        display: none !important;
      }

      tp-yt-iron-overlay-backdrop:not([opened]) {
        pointer-events: none !important;
        display: none !important;
      }

      /* Fix Safe-Area Top & Layout Header Beranda */
      ytmusic-nav-bar {
        padding-top: var(--dm-safe-top) !important;
        height: calc(56px + var(--dm-safe-top)) !important;
        min-height: calc(56px + var(--dm-safe-top)) !important;
        box-sizing: border-box !important;
        background: rgba(8, 8, 12, 0.88) !important;
        backdrop-filter: blur(20px) !important;
        border-bottom: 1px solid rgba(255, 255, 255, 0.05) !important;
      }

      ytmusic-nav-bar .center-content,
      ytmusic-nav-bar .left-content,
      ytmusic-nav-bar .right-content {
        height: 56px !important;
        display: flex !important;
        align-items: center !important;
      }

      #browse-page,
      ytmusic-browse-response {
        padding-top: 10px !important;
        padding-bottom: 120px !important;
      }

      /* Sidebar Drawer di atas mini-player */
      tp-yt-app-drawer {
        z-index: 250 !important;
      }

      tp-yt-app-drawer,
      ytmusic-guide-renderer,
      #guide-wrapper {
        background-color: #0B0A10 !important;
      }

      ytmusic-guide-renderer #header,
      ytmusic-guide-renderer .header,
      tp-yt-app-drawer #header,
      tp-yt-app-drawer .header,
      #guide-wrapper #header,
      #guide-wrapper .header {
        padding-top: calc(var(--dm-safe-top) + 6px) !important;
        padding-bottom: 12px !important;
        min-height: 56px !important;
        display: flex !important;
        align-items: center !important;
        border-bottom: 1px solid rgba(255, 255, 255, 0.06) !important;
      }

      /* Chip Filter Bulat dengan Aksen Crimson-Magenta D-Music */
      ytmusic-chip-cloud-chip-renderer a,
      ytmusic-chip-cloud-chip-renderer .gradient-box {
        border-radius: 999px !important;
        background: var(--dm-surface-elevated) !important;
        border: 1px solid rgba(255, 255, 255, 0.08) !important;
      }
      ytmusic-chip-cloud-chip-renderer[selected] a {
        background: var(--dm-grad) !important;
        color: #ffffff !important;
        font-weight: 700 !important;
        border-color: transparent !important;
      }

      /* Kartu konten & thumbnail lebih membulat */
      ytmusic-two-row-item-renderer #img,
      ytmusic-responsive-list-item-renderer #img,
      ytmusic-carousel-shelf-renderer .thumbnail-wrapper {
        border-radius: 14px !important;
        overflow: hidden !important;
      }

      ytmusic-guide-section-renderer #new-playlist-button,
      ytmusic-guide-renderer button {
        border-radius: 999px !important;
      }

      /* Sembunyikan kotak miniplayer bawaan YTM di pojok bawah tanpa mematikan <video> audio */
      ytmusic-app-layout:not([player-page-open]) #player,
      ytmusic-app-layout:not([player-page-open]) ytmusic-player {
        opacity: 0 !important;
        pointer-events: none !important;
        width: 1px !important;
        height: 1px !important;
        min-width: 1px !important;
        min-height: 1px !important;
        max-width: 1px !important;
        max-height: 1px !important;
        overflow: hidden !important;
        bottom: 0 !important;
        left: 0 !important;
      }

      /* Floating Mini-Player Bar sebagai kapsul kaca interaktif */
      ytmusic-player-bar {
        position: fixed !important;
        transform: none !important;
        background: linear-gradient(135deg, rgba(36, 14, 26, 0.68) 0%, rgba(18, 12, 22, 0.62) 100%) !important;
        backdrop-filter: blur(26px) saturate(1.55) !important;
        -webkit-backdrop-filter: blur(26px) saturate(1.55) !important;
        border: 1px solid rgba(244, 63, 94, 0.44) !important;
        border-radius: 20px !important;
        left: 12px !important;
        right: 12px !important;
        bottom: calc(var(--dm-safe-bottom) + 24px) !important;
        margin: 0 !important;
        padding: 0 !important;
        width: calc(100% - 24px) !important;
        height: 64px !important;
        min-height: 64px !important;
        max-height: 64px !important;
        box-sizing: border-box !important;
        box-shadow: 0 14px 34px rgba(0, 0, 0, 0.58), 0 0 24px rgba(236, 72, 153, 0.2) !important;
        overflow: hidden !important;
        z-index: 90 !important;
      }

      ytmusic-player-bar.dmusic-bar-empty {
        display: none !important;
      }

      /* Sembunyikan isi visual bawaan di dalam ytmusic-player-bar agar tidak bertabrakan */
      ytmusic-player-bar .left-controls,
      ytmusic-player-bar .middle-controls,
      ytmusic-player-bar .right-controls,
      ytmusic-player-bar #progress-bar {
        opacity: 0 !important;
      }

      ytmusic-player-bar .left-controls,
      ytmusic-player-bar .right-controls,
      ytmusic-player-bar #play-pause-button,
      ytmusic-player-bar .play-pause-button,
      ytmusic-player-bar .next-button,
      ytmusic-player-bar #next-button,
      ytmusic-player-bar .previous-button,
      ytmusic-player-bar #previous-button {
        pointer-events: none !important;
      }

      /* Custom Unified Flexbox HUD di atas ytmusic-player-bar */
      #dmusic-bar-hud {
        position: fixed !important;
        display: none;
        align-items: center !important;
        gap: 10px !important;
        padding: 0 12px 0 14px !important;
        border-radius: 20px !important;
        box-sizing: border-box !important;
        overflow: hidden !important;
        z-index: 95 !important;
        pointer-events: none !important;
      }

      #dmusic-bar-progress {
        position: absolute !important;
        top: 0 !important;
        left: 14px !important;
        right: 14px !important;
        height: 2px !important;
        border-radius: 999px !important;
        background: rgba(255, 255, 255, 0.08) !important;
        overflow: hidden !important;
        pointer-events: none !important;
      }

      #dmusic-bar-progress-fill {
        width: 0%;
        height: 100%;
        background: var(--dm-grad) !important;
        border-radius: 999px !important;
      }

      /* Mini Audio Visualizer (Item Kiri Flex) */
      #dmusic-mini-viz {
        width: 38px !important;
        height: 38px !important;
        border-radius: 11px !important;
        background: rgba(244, 63, 94, 0.14) !important;
        border: 1px solid rgba(244, 63, 94, 0.36) !important;
        box-shadow: inset 0 0 12px rgba(236, 72, 153, 0.18) !important;
        display: none;
        align-items: center !important;
        justify-content: center !important;
        gap: 2.5px !important;
        padding: 0 5px !important;
        box-sizing: border-box !important;
        flex-shrink: 0 !important;
        pointer-events: none !important;
      }

      .dmusic-viz-bar {
        width: 2.8px !important;
        height: 22px !important;
        border-radius: 999px !important;
        background: linear-gradient(180deg, #FB7185 0%, #F43F5E 50%, #EC4899 100%) !important;
        box-shadow: 0 0 6px rgba(244, 63, 94, 0.55) !important;
        transform-origin: center center !important;
        transform: scaleY(0.15);
        will-change: transform;
      }

      /* Judul & Artis (Item Tengah Flex - Rata Tengah Vertikal) */
      #dmusic-bar-meta {
        flex: 1 1 auto !important;
        min-width: 0 !important;
        display: flex !important;
        flex-direction: column !important;
        justify-content: center !important;
        overflow: hidden !important;
        pointer-events: none !important;
      }

      #dmusic-bar-title {
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
        font-size: 13.5px !important;
        font-weight: 700 !important;
        line-height: 1.25 !important;
        color: #ffffff !important;
        white-space: nowrap !important;
        overflow: hidden !important;
        text-overflow: ellipsis !important;
      }

      #dmusic-bar-artist {
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
        font-size: 11.5px !important;
        font-weight: 400 !important;
        line-height: 1.25 !important;
        color: rgba(255, 255, 255, 0.66) !important;
        margin-top: 2px !important;
        white-space: nowrap !important;
        overflow: hidden !important;
        text-overflow: ellipsis !important;
      }

      /* Custom 3-Button Controls Cluster (Item Kanan Flex) */
      #dmusic-bar-controls {
        display: flex !important;
        align-items: center !important;
        justify-content: flex-end !important;
        gap: 2px !important;
        flex-shrink: 0 !important;
        pointer-events: auto !important;
      }

      .dmusic-bar-btn {
        width: 32px !important;
        height: 32px !important;
        min-width: 32px !important;
        min-height: 32px !important;
        padding: 0 !important;
        margin: 0 !important;
        border: none !important;
        border-radius: 999px !important;
        background: transparent !important;
        color: #ffffff !important;
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        cursor: pointer !important;
        touch-action: manipulation !important;
        transition: transform 0.12s ease, background-color 0.12s ease !important;
      }

      .dmusic-bar-btn:active {
        transform: scale(0.88) !important;
        background: rgba(255, 255, 255, 0.14) !important;
      }

      .dmusic-bar-btn > * {
        pointer-events: none !important;
      }

      #dmusic-bar-play {
        width: 36px !important;
        height: 36px !important;
        min-width: 36px !important;
        min-height: 36px !important;
        margin: 0 2px !important;
        background: rgba(244, 63, 94, 0.24) !important;
        border: 1px solid rgba(244, 63, 94, 0.44) !important;
        color: #FB7185 !important;
      }

      #dmusic-bar-play:active {
        background: rgba(244, 63, 94, 0.4) !important;
      }

      /* Bottom Navigation Bar (jika tampil) */
      ytmusic-pivot-bar-renderer {
        background: rgba(10, 9, 15, 0.94) !important;
        backdrop-filter: blur(18px) !important;
        border-top: 1px solid rgba(255, 255, 255, 0.06) !important;
        padding-bottom: var(--dm-safe-bottom) !important;
      }
      ytmusic-pivot-bar-item-renderer[aria-selected="true"] yt-icon,
      ytmusic-pivot-bar-item-renderer.iron-selected yt-icon {
        background: rgba(244, 63, 94, 0.2) !important;
        color: #F43F5E !important;
        border-radius: 999px !important;
        padding: 4px 16px !important;
      }

      /* Ganti logo YouTube Music di header beranda & sidebar menjadi [Logo D-Music] Music */
      ytmusic-nav-bar .left-content a[href="/"] > :not(.dmusic-brand-wrap),
      ytmusic-guide-renderer #header a > :not(.dmusic-brand-wrap),
      ytmusic-guide-renderer .header a > :not(.dmusic-brand-wrap),
      tp-yt-app-drawer #header a > :not(.dmusic-brand-wrap),
      tp-yt-app-drawer .header a > :not(.dmusic-brand-wrap),
      ytmusic-guide-renderer ytmusic-logo > :not(.dmusic-brand-wrap),
      tp-yt-app-drawer ytmusic-logo > :not(.dmusic-brand-wrap) {
        display: none !important;
      }
      ytmusic-nav-bar .left-content a[href="/"],
      ytmusic-guide-renderer #header a,
      ytmusic-guide-renderer .header a,
      tp-yt-app-drawer #header a,
      tp-yt-app-drawer .header a,
      ytmusic-guide-renderer ytmusic-logo,
      tp-yt-app-drawer ytmusic-logo {
        display: inline-flex !important;
        align-items: center !important;
        text-decoration: none !important;
        flex-shrink: 0 !important;
      }
      .dmusic-brand-wrap {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        user-select: none;
        white-space: nowrap;
      }
      .dmusic-brand-icon {
        width: 25px;
        height: 25px;
        border-radius: 7px;
        object-fit: cover;
        flex-shrink: 0;
        box-shadow: 0 2px 10px rgba(244, 63, 94, 0.35);
      }
      .dmusic-brand-text {
        font-family: "YouTube Sans", "Roboto", -apple-system, BlinkMacSystemFont, sans-serif;
        font-size: 20px;
        font-weight: 700;
        letter-spacing: -0.5px;
        color: #ffffff;
        line-height: 1;
      }

      /* Tombol Lyrics di pojok kanan atas saat layar pemutar penuh dibuka */
      #dmusic-lyrics-trigger {
        position: fixed;
        right: 46px;
        top: calc(var(--dm-safe-top) + 12px);
        z-index: 9999;
        display: none;
        align-items: center;
        gap: 5px;
        height: 30px;
        padding: 0 12px;
        border-radius: 999px;
        background: rgba(24, 13, 21, 0.78);
        border: 1px solid var(--dm-border);
        color: #ffffff;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        font-size: 11.5px;
        font-weight: 600;
        backdrop-filter: blur(12px);
        touch-action: manipulation;
      }
      #dmusic-lyrics-trigger > * {
        pointer-events: none;
      }
      #dmusic-lyrics-trigger:active {
        background: var(--dm-grad);
      }

      /* Full-Screen Lyrics Overlay */
      #dmusic-fs-lyrics {
        position: fixed;
        inset: 0;
        z-index: 2147483647;
        display: none;
        flex-direction: column;
        background: #08080C;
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
        filter: blur(54px) saturate(1.45) brightness(0.3);
        transform: scale(1.15);
        z-index: 0;
        pointer-events: none;
      }
      #dmusic-fs-scrim {
        position: absolute;
        inset: 0;
        background: linear-gradient(180deg, rgba(8,8,12,0.62) 0%, rgba(8,8,12,0.46) 50%, rgba(8,8,12,0.92) 100%);
        z-index: 1;
        pointer-events: none;
      }
      #dmusic-fs-content {
        position: relative;
        z-index: 2;
        display: flex;
        flex-direction: column;
        height: 100%;
        padding: calc(var(--dm-safe-top) + 10px) 22px calc(var(--dm-safe-bottom) + 18px);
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
        border-radius: 12px;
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
        height: 30px;
        padding: 0 11px;
        border-radius: 999px;
        background: rgba(24, 13, 21, 0.85);
        border: 1px solid var(--dm-border);
        color: rgba(255, 255, 255, 0.9);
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
        background: var(--dm-grad);
      }
      #dmusic-fs-close {
        width: 36px;
        height: 36px;
        border-radius: 999px;
        border: 1px solid var(--dm-border);
        background: rgba(24, 13, 21, 0.85);
        color: rgba(255, 255, 255, 0.9);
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
        background: var(--dm-grad);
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
        background: var(--dm-grad);
        color: #ffffff;
        box-shadow: 0 6px 20px rgba(244, 63, 94, 0.42);
      }
    `;
    (document.head || document.documentElement).appendChild(style);

    // Unified Flexbox HUD di atas Floating Mini-Player Bar
    const barProgressFill = el("div", { id: "dmusic-bar-progress-fill" });
    const barProgress = el("div", { id: "dmusic-bar-progress" }, [barProgressFill]);

    const vizBars = [0, 1, 2, 3, 4].map(() => el("span", { class: "dmusic-viz-bar" }));
    const miniVizBox = el("div", { id: "dmusic-mini-viz" }, vizBars);

    const barTitleEl = el("div", { id: "dmusic-bar-title", text: "D-Music" });
    const barArtistEl = el("div", { id: "dmusic-bar-artist", text: "" });
    const barMetaBox = el("div", { id: "dmusic-bar-meta" }, [barTitleEl, barArtistEl]);

    const barPrevBtn = el(
      "button",
      {
        id: "dmusic-bar-prev",
        class: "dmusic-bar-btn",
        type: "button",
        "aria-label": "Previous",
        onclick: (e) => {
          e.preventDefault();
          e.stopPropagation();
          triggerPrev();
        }
      },
      [svgIcon("M6 6h2v12H6zm3.5 6l8.5 6V6z", 19)]
    );

    const barPlayIcon = svgIcon("M8 5v14l11-7z", 19);
    const barPauseIcon = svgIcon("M6 19h4V5H6v14zm8-14v14h4V5h-4z", 19);
    const barPlayBtn = el(
      "button",
      {
        id: "dmusic-bar-play",
        class: "dmusic-bar-btn",
        type: "button",
        "aria-label": "Play or Pause",
        onclick: (e) => {
          e.preventDefault();
          e.stopPropagation();
          triggerPlayPause("toggle");
        }
      },
      [barPlayIcon]
    );

    const barNextBtn = el(
      "button",
      {
        id: "dmusic-bar-next",
        class: "dmusic-bar-btn",
        type: "button",
        "aria-label": "Next",
        onclick: (e) => {
          e.preventDefault();
          e.stopPropagation();
          triggerNext();
        }
      },
      [svgIcon("M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z", 19)]
    );

    const barControlsBox = el("div", { id: "dmusic-bar-controls" }, [
      barPrevBtn,
      barPlayBtn,
      barNextBtn
    ]);

    const barHud = el("div", { id: "dmusic-bar-hud" }, [
      barProgress,
      miniVizBox,
      barMetaBox,
      barControlsBox
    ]);
    document.body.appendChild(barHud);

    const fsBg = el("div", { id: "dmusic-fs-bg" });
    const fsScrim = el("div", { id: "dmusic-fs-scrim" });
    const fsCover = el("img", { id: "dmusic-fs-cover", referrerpolicy: "no-referrer" });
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

    function openLyricsOverlay() {
      syncHeaderMeta();
      const wasOpen = overlay.classList.contains("open");
      overlay.classList.add("open");
      lastActiveIdx = -1;
      if (!wasOpen) {
        try {
          window.history.pushState({ dmusicLyrics: true }, "");
        } catch (_) {}
      }
      if (window.DMusicAndroid && window.DMusicAndroid.setLyricsOverlayOpen) {
        window.DMusicAndroid.setLyricsOverlayOpen(true);
      }
      requestLyricsIfNeeded();
    }

    function closeLyricsOverlay(fromPopState = false) {
      if (!overlay.classList.contains("open")) return;
      overlay.classList.remove("open");
      if (window.DMusicAndroid && window.DMusicAndroid.setLyricsOverlayOpen) {
        window.DMusicAndroid.setLyricsOverlayOpen(false);
      }
      if (!fromPopState && window.history.state && window.history.state.dmusicLyrics) {
        try {
          window.history.back();
        } catch (_) {}
      }
    }

    window.__dmusicCloseLyrics = () => closeLyricsOverlay(false);
    window.addEventListener("popstate", () => {
      if (overlay.classList.contains("open")) {
        closeLyricsOverlay(true);
      }
    });

    const closeBtn = el(
      "button",
      {
        id: "dmusic-fs-close",
        type: "button",
        onclick: () => closeLyricsOverlay(false)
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
        onclick: () => triggerPlayPause("toggle")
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
        onclick: openLyricsOverlay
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

    function createBrandWrap() {
      const iconNode = window.__DMUSIC_ICON_DATA__
        ? el("img", {
            class: "dmusic-brand-icon",
            src: window.__DMUSIC_ICON_DATA__,
            alt: "D-Music"
          })
        : el("span", {
            class: "dmusic-brand-icon",
            style:
              "display:inline-flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#F43F5E,#EC4899);color:#fff;font-weight:800;font-size:14px;",
            text: "D"
          });

      return el("span", { class: "dmusic-brand-wrap" }, [
        iconNode,
        el("span", { class: "dmusic-brand-text", text: "Music" })
      ]);
    }

    function cleanTopBarAndBrand() {
      const logoNodes = document.querySelectorAll(
        'ytmusic-nav-bar .left-content a[href="/"], ytmusic-nav-bar ytmusic-logo, ytmusic-guide-renderer ytmusic-logo, tp-yt-app-drawer ytmusic-logo, ytmusic-guide-renderer #header a, ytmusic-guide-renderer .header a, tp-yt-app-drawer #header a, tp-yt-app-drawer .header a'
      );

      logoNodes.forEach((node) => {
        if (node.id === "guide-button" || node.closest("#guide-button")) return;
        const container = node.closest("a") || node;
        if (container.querySelector(".dmusic-brand-wrap") || container.closest(".dmusic-brand-wrap")) {
          return;
        }

        Array.from(container.children).forEach((child) => {
          child.style.setProperty("display", "none", "important");
        });
        if (node.shadowRoot && !node.shadowRoot.querySelector("#dmusic-shadow-hide")) {
          const s = document.createElement("style");
          s.id = "dmusic-shadow-hide";
          s.textContent = "svg, picture, img, yt-icon { display: none !important; }";
          node.shadowRoot.appendChild(s);
        }

        container.appendChild(createBrandWrap());
      });

      document
        .querySelectorAll(
          "ytmusic-nav-bar ytmusic-button-renderer, ytmusic-nav-bar button, ytmusic-nav-bar a, ytmusic-guide-entry-renderer"
        )
        .forEach((node) => {
          const txt = (node.innerText || node.textContent || node.getAttribute("aria-label") || "")
            .trim()
            .toLowerCase();
          if (
            txt === "buka aplikasi" ||
            txt.includes("buka aplikasi") ||
            txt === "open app" ||
            txt.includes("open app") ||
            txt.includes("get app") ||
            txt === "upgrade" ||
            txt.startsWith("upgrade\n")
          ) {
            const target = node.closest("ytmusic-button-renderer, ytmusic-guide-entry-renderer") || node;
            target.style.setProperty("display", "none", "important");
          }
        });
    }
    cleanTopBarAndBrand();
    patchPlayerBarShadowDOM();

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

    const smoothLevels = [0.15, 0.15, 0.15, 0.15, 0.15];
    const webAudioBinGroups = [
      [1],
      [2],
      [3, 4, 5],
      [6, 7, 8, 9, 10],
      [11, 13, 15, 18, 21]
    ];

    function sampleWebAudioBand(idx) {
      if (!freqData) return 0;
      const bins = webAudioBinGroups[idx];
      let sum = 0;
      for (let i = 0; i < bins.length; i++) {
        sum += freqData[bins[i]] || 0;
      }
      const avg = sum / bins.length / 255;
      // Kurva kontras tinggi agar bagian hening turun ke 0.15 dan ketukan bass/vokal naik tajam
      const boosted = Math.max(0, (avg - 0.14) * 1.45);
      return Math.max(0.15, Math.min(1.0, Math.pow(boosted, 1.15)));
    }

    function syncVisualizerAndBarFrame() {
      const playerBar = document.querySelector("ytmusic-player-bar");
      patchPlayerBarShadowDOM();

      const isPlaying = isAudioActivelyPlaying();
      if (isPlaying) {
        window.__dmusicHasPlayedOnce = true;
      }

      const active = hasActiveTrack() && (window.__dmusicHasPlayedOnce || isPlaying);
      if (playerBar) {
        playerBar.classList.toggle("dmusic-bar-empty", !active);
      }

      const barRect = playerBar ? playerBar.getBoundingClientRect() : null;
      const barVisible =
        playerBar &&
        barRect &&
        active &&
        !isPlayerPageOpen() &&
        !overlay.classList.contains("open") &&
        window.getComputedStyle(playerBar).display !== "none" &&
        barRect.height > 20;

      if (!barVisible) {
        barHud.style.setProperty("display", "none", "important");
        miniVizBox.style.setProperty("display", "none", "important");
        for (let i = 0; i < 5; i++) {
          smoothLevels[i] = 0.15;
          vizBars[i].style.transform = "scaleY(0.15)";
        }
        return;
      }

      // Sinkronkan posisi & ukuran HUD persis di atas kapsul ytmusic-player-bar
      barHud.style.setProperty("display", "flex", "important");
      barHud.style.setProperty("top", `${barRect.top}px`, "important");
      barHud.style.setProperty("left", `${barRect.left}px`, "important");
      barHud.style.setProperty("width", `${barRect.width}px`, "important");
      barHud.style.setProperty("height", `${barRect.height}px`, "important");

      // Sinkronkan judul, artis, dan progress bar di HUD
      const info = getNowPlaying();
      if (barTitleEl.textContent !== info.title) {
        barTitleEl.textContent = info.title;
      }
      if (info.artist) {
        barArtistEl.style.display = "block";
        if (barArtistEl.textContent !== info.artist) {
          barArtistEl.textContent = info.artist;
        }
      } else {
        barArtistEl.style.display = "none";
      }

      const cur = getPlaybackTime();
      const dur = getPlaybackDuration();
      if (dur > 0) {
        barProgressFill.style.width = `${Math.min(100, (cur / dur) * 100)}%`;
      } else {
        barProgressFill.style.width = "0%";
      }

      // Sinkronkan ikon Play/Pause di klaster kanan
      const desiredBarIcon = isPlaying ? barPauseIcon : barPlayIcon;
      if (barPlayBtn.firstChild !== desiredBarIcon) {
        while (barPlayBtn.firstChild) barPlayBtn.removeChild(barPlayBtn.firstChild);
        barPlayBtn.appendChild(desiredBarIcon);
      }

      // Visualizer HANYA tampil saat musik benar-benar aktif diputar
      if (!isPlaying) {
        miniVizBox.style.setProperty("display", "none", "important");
        for (let i = 0; i < 5; i++) {
          smoothLevels[i] = 0.15;
          vizBars[i].style.transform = "scaleY(0.15)";
        }
        return;
      }

      miniVizBox.style.setProperty("display", "flex", "important");
      const v = findActiveVideo();
      if (v) ensureWebAudioAnalyser(v);

      let hasWebAudioData = false;
      if (audioAnalyser && freqData) {
        audioAnalyser.getByteFrequencyData(freqData);
        let sum = 0;
        for (let i = 1; i < 24; i++) sum += freqData[i];
        if (sum > 10) {
          analyserHasSignal = true;
          hasWebAudioData = true;
        }
      }

      const hasFreshNativeFft =
        !hasWebAudioData &&
        nativeSpectrumHasSignal &&
        performance.now() - lastNativeSpectrumAt < 450;

      const t = (v && v.currentTime) || performance.now() / 1000;
      const isBuffering = v && v.readyState < 3;

      for (let i = 0; i < 5; i++) {
        let target = 0.15;
        if (isBuffering) {
          target = 0.15;
        } else if (hasWebAudioData || analyserHasSignal) {
          target = sampleWebAudioBand(i);
        } else if (hasFreshNativeFft) {
          target = nativeSpectrumBands[i];
        } else {
          const sub = Math.sin(t * 1.7 + i * 0.9) * Math.sin(t * 3.9 + i * 1.7);
          const vocal = Math.max(0, Math.sin(t * 5.4 + i * 2.1) * Math.cos(t * 2.3 - i));
          const dynamicEnv = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 0.85));
          target = Math.max(
            0.15,
            Math.min(0.95, 0.18 + (Math.abs(sub) * 0.38 + vocal * 0.48) * dynamicEnv)
          );
        }

        // Fast attack saat beat naik, smooth decay saat turun
        const rate = target > smoothLevels[i] ? 0.62 : 0.28;
        smoothLevels[i] += (target - smoothLevels[i]) * rate;
        vizBars[i].style.transform = `scaleY(${smoothLevels[i].toFixed(3)})`;
      }
    }

    function syncLyricsFrame() {
      syncVisualizerAndBarFrame();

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
      cleanTopBarAndBrand();
      patchPlayerBarShadowDOM();
      updateLyricsTriggerVisibility();
      requestLyricsIfNeeded();
      const v = findActiveVideo();
      const info = getNowPlaying();

      if (v) {
        attachVideoBackgroundGuard(v);
        if (window.__dmusicLockedPaused && !v.paused) {
          v.muted = true;
          v.__dmusicMutedByGuard = true;
          try {
            origPause.call(v);
          } catch (_) {}
        }

        const playing = isAudioActivelyPlaying();
        const stateSig = `${info.title}|${info.artist}|${playing}|${info.artwork}`;
        if (stateSig !== lastNotifState && window.DMusicAndroid) {
          lastNotifState = stateSig;
          if (window.DMusicAndroid.updatePlaybackWithArt) {
            window.DMusicAndroid.updatePlaybackWithArt(
              info.title,
              info.artist,
              playing,
              info.artwork
            );
          } else if (window.DMusicAndroid.updatePlayback) {
            window.DMusicAndroid.updatePlayback(info.title, info.artist, playing);
          }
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
      }
    }, 300);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initMobileUI);
  } else {
    initMobileUI();
  }
})();