const { generateId } = require('./utils');

class Category {
  constructor(data = {}) {
    this.id = data.id || generateId();
    this.name = data.name || 'Uncategorized';
    this.description = data.description || '';
    this.articles = [];
    this.subcategories = [];
    this.parentId = data.parentId || null;
    this.metadata = data.metadata || {};
    this.createdAt = data.createdAt || new Date();
    this.order = data.order || 0;
  }

  addArticle(article) {
    if (!this.articles.find(a => a.id === article.id)) {
      this.articles.push(article);
    }
    return this;
  }

  removeArticle(articleId) {
    this.articles = this.articles.filter(a => a.id !== articleId);
    return this;
  }

  hasArticle(articleId) {
    return this.articles.some(a => a.id === articleId);
  }

  addSubcategory(category) {
    if (!this.subcategories.find(c => c.id === category.id)) {
      category.parentId = this.id;
      this.subcategories.push(category);
    }
    return this;
  }

  removeSubcategory(categoryId) {
    this.subcategories = this.subcategories.filter(c => c.id !== categoryId);
    return this;
  }

  getArticleCount(includeSubcategories = false) {
    let count = this.articles.length;
    if (includeSubcategories) {
      for (const sub of this.subcategories) {
        count += sub.getArticleCount(true);
      }
    }
    return count;
  }

  findArticle(predicate) {
    return this.articles.find(predicate) || null;
  }

  getArticlesByTag(tag) {
    return this.articles.filter(a => a.tags && a.tags.includes(tag));
  }

  sortArticles(compareFn) {
    this.articles.sort(compareFn);
    return this;
  }

  toJSON() {
    return {
      id: this.id,
      name: this.name,
      description: this.description,
      articleCount: this.articles.length,
      subcategories: this.subcategories.map(s => s.toJSON()),
      parentId: this.parentId,
      metadata: this.metadata,
      createdAt: this.createdAt,
      order: this.order,
    };
  }
}

module.exports = { Category };
