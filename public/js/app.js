class ProteinFoldingApp {
  constructor() {
    this.canvas = document.getElementById('gameCanvas');
    this.renderer = new Renderer(this.canvas);
    this.protein = new ProteinFolding(20);
    this.animation = new AnimationEngine();
    this.simulationId = null;
    this.hoveredIndex = -1;
    this.currentSequence = null;
    this.init();
  }

  init() {
    this.setupUI();
    this.setupAnimation();
    this.setupEventListeners();
    this.updateSequenceStats();
    this.render();
    this.loadHistory();
  }

  setupUI() {
    this.sequenceInput = document.getElementById('sequenceInput');
    this.seqLength = document.getElementById('seqLength');
    this.hCount = document.getElementById('hCount');
    this.pCount = document.getElementById('pCount');
    this.applySequenceBtn = document.getElementById('applySequenceBtn');
    this.clearSequenceBtn = document.getElementById('clearSequenceBtn');
    this.sequenceError = document.getElementById('sequenceError');
    this.presetButtons = document.querySelectorAll('.btn-preset');
    
    this.phSlider = document.getElementById('phSlider');
    this.phValue = document.getElementById('phValue');
    this.tempSlider = document.getElementById('tempSlider');
    this.tempValue = document.getElementById('tempValue');
    this.speedSlider = document.getElementById('speedSlider');
    this.speedValue = document.getElementById('speedValue');
    this.startBtn = document.getElementById('startBtn');
    this.pauseBtn = document.getElementById('pauseBtn');
    this.resetBtn = document.getElementById('resetBtn');
    this.energyDisplay = document.getElementById('energy');
    this.stepsDisplay = document.getElementById('steps');
    this.statusDisplay = document.getElementById('status');
    this.scoreDisplay = document.getElementById('score');
    this.stabilityDisplay = document.getElementById('stabilityScore');
    this.speedScoreDisplay = document.getElementById('speedScore');
    this.sequenceDisplay = document.getElementById('sequenceDisplay');
    this.historyTable = document.getElementById('historyTable');
    
    this.sequenceInput.value = this.protein.sequence.join('');
    this.updateSequenceDisplay();
  }

  setupAnimation() {
    this.animation.onFrame = () => {
      this.protein.fold();
      this.updateDisplay();
      this.render();
      if (this.protein.isStable()) {
        this.onFoldingComplete();
        return false;
      }
      return true;
    };
    this.animation.onComplete = () => {
      this.statusDisplay.textContent = '折叠完成';
      this.startBtn.disabled = false;
      this.pauseBtn.disabled = true;
    };
  }

  setupEventListeners() {
    this.sequenceInput.addEventListener('input', (e) => {
      this.updateSequenceStats(e.target.value);
    });
    
    this.applySequenceBtn.addEventListener('click', () => {
      this.applySequence();
    });
    
    this.clearSequenceBtn.addEventListener('click', () => {
      this.sequenceInput.value = '';
      this.updateSequenceStats('');
      this.hideError();
    });
    
    this.presetButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        const preset = btn.dataset.preset;
        this.applyPreset(preset);
      });
    });
    
    this.phSlider.addEventListener('input', (e) => {
      const ph = parseFloat(e.target.value);
      this.phValue.textContent = ph.toFixed(1);
      this.protein.setpH(ph);
      this.updateDisplay();
    });
    this.tempSlider.addEventListener('input', (e) => {
      const temp = parseFloat(e.target.value);
      this.tempValue.textContent = temp.toFixed(0);
      this.protein.setTemperature(temp);
      this.updateDisplay();
    });
    this.speedSlider.addEventListener('input', (e) => {
      const speed = parseInt(e.target.value);
      this.speedValue.textContent = speed;
      this.animation.setSpeed(speed);
    });
    this.startBtn.addEventListener('click', () => this.startFolding());
    this.pauseBtn.addEventListener('click', () => this.pauseFolding());
    this.resetBtn.addEventListener('click', () => this.resetFolding());
    this.canvas.addEventListener('mousemove', (e) => this.handleMouseMove(e));
    this.canvas.addEventListener('mouseleave', () => {
      this.hoveredIndex = -1;
      this.render();
    });
  }

  updateSequenceStats(input = null) {
    const value = input !== null ? input : this.protein.sequence.join('');
    const hCount = (value.match(/[Hh]/g) || []).length;
    const pCount = (value.match(/[Pp]/g) || []).length;
    
    this.seqLength.textContent = value.length;
    this.hCount.textContent = hCount;
    this.pCount.textContent = pCount;
  }

  applyPreset(preset) {
    this.hideError();
    
    if (preset === 'RANDOM') {
      const length = 20;
      let seq = '';
      for (let i = 0; i < length; i++) {
        seq += Math.random() > 0.5 ? 'H' : 'P';
      }
      this.sequenceInput.value = seq;
      this.updateSequenceStats(seq);
      return;
    }
    
    const presetSequence = ProteinFolding.PRESET_SEQUENCES[preset];
    if (presetSequence) {
      this.sequenceInput.value = presetSequence;
      this.updateSequenceStats(presetSequence);
    }
  }

  applySequence() {
    const sequence = this.sequenceInput.value.trim();
    
    if (!sequence) {
      this.showError('请输入氨基酸序列');
      return;
    }
    
    const validation = ProteinFolding.validateSequence(sequence);
    if (!validation.valid) {
      this.showError(validation.error);
      return;
    }
    
    this.hideError();
    
    try {
      this.pauseFolding();
      this.protein.setSequence(sequence);
      this.currentSequence = sequence;
      this.scoreDisplay.textContent = '-';
      this.stabilityDisplay.textContent = '-';
      this.speedScoreDisplay.textContent = '-';
      this.statusDisplay.textContent = '序列已更新';
      this.updateDisplay();
      this.updateSequenceDisplay();
      this.render();
    } catch (error) {
      this.showError(error.message);
    }
  }

  showError(message) {
    this.sequenceError.textContent = message;
    this.sequenceError.style.display = 'block';
  }

  hideError() {
    this.sequenceError.style.display = 'none';
  }

  handleMouseMove(e) {
    const rect = this.canvas.getBoundingClientRect();
    const gridPos = this.renderer.getGridPosition(e.clientX, e.clientY, rect);
    const positions = this.protein.getPositions();
    let foundIndex = -1;
    for (let i = 0; i < positions.length; i++) {
      if (positions[i].x === gridPos.x && positions[i].y === gridPos.y) {
        foundIndex = i;
        break;
      }
    }
    if (foundIndex !== this.hoveredIndex) {
      this.hoveredIndex = foundIndex;
      this.render();
    }
  }

  sanitizeFloat(value, defaultValue = 0) {
    if (typeof value !== 'number') return defaultValue;
    if (!isFinite(value) || isNaN(value)) return defaultValue;
    return value;
  }

  async startFolding() {
    try {
      const pH = this.sanitizeFloat(parseFloat(this.phSlider.value), 7);
      const temperature = this.sanitizeFloat(parseFloat(this.tempSlider.value), 37);
      
      const response = await fetch('/api/simulations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sequence: this.protein.sequence.join(''),
          ph: pH,
          temperature: temperature
        })
      });
      const data = await response.json();
      this.simulationId = data.id;
    } catch (error) {
      console.error('创建模拟记录失败:', error);
    }
    this.statusDisplay.textContent = '折叠中...';
    this.startBtn.disabled = true;
    this.pauseBtn.disabled = false;
    this.animation.start();
  }

  pauseFolding() {
    this.statusDisplay.textContent = '已暂停';
    this.startBtn.disabled = false;
    this.pauseBtn.disabled = true;
    this.animation.pause();
  }

  async resetFolding() {
    this.animation.reset();
    
    if (this.currentSequence) {
      this.protein.setSequence(this.currentSequence);
    } else {
      this.protein.initializeChain();
      this.sequenceInput.value = this.protein.sequence.join('');
    }
    
    this.simulationId = null;
    this.statusDisplay.textContent = '准备就绪';
    this.startBtn.disabled = false;
    this.pauseBtn.disabled = true;
    this.scoreDisplay.textContent = '-';
    this.stabilityDisplay.textContent = '-';
    this.speedScoreDisplay.textContent = '-';
    this.updateSequenceStats();
    this.updateSequenceDisplay();
    this.updateDisplay();
    this.render();
    await this.loadHistory();
  }

  async onFoldingComplete() {
    const scoreData = this.protein.calculateScore();
    this.scoreDisplay.textContent = scoreData.total;
    this.stabilityDisplay.textContent = scoreData.stability;
    this.speedScoreDisplay.textContent = scoreData.speed;
    if (this.simulationId) {
      try {
        const safeScore = this.sanitizeFloat(scoreData.total, 0);
        const safeEnergy = this.sanitizeFloat(scoreData.energy, 0);
        const safeSteps = this.sanitizeFloat(scoreData.steps, 0);
        
        await fetch(`/api/simulations/${this.simulationId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            score: safeScore,
            energy: safeEnergy,
            steps: safeSteps
          })
        });
      } catch (error) {
        console.error('更新模拟结果失败:', error);
      }
    }
    await this.loadHistory();
  }

  updateDisplay() {
    this.energyDisplay.textContent = this.protein.energy.toFixed(2);
    this.stepsDisplay.textContent = this.protein.steps;
  }

  updateSequenceDisplay() {
    this.sequenceDisplay.textContent = this.protein.sequence.join(' ');
  }

  render() {
    const positions = this.protein.getPositions();
    this.renderer.render(positions, this.hoveredIndex);
  }

  async loadHistory() {
    try {
      const response = await fetch('/api/simulations?limit=10');
      const history = await response.json();
      this.renderHistory(history);
    } catch (error) {
      console.error('加载历史记录失败:', error);
    }
  }

  renderHistory(history) {
    if (history.length === 0) {
      this.historyTable.innerHTML = '<tr><td colspan="5" style="text-align: center; color: #95a5a6;">暂无记录</td></tr>';
      return;
    }
    this.historyTable.innerHTML = history.map((sim, index) => `
      <tr>
        <td>#${sim.id}</td>
        <td>pH ${sim.ph}<br>${sim.temperature}°C</td>
        <td>${sim.score !== null ? sim.score : '-'}</td>
        <td>${sim.steps !== null ? sim.steps : '-'}</td>
        <td>${this.formatDate(sim.created_at)}</td>
      </tr>
    `).join('');
  }

  formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('zh-CN', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  }
}

document.addEventListener('DOMContentLoaded', () => {
  new ProteinFoldingApp();
});
