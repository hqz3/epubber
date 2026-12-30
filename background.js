chrome.action.onClicked.addListener(async (tab) => {
  if (!tab.id) return;

  try {
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["dist/script.js"],
    });
  } catch (err) {
    console.error("Epubber: Failed to extract page content:", err);
  }
});
