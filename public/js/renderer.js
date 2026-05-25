class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.cellSize = 35;
    this.offsetX = 50;
    this.offsetY = 50;
    this.colors = {
      H: '#ff6b6b',
      P: '#4ecdc4',
      bond: '#45b7d1',
      grid: '#2d3436',
      background: '#1a1a2e'
    };
  }

  clear() {
    this.ctx.fillStyle = this.colors.background;
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
  }

  drawGrid() {
    this.ctx.strokeStyle = this.colors.grid;
    this.ctx.lineWidth = 0.5;
    this.ctx.globalAlpha = 0.3;
    for (let x = 0; x <= this.canvas.width; x += this.cellSize) {
      this.ctx.beginPath();
      this.ctx.moveTo(x, 0);
      this.ctx.lineTo(x, this.canvas.height);
      this.ctx.stroke();
    }
    for (let y = 0; y <= this.canvas.height; y += this.cellSize) {
      this.ctx.beginPath();
      this.ctx.moveTo(0, y);
      this.ctx.lineTo(this.canvas.width, y);
      this.ctx.stroke();
    }
    this.ctx.globalAlpha = 1;
  }

  drawBonds(positions) {
    this.ctx.strokeStyle = this.colors.bond;
    this.ctx.lineWidth = 4;
    this.ctx.lineCap = 'round';
    for (let i = 0; i < positions.length - 1; i++) {
      const x1 = this.offsetX + positions[i].x * this.cellSize;
      const y1 = this.offsetY + positions[i].y * this.cellSize;
      const x2 = this.offsetX + positions[i + 1].x * this.cellSize;
      const y2 = this.offsetY + positions[i + 1].y * this.cellSize;
      this.ctx.beginPath();
      this.ctx.moveTo(x1, y1);
      this.ctx.lineTo(x2, y2);
      this.ctx.stroke();
    }
  }

  drawAminoAcid(x, y, type, index, isHovered = false) {
    const centerX = this.offsetX + x * this.cellSize;
    const centerY = this.offsetY + y * this.cellSize;
    const radius = isHovered ? 16 : 14;
    const gradient = this.ctx.createRadialGradient(centerX - 3, centerY - 3, 0, centerX, centerY, radius);
    if (type === 'H') {
      gradient.addColorStop(0, '#ff8a8a');
      gradient.addColorStop(1, this.colors.H);
    } else {
      gradient.addColorStop(0, '#6eeee5');
      gradient.addColorStop(1, this.colors.P);
    }
    this.ctx.beginPath();
    this.ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
    this.ctx.fillStyle = gradient;
    this.ctx.fill();
    this.ctx.strokeStyle = '#ffffff';
    this.ctx.lineWidth = 2;
    this.ctx.stroke();
    this.ctx.fillStyle = '#ffffff';
    this.ctx.font = 'bold 12px Arial';
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
    this.ctx.fillText(type, centerX, centerY);
    this.ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    this.ctx.font = '10px Arial';
    this.ctx.fillText(index + 1, centerX, centerY + 22);
  }

  drawChain(positions, hoveredIndex = -1) {
    this.drawBonds(positions);
    positions.forEach((pos, i) => {
      this.drawAminoAcid(pos.x, pos.y, pos.type, i, i === hoveredIndex);
    });
  }

  drawLegend() {
    const startX = this.canvas.width - 120;
    const startY = 30;
    this.ctx.fillStyle = '#ffffff';
    this.ctx.font = 'bold 14px Arial';
    this.ctx.textAlign = 'left';
    this.ctx.fillText('氨基酸类型', startX, startY);
    this.ctx.beginPath();
    this.ctx.arc(startX + 10, startY + 25, 10, 0, Math.PI * 2);
    this.ctx.fillStyle = this.colors.H;
    this.ctx.fill();
    this.ctx.strokeStyle = '#ffffff';
    this.ctx.lineWidth = 1;
    this.ctx.stroke();
    this.ctx.fillStyle = '#ffffff';
    this.ctx.font = '12px Arial';
    this.ctx.fillText('H - 疏水', startX + 25, startY + 29);
    this.ctx.beginPath();
    this.ctx.arc(startX + 10, startY + 50, 10, 0, Math.PI * 2);
    this.ctx.fillStyle = this.colors.P;
    this.ctx.fill();
    this.ctx.strokeStyle = '#ffffff';
    this.ctx.stroke();
    this.ctx.fillStyle = '#ffffff';
    this.ctx.fillText('P - 亲水', startX + 25, startY + 54);
  }

  render(positions, hoveredIndex = -1) {
    this.clear();
    this.drawGrid();
    this.drawChain(positions, hoveredIndex);
    this.drawLegend();
  }

  getGridPosition(clientX, clientY, rect) {
    const x = Math.floor((clientX - rect.left - this.offsetX) / this.cellSize);
    const y = Math.floor((clientY - rect.top - this.offsetY) / this.cellSize);
    return { x, y };
  }
}
