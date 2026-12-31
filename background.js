chrome.action.onClicked.addListener(async (tab) => {
  if (!tab.id) return;

  try {
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["dist/script.js"],
    });

    await chrome.runtime.onMessage.addListener((message) => {
      if (message.type === "OPEN_PREVIEW") {
        console.log("Epubber: OPEN_PREVIEW message received.");
        chrome.tabs.create({ url: chrome.runtime.getURL("preview.html") });
      }
    });
  } catch (err) {
    console.error("Epubber: Failed to extract page content:", err);
  }
});
