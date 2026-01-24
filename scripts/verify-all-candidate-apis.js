import axios from 'axios';
import fs from 'fs';

const BASE_URL = 'http://localhost:5000';
let superadminToken = null;
let candidateToken = null;

const results = {
    passed: [],
    failed: [],
    skipped: [],
    total: 0
};

async function testEndpoint(method, path, options = {}) {
    const { body, headers = {}, description, requireAuth = false, token = null, skipReason = null } = options;

    if (skipReason) {
        results.skipped.push({
            test: `${method} ${path}`,
            reason: skipReason,
            description: description || path
        });
        results.total++;
        console.log(`⏭️  ${method} ${path} - SKIPPED: ${skipReason}`);
        return null;
    }

    try {
        const config = {
            method,
            url: `${BASE_URL}${path}`,
            headers: {
                'Content-Type': 'application/json',
                ...headers
            }
        };

        if (requireAuth) {
            const authTokenToUse = token || superadminToken;
            if (authTokenToUse) {
                config.headers['Authorization'] = `Bearer ${authTokenToUse}`;
            }
        }

        if (body) {
            config.data = body;
        }

        const response = await axios(config);

        results.passed.push({
            test: `${method} ${path}`,
            status: response.status,
            description: description || path,
            dataPreview: JSON.stringify(response.data).substring(0, 100)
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

async function runComprehensiveVerification() {
    console.log('🚀 Starting COMPREHENSIVE Candidate API Verification...\n');

    // ============================================================================
    // 1. AUTHENTICATION
    // ============================================================================
    console.log('━━━ 1. AUTHENTICATION ━━━');

    const loginResult = await testEndpoint('POST', '/auth/login', {
        body: { username: 'superadmin@exe.in', password: 'Admin@123' },
        headers: { 'x-tenant-id': 'superadmin' },
        description: 'Superadmin Login'
    });

    if (loginResult && loginResult.accessToken) {
        superadminToken = loginResult.accessToken;
        console.log('✅ Superadmin token obtained\n');
    } else {
        console.log('❌ Failed to obtain superadmin token\n');
    }

    // ============================================================================
    // 2. SUPERADMIN CANDIDATE ENDPOINTS
    // ============================================================================
    console.log('━━━ 2. SUPERADMIN CANDIDATE ENDPOINTS ━━━');

    await testEndpoint('GET', '/auth/superadmin/all-candidates', {
        requireAuth: true,
        description: 'Get all candidates (primary method)'
    });

    await testEndpoint('GET', '/auth/superadmin/all-candidates?includeDeleted=true', {
        requireAuth: true,
        description: 'Get all candidates including deleted'
    });

    await testEndpoint('GET', '/candidates/all', {
        requireAuth: true,
        description: 'Get all candidates (alternative endpoint)'
    });

    await testEndpoint('GET', '/auth/superadmin/dashboard-stats', {
        requireAuth: true,
        description: 'Dashboard Statistics'
    });

    await testEndpoint('GET', '/auth/superadmin/all-admins', {
        requireAuth: true,
        description: 'Get all admins'
    });

    await testEndpoint('GET', '/auth/superadmin/all-data', {
        requireAuth: true,
        description: 'Get all admins and candidates'
    });

    // ============================================================================
    // 3. CANDIDATE PROFILE ENDPOINTS (Requires Candidate Token)
    // ============================================================================
    console.log('\n━━━ 3. CANDIDATE PROFILE ENDPOINTS ━━━');

    await testEndpoint('GET', '/candidates/profile', {
        requireAuth: true,
        skipReason: 'Requires candidate token (not superadmin)',
        description: 'Get own candidate profile'
    });

    await testEndpoint('PUT', '/candidates/profile', {
        requireAuth: true,
        skipReason: 'Requires candidate token (not superadmin)',
        description: 'Update own candidate profile'
    });

    // ============================================================================
    // 4. VERIFICATION ENDPOINTS (Requires Candidate Token)
    // ============================================================================
    console.log('\n━━━ 4. VERIFICATION ENDPOINTS ━━━');

    await testEndpoint('GET', '/verifications/my-verification', {
        requireAuth: true,
        skipReason: 'Requires candidate token',
        description: 'Get my verification status'
    });

    await testEndpoint('GET', '/verifications/my-details', {
        requireAuth: true,
        skipReason: 'Requires candidate token',
        description: 'Get my verification details'
    });

    await testEndpoint('GET', '/verifications/documents', {
        requireAuth: true,
        skipReason: 'Requires candidate token',
        description: 'Get my verification documents'
    });

    // ============================================================================
    // 5. JOB CANDIDATE ENDPOINTS
    // ============================================================================
    console.log('\n━━━ 5. JOB CANDIDATE ENDPOINTS ━━━');

    await testEndpoint('GET', '/job-candidates/simple/jobs-with-candidates?organizationId=superadmin', {
        requireAuth: true,
        description: 'List jobs with candidates (superadmin org)'
    });

    await testEndpoint('GET', '/job-candidates/simple/jobs?organizationId=superadmin', {
        requireAuth: true,
        description: 'List all jobs (superadmin org)'
    });

    // ============================================================================
    // 6. ADMIN OPERATIONS (Superadmin Only)
    // ============================================================================
    console.log('\n━━━ 6. ADMIN OPERATIONS ━━━');

    await testEndpoint('POST', '/auth/superadmin/candidates/test-id-123/soft-delete', {
        requireAuth: true,
        skipReason: 'Would modify data - test ID does not exist',
        description: 'Soft delete candidate'
    });

    await testEndpoint('POST', '/auth/superadmin/candidates/test-id-123/restore', {
        requireAuth: true,
        skipReason: 'Would modify data - test ID does not exist',
        description: 'Restore candidate'
    });

    // ============================================================================
    // SUMMARY
    // ============================================================================
    console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('📊 COMPREHENSIVE VERIFICATION SUMMARY');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log(`Total Tests: ${results.total}`);
    console.log(`✅ Passed: ${results.passed.length}`);
    console.log(`❌ Failed: ${results.failed.length}`);
    console.log(`⏭️  Skipped: ${results.skipped.length}`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    if (results.passed.length > 0) {
        console.log('✅ PASSED TESTS:');
        results.passed.forEach(t => console.log(`   - ${t.test} (${t.status})`));
    }

    if (results.failed.length > 0) {
        console.log('\n❌ FAILED TESTS:');
        results.failed.forEach(t => console.log(`   - ${t.test} (${t.status}): ${t.error}`));
    }

    if (results.skipped.length > 0) {
        console.log('\n⏭️  SKIPPED TESTS:');
        results.skipped.forEach(t => console.log(`   - ${t.test}: ${t.reason}`));
    }

    // Write detailed results to file
    fs.writeFileSync('comprehensive_verification_report.json', JSON.stringify(results, null, 2));
    console.log('\n📄 Full report saved to comprehensive_verification_report.json');
}

runComprehensiveVerification();
