class Navigation {
  constructor() {
    this.nodes = [];
    this.rootNodes = [];
  }

  addNode(nodeData) {
    const node = {
      id: nodeData.id,
      label: nodeData.label,
      type: nodeData.type || 'page',
      parentId: nodeData.parentId || null,
      order: nodeData.order || this.nodes.length,
      children: [],
      metadata: nodeData.metadata || {},
    };

    this.nodes.push(node);

    if (node.parentId) {
      const parent = this.findNode(node.parentId);
      if (parent) {
        parent.children.push(node);
        this._sortChildren(parent);
      }
    } else {
      this.rootNodes.push(node);
      this._sortNodes(this.rootNodes);
    }

    return node;
  }

  removeNode(nodeId) {
    const node = this.findNode(nodeId);
    if (!node) {
      return false;
    }

    if (node.children.length > 0) {
      for (const child of node.children) {
        child.parentId = node.parentId;
        if (node.parentId) {
          const parent = this.findNode(node.parentId);
          if (parent) {
            parent.children.push(child);
          }
        } else {
          this.rootNodes.push(child);
        }
      }
    }

    this.nodes = this.nodes.filter(n => n.id !== nodeId);
    this.rootNodes = this.rootNodes.filter(n => n.id !== nodeId);

    if (node.parentId) {
      const parent = this.findNode(node.parentId);
      if (parent) {
        parent.children = parent.children.filter(n => n.id !== nodeId);
      }
    }

    return true;
  }

  moveNode(nodeId, newParentId, order) {
    const node = this.findNode(nodeId);
    if (!node) {
      return false;
    }

    // Remove from current parent
    if (node.parentId) {
      const oldParent = this.findNode(node.parentId);
      if (oldParent) {
        oldParent.children = oldParent.children.filter(n => n.id !== nodeId);
      }
    } else {
      this.rootNodes = this.rootNodes.filter(n => n.id !== nodeId);
    }

    // Add to new parent
    node.parentId = newParentId;
    if (order !== undefined) {
      node.order = order;
    }

    if (newParentId) {
      const newParent = this.findNode(newParentId);
      if (newParent) {
        newParent.children.push(node);
        this._sortChildren(newParent);
      }
    } else {
      this.rootNodes.push(node);
      this._sortNodes(this.rootNodes);
    }

    return true;
  }

  findNode(nodeId) {
    return this.nodes.find(n => n.id === nodeId) || null;
  }

  getTree() {
    return this.rootNodes.map(node => this._buildSubtree(node));
  }

  getBreadcrumb(nodeId) {
    const breadcrumb = [];
    let current = this.findNode(nodeId);

    while (current) {
      breadcrumb.unshift({ id: current.id, label: current.label });
      current = current.parentId ? this.findNode(current.parentId) : null;
    }

    return breadcrumb;
  }

  getDepth(nodeId) {
    let depth = 0;
    let current = this.findNode(nodeId);

    while (current && current.parentId) {
      depth++;
      current = this.findNode(current.parentId);
    }

    return depth;
  }

  flatten() {
    return this.nodes.map(n => ({
      id: n.id,
      label: n.label,
      type: n.type,
      parentId: n.parentId,
      depth: this.getDepth(n.id),
    }));
  }

  _buildSubtree(node) {
    return {
      id: node.id,
      label: node.label,
      type: node.type,
      order: node.order,
      metadata: node.metadata,
      children: node.children.map(child => this._buildSubtree(child)),
    };
  }

  _sortChildren(parent) {
    parent.children.sort((a, b) => a.order - b.order);
  }

  _sortNodes(nodes) {
    nodes.sort((a, b) => a.order - b.order);
  }
}

module.exports = { Navigation };
