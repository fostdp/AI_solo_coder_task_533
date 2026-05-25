const ProteinFolding = require('../public/js/hp-model.js');

class PerformanceTester {
  constructor() {
    this.results = [];
  }

  logTest(name, passed, metrics = {}) {
    const result = { name, passed, metrics, timestamp: new Date().toISOString() };
    this.results.push(result);
    const status = passed ? '✅ PASS' : '❌ FAIL';
    console.log(`${status}: ${name}`);
    Object.entries(metrics).forEach(([key, value]) => {
      console.log(`   ${key}: ${value}`);
    });
  }

  measureExecutionTime(fn, iterations = 1) {
    const start = performance.now();
    for (let i = 0; i < iterations; i++) {
      fn();
    }
    const end = performance.now();
    return (end - start) / iterations;
  }

  async testLongSequencePerformance() {
    console.log('\n⚡ Testing Long Sequence Rendering Performance\n');
    
    const sequenceLengths = [20, 50, 100, 200];
    const foldIterations = 100;
    const performanceResults = [];

    for (const length of sequenceLengths) {
      const protein = new ProteinFolding(length);
      protein.setpH(7);
      protein.setTemperature(37);

      const avgTime = this.measureExecutionTime(() => {
        for (let i = 0; i < foldIterations; i++) {
          protein.fold();
        }
      }, 3);

      const perFoldTime = avgTime / foldIterations;
      const fps = 1000 / perFoldTime;

      performanceResults.push({ length, avgTime, perFoldTime, fps });
      
      console.log(`序列长度 ${length}: ${foldIterations}次折叠平均耗时 ${avgTime.toFixed(2)}ms (${perFoldTime.toFixed(4)}ms/次, ${fps.toFixed(1)} FPS)`);
    }

    const fps20 = performanceResults.find(r => r.length === 20).fps;
    const fps50 = performanceResults.find(r => r.length === 50).fps;
    const fps100 = performanceResults.find(r => r.length === 100).fps;
    const fps200 = performanceResults.find(r => r.length === 200).fps;

    this.logTest(
      '20残基序列>1000 FPS',
      fps20 > 1000,
      { FPS: fps20.toFixed(1) }
    );

    this.logTest(
      '50残基序列>500 FPS',
      fps50 > 500,
      { FPS: fps50.toFixed(1) }
    );

    this.logTest(
      '100残基序列>200 FPS',
      fps100 > 200,
      { FPS: fps100.toFixed(1) }
    );

    this.logTest(
      '200残基序列>50 FPS',
      fps200 > 50,
      { FPS: fps200.toFixed(1) }
    );

    const scalingRatio = fps200 / fps20;
    this.logTest(
      '性能可扩展性合理(>2%)',
      scalingRatio > 0.02,
      { '200残基/20残基性能比': `${(scalingRatio * 100).toFixed(1)}%` }
    );
  }

  async testMemoryUsage() {
    console.log('\n💾 Testing Memory Usage with Long Sequences\n');
    
    if (typeof process !== 'undefined' && process.memoryUsage) {
      const before = process.memoryUsage();
      
      const protein = new ProteinFolding(200);
      for (let i = 0; i < 1000; i++) {
        protein.fold();
      }
      
      const positions = protein.getPositions();
      
      const after = process.memoryUsage();
      const heapUsed = (after.heapUsed - before.heapUsed) / 1024 / 1024;
      
      console.log(`内存使用增量: ${heapUsed.toFixed(2)} MB`);
      console.log(`位置数据点数: ${positions.length}`);

      this.logTest(
        '200残基序列内存使用<10MB',
        heapUsed < 10,
        { '内存增量': `${heapUsed.toFixed(2)} MB` }
      );
    } else {
      console.log('跳过: 仅Node.js环境支持内存测试');
    }
  }

  async testAlgorithmComplexity() {
    console.log('\n📈 Testing Algorithm Time Complexity\n');
    
    const lengths = [10, 20, 40, 80];
    const times = [];

    for (const length of lengths) {
      const protein = new ProteinFolding(length);
      const time = this.measureExecutionTime(() => {
        for (let i = 0; i < 100; i++) {
          protein.fold();
        }
      }, 5);
      times.push({ length, time });
    }

    console.log('复杂度分析:');
    times.forEach(t => {
      console.log(`  N=${t.length}: ${t.time.toFixed(3)}ms`);
    });

    const linearity = times[times.length - 1].time / times[0].time;
    const expectedLinearity = times[times.length - 1].length / times[0].length;
    
    const isLinear = linearity < expectedLinearity * 2;

    this.logTest(
      '算法复杂度接近线性(O(N))',
      isLinear,
      { 
        '实际复杂度比': linearity.toFixed(1),
        '期望线性比': expectedLinearity,
        '状态': isLinear ? '线性' : '超线性'
      }
    );
  }

  async testPositionDataIntegrity() {
    console.log('\n📊 Testing Position Data Integrity During Animation\n');
    
    const protein = new ProteinFolding(20);
    const initialPositions = protein.getPositions();
    
    for (let i = 0; i < 100; i++) {
      protein.fold();
    }
    
    const finalPositions = protein.getPositions();
    
    const allHaveCoordinates = finalPositions.every(p => 
      typeof p.x === 'number' && typeof p.y === 'number'
    );
    
    const allHaveTypes = finalPositions.every(p => 
      p.type === 'H' || p.type === 'P'
    );
    
    const correctLength = finalPositions.length === 20;
    
    console.log(`坐标完整性: ${allHaveCoordinates ? '✓' : '✗'}`);
    console.log(`类型完整性: ${allHaveTypes ? '✓' : '✗'}`);
    console.log(`长度正确性: ${correctLength ? '✓' : '✗'}`);

    this.logTest(
      '所有氨基酸都有坐标',
      allHaveCoordinates,
      { '有效点数': finalPositions.filter(p => typeof p.x === 'number' && typeof p.y === 'number').length }
    );

    this.logTest(
      '所有氨基酸类型正确',
      allHaveTypes,
      { 'H类型': finalPositions.filter(p => p.type === 'H').length,
        'P类型': finalPositions.filter(p => p.type === 'P').length }
    );

    this.logTest(
      '序列长度正确',
      correctLength,
      { '期望': 20, '实际': finalPositions.length }
    );
  }

  printSummary() {
    console.log('\n' + '='.repeat(60));
    console.log('📊 PERFORMANCE TEST SUMMARY');
    console.log('='.repeat(60));
    
    const passed = this.results.filter(r => r.passed).length;
    const total = this.results.length;
    
    console.log(`\n总计: ${passed}/${total} 测试通过\n`);
    
    this.results.forEach(r => {
      const status = r.passed ? '✅' : '❌';
      console.log(`${status} ${r.name}`);
    });

    console.log('');
    return { passed, total, results: this.results };
  }
}

async function runTests() {
  console.log('='.repeat(60));
  console.log('⚡ PROTEIN FOLDING PERFORMANCE TESTS');
  console.log('='.repeat(60));

  const tester = new PerformanceTester();
  
  await tester.testLongSequencePerformance();
  await tester.testMemoryUsage();
  await tester.testAlgorithmComplexity();
  await tester.testPositionDataIntegrity();
  
  return tester.printSummary();
}

if (require.main === module) {
  runTests().catch(console.error);
}

module.exports = { PerformanceTester, runTests };
