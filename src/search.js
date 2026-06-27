class Search {
  constructor(options = {}) {
    this.invertedIndex = new Map();
    this.documents = new Map();
    this.options = {
      caseSensitive: options.caseSensitive || false,
      stemming: options.stemming || false,
      stopWords: options.stopWords || ['the', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'been',
        'being', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could', 'should',
        'may', 'might', 'shall', 'can', 'to', 'of', 'in', 'for', 'on', 'with', 'at', 'by',
        'from', 'as', 'into', 'through', 'during', 'before', 'after', 'and', 'but', 'or',
        'nor', 'not', 'so', 'yet', 'both', 'either', 'neither', 'each', 'every', 'all',
        'any', 'few', 'more', 'most', 'other', 'some', 'such', 'no', 'only', 'own', 'same',
        'than', 'too', 'very', 'just', 'because', 'it', 'its', 'this', 'that', 'these', 'those'],
    };
  }

  index(article) {
    this.documents.set(article.id, article);
    const tokens = this._tokenize(article.title + ' ' + article.content);

    for (const token of tokens) {
      if (!this.invertedIndex.has(token)) {
        this.invertedIndex.set(token, new Set());
      }
      this.invertedIndex.get(token).add(article.id);
    }
  }

  remove(articleId) {
    this.documents.delete(articleId);

    for (const [token, docIds] of this.invertedIndex.entries()) {
      docIds.delete(articleId);
      if (docIds.size === 0) {
        this.invertedIndex.delete(token);
      }
    }
  }

  reindex(article) {
    this.remove(article.id);
    this.index(article);
  }

  query(queryString, options = {}) {
    const tokens = this._tokenize(queryString);
    if (tokens.length === 0) {
      return [];
    }

    const scores = new Map();

    for (const token of tokens) {
      const matchingDocs = this.invertedIndex.get(token);
      if (matchingDocs) {
        for (const docId of matchingDocs) {
          scores.set(docId, (scores.get(docId) || 0) + 1);
        }
      }
    }

    let results = Array.from(scores.entries())
      .map(([docId, score]) => {
        const doc = this.documents.get(docId);
        return {
          article: doc,
          score: score / tokens.length,
          id: docId,
        };
      })
      .filter(r => r.article !== undefined);

    // Apply filters
    if (options.category) {
      results = results.filter(r => r.article.category === options.category);
    }
    if (options.tags && options.tags.length > 0) {
      results = results.filter(r =>
        options.tags.some(tag => r.article.tags && r.article.tags.includes(tag))
      );
    }
    if (options.author) {
      results = results.filter(r => r.article.author === options.author);
    }
    if (options.minScore !== undefined) {
      results = results.filter(r => r.score >= options.minScore);
    }

    // Sort by score descending
    results.sort((a, b) => b.score - a.score);

    // Apply limit
    if (options.limit) {
      results = results.slice(0, options.limit);
    }

    return results;
  }

  suggest(prefix, maxSuggestions = 5) {
    const normalizedPrefix = this.options.caseSensitive ? prefix : prefix.toLowerCase();
    const suggestions = [];

    for (const token of this.invertedIndex.keys()) {
      if (token.startsWith(normalizedPrefix)) {
        suggestions.push({
          term: token,
          documentCount: this.invertedIndex.get(token).size,
        });
      }
      if (suggestions.length >= maxSuggestions) break;
    }

    return suggestions.sort((a, b) => b.documentCount - a.documentCount);
  }

  getDocumentCount() {
    return this.documents.size;
  }

  getTokenCount() {
    return this.invertedIndex.size;
  }

  _tokenize(text) {
    let tokens = text
      .replace(/[^\w\s]/g, ' ')
      .split(/\s+/)
      .filter(t => t.length > 1);

    if (!this.options.caseSensitive) {
      tokens = tokens.map(t => t.toLowerCase());
    }

    tokens = tokens.filter(t => !this.options.stopWords.includes(t));

    return tokens;
  }
}

module.exports = { Search };
