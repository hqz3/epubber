export async function saveArticleToStorage(articleObj) {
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
