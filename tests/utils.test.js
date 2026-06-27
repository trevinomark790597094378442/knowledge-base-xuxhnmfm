const {
  generateId,
  slugify,
  truncate,
  escapeHtml,
  debounce,
  deepClone,
  formatDate,
  paginate,
} = require('../src/utils');

describe('utils', () => {
  describe('generateId', () => {
    test('generates a string id', () => {
      const id = generateId();
      expect(typeof id).toBe('string');
    });

    test('generates unique ids', () => {
      const ids = new Set();
      for (let i = 0; i < 100; i++) {
        ids.add(generateId());
      }
      expect(ids.size).toBe(100);
    });

    test('starts with kb_ prefix', () => {
      const id = generateId();
      expect(id.startsWith('kb_')).toBe(true);
    });
  });

  describe('slugify', () => {
    test('converts text to lowercase slug', () => {
      expect(slugify('Hello World')).toBe('hello-world');
    });

    test('removes special characters', () => {
      expect(slugify('Hello, World!')).toBe('hello-world');
    });

    test('replaces multiple spaces with single dash', () => {
      expect(slugify('hello   world')).toBe('hello-world');
    });

    test('removes leading and trailing dashes', () => {
      expect(slugify('  Hello World  ')).toBe('hello-world');
    });

    test('handles underscores', () => {
      expect(slugify('hello_world_test')).toBe('hello-world-test');
    });

    test('handles empty string', () => {
      expect(slugify('')).toBe('');
    });
  });

  describe('truncate', () => {
    test('returns text unchanged if shorter than maxLength', () => {
      expect(truncate('short', 100)).toBe('short');
    });

    test('truncates and adds ellipsis', () => {
      const result = truncate('This is a very long text', 10);
      expect(result.length).toBeLessThanOrEqual(13);
      expect(result.endsWith('...')).toBe(true);
    });

    test('uses default maxLength of 100', () => {
      const longText = 'a'.repeat(150);
      const result = truncate(longText);
      expect(result.endsWith('...')).toBe(true);
    });

    test('handles exact length text', () => {
      const text = 'a'.repeat(100);
      expect(truncate(text, 100)).toBe(text);
    });
  });

  describe('escapeHtml', () => {
    test('escapes ampersand', () => {
      expect(escapeHtml('a & b')).toBe('a &amp; b');
    });

    test('escapes less than', () => {
      expect(escapeHtml('<div>')).toBe('&lt;div&gt;');
    });

    test('escapes quotes', () => {
      expect(escapeHtml('"hello"')).toBe('&quot;hello&quot;');
    });

    test('escapes single quotes', () => {
      expect(escapeHtml("it's")).toBe("it&#039;s");
    });

    test('handles text with no special characters', () => {
      expect(escapeHtml('hello world')).toBe('hello world');
    });

    test('escapes multiple special characters', () => {
      expect(escapeHtml('<a href="test">&</a>')).toBe('&lt;a href=&quot;test&quot;&gt;&amp;&lt;/a&gt;');
    });
  });

  describe('debounce', () => {
    beforeEach(() => {
      jest.useFakeTimers();
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    test('delays function execution', () => {
      const fn = jest.fn();
      const debounced = debounce(fn, 100);
      debounced();
      expect(fn).not.toHaveBeenCalled();
      jest.advanceTimersByTime(100);
      expect(fn).toHaveBeenCalledTimes(1);
    });

    test('cancels previous calls within delay', () => {
      const fn = jest.fn();
      const debounced = debounce(fn, 100);
      debounced('first');
      debounced('second');
      debounced('third');
      jest.advanceTimersByTime(100);
      expect(fn).toHaveBeenCalledTimes(1);
      expect(fn).toHaveBeenCalledWith('third');
    });

    test('calls separately when delay passes between calls', () => {
      const fn = jest.fn();
      const debounced = debounce(fn, 100);
      debounced('first');
      jest.advanceTimersByTime(100);
      debounced('second');
      jest.advanceTimersByTime(100);
      expect(fn).toHaveBeenCalledTimes(2);
    });
  });

  describe('deepClone', () => {
    test('clones primitive values', () => {
      expect(deepClone(42)).toBe(42);
      expect(deepClone('hello')).toBe('hello');
      expect(deepClone(null)).toBeNull();
    });

    test('clones arrays', () => {
      const arr = [1, 2, [3, 4]];
      const clone = deepClone(arr);
      expect(clone).toEqual(arr);
      clone[2].push(5);
      expect(arr[2]).toEqual([3, 4]);
    });

    test('clones objects', () => {
      const obj = { a: 1, b: { c: 2 } };
      const clone = deepClone(obj);
      expect(clone).toEqual(obj);
      clone.b.c = 3;
      expect(obj.b.c).toBe(2);
    });

    test('clones dates', () => {
      const date = new Date('2024-01-01');
      const clone = deepClone(date);
      expect(clone).toEqual(date);
      expect(clone).not.toBe(date);
    });

    test('handles nested structures', () => {
      const obj = { arr: [{ date: new Date(), nested: { value: 42 } }] };
      const clone = deepClone(obj);
      expect(clone).toEqual(obj);
      clone.arr[0].nested.value = 99;
      expect(obj.arr[0].nested.value).toBe(42);
    });
  });

  describe('formatDate', () => {
    test('formats as ISO by default', () => {
      const date = new Date('2024-06-15T12:00:00Z');
      expect(formatDate(date)).toBe('2024-06-15T12:00:00.000Z');
    });

    test('formats as short date', () => {
      const date = new Date('2024-06-15T12:00:00Z');
      const result = formatDate(date, 'short');
      expect(result).toBeTruthy();
    });

    test('formats as long date', () => {
      const date = new Date('2024-06-15T12:00:00Z');
      const result = formatDate(date, 'long');
      expect(result).toContain('2024');
    });

    test('formats as relative - just now', () => {
      const date = new Date();
      expect(formatDate(date, 'relative')).toBe('just now');
    });

    test('formats as relative - minutes ago', () => {
      const date = new Date(Date.now() - 5 * 60 * 1000);
      expect(formatDate(date, 'relative')).toBe('5m ago');
    });

    test('formats as relative - hours ago', () => {
      const date = new Date(Date.now() - 3 * 60 * 60 * 1000);
      expect(formatDate(date, 'relative')).toBe('3h ago');
    });

    test('formats as relative - days ago', () => {
      const date = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);
      expect(formatDate(date, 'relative')).toBe('2d ago');
    });

    test('handles string input', () => {
      const result = formatDate('2024-06-15T12:00:00Z', 'iso');
      expect(result).toBe('2024-06-15T12:00:00.000Z');
    });

    test('defaults to ISO for unknown format', () => {
      const date = new Date('2024-06-15T12:00:00Z');
      expect(formatDate(date, 'unknown')).toBe('2024-06-15T12:00:00.000Z');
    });
  });

  describe('paginate', () => {
    const items = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];

    test('returns first page by default', () => {
      const result = paginate(items);
      expect(result.items).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
      expect(result.page).toBe(1);
      expect(result.perPage).toBe(10);
    });

    test('returns correct page', () => {
      const result = paginate(items, 2, 5);
      expect(result.items).toEqual([6, 7, 8, 9, 10]);
      expect(result.page).toBe(2);
    });

    test('calculates totalPages', () => {
      const result = paginate(items, 1, 5);
      expect(result.totalPages).toBe(3);
      expect(result.totalItems).toBe(15);
    });

    test('sets hasNext and hasPrev correctly', () => {
      const first = paginate(items, 1, 5);
      expect(first.hasNext).toBe(true);
      expect(first.hasPrev).toBe(false);

      const middle = paginate(items, 2, 5);
      expect(middle.hasNext).toBe(true);
      expect(middle.hasPrev).toBe(true);

      const last = paginate(items, 3, 5);
      expect(last.hasNext).toBe(false);
      expect(last.hasPrev).toBe(true);
    });

    test('handles empty array', () => {
      const result = paginate([]);
      expect(result.items).toEqual([]);
      expect(result.totalPages).toBe(0);
      expect(result.hasNext).toBe(false);
      expect(result.hasPrev).toBe(false);
    });

    test('handles last page with fewer items', () => {
      const result = paginate(items, 3, 5);
      expect(result.items).toEqual([11, 12, 13, 14, 15]);
    });
  });
});
