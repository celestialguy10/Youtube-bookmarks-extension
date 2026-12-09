(() => {
  let currentVideoId = null;

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === "SEEK_TO") {
      const video = document.querySelector("video");
      if (video) {
        video.currentTime = message.time;
        sendResponse({ ok: true });
      } else {
        sendResponse({ ok: false, error: "No video found" });
      }
    }
  });

  function getVideoId() {
    if (window.location.pathname !== "/watch") return null;
    return new URLSearchParams(window.location.search).get("v");
  }

  function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  }

  async function getBookmarks(videoId) {
    const data = await chrome.storage.local.get(videoId);
    return data[videoId] || [];
  }

  async function saveBookmark(videoId, bookmark) {
    const bookmarks = await getBookmarks(videoId);
    bookmarks.push(bookmark);
    bookmarks.sort((a, b) => a.time - b.time);
    await chrome.storage.local.set({ [videoId]: bookmarks });
    renderMarkers(videoId);
  }

  async function renderMarkers(videoId) {
    const progressBar = document.querySelector(".ytp-progress-bar");
    const video = document.querySelector("video");
    if (!progressBar || !video || !video.duration) return;

    // Clear old markers before re-rendering
    document.querySelectorAll(".yt-bm-marker").forEach((el) => el.remove());

    const bookmarks = await getBookmarks(videoId);
    bookmarks.forEach((bm) => {
      const percent = (bm.time / video.duration) * 100;
      const marker = document.createElement("div");
      marker.className = "yt-bm-marker";
      marker.style.left = `${percent}%`;
      marker.title = `${formatTime(bm.time)} — ${bm.note || "Bookmark"}`;

      marker.addEventListener("click", (e) => {
        e.stopPropagation();
        video.currentTime = bm.time;
      });

      progressBar.appendChild(marker);
    });
  }

  function injectBookmarkButton() {
    if (document.getElementById("yt-bm-btn")) return;

    const controls = document.querySelector(".ytp-right-controls-left");
    if (!controls) return;

    const btn = document.createElement("button");
    btn.id = "yt-bm-btn";
    btn.className = "yt-bm-button ytp-button no-before";
    btn.title = "Save timestamp bookmark";
    btn.innerHTML = "★B";

    btn.addEventListener("click", async () => {
      const video = document.querySelector("video");
      const videoId = getVideoId();
      if (!video || !videoId) return;

      const currentTime = video.currentTime;
      // const note = prompt(`Add a note for ${formatTime(currentTime)}:`, "");
      // if (note === null) return;

      await saveBookmark(videoId, {
        id: `bm_${Date.now()}`,
        time: currentTime,
        // note: note.trim(),
      });
    });

    controls.prepend(btn);
  }

  function initForCurrentVideo() {
    const videoId = getVideoId();
    if (!videoId) return;

    currentVideoId = videoId;
    injectBookmarkButton();

    const video = document.querySelector("video");
    if (video) {
      if (video.readyState >= 1) {
        renderMarkers(videoId);
      } else {
        video.addEventListener("loadedmetadata", () => renderMarkers(videoId), {
          once: true,
        });
      }
    }
  }

  // Handle YouTube SPA navigation and initial load
  window.addEventListener("yt-navigate-finish", initForCurrentVideo);
  initForCurrentVideo();
})();
