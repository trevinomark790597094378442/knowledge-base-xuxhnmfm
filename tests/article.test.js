const { Article } = require('../src/article');

describe('Article', () => {
  let article;

  beforeEach(() => {
    article = new Article({
      title: 'Test Article',
      content: 'This is the content of the test article with enough words to test functionality.',
      tags: ['test', 'example'],
      category: 'Testing',
      author: 'tester',
    });
  });

  describe('constructor', () => {
    test('creates article with provided data', () => {
      expect(article.title).toBe('Test Article');
      expect(article.content).toContain('test article');
      expect(article.tags).toEqual(['test', 'example']);
      expect(article.category).toBe('Testing');
      expect(article.author).toBe('tester');
    });

    test('generates an id', () => {
      expect(article.id).toBeTruthy();
    });

    test('defaults title to Untitled', () => {
      const a = new Article();
      expect(a.title).toBe('Untitled');
    });

    test('defaults author to anonymous', () => {
      const a = new Article({});
      expect(a.author).toBe('anonymous');
    });

    test('initializes version to 1', () => {
      expect(article.version).toBe(1);
    });

    test('initializes empty history', () => {
      expect(article.history).toEqual([]);
    });

    test('sets createdAt and updatedAt', () => {
      expect(article.createdAt).toBeInstanceOf(Date);
      expect(article.updatedAt).toBeInstanceOf(Date);
    });
  });

  describe('update', () => {
    test('updates title', () => {
      article.update({ title: 'New Title' });
      expect(article.title).toBe('New Title');
    });

    test('updates content', () => {
      article.update({ content: 'New content' });
      expect(article.content).toBe('New content');
    });

    test('updates tags', () => {
      article.update({ tags: ['new-tag'] });
      expect(article.tags).toEqual(['new-tag']);
    });

    test('updates category', () => {
      article.update({ category: 'New Category' });
      expect(article.category).toBe('New Category');
    });

    test('updates author', () => {
      article.update({ author: 'new-author' });
      expect(article.author).toBe('new-author');
    });

    test('merges metadata', () => {
      article.update({ metadata: { key1: 'value1' } });
      article.update({ metadata: { key2: 'value2' } });
      expect(article.metadata).toEqual({ key1: 'value1', key2: 'value2' });
    });

    test('increments version', () => {
      article.update({ title: 'V2' });
      expect(article.version).toBe(2);
      article.update({ title: 'V3' });
      expect(article.version).toBe(3);
    });

    test('stores previous state in history', () => {
      const oldTitle = article.title;
      article.update({ title: 'Updated' });
      expect(article.history).toHaveLength(1);
      expect(article.history[0].title).toBe(oldTitle);
      expect(article.history[0].version).toBe(1);
    });

    test('updates updatedAt timestamp', () => {
      const before = article.updatedAt;
      article.update({ title: 'New' });
      expect(article.updatedAt).toBeInstanceOf(Date);
    });

    test('returns this for chaining', () => {
      const result = article.update({ title: 'Chained' });
      expect(result).toBe(article);
    });
  });

  describe('getVersion', () => {
    test('returns current state for current version', () => {
      const state = article.getVersion(1);
      expect(state.title).toBe('Test Article');
    });

    test('returns historical state for old version', () => {
      article.update({ title: 'Version 2' });
      const oldState = article.getVersion(1);
      expect(oldState.title).toBe('Test Article');
    });

    test('returns null for non-existent version', () => {
      expect(article.getVersion(99)).toBeNull();
    });
  });

  describe('addTag', () => {
    test('adds a new tag', () => {
      article.addTag('new-tag');
      expect(article.tags).toContain('new-tag');
    });

    test('does not add duplicate tag', () => {
      article.addTag('test');
      expect(article.tags.filter(t => t === 'test')).toHaveLength(1);
    });

    test('returns this for chaining', () => {
      expect(article.addTag('chain')).toBe(article);
    });
  });

  describe('removeTag', () => {
    test('removes an existing tag', () => {
      article.removeTag('test');
      expect(article.tags).not.toContain('test');
    });

    test('does nothing for non-existent tag', () => {
      const before = [...article.tags];
      article.removeTag('nonexistent');
      expect(article.tags).toEqual(before);
    });

    test('returns this for chaining', () => {
      expect(article.removeTag('test')).toBe(article);
    });
  });

  describe('hasTag', () => {
    test('returns true for existing tag', () => {
      expect(article.hasTag('test')).toBe(true);
    });

    test('returns false for non-existent tag', () => {
      expect(article.hasTag('nonexistent')).toBe(false);
    });
  });

  describe('getSummary', () => {
    test('returns full content if shorter than maxLength', () => {
      const short = new Article({ content: 'Short content' });
      expect(short.getSummary()).toBe('Short content');
    });

    test('truncates and adds ellipsis for long content', () => {
      const long = new Article({ content: 'a '.repeat(200) });
      const summary = long.getSummary(50);
      expect(summary.length).toBeLessThanOrEqual(53);
      expect(summary.endsWith('...')).toBe(true);
    });

    test('uses default maxLength of 150', () => {
      const long = new Article({ content: 'word '.repeat(100) });
      const summary = long.getSummary();
      expect(summary.endsWith('...')).toBe(true);
    });
  });

  describe('getWordCount', () => {
    test('counts words in content', () => {
      const a = new Article({ content: 'one two three four five' });
      expect(a.getWordCount()).toBe(5);
    });

    test('handles multiple spaces', () => {
      const a = new Article({ content: 'one   two   three' });
      expect(a.getWordCount()).toBe(3);
    });

    test('returns 0 for empty content', () => {
      const a = new Article({ content: '' });
      expect(a.getWordCount()).toBe(0);
    });
  });

  describe('getReadingTime', () => {
    test('calculates reading time based on word count', () => {
      const a = new Article({ content: 'word '.repeat(400) });
      expect(a.getReadingTime()).toBe(2);
    });

    test('rounds up to nearest minute', () => {
      const a = new Article({ content: 'word '.repeat(201) });
      expect(a.getReadingTime()).toBe(2);
    });

    test('accepts custom words per minute', () => {
      const a = new Article({ content: 'word '.repeat(100) });
      expect(a.getReadingTime(100)).toBe(1);
    });

    test('returns 1 for very short content', () => {
      const a = new Article({ content: 'hello' });
      expect(a.getReadingTime()).toBe(1);
    });
  });

  describe('toJSON', () => {
    test('serializes article data', () => {
      const json = article.toJSON();
      expect(json.id).toBe(article.id);
      expect(json.title).toBe('Test Article');
      expect(json.tags).toEqual(['test', 'example']);
      expect(json.version).toBe(1);
    });

    test('does not include history', () => {
      article.update({ title: 'Updated' });
      const json = article.toJSON();
      expect(json.history).toBeUndefined();
    });
  });
});
