const { generateId } = require('./utils');

class Article {
  constructor(data = {}) {
    this.id = data.id || generateId();
    this.title = data.title || 'Untitled';
    this.content = data.content || '';
    this.tags = data.tags || [];
    this.category = data.category || null;
    this.author = data.author || 'anonymous';
    this.createdAt = data.createdAt || new Date();
    this.updatedAt = data.updatedAt || new Date();
    this.metadata = data.metadata || {};
    this.version = 1;
    this.history = [];
  }

  update(updates) {
    this.history.push({
      version: this.version,
      title: this.title,
      content: this.content,
      tags: [...this.tags],
      updatedAt: this.updatedAt,
    });

    if (updates.title !== undefined) this.title = updates.title;
    if (updates.content !== undefined) this.content = updates.content;
    if (updates.tags !== undefined) this.tags = updates.tags;
    if (updates.category !== undefined) this.category = updates.category;
    if (updates.author !== undefined) this.author = updates.author;
    if (updates.metadata !== undefined) {
      this.metadata = { ...this.metadata, ...updates.metadata };
    }

    this.version += 1;
    this.updatedAt = new Date();
    return this;
  }

  getVersion(versionNumber) {
    if (versionNumber === this.version) {
      return this.toJSON();
    }
    const historyEntry = this.history.find(h => h.version === versionNumber);
    return historyEntry || null;
  }

  addTag(tag) {
    if (!this.tags.includes(tag)) {
      this.tags.push(tag);
      this.updatedAt = new Date();
    }
    return this;
  }

  removeTag(tag) {
    const index = this.tags.indexOf(tag);
    if (index > -1) {
      this.tags.splice(index, 1);
      this.updatedAt = new Date();
    }
    return this;
  }

  hasTag(tag) {
    return this.tags.includes(tag);
  }

  getSummary(maxLength = 150) {
    if (this.content.length <= maxLength) {
      return this.content;
    }
    return this.content.substring(0, maxLength).trimEnd() + '...';
  }

  getWordCount() {
    return this.content.split(/\s+/).filter(w => w.length > 0).length;
  }

  getReadingTime(wordsPerMinute = 200) {
    const wordCount = this.getWordCount();
    const minutes = Math.ceil(wordCount / wordsPerMinute);
    return minutes;
  }

  toJSON() {
    return {
      id: this.id,
      title: this.title,
      content: this.content,
      tags: this.tags,
      category: this.category,
      author: this.author,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
      metadata: this.metadata,
      version: this.version,
    };
  }
}

module.exports = { Article };
