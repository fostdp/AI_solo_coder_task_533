let Quadtree;
if (typeof module !== 'undefined' && module.exports) {
  try {
    Quadtree = require('./quadtree.js');
  } catch (e) {
    Quadtree = null;
  }
}

class ProteinFolding {
  static DEFAULT_CONFIG = {
    hydrophobicTypes: ['H'],
    polarTypes: ['P'],
    energyHH: -1.0,
    energyPP: -0.3,
    energyHP: 0.0,
    phNeutral: 7.0,
    tempOptimal: 37.0,
    cellSize: 4,
    acceptanceThreshold: 0.5
  };

  static PRESET_SEQUENCES = {
    HYDROPHOBIC_CORE: 'HHPHHPHHPHHPHHPHHPH',
    POLAR_SURFACE: 'PPHPPHPHPPHPHPPHPHP',
    ALTERNATING: 'HPHPHPHPHPHPHPHPHPH',
    ALL_H: 'HHHHHHHHHHHHHHHHHHHH',
    ALL_P: 'PPPPPPPPPPPPPPPPPPPP',
    HELIX_LIKE: 'HHHPPPHHHPPPPPHHH'
  };

  constructor(options = {}) {
    const {
      sequence = null,
      length = 20,
      pH = 7.0,
      temperature = 37.0,
      config = {}
    } = options;

    this.config = { ...ProteinFolding.DEFAULT_CONFIG, ...config };
    this.userSequence = sequence;
    this.initialLength = length;
    
    this.sequence = [];
    this.positions = [];
    this.length = length;
    this.pH = pH;
    this.temperature = temperature;
    this.energy = 0;
    this.steps = 0;
    this.stableCount = 0;
    this.gridSize = 40;
    
    this.quadtree = null;
    this.useQuadtree = true;
    this.quadtreeRebuildCount = 0;
    this.quadtreeRebuildInterval = 20;
    this.stepsSinceLastRebuild = 0;
    
    this.initializeChain();
  }

  static validateSequence(sequence) {
    if (!sequence || typeof sequence !== 'string') {
      return { valid: false, error: '序列必须是非空字符串' };
    }
    
    const validChars = new Set(['H', 'P', 'h', 'p']);
    const invalid = [];
    
    for (let i = 0; i < sequence.length; i++) {
      if (!validChars.has(sequence[i])) {
        invalid.push({ index: i, char: sequence[i] });
      }
    }
    
    if (invalid.length > 0) {
      return { 
        valid: false, 
        error: `无效字符: ${invalid.map(i => `'${i.char}'@${i.index}`).join(', ')}` 
      };
    }
    
    if (sequence.length < 3) {
      return { valid: false, error: '序列长度至少为3' };
    }
    
    return { valid: true, length: sequence.length };
  }

  setSequence(sequence) {
    const validation = ProteinFolding.validateSequence(sequence);
    if (!validation.valid) {
      throw new Error(validation.error);
    }
    
    this.userSequence = sequence.toUpperCase();
    this.length = this.userSequence.length;
    this.initializeChain();
    return this;
  }

  setConfig(config) {
    this.config = { ...this.config, ...config };
    this.spatialCellSize = this.config.cellSize;
    this.energy = this.calculateEnergy();
    return this;
  }

  getHydrophobicCount() {
    return this.sequence.filter(type => 
      this.config.hydrophobicTypes.includes(type)
    ).length;
  }

  getPolarCount() {
    return this.sequence.filter(type => 
      this.config.polarTypes.includes(type)
    ).length;
  }

  generateSequence() {
    if (this.userSequence) {
      this.sequence = this.userSequence.split('');
      this.length = this.sequence.length;
      return this.sequence;
    }
    
    const types = [...this.config.hydrophobicTypes, ...this.config.polarTypes];
    this.sequence = [];
    for (let i = 0; i < this.length; i++) {
      this.sequence.push(types[Math.floor(Math.random() * types.length)]);
    }
    return this.sequence;
  }

  initializeChain() {
    this.generateSequence();
    this.positions = [];
    const startX = 10;
    const startY = 10;
    for (let i = 0; i < this.length; i++) {
      this.positions.push({ x: startX + i, y: startY });
    }
    this.steps = 0;
    this.stableCount = 0;
    this.quadtreeRebuildCount = 0;
    this.stepsSinceLastRebuild = 0;
    
    if (this.length > 50 && this.useQuadtree) {
      this.buildQuadtree();
    }
    
    this.energy = this.calculateEnergy();
  }

