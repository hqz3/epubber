const { Readability } = require("@mozilla/readability");

// Get the current webpage's URL
const pageUrl = window.location.href;

const documentClone = document.cloneNode(true);
const article = new Readability(documentClone).parse();
if (article) {
  // Create an object containing the article's metadata and content
  const articleObj = {
    title: article.title,
    byline: article.byline,
    siteName: article.siteName,
    content: article.content,
    url: pageUrl,
  };

  (async () => {
    try {
      await saveArticleToStorage(articleObj);
      chrome.runtime.sendMessage({ type: "OPEN_PREVIEW" });
    } catch (error) {
      console.error("Epubber: Failed to save article to local storage.", error);
    }
  })();
} else {
  console.warn("Epubber: Could not parse article content from this page.");
}

async function saveArticleToStorage(articleObj) {
  return new Promise((resolve, reject) => {
    chrome.storage.local.get({ articles: [] }, (result) => {
      const articles = result.articles;

      if (articles.some((a) => a.url === articleObj.url)) {
        reject(new Error("Article already exists in storage."));
        return;
      }

      articles.push(articleObj);
      chrome.storage.local.set({ articles }, () => {
        if (chrome.runtime.lastError) {
          reject(chrome.runtime.lastError);
        } else {
          resolve();
        }
      });
    });
  });
}
