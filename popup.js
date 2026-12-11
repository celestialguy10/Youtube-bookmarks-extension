document.addEventListener("DOMContentLoaded", async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const cleanTitle = tab.title
    .replace(/^\(\d+\)\s*/, "") // removes unread notification count like "(2) "
    .replace(" - YouTube", "");
  const urlString = tab?.url || "No URL found";
  const videoId = new URL(urlString).searchParams.get("v");
  document.getElementById("url-display").textContent = cleanTitle;

  const data = await chrome.storage.local.get(videoId);
  const bookmarks = data[videoId];
  console.log(bookmarks);
  bookmarks.forEach((bm) => {
    const timeElement = document.createElement("li");
    const formattedTime = `${Math.floor(bm.time / 60)}:${Math.round(bm.time % 60)}`;
    timeElement.textContent = formattedTime;
    timeElement.addEventListener("click", () => jumpToTime(bm.time));
    document.getElementById("time-display").appendChild(timeElement);
  });
});

async function jumpToTime(seconds) {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) return;

  const response = await chrome.tabs.sendMessage(tab.id, {
    type: "SEEK_TO",
    time: seconds,
  });

  console.log("Reply from content.js:", response);
}
