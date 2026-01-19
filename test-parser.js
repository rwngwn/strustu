import { parseDSLStructure } from './src/services/parser.js';
import { DEFAULT_DSL } from './src/services/kroki.js';

const structure = parseDSLStructure(DEFAULT_DSL);
console.log('Parsed Structure:');
console.log(JSON.stringify(structure, null, 2));

const peopleCount = structure.people.length;
const systemCount = structure.systems.length;
const viewCount = structure.views.length;

console.log(`\nStats:`);
console.log(`People: ${peopleCount}`);
console.log(`Systems: ${systemCount}`);
console.log(`Views: ${viewCount}`);

if (peopleCount === 0 && systemCount === 0) {
    console.error('\nFAILURE: Parser found no elements!');
} else {
    console.log('\nSUCCESS: Parser found elements.');
}
