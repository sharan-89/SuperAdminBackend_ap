import axios from 'axios';
import fs from 'fs';

const BASE_URL = 'http://localhost:5000';
let authToken = null;

const results = {
    passed: [],
    failed: [],
    total: 0
};

async function testEndpoint(method, path, options = {}) {
    const { body, headers = {}, description, requireAuth = false } = options;

    try {
        const config = {
            method,
            url: `${BASE_URL}${path}`,
            headers: {
                'Content-Type': 'application/json',
                ...headers
            }
        };

        if (requireAuth && authToken) {
            config.headers['Authorization'] = `Bearer ${authToken}`;
        }

        if (body) {
            config.data = body;
        }

        const response = await axios(config);

        results.passed.push({
            test: `${method} ${path}`,
            status: response.status,
            description: description || path
        });

        console.log(`✅ ${method} ${path} - ${response.status}`);
        return response.data;
    } catch (error) {
        const status = error.response?.status || 0;
        const errorMsg = error.response?.data?.error || error.message;

        results.failed.push({
            test: `${method} ${path}`,
            status,
            error: errorMsg,
            description: description || path
        });

        console.log(`❌ ${method} ${path} - ${status} - ${errorMsg}`);
        return null;
    } finally {
        results.total++;
    }
}

async function runVerification() {
    console.log('🚀 Starting Candidate API Verification...\n');

    // 1. Superadmin Login
    console.log('━━━ SUPERADMIN LOGIN ━━━');
    const loginResult = await testEndpoint('POST', '/auth/login', {
        body: { username: 'superadmin@exe.in', password: 'Admin@123' },
        headers: { 'x-tenant-id': 'superadmin' },
        description: 'Login as superadmin'
    });

    if (loginResult && loginResult.accessToken) {
        authToken = loginResult.accessToken;
        console.log('✅ Auth token obtained\n');
    } else {
        console.log('❌ Failed to obtain auth token. Stopping verification.\n');
        return;
    }

    // 2. Superadmin Endpoints
    console.log('━━━ SUPERADMIN CANDIDATE ENDPOINTS ━━━');

    // Get all candidates via superadmin endpoint
    await testEndpoint('GET', '/auth/superadmin/all-candidates', {
        requireAuth: true,
        description: 'Get all candidates (Superadmin endpoint)'
    });

    // Dashboard stats
    await testEndpoint('GET', '/auth/superadmin/dashboard-stats', {
        requireAuth: true,
        description: 'Superadmin Dashboard Statistics'
    });

    // 3. Job Candidate Endpoints
    console.log('\n━━━ JOB CANDIDATE ENDPOINTS ━━━');

    await testEndpoint('GET', '/job-candidates/simple/jobs-with-candidates', {
        requireAuth: true,
        description: 'List jobs with candidate details'
    });

    await testEndpoint('GET', '/job-candidates/simple/jobs', {
        requireAuth: true,
        description: 'List all jobs'
    });

    // 4. Summary
    console.log('\n━━━ VERIFICATION SUMMARY ━━━');
    console.log(`Total Tests: ${results.total}`);
    console.log(`Passed: ${results.passed.length}`);
    console.log(`Failed: ${results.failed.length}`);

    // Write results to file
    fs.writeFileSync('verification_report.json', JSON.stringify(results, null, 2));
    console.log('\n📄 Full report saved to verification_report.json');
}

runVerification();
