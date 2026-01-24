import axios from 'axios';
import fs from 'fs';

const BASE_URL = 'http://localhost:5000';
let superadminToken = null;

const results = {
    passed: [],
    failed: [],
    total: 0
};

async function testEndpoint(method, path, options = {}) {
    const { body, headers = {}, requireAuth = false, description } = options;
    results.total++;
    const testName = `${method} ${path}`;

    try {
        const reqHeaders = { 'Content-Type': 'application/json', ...headers };
        if (requireAuth && superadminToken) {
            reqHeaders['Authorization'] = `Bearer ${superadminToken}`;
        }

        const response = await axios({
            method,
            url: `${BASE_URL}${path}`,
            headers: reqHeaders,
            data: body,
            validateStatus: () => true // Handle 400, 404 etc manually
        });

        const status = response.status;
        const data = response.data;

        if (status >= 200 && status < 300) {
            results.passed.push({ test: testName, status, description });
            console.log(`✅ ${testName} - ${status} ${description || ''}`);
            return { success: true, data, status };
        } else {
            results.failed.push({ test: testName, status, error: data.error || 'Unknown error', description });
            console.log(`❌ ${testName} - ${status} ${data.error || 'Failed'}`);
            return { success: false, data, status };
        }
    } catch (error) {
        results.failed.push({ test: testName, error: error.message, description });
        console.log(`❌ ${testName} - ${error.message}`);
        return { success: false, error: error.message };
    }
}

async function runVerification() {
    console.log('='.repeat(70));
    console.log('VERIFYING SUPERADMIN LOGIN AND CANDIDATE APIS');
    console.log('='.repeat(70) + '\n');

    // 1. Superadmin Login
    console.log('━━━ SUPERADMIN LOGIN ━━━');
    const loginResult = await testEndpoint('POST', '/auth/login', {
        body: { username: 'superadmin@exe.in', password: 'Admin@123' },
        headers: { 'x-tenant-id': 'superadmin' },
        description: 'Login as superadmin'
    });

    if (loginResult.success && loginResult.data.accessToken) {
        superadminToken = loginResult.data.accessToken;
        console.log('   🔑 Superadmin token obtained\n');
    } else {
        console.log('   🛑 Cannot proceed without Superadmin login\n');
    }

    // 2. Candidate APIs
    console.log('━━━ CANDIDATE APIS ━━━');

    // List all candidates (Admin only)
    await testEndpoint('GET', '/candidates/all', {
        requireAuth: true,
        description: 'List all candidates (Superadmin context)'
    });

    // Get Superadmin Dashboard Stats (Verify role access)
    await testEndpoint('GET', '/auth/superadmin/dashboard-stats', {
        requireAuth: true,
        description: 'Superadmin Dashboard Statistics'
    });

    console.log('\n' + '='.repeat(70));
    console.log('VERIFICATION SUMMARY');
    console.log('='.repeat(70));
    console.log(`Total: ${results.total}`);
    console.log(`Passed: ${results.passed.length}`);
    console.log(`Failed: ${results.failed.length}`);
    console.log('='.repeat(70));

    fs.writeFileSync('verification_report.json', JSON.stringify(results, null, 2));
    console.log('Results written to verification_report.json');
}

runVerification();
