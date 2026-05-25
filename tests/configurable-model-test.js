const ProteinFolding = require('../public/js/hp-model.js');

class ConfigurableModelTester {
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

  async testConstructorOptions() {
    console.log('\n🔧 Testing Constructor Options\n');
    
    const protein1 = new ProteinFolding();
    this.logTest(
      '默认构造函数创建实例',
      protein1.sequence.length === 20,
      `序列长度: ${protein1.sequence.length}`
    );
    
    const protein2 = new ProteinFolding({ length: 30 });
    this.logTest(
      '自定义长度参数生效',
      protein2.sequence.length === 30,
      `序列长度: ${protein2.sequence.length}`
    );
    
    const customSeq = 'HHPHPHPHPHPHPHPHPHP';
    const protein3 = new ProteinFolding({ sequence: customSeq });
    this.logTest(
      '自定义序列参数生效',
      protein3.sequence.join('') === customSeq,
      `序列: ${protein3.sequence.join('')}`
    );
    
    const protein4 = new ProteinFolding({ pH: 2.0, temperature: 50 });
    this.logTest(
      '自定义pH和温度参数生效',
      Math.abs(protein4.pH - 2.0) < 0.001 && Math.abs(protein4.temperature - 50) < 0.001,
      `pH: ${protein4.pH}, 温度: ${protein4.temperature}°C`
    );
  }

  async testSequenceValidation() {
    console.log('\n✅ Testing Sequence Validation\n');
    
    const testCases = [
      { seq: '', expected: false, desc: '空字符串无效' },
      { seq: 'H', expected: false, desc: '长度<3无效' },
      { seq: 'HP', expected: false, desc: '长度2无效' },
      { seq: 'HPP', expected: true, desc: '长度3有效' },
      { seq: 'HHPHPHPHP', expected: true, desc: '正常混合序列有效' },
      { seq: 'hhhh', expected: true, desc: '小写字母有效' },
      { seq: 'HHXXPP', expected: false, desc: '无效字符X被检测' },
      { seq: 'HH123', expected: false, desc: '数字被检测' },
      { seq: 'H P H', expected: false, desc: '空格被检测' }
    ];
    
    for (const testCase of testCases) {
      const result = ProteinFolding.validateSequence(testCase.seq);
      this.logTest(
        testCase.desc,
        result.valid === testCase.expected,
        `序列: '${testCase.seq}', 结果: ${result.valid}, 错误: ${result.error || '无'}`
      );
    }
  }

  async testSetSequence() {
    console.log('\n🧬 Testing setSequence Method\n');
    
    const protein = new ProteinFolding({ length: 5 });
    const originalSeq = protein.sequence.join('');
    
    const newSeq = 'HHPPH';
    protein.setSequence(newSeq);
    
    this.logTest(
      'setSequence更新序列成功',
      protein.sequence.join('') === newSeq,
      `原序列: ${originalSeq}, 新序列: ${protein.sequence.join('')}`
    );
    
    this.logTest(
      'setSequence重置位置为线性排列',
      protein.positions.length === newSeq.length,
      `位置数组长度: ${protein.positions.length}`
    );
    
    const firstPos = protein.positions[0];
    const secondPos = protein.positions[1];
    const isAdjacent = Math.abs(firstPos.x - secondPos.x) + Math.abs(firstPos.y - secondPos.y) === 1;
    this.logTest(
      '重置后氨基酸相邻排列',
      isAdjacent,
      `位置0: (${firstPos.x}, ${firstPos.y}), 位置1: (${secondPos.x}, ${secondPos.y})`
    );
    
    try {
      protein.setSequence('INVALID');
      this.logTest('无效序列抛出异常', false, '应该抛出异常但没有');
    } catch (e) {
      this.logTest('无效序列正确抛出异常', true, `错误信息: ${e.message}`);
    }
  }

  async testPresetSequences() {
    console.log('\n📋 Testing Preset Sequences\n');
    
    const presets = Object.keys(ProteinFolding.PRESET_SEQUENCES);
    this.logTest(
      '预设序列已定义',
      presets.length >= 5,
      `预设数量: ${presets.length}`
    );
    
    for (const presetName of presets) {
      const sequence = ProteinFolding.PRESET_SEQUENCES[presetName];
      const validation = ProteinFolding.validateSequence(sequence);
      
      this.logTest(
        `预设序列 ${presetName} 有效`,
        validation.valid,
        `长度: ${sequence.length}, 序列: ${sequence.substring(0, 10)}...`
      );
    }
  }

