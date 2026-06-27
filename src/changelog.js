const { generateId } = require('./utils');

class Changelog {
  constructor(options = {}) {
    this.entries = [];
    this.maxEntries = options.maxEntries || 1000;
    this.listeners = [];
  }

  record(action, data = {}) {
    const entry = {
      id: generateId(),
      action,
      data,
      timestamp: new Date(),
      version: this.entries.length + 1,
    };

    this.entries.push(entry);

    if (this.entries.length > this.maxEntries) {
      this.entries = this.entries.slice(-this.maxEntries);
    }

    this._notifyListeners(entry);
    return entry;
  }

  getEntries(options = {}) {
    let entries = [...this.entries];

    if (options.action) {
      entries = entries.filter(e => e.action === options.action);
    }

    if (options.since) {
      const sinceDate = new Date(options.since);
      entries = entries.filter(e => e.timestamp >= sinceDate);
    }

    if (options.until) {
      const untilDate = new Date(options.until);
      entries = entries.filter(e => e.timestamp <= untilDate);
    }

    if (options.articleId) {
      entries = entries.filter(e => e.data && e.data.articleId === options.articleId);
    }

    if (options.sort === 'asc') {
      entries.sort((a, b) => a.timestamp - b.timestamp);
    } else {
      entries.sort((a, b) => b.timestamp - a.timestamp);
    }

    if (options.limit) {
      entries = entries.slice(0, options.limit);
    }

    if (options.offset) {
      entries = entries.slice(options.offset);
    }

    return entries;
  }

  getLatest(count = 10) {
    return this.entries.slice(-count).reverse();
  }

  getByAction(action) {
    return this.entries.filter(e => e.action === action);
  }

  getByArticle(articleId) {
    return this.entries.filter(e => e.data && e.data.articleId === articleId);
  }

  clear() {
    this.entries = [];
  }

  getStats() {
    const actionCounts = {};
    for (const entry of this.entries) {
      actionCounts[entry.action] = (actionCounts[entry.action] || 0) + 1;
    }
    return {
      totalEntries: this.entries.length,
      actionCounts,
      oldestEntry: this.entries.length > 0 ? this.entries[0].timestamp : null,
      newestEntry: this.entries.length > 0 ? this.entries[this.entries.length - 1].timestamp : null,
    };
  }

  subscribe(listener) {
    if (typeof listener !== 'function') {
      throw new Error('Listener must be a function');
    }
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  export(format = 'json') {
    if (format === 'json') {
      return JSON.stringify(this.entries, null, 2);
    }
    if (format === 'csv') {
      const headers = 'id,action,timestamp,version,data';
      const rows = this.entries.map(e =>
        `${e.id},${e.action},${e.timestamp.toISOString()},${e.version},"${JSON.stringify(e.data).replace(/"/g, '""')}"`
      );
      return [headers, ...rows].join('\n');
    }
    throw new Error(`Unsupported export format: ${format}`);
  }

  _notifyListeners(entry) {
    for (const listener of this.listeners) {
      try {
        listener(entry);
      } catch (err) {
        // Silently ignore listener errors
      }
    }
  }
}

module.exports = { Changelog };
