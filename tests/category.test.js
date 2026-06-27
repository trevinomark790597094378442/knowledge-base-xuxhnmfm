const { Category } = require('../src/category');

describe('Category', () => {
  let category;

  beforeEach(() => {
    category = new Category({ name: 'Programming', description: 'Programming articles' });
  });

  describe('constructor', () => {
    test('creates a category with provided data', () => {
      expect(category.name).toBe('Programming');
      expect(category.description).toBe('Programming articles');
    });

    test('defaults name to Uncategorized', () => {
      const cat = new Category();
      expect(cat.name).toBe('Uncategorized');
    });

    test('generates an id', () => {
      expect(category.id).toBeTruthy();
    });

    test('initializes with empty articles and subcategories', () => {
      expect(category.articles).toEqual([]);
      expect(category.subcategories).toEqual([]);
    });

    test('accepts custom id', () => {
      const cat = new Category({ id: 'custom-id', name: 'Test' });
      expect(cat.id).toBe('custom-id');
    });

    test('accepts metadata', () => {
      const cat = new Category({ name: 'Test', metadata: { icon: 'folder' } });
      expect(cat.metadata.icon).toBe('folder');
    });

    test('accepts order', () => {
      const cat = new Category({ name: 'Test', order: 5 });
      expect(cat.order).toBe(5);
    });
  });

  describe('addArticle', () => {
    test('adds an article', () => {
      const article = { id: 'a1', title: 'JS Basics', tags: ['js'] };
      category.addArticle(article);
      expect(category.articles).toHaveLength(1);
      expect(category.articles[0].id).toBe('a1');
    });

    test('does not add duplicate articles', () => {
      const article = { id: 'a1', title: 'JS Basics', tags: ['js'] };
      category.addArticle(article);
      category.addArticle(article);
      expect(category.articles).toHaveLength(1);
    });

    test('returns this for chaining', () => {
      const result = category.addArticle({ id: 'a1', title: 'Test' });
      expect(result).toBe(category);
    });
  });

  describe('removeArticle', () => {
    test('removes an article by id', () => {
      category.addArticle({ id: 'a1', title: 'Test' });
      category.removeArticle('a1');
      expect(category.articles).toHaveLength(0);
    });

    test('does nothing when article not found', () => {
      category.addArticle({ id: 'a1', title: 'Test' });
      category.removeArticle('nonexistent');
      expect(category.articles).toHaveLength(1);
    });

    test('returns this for chaining', () => {
      const result = category.removeArticle('a1');
      expect(result).toBe(category);
    });
  });

  describe('hasArticle', () => {
    test('returns true if article exists', () => {
      category.addArticle({ id: 'a1', title: 'Test' });
      expect(category.hasArticle('a1')).toBe(true);
    });

    test('returns false if article does not exist', () => {
      expect(category.hasArticle('nonexistent')).toBe(false);
    });
  });

  describe('addSubcategory', () => {
    test('adds a subcategory', () => {
      const sub = new Category({ name: 'JavaScript' });
      category.addSubcategory(sub);
      expect(category.subcategories).toHaveLength(1);
      expect(sub.parentId).toBe(category.id);
    });

    test('does not add duplicate subcategories', () => {
      const sub = new Category({ id: 'sub1', name: 'JavaScript' });
      category.addSubcategory(sub);
      category.addSubcategory(sub);
      expect(category.subcategories).toHaveLength(1);
    });

    test('returns this for chaining', () => {
      const sub = new Category({ name: 'Test' });
      const result = category.addSubcategory(sub);
      expect(result).toBe(category);
    });
  });

  describe('removeSubcategory', () => {
    test('removes a subcategory', () => {
      const sub = new Category({ id: 'sub1', name: 'JavaScript' });
      category.addSubcategory(sub);
      category.removeSubcategory('sub1');
      expect(category.subcategories).toHaveLength(0);
    });

    test('returns this for chaining', () => {
      const result = category.removeSubcategory('nonexistent');
      expect(result).toBe(category);
    });
  });

  describe('getArticleCount', () => {
    test('returns count of direct articles', () => {
      category.addArticle({ id: 'a1', title: 'Test 1' });
      category.addArticle({ id: 'a2', title: 'Test 2' });
      expect(category.getArticleCount()).toBe(2);
    });

    test('includes subcategory articles when flag set', () => {
      category.addArticle({ id: 'a1', title: 'Test 1' });
      const sub = new Category({ name: 'Sub' });
      sub.addArticle({ id: 'a2', title: 'Test 2' });
      sub.addArticle({ id: 'a3', title: 'Test 3' });
      category.addSubcategory(sub);
      expect(category.getArticleCount(true)).toBe(3);
    });

    test('does not include subcategory articles by default', () => {
      category.addArticle({ id: 'a1', title: 'Test 1' });
      const sub = new Category({ name: 'Sub' });
      sub.addArticle({ id: 'a2', title: 'Test 2' });
      category.addSubcategory(sub);
      expect(category.getArticleCount()).toBe(1);
    });

    test('recursively counts nested subcategories', () => {
      const sub1 = new Category({ name: 'Sub1' });
      const sub2 = new Category({ name: 'Sub2' });
      sub2.addArticle({ id: 'a1', title: 'Deep' });
      sub1.addSubcategory(sub2);
      category.addSubcategory(sub1);
      expect(category.getArticleCount(true)).toBe(1);
    });
  });

  describe('findArticle', () => {
    test('finds an article by predicate', () => {
      category.addArticle({ id: 'a1', title: 'JavaScript' });
      category.addArticle({ id: 'a2', title: 'Python' });
      const found = category.findArticle(a => a.title === 'Python');
      expect(found.id).toBe('a2');
    });

    test('returns null when not found', () => {
      const found = category.findArticle(a => a.title === 'Ruby');
      expect(found).toBeNull();
    });
  });

  describe('getArticlesByTag', () => {
    test('returns articles with matching tag', () => {
      category.addArticle({ id: 'a1', title: 'JS', tags: ['javascript', 'web'] });
      category.addArticle({ id: 'a2', title: 'Py', tags: ['python'] });
      category.addArticle({ id: 'a3', title: 'Node', tags: ['javascript', 'backend'] });
      const result = category.getArticlesByTag('javascript');
      expect(result).toHaveLength(2);
    });

    test('returns empty array when no matches', () => {
      category.addArticle({ id: 'a1', title: 'Test', tags: ['other'] });
      expect(category.getArticlesByTag('rust')).toEqual([]);
    });
  });

  describe('sortArticles', () => {
    test('sorts articles by custom comparator', () => {
      category.addArticle({ id: 'a1', title: 'Banana' });
      category.addArticle({ id: 'a2', title: 'Apple' });
      category.addArticle({ id: 'a3', title: 'Cherry' });
      category.sortArticles((a, b) => a.title.localeCompare(b.title));
      expect(category.articles[0].title).toBe('Apple');
      expect(category.articles[1].title).toBe('Banana');
      expect(category.articles[2].title).toBe('Cherry');
    });

    test('returns this for chaining', () => {
      const result = category.sortArticles((a, b) => 0);
      expect(result).toBe(category);
    });
  });

  describe('toJSON', () => {
    test('serializes category correctly', () => {
      category.addArticle({ id: 'a1', title: 'Test' });
      const json = category.toJSON();
      expect(json.name).toBe('Programming');
      expect(json.description).toBe('Programming articles');
      expect(json.articleCount).toBe(1);
      expect(json.subcategories).toEqual([]);
      expect(json.id).toBeTruthy();
    });

    test('includes nested subcategories', () => {
      const sub = new Category({ name: 'Sub' });
      category.addSubcategory(sub);
      const json = category.toJSON();
      expect(json.subcategories).toHaveLength(1);
      expect(json.subcategories[0].name).toBe('Sub');
    });
  });
});