  async testEnergyConfiguration() {
    console.log('\n⚡ Testing Energy Configuration\n');
    
    const customConfig = {
      energyHH: -2.0,
      energyPP: -0.5,
      energyHP: 0.3
    };
    
    const protein = new ProteinFolding({
      sequence: 'HHHHPPPP',
      pH: 7,
      temperature: 37,
      config: customConfig
    });
    
    this.logTest(
      '自定义配置被应用',
      protein.config.energyHH === -2.0 &&
      protein.config.energyPP === -0.5 &&
      protein.config.energyHP === 0.3,
      `配置: ${JSON.stringify(protein.config)}`
    );
    
    const initialEnergy = protein.energy;
    for (let i = 0; i < 100; i++) {
      protein.fold();
    }
    const finalEnergy = protein.energy;
    
    this.logTest(
      '自定义能量参数下折叠正常进行',
      !isNaN(finalEnergy) && isFinite(finalEnergy),
      `初始能量: ${initialEnergy.toFixed(2)}, 最终能量: ${finalEnergy.toFixed(2)}`
    );
  }

  async testResetMethod() {
    console.log('\n🔄 Testing Reset Method\n');
    
    const protein = new ProteinFolding({ sequence: 'HHPHPHPHP', pH: 7, temperature: 37 });
    const originalSeq = protein.sequence.join('');
    
    for (let i = 0; i < 200; i++) {
      protein.fold();
    }
    const foldedEnergy = protein.energy;
    const foldedSteps = protein.steps;
    
    protein.reset({ sequence: 'PPPHPPPHPPP', pH: 2.0, temperature: 50 });
    
    this.logTest(
      'reset更新序列成功',
      protein.sequence.join('') === 'PPPHPPPHPPP',
      `新序列: ${protein.sequence.join('')}`
    );
    
    this.logTest(
      'reset重置步数为0',
      protein.steps === 0,
      `步数: ${protein.steps}`
    );
    
    this.logTest(
      'reset更新pH成功',
      Math.abs(protein.pH - 2.0) < 0.001,
      `pH: ${protein.pH}`
    );
    
    this.logTest(
      'reset更新温度成功',
      Math.abs(protein.temperature - 50) < 0.001,
      `温度: ${protein.temperature}°C`
    );
  }

  async testHydrophilicCountMethods() {
    console.log('\n📊 Testing Hydrophobic/Polar Count Methods\n');
    
    const protein = new ProteinFolding({ sequence: 'HHHPPPHHH' });
    const hCount = protein.getHydrophobicCount();
    const pCount = protein.getPolarCount();
    
    this.logTest(
      '疏水计数正确',
      hCount === 6,
      `H计数: ${hCount} (期望: 6)`
    );
    
    this.logTest(
      '亲水计数正确',
      pCount === 3,
      `P计数: ${pCount} (期望: 3)`
    );
    
    this.logTest(
      '计数总和等于序列长度',
      hCount + pCount === protein.sequence.length,
      `总和: ${hCount + pCount} = 序列长度: ${protein.sequence.length}`
    );
  }

  async testChaining() {
    console.log('\n⛓️ Testing Method Chaining\n');
    
    const protein = new ProteinFolding({ length: 10 });
    
    try {
      protein
        .setSequence('HHPHPHPHPH')
        .setpH(5.0)
        .setTemperature(42);
      
      this.logTest(
        '方法链式调用正常工作',
        protein.sequence.length === 10 && protein.pH === 5.0 && protein.temperature === 42,
        `链式调用成功: 序列长度=${protein.sequence.length}, pH=${protein.pH}, 温度=${protein.temperature}°C`
      );
    } catch (e) {
      this.logTest('方法链式调用正常工作', false, `错误: ${e.message}`);
    }
  }

  printSummary() {
    console.log('\n' + '='.repeat(60));
    console.log('📊 CONFIGURABLE MODEL TEST SUMMARY');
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
  console.log('🔧 CONFIGURABLE HP MODEL TESTS');
  console.log('='.repeat(60));

  const tester = new ConfigurableModelTester();
  
  await tester.testConstructorOptions();
  await tester.testSequenceValidation();
  await tester.testSetSequence();
  await tester.testPresetSequences();
  await tester.testEnergyConfiguration();
  await tester.testResetMethod();
  await tester.testHydrophilicCountMethods();
  await tester.testChaining();
  
  return tester.printSummary();
}

if (require.main === module) {
  runTests().catch(console.error);
}

module.exports = { runTests };
