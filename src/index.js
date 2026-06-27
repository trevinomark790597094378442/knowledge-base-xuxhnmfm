const { Navigation } = require('./navigation');
const { Search } = require('./search');
const { Changelog } = require('./changelog');
const { Article } = require('./article');
const { Category } = require('./category');

class KnowledgeBase {
  constructor(options = {}) {
    this.name = options.name || 'Knowledge Base';
    this.articles = [];
    this.categories = [];
    this.navigation = new Navigation();
    this.search = new Search();
    this.changelog = new Changelog();
  }

  addArticle(articleData) {
    const article = new Article(articleData);
    this.articles.push(article);
    this.search.index(article);
    this.changelog.record('article_added', { articleId: article.id, title: article.title });
    if (article.category) {
      this.addToCategory(article.category, article);
    }
    return article;
  }

  removeArticle(articleId) {
    const index = this.articles.findIndex(a => a.id === articleId);
    if (index === -1) {
      throw new Error(`Article not found: ${articleId}`);
    }
    const article = this.articles[index];
    this.articles.splice(index, 1);
    this.search.remove(articleId);
    this.changelog.record('article_removed', { articleId, title: article.title });
    return article;
  }

  getArticle(articleId) {
    return this.articles.find(a => a.id === articleId) || null;
  }

  updateArticle(articleId, updates) {
    const article = this.getArticle(articleId);
    if (!article) {
      throw new Error(`Article not found: ${articleId}`);
    }
    const oldTitle = article.title;
    article.update(updates);
    this.search.reindex(article);
    this.changelog.record('article_updated', {
      articleId,
      oldTitle,
      newTitle: article.title,
      fields: Object.keys(updates),
    });
    return article;
  }

  addCategory(categoryData) {
    const category = new Category(categoryData);
    this.categories.push(category);
    this.navigation.addNode({ id: category.id, label: category.name, type: 'category' });
    return category;
  }

  addToCategory(categoryName, article) {
    let category = this.categories.find(c => c.name === categoryName);
    if (!category) {
      category = this.addCategory({ name: categoryName });
    }
    category.addArticle(article);
  }

  searchArticles(query, options = {}) {
    return this.search.query(query, options);
  }

  getNavigation() {
    return this.navigation.getTree();
  }

  getChangelog(options = {}) {
    return this.changelog.getEntries(options);
  }

  getStats() {
    return {
      totalArticles: this.articles.length,
      totalCategories: this.categories.length,
      totalChangelogEntries: this.changelog.getEntries().length,
    };
  }
}

module.exports = { KnowledgeBase };
