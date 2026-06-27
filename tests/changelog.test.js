const { Changelog } = require('../src/changelog');

describe('Changelog', () => {
  let changelog;

  beforeEach(() => {
    changelog = new Changelog();
  });

  describe('record', () => {
    test('records an entry', () => {
      const entry = changelog.record('article_added', { articleId: '1', title: 'Test' });
      expect(entry.action).toBe('article_added');
      expect(entry.data.articleId).toBe('1');
      expect(entry.timestamp).toBeInstanceOf(Date);
      expect(entry.id).toBeTruthy();
    });

    test('assigns sequential version numbers', () => {
      changelog.record('action1');
      const entry2 = changelog.record('action2');
      expect(entry2.version).toBe(2);
    });

    test('enforces maxEntries limit', () => {
      const small = new Changelog({ maxEntries: 3 });
      small.record('a1');
      small.record('a2');
      small.record('a3');
      small.record('a4');
      expect(small.entries).toHaveLength(3);
      expect(small.entries[0].action).toBe('a2');
    });

    test('notifies listeners', () => {
      const listener = jest.fn();
      changelog.subscribe(listener);
      changelog.record('test_action');
      expect(listener).toHaveBeenCalledTimes(1);
      expect(listener).toHaveBeenCalledWith(expect.objectContaining({ action: 'test_action' }));
    });
  });

  describe('getEntries', () => {
    beforeEach(() => {
      changelog.record('article_added', { articleId: '1', title: 'First' });
      changelog.record('article_updated', { articleId: '1', title: 'First Updated' });
      changelog.record('article_added', { articleId: '2', title: 'Second' });
      changelog.record('article_removed', { articleId: '1', title: 'First' });
    });

    test('returns all entries', () => {
      const entries = changelog.getEntries();
      expect(entries).toHaveLength(4);
    });

    test('filters by action', () => {
      const entries = changelog.getEntries({ action: 'article_added' });
      expect(entries).toHaveLength(2);
    });

    test('filters by articleId', () => {
      const entries = changelog.getEntries({ articleId: '1' });
      expect(entries).toHaveLength(3);
    });

    test('sorts descending by default', () => {
      // Use a fresh changelog with distinct timestamps
      const cl = new Changelog();
      cl.entries.push({ id: '1', action: 'first', timestamp: new Date('2024-01-01'), version: 1, data: {} });
      cl.entries.push({ id: '2', action: 'second', timestamp: new Date('2024-06-01'), version: 2, data: {} });
      const entries = cl.getEntries();
      expect(entries[0].action).toBe('second');
      expect(entries[1].action).toBe('first');
    });

    test('sorts ascending when specified', () => {
      const cl = new Changelog();
      cl.entries.push({ id: '1', action: 'first', timestamp: new Date('2024-01-01'), version: 1, data: {} });
      cl.entries.push({ id: '2', action: 'second', timestamp: new Date('2024-06-01'), version: 2, data: {} });
      const entries = cl.getEntries({ sort: 'asc' });
      expect(entries[0].action).toBe('first');
      expect(entries[1].action).toBe('second');
    });

    test('applies limit', () => {
      const entries = changelog.getEntries({ limit: 2 });
      expect(entries).toHaveLength(2);
    });

    test('applies offset', () => {
      const entries = changelog.getEntries({ sort: 'asc', offset: 2 });
      expect(entries).toHaveLength(2);
    });

    test('filters by since date', () => {
      const pastDate = new Date(Date.now() - 10000);
      const entries = changelog.getEntries({ since: pastDate });
      expect(entries).toHaveLength(4);
    });

    test('filters by until date', () => {
      const futureDate = new Date(Date.now() + 10000);
      const entries = changelog.getEntries({ until: futureDate });
      expect(entries).toHaveLength(4);
    });
  });

  describe('getLatest', () => {
    test('returns latest entries in reverse order', () => {
      changelog.record('a1');
      changelog.record('a2');
      changelog.record('a3');
      const latest = changelog.getLatest(2);
      expect(latest).toHaveLength(2);
      expect(latest[0].action).toBe('a3');
      expect(latest[1].action).toBe('a2');
    });

    test('defaults to 10 entries', () => {
      for (let i = 0; i < 15; i++) {
        changelog.record(`action_${i}`);
      }
      const latest = changelog.getLatest();
      expect(latest).toHaveLength(10);
    });
  });

  describe('getByAction', () => {
    test('returns entries filtered by action', () => {
      changelog.record('add');
      changelog.record('remove');
      changelog.record('add');
      const result = changelog.getByAction('add');
      expect(result).toHaveLength(2);
    });
  });

  describe('getByArticle', () => {
    test('returns entries for a specific article', () => {
      changelog.record('add', { articleId: '1' });
      changelog.record('update', { articleId: '1' });
      changelog.record('add', { articleId: '2' });
      const result = changelog.getByArticle('1');
      expect(result).toHaveLength(2);
    });
  });

  describe('clear', () => {
    test('removes all entries', () => {
      changelog.record('action1');
      changelog.record('action2');
      changelog.clear();
      expect(changelog.entries).toHaveLength(0);
    });
  });

  describe('getStats', () => {
    test('returns statistics', () => {
      changelog.record('add');
      changelog.record('add');
      changelog.record('remove');
      const stats = changelog.getStats();
      expect(stats.totalEntries).toBe(3);
      expect(stats.actionCounts.add).toBe(2);
      expect(stats.actionCounts.remove).toBe(1);
      expect(stats.oldestEntry).toBeInstanceOf(Date);
      expect(stats.newestEntry).toBeInstanceOf(Date);
    });

    test('handles empty changelog', () => {
      const stats = changelog.getStats();
      expect(stats.totalEntries).toBe(0);
      expect(stats.oldestEntry).toBeNull();
      expect(stats.newestEntry).toBeNull();
    });
  });

  describe('subscribe', () => {
    test('subscribes a listener', () => {
      const listener = jest.fn();
      changelog.subscribe(listener);
      changelog.record('test');
      expect(listener).toHaveBeenCalled();
    });

    test('returns unsubscribe function', () => {
      const listener = jest.fn();
      const unsubscribe = changelog.subscribe(listener);
      unsubscribe();
      changelog.record('test');
      expect(listener).not.toHaveBeenCalled();
    });

    test('throws for non-function listener', () => {
      expect(() => changelog.subscribe('not a function')).toThrow('Listener must be a function');
    });

    test('handles listener errors silently', () => {
      const errorListener = jest.fn(() => { throw new Error('oops'); });
      const goodListener = jest.fn();
      changelog.subscribe(errorListener);
      changelog.subscribe(goodListener);
      changelog.record('test');
      expect(goodListener).toHaveBeenCalled();
    });
  });

  describe('export', () => {
    test('exports as JSON', () => {
      changelog.record('action1', { key: 'value' });
      const json = changelog.export('json');
      const parsed = JSON.parse(json);
      expect(parsed).toHaveLength(1);
      expect(parsed[0].action).toBe('action1');
    });

    test('exports as CSV', () => {
      changelog.record('action1', { key: 'value' });
      const csv = changelog.export('csv');
      expect(csv).toContain('id,action,timestamp,version,data');
      expect(csv).toContain('action1');
    });

    test('throws for unsupported format', () => {
      expect(() => changelog.export('xml')).toThrow('Unsupported export format: xml');
    });
  });
});
