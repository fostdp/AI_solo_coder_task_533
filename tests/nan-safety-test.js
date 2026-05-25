const db = require('../server/db.js');

class NaNSafetyTester {
  constructor() {
    this.results = [];
  }

  logTest(name, passed, message = '') {
    const result = { name, passed, message, timestamp: new Date().toISOString() };
    this.results.push(result);
    const status = passed ? '✅ PASS' : '❌ FAIL';
    console.log(`${status}: ${name}`);
    if (message) console.log(`   ${message}`);
  }

  async testNaNHandling() {
    console.log('\n🔢 Testing NaN and Infinite Value Handling\n');
    
    const testCases = [
      { name: 'NaN pH值', ph: NaN, temp: 37, expectedPh: 7 },
      { name: 'Infinity温度', ph: 7, temp: Infinity, expectedTemp: 37 },
      { name: '-Infinity pH值', ph: -Infinity, temp: 37, expectedPh: 7 },
      { name: 'NaN得分更新', score: NaN, energy: -5, steps: 100, expectedScore: 0 },
      { name: 'Infinity能量', score: 100, energy: Infinity, steps: 100, expectedEnergy: 0 },
      { name: 'NaN步数', score: 100, energy: -5, steps: NaN, expectedSteps: 0 },
      { name: '全部异常值', ph: NaN, temp: NaN, score: NaN, energy: NaN, steps: NaN },
      { name: '极端pH超出范围', ph: 100, temp: 37, expectedPh: 100 },
      { name: '负温度值', ph: 7, temp: -100, expectedTemp: -100 },
      { name: '空序列字符串', sequence: '', ph: 7, temp: 37 }
    ];

    for (const testCase of testCases) {
      console.log(`\n测试: ${testCase.name}`);
      
      try {
        const sequence = testCase.sequence || 'HPHPHP';
        const createResult = await db.createSimulation(sequence, testCase.ph, testCase.temp);
        const simId = createResult.id;
        const sim = await db.getSimulation(simId);
        
        console.log(`  创建ID: ${simId}`);
        console.log(`  pH存储值: ${sim.ph}, 温度存储值: ${sim.temperature}`);
        console.log(`  类型检查 - pH: ${typeof sim.ph}, 温度: ${typeof sim.temperature}`);
        
        this.logTest(
          `${testCase.name} - pH未产生null`,
          sim.ph !== null,
          `pH值: ${sim.ph}`
        );
        
        this.logTest(
          `${testCase.name} - 温度未产生null`,
          sim.temperature !== null,
          `温度值: ${sim.temperature}`
        );
        
        const updateResult = await db.updateSimulation(
          simId,
          testCase.score !== undefined ? testCase.score : 100,
          testCase.energy !== undefined ? testCase.energy : -5,
          testCase.steps !== undefined ? testCase.steps : 100
        );
        
        const updatedSim = await db.getSimulation(simId);
        
        console.log(`  更新后得分: ${updatedSim.score}, 能量: ${updatedSim.energy}, 步数: ${updatedSim.steps}`);
        
        this.logTest(
          `${testCase.name} - 得分未产生null`,
          updatedSim.score !== null,
          `得分: ${updatedSim.score}`
        );
        
        this.logTest(
          `${testCase.name} - 能量未产生null`,
          updatedSim.energy !== null,
          `能量: ${updatedSim.energy}`
        );
        
        this.logTest(
          `${testCase.name} - 步数未产生null`,
          updatedSim.steps !== null,
          `步数: ${updatedSim.steps}`
        );
        
        this.logTest(
          `${testCase.name} - 所有字段类型正确`,
          typeof updatedSim.score === 'number' &&
          typeof updatedSim.energy === 'number' &&
          typeof updatedSim.steps === 'number',
          '所有字段都是有效number类型'
        );
        
      } catch (error) {
        this.logTest(
          `${testCase.name} - 异常捕获`,
          false,
          `错误: ${error.message}`
        );
      }
    }
  }

  async testHistoryListWithNaN() {
    console.log('\n📋 Testing History List Retrieval with Potential NaN\n');
    
    const simulations = await db.getSimulations(10);
    
    let hasNull = false;
    let hasNaN = false;
    
    simulations.forEach((sim, index) => {
      if (sim.score === null || sim.energy === null || sim.steps === null) {
        hasNull = true;
        console.log(`  记录${index}包含null值`);
      }
      if (sim.score !== null && (typeof sim.score === 'number' && !isFinite(sim.score))) {
        hasNaN = true;
        console.log(`  记录${index}得分包含NaN/Infinity`);
      }
      if (sim.energy !== null && (typeof sim.energy === 'number' && !isFinite(sim.energy))) {
        hasNaN = true;
        console.log(`  记录${index}能量包含NaN/Infinity`);
      }
    });
    
    this.logTest(
      '历史记录列表不包含NaN/Infinity',
      !hasNaN,
      hasNaN ? '存在异常数值' : '所有数值正常'
    );
    
    this.logTest(
      '历史记录列表中已完成记录不包含null',
      !hasNull,
      hasNull ? '存在null值' : '无null值'
    );
  }

  printSummary() {
    console.log('\n' + '='.repeat(60));
    console.log('📊 NaN SAFETY TEST SUMMARY');
    console.log('='.repeat(60));
    
    const passed = this.results.filter(r => r.passed).length;
    const total = this.results.length;
    
    console.log(`\n总计: ${passed}/${total} 测试通过\n`);
    
    const failed = this.results.filter(r => !r.passed);
    if (failed.length > 0) {
      console.log('失败的测试:');
      failed.forEach(r => {
        console.log(`  ❌ ${r.name}: ${r.message}`);
      });
    }
    
    console.log('');
    return { passed, total, results: this.results };
  }
}

async function runTests() {
  console.log('='.repeat(60));
  console.log('🔢 NaN SAFETY TESTS');
  console.log('='.repeat(60));

  const tester = new NaNSafetyTester();
  
  await tester.testNaNHandling();
  await tester.testHistoryListWithNaN();
  
  return tester.printSummary();
}

if (require.main === module) {
  runTests().catch(console.error);
}

module.exports = { runTests };
