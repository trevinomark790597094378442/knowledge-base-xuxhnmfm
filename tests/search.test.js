const { Search } = require('../src/search');

describe('Search', () => {
  let search;

  beforeEach(() => {
    search = new Search();
  });

  const article1 = {
    id: 'a1',
    title: 'JavaScript Fundamentals',
    content: 'Learn about variables, functions, and closures in JavaScript programming',
    tags: ['javascript', 'beginner'],
    category: 'Programming',
    author: 'alice',
  };

  const article2 = {
    id: 'a2',
    title: 'Python Data Science',
    content: 'Explore data analysis with pandas and numpy in Python programming',
    tags: ['python', 'data-science'],
    category: 'Data',
    author: 'bob',
  };

  const article3 = {
    id: 'a3',
    title: 'JavaScript Advanced Patterns',
    content: 'Advanced design patterns and closures in JavaScript development',
    tags: ['javascript', 'advanced'],
    category: 'Programming',
    author: 'alice',
  };

  describe('index', () => {
    test('indexes an article', () => {
      search.index(article1);
      expect(search.getDocumentCount()).toBe(1);
    });

    test('creates tokens in the inverted index', () => {
      search.index(article1);
      expect(search.getTokenCount()).toBeGreaterThan(0);
    });
  });

  describe('remove', () => {
    test('removes an article from the index', () => {
      search.index(article1);
      search.remove('a1');
      expect(search.getDocumentCount()).toBe(0);
    });

    test('removes tokens that only belonged to the removed article', () => {
      search.index(article1);
      const tokensBefore = search.getTokenCount();
      search.remove('a1');
      expect(search.getTokenCount()).toBeLessThan(tokensBefore);
    });
  });

  describe('reindex', () => {
    test('updates indexed content for an article', () => {
      search.index(article1);
      const updated = { ...article1, title: 'React Fundamentals', content: 'Learn React hooks' };
      search.reindex(updated);
      const results = search.query('React');
      expect(results.length).toBeGreaterThan(0);
    });
  });

  describe('query', () => {
    beforeEach(() => {
      search.index(article1);
      search.index(article2);
      search.index(article3);
    });

    test('finds articles matching query', () => {
      const results = search.query('JavaScript');
      expect(results.length).toBe(2);
    });

    test('returns empty for no matches', () => {
      const results = search.query('Rust');
      expect(results).toEqual([]);
    });

    test('returns empty for empty query', () => {
      const results = search.query('');
      expect(results).toEqual([]);
    });

    test('returns empty for stop-words-only query', () => {
      const results = search.query('the is are');
      expect(results).toEqual([]);
    });

    test('ranks by relevance score', () => {
      const results = search.query('JavaScript closures');
      expect(results.length).toBeGreaterThan(0);
      expect(results[0].score).toBeGreaterThanOrEqual(results[results.length - 1].score);
    });

    test('filters by category', () => {
      const results = search.query('programming', { category: 'Data' });
      expect(results.every(r => r.article.category === 'Data')).toBe(true);
    });

    test('filters by tags', () => {
      const results = search.query('programming', { tags: ['python'] });
      expect(results.every(r => r.article.tags.includes('python'))).toBe(true);
    });

    test('filters by author', () => {
      const results = search.query('programming', { author: 'alice' });
      expect(results.every(r => r.article.author === 'alice')).toBe(true);
    });

    test('filters by minimum score', () => {
      const results = search.query('JavaScript closures programming', { minScore: 0.5 });
      expect(results.every(r => r.score >= 0.5)).toBe(true);
    });

    test('applies limit', () => {
      const results = search.query('JavaScript', { limit: 1 });
      expect(results).toHaveLength(1);
    });

    test('is case insensitive by default', () => {
      const results = search.query('JAVASCRIPT');
      expect(results.length).toBe(2);
    });
  });

  describe('suggest', () => {
    beforeEach(() => {
      search.index(article1);
      search.index(article2);
    });

    test('suggests terms starting with prefix', () => {
      const suggestions = search.suggest('java');
      expect(suggestions.length).toBeGreaterThan(0);
      expect(suggestions.every(s => s.term.startsWith('java'))).toBe(true);
    });

    test('limits suggestions to maxSuggestions', () => {
      const suggestions = search.suggest('a', 2);
      expect(suggestions.length).toBeLessThanOrEqual(2);
    });

    test('includes document count', () => {
      const suggestions = search.suggest('java');
      expect(suggestions[0].documentCount).toBeGreaterThan(0);
    });

    test('returns empty for no matches', () => {
      const suggestions = search.suggest('zzz');
      expect(suggestions).toEqual([]);
    });
  });

  describe('getDocumentCount', () => {
    test('returns 0 for empty search', () => {
      expect(search.getDocumentCount()).toBe(0);
    });

    test('returns correct count after indexing', () => {
      search.index(article1);
      search.index(article2);
      expect(search.getDocumentCount()).toBe(2);
    });
  });

  describe('getTokenCount', () => {
    test('returns 0 for empty search', () => {
      expect(search.getTokenCount()).toBe(0);
    });

    test('returns positive count after indexing', () => {
      search.index(article1);
      expect(search.getTokenCount()).toBeGreaterThan(0);
    });
  });

  describe('case sensitive mode', () => {
    test('respects case when caseSensitive is true', () => {
      const caseSensitiveSearch = new Search({ caseSensitive: true });
      caseSensitiveSearch.index(article1);
      const lower = caseSensitiveSearch.query('javascript');
      const upper = caseSensitiveSearch.query('JavaScript');
      expect(lower.length).not.toBe(upper.length);
    });
  });
});
