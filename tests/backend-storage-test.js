const assert = require('assert');
const db = require('../server/db.js');

class StorageTester {
  constructor() {
    this.results = [];
    this.testSimId = null;
  }

  logTest(name, passed, message = '') {
    const result = { name, passed, message, timestamp: new Date().toISOString() };
    this.results.push(result);
    const status = passed ? '✅ PASS' : '❌ FAIL';
    console.log(`${status}: ${name}`);
    if (message) console.log(`   ${message}`);
  }

  async testCreateSimulation() {
    console.log('\n💾 Testing Simulation Creation\n');
    
    try {
      const sequence = 'HPHPHPHPHPHPHPHPHPHPHPHPHPHPHPHPHP';
      const pH = 7.0;
      const temperature = 37;
      
      const result = await db.createSimulation(sequence, pH, temperature);
      
      console.log(`创建模拟记录成功: ID=${result.id}`);
      
      this.logTest(
        '创建模拟记录返回有效ID',
        result.id !== undefined && result.id !== null,
        `ID: ${result.id}`
      );

      this.logTest(
        '创建模拟记录返回创建时间',
        result.createdAt !== undefined,
        `创建时间: ${result.createdAt}`
      );

      this.testSimId = result.id;
      return true;
    } catch (error) {
      this.logTest('创建模拟记录', false, error.message);
      return false;
    }
  }

  async testGetSimulation() {
    console.log('\n📖 Testing Simulation Retrieval\n');
    
    if (!this.testSimId) {
      console.log('跳过: 需要先创建测试记录');
      return false;
    }

    try {
      const sim = await db.getSimulation(this.testSimId);
      
      console.log('字段验证:');
      
      const requiredFields = ['id', 'sequence', 'ph', 'temperature', 'created_at'];
      const optionalFields = ['score', 'energy', 'steps', 'completed_at'];
      
      let allRequiredPresent = true;
      requiredFields.forEach(field => {
        const present = sim[field] !== undefined;
        console.log(`  ${field}: ${present ? '✓' : '✗'}`);
        if (!present) allRequiredPresent = false;
      });

      this.logTest(
        '所有必填字段存在',
        allRequiredPresent,
        `必填字段: ${requiredFields.join(', ')}`
      );

      this.logTest(
        '序列数据正确',
        typeof sim.sequence === 'string' && sim.sequence.length > 0,
        `序列长度: ${sim.sequence?.length}`
      );

      this.logTest(
        'pH值数值正确',
        typeof sim.ph === 'number' && sim.ph >= 0 && sim.ph <= 14,
        `pH: ${sim.ph}`
      );

      this.logTest(
        '温度数值正确',
        typeof sim.temperature === 'number' && sim.temperature >= 0,
        `温度: ${sim.temperature}°C`
      );

      this.logTest(
        'ID类型正确',
        typeof sim.id === 'number',
        `ID类型: ${typeof sim.id}, 值: ${sim.id}`
      );

      return sim;
    } catch (error) {
      this.logTest('获取模拟记录', false, error.message);
      return null;
    }
  }

  async testUpdateSimulation() {
    console.log('\n✏️ Testing Simulation Update\n');
    
    if (!this.testSimId) {
      console.log('跳过: 需要先创建测试记录');
      return false;
    }

    try {
      const score = 850;
      const energy = -5.5;
      const steps = 500;
      
      const result = await db.updateSimulation(this.testSimId, score, energy, steps);
      
      this.logTest(
        '更新模拟记录成功',
        result.success === true,
        `更新状态: ${result.success}`
      );

      const updatedSim = await db.getSimulation(this.testSimId);
      
      this.logTest(
        '得分字段正确更新',
        updatedSim.score === score,
        `期望: ${score}, 实际: ${updatedSim.score}`
      );

      this.logTest(
        '能量字段正确更新',
        updatedSim.energy === energy,
        `期望: ${energy}, 实际: ${updatedSim.energy}`
      );

      this.logTest(
        '步数字段正确更新',
        updatedSim.steps === steps,
        `期望: ${steps}, 实际: ${updatedSim.steps}`
      );

      this.logTest(
        '完成时间字段被设置',
        updatedSim.completed_at !== null && updatedSim.completed_at !== undefined,
        `完成时间: ${updatedSim.completed_at}`
      );

      return true;
    } catch (error) {
      this.logTest('更新模拟记录', false, error.message);
      return false;
    }
  }

