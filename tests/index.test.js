const { KnowledgeBase } = require('../src/index');

describe('KnowledgeBase', () => {
  let kb;

  beforeEach(() => {
    kb = new KnowledgeBase({ name: 'Test KB' });
  });

  describe('constructor', () => {
    test('creates a knowledge base with a name', () => {
      expect(kb.name).toBe('Test KB');
    });

    test('defaults name to Knowledge Base', () => {
      const defaultKb = new KnowledgeBase();
      expect(defaultKb.name).toBe('Knowledge Base');
    });

    test('initializes empty articles and categories', () => {
      expect(kb.articles).toEqual([]);
      expect(kb.categories).toEqual([]);
    });
  });

  describe('addArticle', () => {
    test('adds and retrieves an article', () => {
      const article = kb.addArticle({ title: 'Test Article', content: 'Hello world' });
      expect(article.title).toBe('Test Article');
      expect(kb.getArticle(article.id)).toBeTruthy();
    });

    test('indexes article for search', () => {
      kb.addArticle({ title: 'JavaScript Guide', content: 'Learn JavaScript' });
      const results = kb.searchArticles('JavaScript');
      expect(results.length).toBeGreaterThan(0);
    });

    test('records in changelog', () => {
      kb.addArticle({ title: 'Test', content: 'Content' });
      const log = kb.getChangelog();
      expect(log.length).toBeGreaterThan(0);
      expect(log[0].action).toBe('article_added');
    });

    test('automatically creates category if specified', () => {
      kb.addArticle({ title: 'Test', content: 'Content', category: 'Tech' });
      expect(kb.categories.length).toBe(1);
      expect(kb.categories[0].name).toBe('Tech');
    });

    test('reuses existing category', () => {
      kb.addArticle({ title: 'A1', content: 'C1', category: 'Tech' });
      kb.addArticle({ title: 'A2', content: 'C2', category: 'Tech' });
      expect(kb.categories.length).toBe(1);
    });
  });

  describe('removeArticle', () => {
    test('removes an article', () => {
      const article = kb.addArticle({ title: 'To Remove', content: 'Content' });
      kb.removeArticle(article.id);
      expect(kb.getArticle(article.id)).toBeNull();
    });

    test('throws when removing non-existent article', () => {
      expect(() => kb.removeArticle('nonexistent')).toThrow('Article not found');
    });

    test('removes from search index', () => {
      const article = kb.addArticle({ title: 'UniqueSearchTerm', content: 'Content' });
      kb.removeArticle(article.id);
      const results = kb.searchArticles('UniqueSearchTerm');
      expect(results).toHaveLength(0);
    });

    test('records removal in changelog', () => {
      const article = kb.addArticle({ title: 'Test', content: 'Content' });
      kb.removeArticle(article.id);
      const log = kb.getChangelog({ action: 'article_removed' });
      expect(log.length).toBe(1);
    });
  });

  describe('getArticle', () => {
    test('returns article when found', () => {
      const article = kb.addArticle({ title: 'Find Me', content: 'Here' });
      expect(kb.getArticle(article.id).title).toBe('Find Me');
    });

    test('returns null when not found', () => {
      expect(kb.getArticle('nonexistent')).toBeNull();
    });
  });

  describe('updateArticle', () => {
    test('updates article fields', () => {
      const article = kb.addArticle({ title: 'Old Title', content: 'Old Content' });
      kb.updateArticle(article.id, { title: 'New Title', content: 'New Content' });
      const updated = kb.getArticle(article.id);
      expect(updated.title).toBe('New Title');
      expect(updated.content).toBe('New Content');
    });

    test('throws when article not found', () => {
      expect(() => kb.updateArticle('nonexistent', { title: 'X' })).toThrow('Article not found');
    });

    test('reindexes article in search', () => {
      const article = kb.addArticle({ title: 'Original', content: 'Original content' });
      kb.updateArticle(article.id, { title: 'UniqueUpdatedTitle', content: 'New content' });
      const results = kb.searchArticles('UniqueUpdatedTitle');
      expect(results.length).toBeGreaterThan(0);
    });

    test('records update in changelog', () => {
      const article = kb.addArticle({ title: 'Test', content: 'Content' });
      kb.updateArticle(article.id, { title: 'Updated' });
      const log = kb.getChangelog({ action: 'article_updated' });
      expect(log.length).toBe(1);
      expect(log[0].data.fields).toContain('title');
    });
  });

  describe('addCategory', () => {
    test('adds a category', () => {
      const cat = kb.addCategory({ name: 'Programming' });
      expect(cat.name).toBe('Programming');
      expect(kb.categories).toHaveLength(1);
    });

    test('adds category to navigation', () => {
      kb.addCategory({ name: 'Guide' });
      const nav = kb.getNavigation();
      expect(nav.length).toBe(1);
      expect(nav[0].label).toBe('Guide');
    });
  });

  describe('searchArticles', () => {
    test('finds articles matching query', () => {
      kb.addArticle({ title: 'JavaScript Guide', content: 'Learn JavaScript basics' });
      kb.addArticle({ title: 'Python Guide', content: 'Learn Python basics' });
      const results = kb.searchArticles('JavaScript');
      expect(results.length).toBeGreaterThan(0);
      expect(results[0].article.title).toBe('JavaScript Guide');
    });

    test('passes options to search', () => {
      kb.addArticle({ title: 'JS', content: 'JavaScript', category: 'Programming' });
      kb.addArticle({ title: 'Py', content: 'Python', category: 'Data' });
      const results = kb.searchArticles('Learn', { category: 'Data' });
      expect(results.every(r => r.article.category === 'Data')).toBe(true);
    });
  });

  describe('getNavigation', () => {
    test('returns navigation tree', () => {
      kb.addCategory({ name: 'Cat1' });
      kb.addCategory({ name: 'Cat2' });
      const nav = kb.getNavigation();
      expect(nav).toHaveLength(2);
    });
  });

  describe('getChangelog', () => {
    test('returns changelog entries', () => {
      kb.addArticle({ title: 'Test', content: 'Content' });
      const log = kb.getChangelog();
      expect(log.length).toBeGreaterThan(0);
    });

    test('supports filtering options', () => {
      kb.addArticle({ title: 'Test', content: 'Content' });
      const log = kb.getChangelog({ action: 'article_added' });
      expect(log.length).toBe(1);
    });
  });

  describe('getStats', () => {
    test('returns correct stats', () => {
      kb.addArticle({ title: 'Article 1', content: 'Content 1' });
      kb.addArticle({ title: 'Article 2', content: 'Content 2' });
      kb.addCategory({ name: 'Cat1' });
      const stats = kb.getStats();
      expect(stats.totalArticles).toBe(2);
      expect(stats.totalCategories).toBe(1);
      expect(stats.totalChangelogEntries).toBeGreaterThan(0);
    });
  });
});