  reset(options = {}) {
    if (options.sequence !== undefined) {
      this.userSequence = options.sequence;
    }
    if (options.pH !== undefined) {
      this.pH = options.pH;
    }
    if (options.temperature !== undefined) {
      this.temperature = options.temperature;
    }
    if (options.config !== undefined) {
      this.config = { ...ProteinFolding.DEFAULT_CONFIG, ...options.config };
    }
    if (options.useQuadtree !== undefined) {
      this.useQuadtree = options.useQuadtree;
    }
    this.initializeChain();
    return this;
  }

  enableQuadtree(enable = true) {
    this.useQuadtree = enable;
    if (enable && this.length > 30) {
      this.buildQuadtree();
    }
    return this;
  }

  getQuadtreeStats() {
    if (!this.quadtree) return null;
    return {
      rebuildCount: this.quadtreeRebuildCount,
      stats: this.quadtree.getStats()
    };
  }

  setpH(pH) {
    this.pH = pH;
    return this;
  }

  setTemperature(temp) {
    this.temperature = temp;
    return this;
  }

  buildQuadtree() {
    if (!this.useQuadtree || !Quadtree) return;
    
    this.quadtree = Quadtree.createFromPoints(this.positions);
    for (let i = 0; i < this.positions.length; i++) {
      const pos = this.positions[i];
      this.quadtree.insert({
        x: pos.x,
        y: pos.y,
        width: 1,
        height: 1
      }, { index: i });
    }
    this.quadtreeRebuildCount++;
  }

  isOccupied(x, y, excludeIndex = -1) {
    if (this.useQuadtree && this.quadtree) {
      const collision = this.quadtree.findCollision(
        { x, y, width: 1, height: 1 },
        excludeIndex
      );
      return collision !== null;
    }
    
    for (let i = 0; i < this.positions.length; i++) {
      if (i !== excludeIndex && this.positions[i].x === x && this.positions[i].y === y) {
        return true;
      }
    }
    return false;
  }

  getNeighborPositions(pos) {
    const directions = [
      { dx: 0, dy: -1 },
      { dx: 1, dy: 0 },
      { dx: 0, dy: 1 },
      { dx: -1, dy: 0 }
    ];
    return directions.map(d => ({ x: pos.x + d.dx, y: pos.y + d.dy }));
  }

  calculateEnergy() {
    let energy = 0;
    const pHCharge = this.calculateChargeEffect(this.pH);
    
    if (this.length > 50 && this.useQuadtree && !this.quadtree) {
      this.buildQuadtree();
    }
    
    for (let i = 0; i < this.length; i++) {
      const posI = this.positions[i];
      
      if (this.useQuadtree && this.quadtree) {
        const nearby = this.quadtree.queryNearby(posI, 2);
        const nearbyIndices = nearby.map(obj => obj.data ? obj.data.index : -1);
        
        for (const j of nearbyIndices) {
          if (j > i && Math.abs(i - j) > 1) {
            const dist = Math.abs(posI.x - this.positions[j].x) +
                         Math.abs(posI.y - this.positions[j].y);
            if (dist === 1) {
              energy += this.calculatePairEnergy(i, j, pHCharge);
            }
          }
        }
      } else {
        for (let j = i + 1; j < this.length; j++) {
          if (Math.abs(i - j) > 1) {
            const dist = Math.abs(posI.x - this.positions[j].x) +
                         Math.abs(posI.y - this.positions[j].y);
            if (dist === 1) {
              energy += this.calculatePairEnergy(i, j, pHCharge);
            }
          }
        }
      }
    }
    
    const tempFactor = Math.abs(this.temperature - 37) * 0.05;
    energy += tempFactor;
    return energy;
  }