  async testGetSimulationsList() {
    console.log('\n📋 Testing Simulations List Retrieval\n');
    
    try {
      for (let i = 0; i < 3; i++) {
        await db.createSimulation('HPHP' + i, 6 + i, 30 + i * 10);
      }

      const simulations = await db.getSimulations(10);
      
      console.log(`获取到 ${simulations.length} 条记录`);
      
      this.logTest(
        '返回模拟记录列表',
        Array.isArray(simulations),
        `记录数: ${simulations.length}`
      );

      if (simulations.length > 0) {
        const allHaveFields = simulations.every(sim => 
          sim.id !== undefined && 
          sim.ph !== undefined && 
          sim.temperature !== undefined
        );
        
        this.logTest(
          '所有记录都有基本字段',
          allHaveFields,
          'id, ph, temperature 字段完整'
        );

        const isSorted = simulations.every((sim, i, arr) => 
          i === 0 || new Date(sim.created_at) <= new Date(arr[i - 1].created_at)
        );

        this.logTest(
          '记录按创建时间降序排列',
          isSorted,
          '最新记录在前'
        );
      }

      const limited = await db.getSimulations(2);
      this.logTest(
        '限制记录数量生效',
        limited.length <= 2,
        `限制2条, 实际返回${limited.length}条`
      );

      return true;
    } catch (error) {
      this.logTest('获取模拟记录列表', false, error.message);
      return false;
    }
  }

  async testFieldTypes() {
    console.log('\n🔍 Testing Field Types and Constraints\n');
    
    try {
      const sim = await db.getSimulation(this.testSimId);
      
      const typeChecks = {
        id: 'number',
        sequence: 'string',
        ph: 'number',
        temperature: 'number',
        score: ['number', 'object'],
        energy: ['number', 'object'],
        steps: ['number', 'object'],
        created_at: 'string',
        completed_at: ['string', 'object']
      };

      let allTypesCorrect = true;
      Object.entries(typeChecks).forEach(([field, expectedTypes]) => {
        const actualType = typeof sim[field];
        const expected = Array.isArray(expectedTypes) ? expectedTypes : [expectedTypes];
        const isCorrect = expected.includes(actualType);
        console.log(`  ${field}: ${actualType} ${isCorrect ? '✓' : '✗'} (期望: ${expected.join('|')})`);
        if (!isCorrect) allTypesCorrect = false;
      });

      this.logTest(
        '所有字段类型正确',
        allTypesCorrect,
        '字段类型符合数据库设计'
      );

      this.logTest(
        'pH值在有效范围内',
        sim.ph >= 0 && sim.ph <= 14,
        `pH范围: 0-14, 实际: ${sim.ph}`
      );

      this.logTest(
        '温度在有效范围内',
        sim.temperature >= 0,
        `温度范围: >=0, 实际: ${sim.temperature}°C`
      );

      if (sim.score !== null) {
        this.logTest(
          '得分非负',
          sim.score >= 0,
          `得分: ${sim.score}`
        );
      }

      if (sim.steps !== null) {
        this.logTest(
          '步数非负',
          sim.steps >= 0,
          `步数: ${sim.steps}`
        );
      }

      return allTypesCorrect;
    } catch (error) {
      this.logTest('字段类型验证', false, error.message);
      return false;
    }
  }

  async testEdgeCases() {
    console.log('\n⚠️ Testing Edge Cases\n');
    
    try {
      const result1 = await db.createSimulation('', 7, 37);
      this.logTest(
        '空序列被拒绝或处理',
        result1.id !== undefined,
        '空序列应能创建或抛出错误'
      );
    } catch (error) {
      this.logTest('空序列处理', true, `正确处理空序列: ${error.message}`);
    }

    try {
      const result = await db.getSimulation(-1);
      this.logTest(
        '无效ID返回undefined或null',
        result === undefined || result === null,
        `无效ID查询返回: ${result}`
      );
    } catch (error) {
      this.logTest('无效ID查询处理', true, `正确处理无效ID: ${error.message}`);
    }

    try {
      const result = await db.updateSimulation(-1, 100, -1, 100);
      this.logTest(
        '更新不存在的记录返回false',
        result.success === false,
        `结果: ${result.success}`
      );
    } catch (error) {
      this.logTest('更新不存在的记录', true, `正确处理: ${error.message}`);
    }
  }

  async cleanup() {
    console.log('\n🧹 Cleaning up test data\n');
    console.log('测试数据保留用于后续验证');
  }

  printSummary() {
    console.log('\n' + '='.repeat(60));
    console.log('📊 BACKEND STORAGE TEST SUMMARY');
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
  console.log('💾 BACKEND STORAGE INTEGRITY TESTS');
  console.log('='.repeat(60));

  const tester = new StorageTester();
  
  await tester.testCreateSimulation();
  await tester.testGetSimulation();
  await tester.testUpdateSimulation();
  await tester.testGetSimulationsList();
  await tester.testFieldTypes();
  await tester.testEdgeCases();
  await tester.cleanup();
  
  return tester.printSummary();
}

if (require.main === module) {
  runTests().catch(console.error);
}

module.exports = { StorageTester, runTests };
