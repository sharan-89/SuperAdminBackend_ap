import { getCandidatesCollection } from '../src/db/index.js';
import { executeQuery } from '../src/db/mysql.js';

async function describeCandidates() {
    try {
        console.log('Describing candidates table...');
        const results = await executeQuery('DESCRIBE candidates');
        console.table(results);
        process.exit(0);
    } catch (error) {
        console.error('Error describing candidates:', error);
        process.exit(1);
    }
}

describeCandidates();
