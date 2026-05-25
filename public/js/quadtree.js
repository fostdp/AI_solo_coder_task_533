class Quadtree {
  constructor(bounds, maxObjects = 10, maxLevels = 4, level = 0) {
    this.bounds = bounds;
    this.maxObjects = maxObjects;
    this.maxLevels = maxLevels;
    this.level = level;
    this.objects = [];
    this.nodes = [];
  }

  static createFromPoints(points, padding = 5) {
    if (points.length === 0) {
      return new Quadtree({ x: 0, y: 0, width: 100, height: 100 });
    }

    let minX = Infinity, minY = Infinity;
    let maxX = -Infinity, maxY = -Infinity;

    for (const point of points) {
      minX = Math.min(minX, point.x);
      minY = Math.min(minY, point.y);
      maxX = Math.max(maxX, point.x);
      maxY = Math.max(maxY, point.y);
    }

    const bounds = {
      x: minX - padding,
      y: minY - padding,
      width: (maxX - minX) + padding * 2,
      height: (maxY - minY) + padding * 2
    };

    return new Quadtree(bounds);
  }

  split() {
    const nextLevel = this.level + 1;
    const subWidth = this.bounds.width / 2;
    const subHeight = this.bounds.height / 2;
    const x = this.bounds.x;
    const y = this.bounds.y;

    this.nodes[0] = new Quadtree({
      x: x + subWidth,
      y: y,
      width: subWidth,
      height: subHeight
    }, this.maxObjects, this.maxLevels, nextLevel);

    this.nodes[1] = new Quadtree({
      x: x,
      y: y,
      width: subWidth,
      height: subHeight
    }, this.maxObjects, this.maxLevels, nextLevel);

    this.nodes[2] = new Quadtree({
      x: x,
      y: y + subHeight,
      width: subWidth,
      height: subHeight
    }, this.maxObjects, this.maxLevels, nextLevel);

    this.nodes[3] = new Quadtree({
      x: x + subWidth,
      y: y + subHeight,
      width: subWidth,
      height: subHeight
    }, this.maxObjects, this.maxLevels, nextLevel);
  }

  getIndex(rect) {
    let index = -1;
    const verticalMidpoint = this.bounds.x + this.bounds.width / 2;
    const horizontalMidpoint = this.bounds.y + this.bounds.height / 2;

    const topQuadrant = rect.y < horizontalMidpoint && rect.y + rect.height < horizontalMidpoint;
    const bottomQuadrant = rect.y > horizontalMidpoint;

    if (rect.x < verticalMidpoint && rect.x + rect.width < verticalMidpoint) {
      if (topQuadrant) index = 1;
      else if (bottomQuadrant) index = 2;
    } else if (rect.x > verticalMidpoint) {
      if (topQuadrant) index = 0;
      else if (bottomQuadrant) index = 3;
    }

    return index;
  }

  insert(rect, data = null) {
    const obj = { ...rect, data };

    if (this.nodes.length) {
      const index = this.getIndex(obj);
      if (index !== -1) {
        this.nodes[index].insert(obj);
        return;
      }
    }

    this.objects.push(obj);

    if (this.objects.length > this.maxObjects && this.level < this.maxLevels) {
      if (!this.nodes.length) this.split();

      let i = 0;
      while (i < this.objects.length) {
        const index = this.getIndex(this.objects[i]);
        if (index !== -1) {
          this.nodes[index].insert(this.objects.splice(i, 1)[0]);
        } else {
          i++;
        }
      }
    }
  }

  retrieve(rect, result = []) {
    const index = this.getIndex(rect);

    if (index !== -1 && this.nodes.length) {
      this.nodes[index].retrieve(rect, result);
    }

    result.push(...this.objects);
    return result;
  }

  queryNearby(point, radius = 1) {
    const searchRect = {
      x: point.x - radius,
      y: point.y - radius,
      width: radius * 2,
      height: radius * 2
    };

    const candidates = this.retrieve(searchRect);
    const nearby = [];

    for (const obj of candidates) {
      const dist = Math.abs(point.x - obj.x) + Math.abs(point.y - obj.y);
      if (dist <= radius * 2) {
        nearby.push(obj);
      }
    }

    return nearby;
  }

  findCollision(rect, excludeIndex = -1) {
    const nearby = this.queryNearby(rect, 2);
    for (const obj of nearby) {
      if (obj.data && obj.data.index !== excludeIndex) {
        if (rect.x === obj.x && rect.y === obj.y) {
          return obj;
        }
      }
    }
    return null;
  }

  clear() {
    this.objects = [];
    for (let i = 0; i < this.nodes.length; i++) {
      if (this.nodes[i]) this.nodes[i].clear();
    }
    this.nodes = [];
  }

  getAllObjects(result = []) {
    result.push(...this.objects);
    for (const node of this.nodes) {
      node.getAllObjects(result);
    }
    return result;
  }

  getStats() {
    const stats = {
      level: this.level,
      objectCount: this.objects.length,
      nodeCount: this.nodes.length,
      children: []
    };

    for (const node of this.nodes) {
      stats.children.push(node.getStats());
    }

    return stats;
  }

  static benchmark(count = 1000) {
    const points = [];
    for (let i = 0; i < count; i++) {
      points.push({ x: Math.random() * 100, y: Math.random() * 100, index: i });
    }

    const qtStart = performance.now();
    const qt = Quadtree.createFromPoints(points);
    for (const p of points) {
      qt.insert({ x: p.x, y: p.y, width: 1, height: 1 }, { index: p.index });
    }

    let qtHits = 0;
    for (const p of points) {
      const nearby = qt.queryNearby(p, 2);
      qtHits += nearby.length;
    }
    const qtTime = performance.now() - qtStart;

    const bruteStart = performance.now();
    let bruteHits = 0;
    for (const p1 of points) {
      for (const p2 of points) {
        const dist = Math.abs(p1.x - p2.x) + Math.abs(p1.y - p2.y);
        if (dist <= 2) bruteHits++;
      }
    }
    const bruteTime = performance.now() - bruteStart;

    return {
      quadtreeTime: qtTime,
      bruteForceTime: bruteTime,
      speedup: bruteTime / qtTime,
      qtHits,
      bruteHits,
      accuracy: Math.min(qtHits, bruteHits) / Math.max(qtHits, bruteHits)
    };
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = Quadtree;
}