  getSpatialNeighbors(x, y) {
    const neighbors = [];
    const cellX = Math.floor(x / this.spatialCellSize);
    const cellY = Math.floor(y / this.spatialCellSize);
    
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        const key = `${cellX + dx},${cellY + dy}`;
        const cell = this.spatialGrid.get(key);
        if (cell) {
          neighbors.push(...cell);
        }
      }
    }
    return neighbors;
  }

  calculatePairEnergy(i, j, pHCharge) {
    const typeI = this.sequence[i];
    const typeJ = this.sequence[j];
    const { hydrophobicTypes, polarTypes, energyHH, energyPP, energyHP } = this.config;
    
    const isI_H = hydrophobicTypes.includes(typeI);
    const isJ_H = hydrophobicTypes.includes(typeJ);
    const isI_P = polarTypes.includes(typeI);
    const isJ_P = polarTypes.includes(typeJ);
    
    if (isI_H && isJ_H) {
      const phFactor = Math.max(0.2, 1 - pHCharge * 0.15);
      return energyHH * phFactor;
    } else if (isI_P && isJ_P) {
      const phFactor = 1 + pHCharge * 0.1;
      return energyPP * phFactor;
    } else if ((isI_H && isJ_P) || (isI_P && isJ_H)) {
      if (pHCharge > 0.5) {
        return energyHP + 0.2 * pHCharge;
      }
      return energyHP;
    }
    return 0;
  }

  calculateChargeEffect(pH) {
    if (pH <= 3) {
      return 2.5 + (3 - pH) * 0.8;
    } else if (pH < 7) {
      return (7 - pH) * 0.6;
    } else if (pH === 7) {
      return 0;
    } else if (pH <= 10) {
      return (pH - 7) * 0.6;
    } else {
      return 1.8 + (pH - 10) * 0.7;
    }
  }

  getValidMoves(index) {
    const moves = [];
    const pos = this.positions[index];
    
    if (index === 0 || index === this.length - 1) {
      const neighborIdx = index === 0 ? 1 : this.length - 2;
      const neighbor = this.positions[neighborIdx];
      const neighbors = this.getNeighborPositions(neighbor);
      for (const n of neighbors) {
        if (!this.isOccupied(n.x, n.y, index)) {
          moves.push(n);
        }
      }
    }
    
    if (index > 0 && index < this.length - 1) {
      const prev = this.positions[index - 1];
      const next = this.positions[index + 1];
      const prevNeighbors = this.getNeighborPositions(prev);
      const nextNeighbors = this.getNeighborPositions(next);
      
      for (const pn of prevNeighbors) {
        for (const nn of nextNeighbors) {
          if (pn.x === nn.x && pn.y === nn.y) {
            if (!this.isOccupied(pn.x, pn.y, index)) {
              moves.push(pn);
            }
          }
        }
      }
    }
    
    if (index > 1 && index < this.length - 2) {
      const prev = this.positions[index - 1];
      const next = this.positions[index + 1];
      const dist = Math.abs(prev.x - next.x) + Math.abs(prev.y - next.y);
      if (dist === 2) {
        const candidates = [
          { x: prev.x, y: next.y },
          { x: next.x, y: prev.y }
        ];
        for (const c of candidates) {
          if (!this.isOccupied(c.x, c.y, index)) {
            const oldPos = this.positions[index];
            this.positions[index] = c;
            let valid = true;
            for (let i = 0; i < this.length - 1; i++) {
              const d = Math.abs(this.positions[i].x - this.positions[i+1].x) +
                        Math.abs(this.positions[i].y - this.positions[i+1].y);
              if (d !== 1) valid = false;
            }
            this.positions[index] = oldPos;
            if (valid) moves.push(c);
          }
        }
      }
    }
    
    return moves;
  }

  monteCarloStep() {
    if (this.length < 3) return false;
    
    this.stepsSinceLastRebuild++;
    if (this.stepsSinceLastRebuild >= this.quadtreeRebuildInterval) {
      this.stepsSinceLastRebuild = 0;
      if (this.length > 50 && this.useQuadtree) {
        this.buildQuadtree();
      }
    }
    
    const index = Math.floor(Math.random() * this.length);
    const moves = this.getValidMoves(index);
    
    if (moves.length === 0) return false;
    
    const move = moves[Math.floor(Math.random() * moves.length)];
    const current = this.positions[index];
    const oldPos = { x: current.x, y: current.y };
    const oldEnergy = this.energy;
    
    current.x = move.x;
    current.y = move.y;
    
    const newEnergy = this.calculateEnergy();
    const deltaE = newEnergy - oldEnergy;
    
    const kT = 0.5 + (this.temperature / 150);
    
    if (deltaE < 0 || Math.random() < Math.exp(-deltaE / kT)) {
      this.energy = newEnergy;
      this.steps++;
      return true;
    } else {
      current.x = oldPos.x;
      current.y = oldPos.y;
      return false;
    }
  }

  fold() {
    let accepted = 0;
    const attemptsPerStep = this.length > 50 ? 10 : 20;
    
    for (let i = 0; i < attemptsPerStep; i++) {
      if (this.monteCarloStep()) {
        accepted++;
      }
    }
    if (accepted === 0) {
      this.stableCount++;
    } else {
      this.stableCount = 0;
    }
    return accepted > 0;
  }

  isStable() {
    return this.stableCount >= 50;
  }

  calculateScore() {
    const stabilityScore = Math.max(0, -this.energy * 100);
    const speedScore = Math.max(0, 1000 - this.steps);
    const score = Math.floor(stabilityScore * 0.6 + speedScore * 0.4);
    return {
      total: score,
      stability: Math.floor(stabilityScore),
      speed: Math.floor(speedScore),
      energy: this.energy,
      steps: this.steps
    };
  }

  getPositions() {
    return this.positions.map((pos, i) => ({
      x: pos.x,
      y: pos.y,
      type: this.sequence[i]
    }));
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = ProteinFolding;
}
