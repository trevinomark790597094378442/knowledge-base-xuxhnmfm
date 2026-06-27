const { Navigation } = require('../src/navigation');

describe('Navigation', () => {
  let nav;

  beforeEach(() => {
    nav = new Navigation();
  });

  describe('addNode', () => {
    test('adds a root node', () => {
      const node = nav.addNode({ id: 'n1', label: 'Home', type: 'page' });
      expect(node.id).toBe('n1');
      expect(node.label).toBe('Home');
      expect(node.type).toBe('page');
      expect(node.parentId).toBeNull();
    });

    test('adds a child node to a parent', () => {
      nav.addNode({ id: 'parent', label: 'Parent' });
      const child = nav.addNode({ id: 'child', label: 'Child', parentId: 'parent' });
      expect(child.parentId).toBe('parent');
      const parent = nav.findNode('parent');
      expect(parent.children).toHaveLength(1);
      expect(parent.children[0].id).toBe('child');
    });

    test('defaults type to page', () => {
      const node = nav.addNode({ id: 'n1', label: 'Page' });
      expect(node.type).toBe('page');
    });

    test('assigns order based on node count', () => {
      nav.addNode({ id: 'n1', label: 'First' });
      const second = nav.addNode({ id: 'n2', label: 'Second' });
      expect(second.order).toBe(1);
    });

    test('respects explicit order', () => {
      const node = nav.addNode({ id: 'n1', label: 'First', order: 5 });
      expect(node.order).toBe(5);
    });

    test('handles adding child when parent does not exist', () => {
      const child = nav.addNode({ id: 'child', label: 'Orphan', parentId: 'nonexistent' });
      expect(child.parentId).toBe('nonexistent');
    });

    test('stores metadata', () => {
      const node = nav.addNode({ id: 'n1', label: 'Page', metadata: { icon: 'book' } });
      expect(node.metadata.icon).toBe('book');
    });

    test('sorts children by order after adding', () => {
      nav.addNode({ id: 'parent', label: 'Parent' });
      nav.addNode({ id: 'c2', label: 'Second', parentId: 'parent', order: 2 });
      nav.addNode({ id: 'c1', label: 'First', parentId: 'parent', order: 1 });
      const parent = nav.findNode('parent');
      expect(parent.children[0].id).toBe('c1');
      expect(parent.children[1].id).toBe('c2');
    });
  });

  describe('removeNode', () => {
    test('removes a root node', () => {
      nav.addNode({ id: 'n1', label: 'Home' });
      const result = nav.removeNode('n1');
      expect(result).toBe(true);
      expect(nav.findNode('n1')).toBeNull();
    });

    test('returns false for non-existent node', () => {
      const result = nav.removeNode('nonexistent');
      expect(result).toBe(false);
    });

    test('promotes children to parent when removing a node with children', () => {
      nav.addNode({ id: 'root', label: 'Root' });
      nav.addNode({ id: 'middle', label: 'Middle', parentId: 'root' });
      nav.addNode({ id: 'child', label: 'Child', parentId: 'middle' });
      nav.removeNode('middle');
      const root = nav.findNode('root');
      expect(root.children.some(c => c.id === 'child')).toBe(true);
    });

    test('promotes children to root when removing a top-level node', () => {
      nav.addNode({ id: 'parent', label: 'Parent' });
      nav.addNode({ id: 'child', label: 'Child', parentId: 'parent' });
      nav.removeNode('parent');
      expect(nav.rootNodes.some(n => n.id === 'child')).toBe(true);
    });

    test('removes node from parent children array', () => {
      nav.addNode({ id: 'parent', label: 'Parent' });
      nav.addNode({ id: 'child', label: 'Child', parentId: 'parent' });
      nav.removeNode('child');
      const parent = nav.findNode('parent');
      expect(parent.children).toHaveLength(0);
    });
  });

  describe('moveNode', () => {
    test('moves a root node under a parent', () => {
      nav.addNode({ id: 'n1', label: 'Node 1' });
      nav.addNode({ id: 'n2', label: 'Node 2' });
      const result = nav.moveNode('n1', 'n2');
      expect(result).toBe(true);
      const n2 = nav.findNode('n2');
      expect(n2.children.some(c => c.id === 'n1')).toBe(true);
    });

    test('moves a child node to root', () => {
      nav.addNode({ id: 'parent', label: 'Parent' });
      nav.addNode({ id: 'child', label: 'Child', parentId: 'parent' });
      nav.moveNode('child', null);
      expect(nav.rootNodes.some(n => n.id === 'child')).toBe(true);
      const parent = nav.findNode('parent');
      expect(parent.children).toHaveLength(0);
    });

    test('returns false for non-existent node', () => {
      const result = nav.moveNode('nonexistent', null);
      expect(result).toBe(false);
    });

    test('moves with explicit order', () => {
      nav.addNode({ id: 'parent', label: 'Parent' });
      nav.addNode({ id: 'child', label: 'Child' });
      nav.moveNode('child', 'parent', 3);
      const child = nav.findNode('child');
      expect(child.order).toBe(3);
    });

    test('moves between parents', () => {
      nav.addNode({ id: 'p1', label: 'Parent 1' });
      nav.addNode({ id: 'p2', label: 'Parent 2' });
      nav.addNode({ id: 'child', label: 'Child', parentId: 'p1' });
      nav.moveNode('child', 'p2');
      const p1 = nav.findNode('p1');
      const p2 = nav.findNode('p2');
      expect(p1.children).toHaveLength(0);
      expect(p2.children.some(c => c.id === 'child')).toBe(true);
    });
  });

  describe('findNode', () => {
    test('finds an existing node', () => {
      nav.addNode({ id: 'n1', label: 'Test' });
      expect(nav.findNode('n1').label).toBe('Test');
    });

    test('returns null for non-existent node', () => {
      expect(nav.findNode('nonexistent')).toBeNull();
    });
  });

  describe('getTree', () => {
    test('returns empty array for empty navigation', () => {
      expect(nav.getTree()).toEqual([]);
    });

    test('returns tree structure with children', () => {
      nav.addNode({ id: 'root', label: 'Root' });
      nav.addNode({ id: 'child', label: 'Child', parentId: 'root' });
      const tree = nav.getTree();
      expect(tree).toHaveLength(1);
      expect(tree[0].id).toBe('root');
      expect(tree[0].children).toHaveLength(1);
      expect(tree[0].children[0].id).toBe('child');
    });

    test('includes metadata in tree nodes', () => {
      nav.addNode({ id: 'n1', label: 'Page', metadata: { icon: 'star' } });
      const tree = nav.getTree();
      expect(tree[0].metadata.icon).toBe('star');
    });
  });

  describe('getBreadcrumb', () => {
    test('returns breadcrumb for deeply nested node', () => {
      nav.addNode({ id: 'l1', label: 'Level 1' });
      nav.addNode({ id: 'l2', label: 'Level 2', parentId: 'l1' });
      nav.addNode({ id: 'l3', label: 'Level 3', parentId: 'l2' });
      const breadcrumb = nav.getBreadcrumb('l3');
      expect(breadcrumb).toHaveLength(3);
      expect(breadcrumb[0].label).toBe('Level 1');
      expect(breadcrumb[1].label).toBe('Level 2');
      expect(breadcrumb[2].label).toBe('Level 3');
    });

    test('returns single item for root node', () => {
      nav.addNode({ id: 'root', label: 'Root' });
      const breadcrumb = nav.getBreadcrumb('root');
      expect(breadcrumb).toHaveLength(1);
    });

    test('returns empty array for non-existent node', () => {
      const breadcrumb = nav.getBreadcrumb('nonexistent');
      expect(breadcrumb).toEqual([]);
    });
  });

  describe('getDepth', () => {
    test('returns 0 for root node', () => {
      nav.addNode({ id: 'root', label: 'Root' });
      expect(nav.getDepth('root')).toBe(0);
    });

    test('returns correct depth for nested nodes', () => {
      nav.addNode({ id: 'l1', label: 'Level 1' });
      nav.addNode({ id: 'l2', label: 'Level 2', parentId: 'l1' });
      nav.addNode({ id: 'l3', label: 'Level 3', parentId: 'l2' });
      expect(nav.getDepth('l2')).toBe(1);
      expect(nav.getDepth('l3')).toBe(2);
    });

    test('returns 0 for non-existent node', () => {
      expect(nav.getDepth('nonexistent')).toBe(0);
    });
  });

  describe('flatten', () => {
    test('returns flat list with depth info', () => {
      nav.addNode({ id: 'root', label: 'Root', type: 'category' });
      nav.addNode({ id: 'child', label: 'Child', parentId: 'root', type: 'page' });
      const flat = nav.flatten();
      expect(flat).toHaveLength(2);
      expect(flat.find(n => n.id === 'root').depth).toBe(0);
      expect(flat.find(n => n.id === 'child').depth).toBe(1);
    });

    test('returns empty array for empty navigation', () => {
      expect(nav.flatten()).toEqual([]);
    });
  });
});
