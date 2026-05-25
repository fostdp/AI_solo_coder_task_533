const ProteinFolding = require('../public/js/hp-model.js');
const Quadtree = require('../public/js/quadtree.js');

class QuadtreePerformanceTest {
  constructor() {
    this.results = [];
  }

  measureTime(fn, iterations = 1) {
    const start = performance.now();
    for (let i = 0; i < iterations; i++) {
      fn();
    }
    const end = performance.now();
    return (end - start) / iterations;
  }

  async testCollisionDetectionPerformance() {
    console.log('\n⚡ 测试碰撞检测性能 (四叉树 vs 暴力搜索)\n');
    
    const lengths = [20, 50, 100, 200, 500];
    const iterations = 100;

    for (const length of lengths) {
      console.log(`\n  测试长度: ${length}`);
      
      const proteinQt = new ProteinFolding({ length, useQuadtree: true });
      const proteinBrute = new ProteinFolding({ length, useQuadtree: false });
      
      proteinQt.buildQuadtree();
      
      const qtTime = this.measureTime(() => {
        for (let i = 0; i < iterations; i++) {
          const pos = proteinQt.positions[i % length];
          proteinQt.isOccupied(pos.x, pos.y);
        }
      }, 10);
      
      const bruteTime = this.measureTime(() => {
        for (let i = 0; i < iterations; i++) {
          const pos = proteinBrute.positions[i % length];
          proteinBrute.isOccupied(pos.x, pos.y);
        }
      }, 10);

      const speedup = bruteTime / qtTime;
      
      console.log(`    四叉树:     ${qtTime.toFixed(4)}ms/100次查询`);
      console.log(`    暴力搜索:   ${bruteTime.toFixed(4)}ms/100次查询`);
      console.log(`    加速比:     ${speedup.toFixed(2)}x`);

      this.results.push({
        test: 'collision_detection',
        length,
        quadtreeTime: qtTime,
        bruteForceTime: bruteTime,
        speedup
      });
    }
  }

  async testEnergyCalculationPerformance() {
    console.log('\n🔋 测试能量计算性能 (四叉树优化)\n');
    
    const lengths = [20, 50, 100, 200];
    const iterations = 50;

    for (const length of lengths) {
      console.log(`\n  测试长度: ${length}`);
      
      const proteinQt = new ProteinFolding({ length, useQuadtree: true });
      const proteinBrute = new ProteinFolding({ length, useQuadtree: false });
      
      proteinQt.buildQuadtree();
      
      const qtTime = this.measureTime(() => {
        for (let i = 0; i < iterations; i++) {
          proteinQt.calculateEnergy();
        }
      }, 5);
      
      const bruteTime = this.measureTime(() => {
        for (let i = 0; i < iterations; i++) {
          proteinBrute.calculateEnergy();
        }
      }, 5);

      const speedup = bruteTime / qtTime;
      
      console.log(`    四叉树优化: ${qtTime.toFixed(4)}ms/50次计算`);
      console.log(`    普通计算:   ${bruteTime.toFixed(4)}ms/50次计算`);
      console.log(`    加速比:     ${speedup.toFixed(2)}x`);

      this.results.push({
        test: 'energy_calculation',
        length,
        quadtreeTime: qtTime,
        bruteForceTime: bruteTime,
        speedup
      });
    }
  }

