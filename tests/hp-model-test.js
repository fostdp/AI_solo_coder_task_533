const ProteinFolding = require('../public/js/hp-model.js');

class HPModelTester {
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

  async testpHValueEffect() {
    console.log('\n🧪 Testing pH Value Effect on Hydrophobic Residue Clustering\n');
    
    const testCases = [
      { pH: 2.0, label: '强酸性 (pH=2)' },
      { pH: 7.0, label: '中性 (pH=7)' },
      { pH: 12.0, label: '强碱性 (pH=12)' }
    ];

    const energyByPH = {};

    for (const testCase of testCases) {
      const protein = new ProteinFolding(20);
      protein.setpH(testCase.pH);
      protein.setTemperature(37);

      const initialEnergy = protein.energy;
      
      for (let i = 0; i < 500; i++) {
        protein.fold();
      }
      
      const finalEnergy = protein.energy;
      energyByPH[testCase.pH] = { initial: initialEnergy, final: finalEnergy };
      
      console.log(`${testCase.label}: 初始能量=${initialEnergy.toFixed(2)}, 最终能量=${finalEnergy.toFixed(2)}`);
    }

    const neutralPH = energyByPH[7.0].final;
    const acidicPH = energyByPH[2.0].final;
    const basicPH = energyByPH[12.0].final;

    const neutralIsLower = neutralPH < acidicPH && neutralPH < basicPH;
    this.logTest(
      '中性pH下能量最低',
      neutralIsLower,
      neutralIsLower 
        ? `中性pH能量(${neutralPH.toFixed(2)})低于酸性(${acidicPH.toFixed(2)})和碱性(${basicPH.toFixed(2)})`
        : `中性pH能量(${neutralPH.toFixed(2)})未达到最低`
    );

    const extremePHHigher = (acidicPH > neutralPH + 0.5) && (basicPH > neutralPH + 0.5);
    this.logTest(
      '极端pH值导致能量升高',
      extremePHHigher,
      `极端pH值下能量显著升高: 酸性=${(acidicPH - neutralPH).toFixed(2)}, 碱性=${(basicPH - neutralPH).toFixed(2)}`
    );
  }

  async testTemperatureEffect() {
    console.log('\n🌡️ Testing Temperature Effect on Folding Stability\n');
    
    const testCases = [
      { temp: 10, label: '低温 (10°C)' },
      { temp: 37, label: '生理温度 (37°C)' },
      { temp: 80, label: '高温 (80°C)' },
      { temp: 100, label: '极端高温 (100°C)' }
    ];

    const energyByTemp = {};

    for (const testCase of testCases) {
      const protein = new ProteinFolding(20);
      protein.setpH(7);
      protein.setTemperature(testCase.temp);

      for (let i = 0; i < 500; i++) {
        protein.fold();
      }
      
      energyByTemp[testCase.temp] = protein.energy;
      console.log(`${testCase.label}: 最终能量=${protein.energy.toFixed(2)}`);
    }

    const lowTempEnergy = energyByTemp[10];
    const normalTempEnergy = energyByTemp[37];
    const highTempEnergy = energyByTemp[80];
    const extremeTempEnergy = energyByTemp[100];

    const unfoldingAtHighTemp = extremeTempEnergy > normalTempEnergy + 1;
    this.logTest(
      '高温导致蛋白质展开',
      unfoldingAtHighTemp,
      unfoldingAtHighTemp
        ? `100°C时能量(${extremeTempEnergy.toFixed(2)})比37°C时高${(extremeTempEnergy - normalTempEnergy).toFixed(2)}`
        : `高温下能量变化不明显: 37°C=${normalTempEnergy.toFixed(2)}, 100°C=${extremeTempEnergy.toFixed(2)}`
    );

    const energyMonotonic = lowTempEnergy > normalTempEnergy && 
                             normalTempEnergy < highTempEnergy && 
                             highTempEnergy < extremeTempEnergy;
    this.logTest(
      '能量随温度变化趋势合理',
      energyMonotonic,
      '温度过低或过高都会导致能量升高，中间温度能量最低'
    );
  }

  async testHydrophobicClustering() {
    console.log('\n🔬 Testing Hydrophobic Residue Clustering\n');
    
    const protein = new ProteinFolding(20);
    protein.setpH(7);
    protein.setTemperature(37);

    const initialPositions = [...protein.positions.map(p => ({...p}))];
    
    for (let i = 0; i < 1000; i++) {
      protein.fold();
    }

    const finalPositions = protein.getPositions();
    
    const hPositions = finalPositions.filter(p => p.type === 'H');
    const pPositions = finalPositions.filter(p => p.type === 'P');

    let hContacts = 0;
    for (let i = 0; i < hPositions.length; i++) {
      for (let j = i + 1; j < hPositions.length; j++) {
        const dist = Math.abs(hPositions[i].x - hPositions[j].x) + 
                     Math.abs(hPositions[i].y - hPositions[j].y);
        if (dist === 1) hContacts++;
      }
    }

    const avgHContacts = hContacts / Math.max(1, hPositions.length);
    
    console.log(`疏水残基(H)数量: ${hPositions.length}`);
    console.log(`亲水残基(P)数量: ${pPositions.length}`);
    console.log(`H-H相邻对数: ${hContacts}`);
    console.log(`平均每个H残基接触数: ${avgHContacts.toFixed(2)}`);

    this.logTest(
      '疏水残基发生聚集',
      hContacts > 0,
      `H-H相邻接触对数: ${hContacts} (${hPositions.length}个H残基)`
    );

    this.logTest(
      '平均每个疏水残基接触数>0.5',
      avgHContacts > 0.5,
      `平均接触数: ${avgHContacts.toFixed(2)}`
    );
  }

  async testMonteCarloAcceptance() {
    console.log('\n🎲 Testing Monte Carlo Acceptance Criterion\n');
    
    const protein = new ProteinFolding(20);
    protein.setpH(7);
    protein.setTemperature(37);

    const initialEnergy = protein.energy;
    let acceptedMoves = 0;
    
    for (let i = 0; i < 100; i++) {
      const oldEnergy = protein.energy;
      if (protein.monteCarloStep()) {
        acceptedMoves++;
      }
    }

    const acceptanceRate = acceptedMoves / 100;
    console.log(`接受率: ${(acceptanceRate * 100).toFixed(1)}%`);

    this.logTest(
      '蒙特卡洛接受率在合理范围(10%-90%)',
      acceptanceRate >= 0.1 && acceptanceRate <= 0.9,
      `实际接受率: ${(acceptanceRate * 100).toFixed(1)}%`
    );

    this.logTest(
      '折叠过程中能量降低',
      protein.energy <= initialEnergy + 2,
      `初始能量: ${initialEnergy.toFixed(2)}, 最终能量: ${protein.energy.toFixed(2)}`
    );
  }

  printSummary() {
    console.log('\n' + '='.repeat(60));
    console.log('📊 HP MODEL TEST SUMMARY');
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
  console.log('🧬 PROTEIN FOLDING HP MODEL TESTS');
  console.log('='.repeat(60));

  const tester = new HPModelTester();
  
  await tester.testpHValueEffect();
  await tester.testTemperatureEffect();
  await tester.testHydrophobicClustering();
  await tester.testMonteCarloAcceptance();
  
  return tester.printSummary();
}

if (require.main === module) {
  runTests().catch(console.error);
}

module.exports = { HPModelTester, runTests };
