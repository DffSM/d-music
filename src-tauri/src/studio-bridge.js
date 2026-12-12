(function () {
  if (typeof window.DMusicAndroid === "undefined") return;

  const applyMobilePatch = () => {
    document.documentElement.classList.add("dmusic-android");
    if (document.getElementById("dmusic-android-style")) return;

    const style = document.createElement("style");
    style.id = "dmusic-android-style";
    style.textContent = `
      #dmusic-titlebar,
      .dmusic-titlebar,
      .window-controls {
        display: none !important;
      }
      ytmusic-nav-bar {
        padding-top: env(safe-area-inset-top, 24px) !important;
      }
    `;
    document.head.appendChild(style);
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", applyMobilePatch);
  } else {
    applyMobilePatch();
  }
})();