  async testFoldingSimulationPerformance() {
    console.log('\n🧬 测试完整折叠模拟性能\n');
    
    const lengths = [20, 50, 100];
    const foldSteps = 200;

    for (const length of lengths) {
      console.log(`\n  测试长度: ${length}, 折叠步数: ${foldSteps}`);
      
      const proteinQt = new ProteinFolding({ length, useQuadtree: true });
      const proteinBrute = new ProteinFolding({ length, useQuadtree: false });
      
      const qtTime = this.measureTime(() => {
        for (let i = 0; i < foldSteps; i++) {
          proteinQt.fold();
        }
      }, 3);
      
      const bruteTime = this.measureTime(() => {
        for (let i = 0; i < foldSteps; i++) {
          proteinBrute.fold();
        }
      }, 3);

      const speedup = bruteTime / qtTime;
      
      console.log(`    四叉树优化: ${qtTime.toFixed(4)}ms/完整模拟`);
      console.log(`    普通模拟:   ${bruteTime.toFixed(4)}ms/完整模拟`);
      console.log(`    加速比:     ${speedup.toFixed(2)}x`);
      console.log(`    最终能量差: ${(proteinQt.energy - proteinBrute.energy).toFixed(4)}`);

      this.results.push({
        test: 'full_simulation',
        length,
        quadtreeTime: qtTime,
        bruteForceTime: bruteTime,
        speedup,
        energyDiff: proteinQt.energy - proteinBrute.energy
      });
    }
  }

  async testQuadtreeBaseline() {
    console.log('\n🌲 四叉树基准性能测试\n');
    
    const counts = [100, 500, 1000, 2000];
    
    for (const count of counts) {
      const points = [];
      for (let i = 0; i < count; i++) {
        points.push({ x: Math.random() * 100, y: Math.random() * 100 });
      }

      const buildTime = this.measureTime(() => {
        const qt = Quadtree.createFromPoints(points);
        for (const p of points) {
          qt.insert({ x: p.x, y: p.y, width: 1, height: 1 });
        }
      }, 3);

      const queryTime = this.measureTime(() => {
        const qt = Quadtree.createFromPoints(points);
        for (const p of points) {
          qt.insert({ x: p.x, y: p.y, width: 1, height: 1 });
        }
        for (let i = 0; i < 100; i++) {
          const randomPoint = points[Math.floor(Math.random() * points.length)];
          qt.queryNearby(randomPoint, 2);
        }
      }, 3);

      console.log(`  点数: ${count}`);
      console.log(`    构建 + 插入: ${buildTime.toFixed(4)}ms`);
      console.log(`    100次查询:  ${queryTime.toFixed(4)}ms`);
    }
  }

  printSummary() {
    console.log('\n' + '='.repeat(70));
    console.log('📊 四叉树性能测试总结');
    console.log('='.repeat(70));

    const byTest = {};
    for (const result of this.results) {
      if (!byTest[result.test]) {
        byTest[result.test] = [];
      }
      byTest[result.test].push(result);
    }

    for (const [testName, testResults] of Object.entries(byTest)) {
      console.log(`\n📌 ${testName}:`);
      const avgSpeedup = testResults.reduce((sum, r) => sum + r.speedup, 0) / testResults.length;
      const maxSpeedup = Math.max(...testResults.map(r => r.speedup));
      
      console.log(`  平均加速比: ${avgSpeedup.toFixed(2)}x`);
      console.log(`  最大加速比: ${maxSpeedup.toFixed(2)}x`);
      
      testResults.forEach(r => {
        console.log(`    N=${r.length}: ${r.speedup.toFixed(2)}x`);
      });
    }

    console.log('\n' + '='.repeat(70));

    return {
      results: this.results,
      summary: Object.entries(byTest).map(([testName, testResults]) => ({
        testName,
        avgSpeedup: testResults.reduce((sum, r) => sum + r.speedup, 0) / testResults.length,
        maxSpeedup: Math.max(...testResults.map(r => r.speedup))
      }))
    };
  }
}

async function runTests() {
  console.log('='.repeat(70));
  console.log('⚡ 四叉树空间索引性能对比测试');
  console.log('='.repeat(70));

  const tester = new QuadtreePerformanceTest();
  
  await tester.testQuadtreeBaseline();
  await tester.testCollisionDetectionPerformance();
  await tester.testEnergyCalculationPerformance();
  await tester.testFoldingSimulationPerformance();
  
  return tester.printSummary();
}

if (require.main === module) {
  runTests().catch(console.error);
}

module.exports = { QuadtreePerformanceTest, runTests };
