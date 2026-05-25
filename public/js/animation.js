class AnimationEngine {
  constructor() {
    this.isRunning = false;
    this.animationId = null;
    this.lastTime = 0;
    this.frameDelay = 50;
    this.onFrame = null;
    this.onComplete = null;
  }

  start() {
    if (this.isRunning) return;
    this.isRunning = true;
    this.lastTime = performance.now();
    this.loop();
  }

  pause() {
    this.isRunning = false;
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }
  }

  reset() {
    this.pause();
  }

  loop() {
    if (!this.isRunning) return;
    const currentTime = performance.now();
    const deltaTime = currentTime - this.lastTime;
    if (deltaTime >= this.frameDelay) {
      if (this.onFrame) {
        const shouldContinue = this.onFrame();
        if (!shouldContinue) {
          this.pause();
          if (this.onComplete) {
            this.onComplete();
          }
          return;
        }
      }
      this.lastTime = currentTime;
    }
    this.animationId = requestAnimationFrame(() => this.loop());
  }

  setSpeed(speed) {
    this.frameDelay = Math.max(10, 200 - speed * 10);
  }
}
