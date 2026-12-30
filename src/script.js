const { Readability } = require("@mozilla/readability");

const documentClone = document.cloneNode(true);
const article = new Readability(documentClone).parse();
if (article) {
  console.log(article);
} else {
  console.warn("Epubber: Could not parse article content from this page.");
}
