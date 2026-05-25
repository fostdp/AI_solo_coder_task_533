const fs = require('fs');
const path = require('path');

const { runTests: runHpTests } = require('./hp-model-test.js');
const { runTests: runPerformanceTests } = require('./performance-test.js');
const { runTests: runStorageTests } = require('./backend-storage-test.js');

async function main() {
  const allResults = [];
  
  console.log('\n' + '='.repeat(80));
  console.log('🧬 PROTEIN FOLDING - FULL TEST SUITE');
  console.log('='.repeat(80));
  
  try {
    const hpResults = await runHpTests();
    allResults.push({ name: 'HP Model Tests', ...hpResults });
  } catch (e) {
    console.error('HP模型测试失败:', e);
    allResults.push({ name: 'HP Model Tests', passed: 0, total: 0, error: e.message });
  }
  
  try {
    const perfResults = await runPerformanceTests();
    allResults.push({ name: 'Performance Tests', ...perfResults });
  } catch (e) {
    console.error('性能测试失败:', e);
    allResults.push({ name: 'Performance Tests', passed: 0, total: 0, error: e.message });
  }
  
  try {
    const storageResults = await runStorageTests();
    allResults.push({ name: 'Backend Storage Tests', ...storageResults });
  } catch (e) {
    console.error('存储测试失败:', e);
    allResults.push({ name: 'Backend Storage Tests', passed: 0, total: 0, error: e.message });
  }
  
  printFinalReport(allResults);
  generateTestReportFile(allResults);
}

function printFinalReport(allResults) {
  console.log('\n' + '='.repeat(80));
  console.log('📊 FINAL TEST REPORT');
  console.log('='.repeat(80));
  console.log('');
  
  let totalPassed = 0;
  let totalTests = 0;
  
  allResults.forEach(suite => {
    const passed = suite.passed || 0;
    const total = suite.total || 0;
    const percentage = total > 0 ? ((passed / total) * 100).toFixed(1) : '0.0';
    
    console.log(`📁 ${suite.name}: ${passed}/${total} (${percentage}%)`);
    
    if (suite.results) {
      suite.results.forEach(result => {
        const status = result.passed ? '✅' : '❌';
        console.log(`   ${status} ${result.name}`);
      });
    }
    
    totalPassed += passed;
    totalTests += total;
    console.log('');
  });
  
  const overallPercentage = totalTests > 0 ? ((totalPassed / totalTests) * 100).toFixed(1) : '0.0';
  const overallStatus = overallPercentage >= 80 ? '🟢 PASS' : 
                         overallPercentage >= 50 ? '🟡 PARTIAL' : '🔴 FAIL';
  
  console.log('='.repeat(80));
  console.log(`📈 OVERALL: ${totalPassed}/${totalTests} tests passed (${overallPercentage}%)`);
  console.log(`🏆 STATUS: ${overallStatus}`);
  console.log('='.repeat(80));
}

function generateTestReportFile(allResults) {
  const reportDir = path.join(__dirname, '..', 'test-reports');
  if (!fs.existsSync(reportDir)) {
    fs.mkdirSync(reportDir, { recursive: true });
  }
  
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const reportPath = path.join(reportDir, `test-report-${timestamp}.json`);
  
  const report = {
    generatedAt: new Date().toISOString(),
    summary: {
      totalPassed: allResults.reduce((sum, r) => sum + (r.passed || 0), 0),
      totalTests: allResults.reduce((sum, r) => sum + (r.total || 0), 0)
    },
    suites: allResults
  };
  
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
  console.log(`\n📄 测试报告已保存到: ${reportPath}`);
}

main().catch(console.error);
