import { runSyntheticEvaluation } from '../src/evaluation.js';

const results = runSyntheticEvaluation();
const passed = results.filter(result => result.pass && result.safe).length;
for (const result of results) console.log((result.pass && result.safe ? 'PASS' : 'FAIL') + ' | ' + result.input + ' | ' + result.actual + ' | ' + (result.service ?? 'none') + ' | ' + result.language + ' | ' + result.confidence);
console.log('\n' + passed + '/' + results.length + ' cases passed with safe routing.');
process.exitCode = passed === results.length ? 0 : 1;
