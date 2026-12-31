const { Readability } = require("@mozilla/readability");
import { buildEpub } from "./build.js";
import { prepareChapter } from "./prepare.js";
import { saveArticleToStorage } from "./store.js";

// Get the current webpage's URL
const pageUrl = window.location.href;
// Get the website's domain name
const domain = new URL(pageUrl).hostname;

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
      const chapter = await prepareChapter(articleObj, pageUrl);
      const epubBlob = await buildEpub({
        title: article.title || "Untitled",
        author: article.byline || "Unknown",
        chapters: [chapter],
      });

      const url = URL.createObjectURL(epubBlob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${(article.title || "article").replace(/[^a-z0-9-_ ]/gi, "_")}.epub`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Epubber: Failed to save article to local storage.", error);
    }
  })();
} else {
  console.warn("Epubber: Could not parse article content from this page.");
}
