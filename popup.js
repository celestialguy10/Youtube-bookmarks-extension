document.addEventListener("DOMContentLoaded", async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const urlString = tab?.url || "No URL found";
  const videoId = new URL(urlString).searchParams.get("v");
  document.getElementById("url-display").textContent = videoId;

  const data = await chrome.storage.local.get(videoId);
  const bookmarks = data[videoId];
  console.log(bookmarks);
  bookmarks.forEach((bm) => {
    const timeElement = document.createElement("li");
    const formattedTime = `${Math.floor(bm.time / 60)}:${Math.round(bm.time % 60)}`;
    timeElement.textContent = formattedTime;
    document.getElementById("time-display").appendChild(timeElement);
  });
});
