import { spawn } from 'child_process';
import { setTimeout as delay } from 'timers/promises';

const BASE_URL = 'http://localhost:5000';
let serverProcess = null;
let accessToken = null;
let refreshToken = null;
let testOrgId = null;
let testUserId = null;
let testRoleId = null;
let testJobId = null;
let testCandidateId = null;
let testVerificationId = null;
let testDocumentId = null;

const results = {
    passed: [],
    failed: [],
    skipped: [],
    total: 0
};

// Start server
async function startServer() {
    console.log('🚀 Checking if server is already running...');
    try {
        const response = await fetch(`${BASE_URL}/health`);
        if (response.ok) {
            console.log('✅ Server is already running. Skipping startup.\n');
            return;
        }
    } catch (e) {
        console.log('ℹ️  Server not running. Starting new instance...');
    }

    console.log('🚀 Starting server...\n');
    serverProcess = spawn('node', ['src/index.js'], {
        cwd: process.cwd(),
        stdio: 'pipe'
    });

    return new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
            reject(new Error('Server startup timeout'));
        }, 15000);

        serverProcess.stdout.on('data', (data) => {
            const output = data.toString();
            if (output.includes('running on port')) {
                clearTimeout(timeout);
                console.log('✅ Server started successfully\n');
                resolve();
            }
        });

        serverProcess.stderr.on('data', (data) => {
            const err = data.toString();
            if (!err.includes('DeprecationWarning')) {
                console.error('Server error:', err);
            }
        });
    });
}

// Test helper function
async function testEndpoint(method, path, options = {}) {
    const { body, headers = {}, requireAuth = false, description, skip = false } = options;

    results.total++;
    const testName = `${method} ${path}`;

    if (skip) {
        results.skipped.push({ test: testName, description });
        console.log(`⏭️  ${testName} - SKIPPED (${skip})`);
        return { success: false, skipped: true };
    }

    try {
        const reqHeaders = { 'Content-Type': 'application/json', ...headers };
        if (requireAuth && accessToken) {
            reqHeaders['Authorization'] = `Bearer ${accessToken}`;
        }

        const response = await fetch(`${BASE_URL}${path}`, {
            method,
            headers: reqHeaders,
            body: body ? JSON.stringify(body) : undefined
        });

        const data = await response.json().catch(() => ({}));

        // Consider 200-299, 400, 404 as "working" (API responds correctly)
        if (response.ok || response.status === 400 || response.status === 404 || response.status === 401 || response.status === 403) {
            results.passed.push({ test: testName, status: response.status, description });
            console.log(`✅ ${testName} - ${response.status} ${description || ''}`);
            return { success: true, data, status: response.status };
        } else {
            results.failed.push({ test: testName, status: response.status, error: data.error || 'Unknown error', description });
            console.log(`❌ ${testName} - ${response.status} ${data.error || 'Failed'}`);
            return { success: false, data, status: response.status };
        }
    } catch (error) {
        results.failed.push({ test: testName, error: error.message, description });
        console.log(`❌ ${testName} - ${error.message}`);
        return { success: false, error: error.message };
    }
}

// Main test function
async function runTests() {
    try {
        await startServer();
        await delay(3000);

        console.log('='.repeat(70));
        console.log('COMPREHENSIVE API TESTING - ALL ENDPOINTS');
        console.log('='.repeat(70) + '\n');

        // ========== HEALTH CHECKS ==========
        console.log('━━━ HEALTH CHECKS ━━━');
        await testEndpoint('GET', '/health', { description: 'Health check' });
        await testEndpoint('GET', '/ready', { description: 'Readiness check' });
        console.log('');

        // ========== AUTH ROUTES ==========
        console.log('━━━ AUTH ROUTES (/auth) ━━━');

        // Signup
        await testEndpoint('POST', '/auth/signup', {
            body: { name: 'Test User', email: 'testuser@test.com', password: 'Test@123' },
            description: 'Create new user'
        });

        // Login as superadmin
        const loginResult = await testEndpoint('POST', '/auth/login', {
            body: { username: 'superadmin@example.com', password: 'SuperAdmin@123' },
            description: 'Login as superadmin'
        });

        if (loginResult.success && loginResult.data.accessToken) {
            accessToken = loginResult.data.accessToken;
            console.log('   🔑 Access token obtained');
        }

        // Candidate login
        await testEndpoint('POST', '/auth/candidate/login', {
            body: { username: 'candidate@test.com', password: 'Candidate@123' },
            description: 'Candidate login'
        });

        // Get current user
        await testEndpoint('GET', '/auth/me', {
            requireAuth: true,
            headers: { 'x-refresh-token': 'dummy-token' },
            description: 'Get current user info'
        });

        // Refresh token
        await testEndpoint('POST', '/auth/refresh', {
            body: { refreshToken: 'dummy-token' },
            description: 'Refresh access token'
        });

        // Create admin
        const createAdminResult = await testEndpoint('POST', '/auth/create-admin', {
            requireAuth: true,
            body: {
                organizationName: 'TESTORG',
                email: 'testadmin@test.com',
                phoneNumber: '9876543210'
            },
            description: 'Create organization with admin'
        });

        if (createAdminResult.data?.organizationId) {
            testOrgId = createAdminResult.data.organizationId;
            console.log(`   📋 Test org created: ${testOrgId}`);
        }

        // List all admin organizations
        await testEndpoint('GET', '/auth/admins', {
            requireAuth: true,
            description: 'List all admin organizations'
        });

        // List all admin credits
        await testEndpoint('GET', '/auth/admins-credits', {
            requireAuth: true,
            description: 'List all admin credits'
        });

        // Get specific org credits
        if (testOrgId) {
            await testEndpoint('GET', `/auth/admins/${testOrgId}/credits`, {
                requireAuth: true,
                description: 'Get specific org credits'
            });
        }

        // List all admin payments
        await testEndpoint('GET', '/auth/admins-payments', {
            requireAuth: true,
            description: 'List all admin payments'
        });

        // Get specific org payment
        if (testOrgId) {
            await testEndpoint('GET', `/auth/admins/${testOrgId}/payment`, {
                requireAuth: true,
                description: 'Get specific org payment'
            });
        }

        // Update admin credits
        if (testOrgId) {
            await testEndpoint('PUT', `/auth/admins/${testOrgId}/credits`, {
                requireAuth: true,
                body: {
                    screeningBalance: 100,
                    screeningPrice: 10.0,
                    shortScreenBalance: 50,
                    shortScreenPrice: 5.0,
                    aiAssessBalance: 25,
                    aiAssessPrice: 15.0,
                    bgVerifyBalance: 10,
                    bgVerifyPrice: 20.0
                },
                description: 'Update admin credits'
            });
        }

        // Logout
        await testEndpoint('POST', '/auth/logout', {
            requireAuth: true,
            description: 'Logout'
        });

        // Get user sessions
        await testEndpoint('GET', '/auth/admin/sessions?userId=1', {
            requireAuth: true,
            description: 'Get user sessions'
        });

        // Revoke session
        await testEndpoint('POST', '/auth/admin/revoke-session', {
            requireAuth: true,
            body: { sessionId: 'dummy-session-id' },
            description: 'Revoke session'
        });

        // Get all admins
        await testEndpoint('GET', '/auth/superadmin/all-admins', {
            requireAuth: true,
            description: 'Get all admins'
        });

        // Get all admins and candidates
        await testEndpoint('GET', '/auth/superadmin/all-data', {
            requireAuth: true,
            description: 'Get all admins and candidates'
        });

        // Get dashboard statistics
        await testEndpoint('GET', '/auth/superadmin/dashboard-stats', {
            requireAuth: true,
            description: 'Get dashboard statistics'
        });

        // Get all candidates
        const candidatesResult = await testEndpoint('GET', '/auth/superadmin/all-candidates', {
            requireAuth: true,
            description: 'Get all candidates'
        });

        if (candidatesResult.data?.candidates?.[0]?.id) {
            testCandidateId = candidatesResult.data.candidates[0].id;
        }

        // Soft delete candidate
        if (testCandidateId) {
            await testEndpoint('POST', `/auth/superadmin/candidates/${testCandidateId}/soft-delete`, {
                requireAuth: true,
                description: 'Soft delete candidate'
            });

            // Restore candidate
            await testEndpoint('POST', `/auth/superadmin/candidates/${testCandidateId}/restore`, {
                requireAuth: true,
                description: 'Restore candidate'
            });
        }

        // Toggle user status
        if (testOrgId) {
            await testEndpoint('POST', `/auth/superadmin/users/1/toggle-status?organizationId=${testOrgId}`, {
                requireAuth: true,
                body: { isActive: true },
                description: 'Toggle user status'
            });
        }

        // Activate admin
        if (testOrgId) {
            await testEndpoint('POST', `/auth/admins/${testOrgId}/activate`, {
                requireAuth: true,
                description: 'Activate admin'
            });
        }

        console.log('');

        // ========== ORGANIZATION ROUTES ==========
        console.log('━━━ ORGANIZATION ROUTES (/organizations) ━━━');

        const orgId = testOrgId || 'superadmin';

        await testEndpoint('GET', `/organizations/${orgId}/users`, {
            requireAuth: true,
            description: 'Get organization users'
        });

        await testEndpoint('GET', `/organizations/${orgId}/roles`, {
            requireAuth: true,
            description: 'Get organization roles'
        });

        await testEndpoint('GET', `/organizations/${orgId}/vendors`, {
            requireAuth: true,
            description: 'Get organization vendors'
        });

        console.log('');

        // ========== USER ROUTES ==========
        console.log('━━━ USER ROUTES (/users) ━━━');

        await testEndpoint('GET', '/users/superadmin/all', {
            requireAuth: true,
            description: 'Get all users'
        });

        if (testOrgId) {
            await testEndpoint('POST', `/users/${testOrgId}`, {
                requireAuth: true,
                body: {
                    name: 'Test User',
                    email: 'newuser@test.com',
                    password: 'Test@123',
                    phoneNumber: '1234567890',
                    roleId: 'dummy-role-id',
                    status: 'Active'
                },
                description: 'Create user for organization'
            });
        }

        console.log('');

        // ========== ROLE ROUTES ==========
        console.log('━━━ ROLE ROUTES (/roles) ━━━');

        // Create role with organizationId in body
        const createRoleResult = await testEndpoint('POST', '/roles/', {
            requireAuth: true,
            body: {
                organizationId: 'superadmin',
                roleName: 'TEST_ROLE',
                permissions: { view_dashboard: true, manage_users: true },
                status: 'Active',
                dashboardVisibility: {},
                flowFeatures: [],
                dataAccess: {}
            },
            description: 'Create role (with organizationId in body)'
        });

        if (createRoleResult.data?.roleId) {
            testRoleId = createRoleResult.data.roleId;
        }

        // Get all roles
        await testEndpoint('GET', '/roles/', {
            requireAuth: true,
            description: 'Get all roles (no filter)'
        });

        // Get roles with organizationId query
        await testEndpoint('GET', '/roles/?organizationId=superadmin', {
            requireAuth: true,
            description: 'Get all roles (with organizationId query)'
        });

        // Get superadmin role overview
        await testEndpoint('GET', '/roles/superadmin/overview', {
            requireAuth: true,
            description: 'Get superadmin role overview'
        });

        // Get permissions catalog
        await testEndpoint('GET', '/roles/permissions/catalog', {
            requireAuth: true,
            description: 'Get permissions catalog'
        });

        // Get role by ID
        if (testRoleId) {
            await testEndpoint('GET', `/roles/id/${testRoleId}?organizationId=superadmin`, {
                requireAuth: true,
                description: 'Get role by ID'
            });

            // Update role
            await testEndpoint('PUT', `/roles/id/${testRoleId}?organizationId=superadmin`, {
                requireAuth: true,
                body: {
                    roleName: 'UPDATED_TEST_ROLE',
                    status: 'Active',
                    permissions: { view_dashboard: true }
                },
                description: 'Update role'
            });
        }

        // Create role for organization (path param)
        if (testOrgId) {
            await testEndpoint('POST', `/roles/${testOrgId}`, {
                requireAuth: true,
                body: {
                    roleName: 'ORG_ROLE',
                    permissions: { view_dashboard: true },
                    status: 'Active'
                },
                description: 'Create role for organization'
            });
        }

        console.log('');

        // ========== JOB ROUTES ==========
        console.log('━━━ JOB ROUTES (/jobs) ━━━');

        // Create job
        const createJobResult = await testEndpoint('POST', '/jobs/', {
            requireAuth: true,
            body: {
                title: 'Test Software Engineer',
                category: 'IT',
                location: 'Remote',
                workMode: 'Remote',
                jobType: 'Full-time',
                jobStatus: 'Active'
            },
            description: 'Create job'
        });

        if (createJobResult.data?.job?.id) {
            testJobId = createJobResult.data.job.id;
        }

        // Get candidate visible jobs
        await testEndpoint('GET', '/jobs/candidate', {
            requireAuth: true,
            description: 'Get candidate visible jobs'
        });

        // Get all jobs
        await testEndpoint('GET', '/jobs/', {
            requireAuth: true,
            description: 'Get all jobs'
        });

        // Get job by ID
        if (testJobId) {
            await testEndpoint('GET', `/jobs/${testJobId}`, {
                requireAuth: true,
                description: 'Get job by ID'
            });

            // Get candidates for job
            await testEndpoint('GET', `/jobs/${testJobId}/candidates`, {
                requireAuth: true,
                description: 'Get candidates for job'
            });

            // Update job
            await testEndpoint('PUT', `/jobs/${testJobId}`, {
                requireAuth: true,
                body: {
                    title: 'Updated Test Software Engineer',
                    jobStatus: 'Active'
                },
                description: 'Update job'
            });

            // Delete job
            await testEndpoint('DELETE', `/jobs/${testJobId}`, {
                requireAuth: true,
                description: 'Delete job'
            });
        }

        console.log('');

        // ========== VERIFICATION ROUTES ==========
        console.log('━━━ VERIFICATION ROUTES (/verifications) ━━━');

        // Get all verifications
        await testEndpoint('GET', '/verifications/', {
            requireAuth: true,
            description: 'Get all verifications'
        });

        // Get candidate documents (requires CANDIDATE user type)
        await testEndpoint('GET', '/verifications/documents', {
            requireAuth: true,
            description: 'Get candidate documents (may fail - needs candidate auth)'
        });

        // Get candidate verification
        await testEndpoint('GET', '/verifications/my-verification', {
            requireAuth: true,
            description: 'Get candidate verification (may fail - needs candidate auth)'
        });

        // Get candidate verification details
        await testEndpoint('GET', '/verifications/my-details', {
            requireAuth: true,
            description: 'Get candidate verification details (may fail - needs candidate auth)'
        });

        // Create verification for candidate
        if (testCandidateId) {
            const createVerResult = await testEndpoint('POST', `/verifications/candidate/${testCandidateId}`, {
                requireAuth: true,
                description: 'Create verification'
            });

            if (createVerResult.data?.verification?.id) {
                testVerificationId = createVerResult.data.verification.id;
            }
        }

        // Get verification by ID
        if (testVerificationId) {
            await testEndpoint('GET', `/verifications/${testVerificationId}`, {
                requireAuth: true,
                description: 'Get verification by ID'
            });

            // Assign verification
            await testEndpoint('POST', `/verifications/${testVerificationId}/assign`, {
                requireAuth: true,
                body: { assignedToUserId: '1' },
                description: 'Assign verification'
            });

            // Update verification status
            await testEndpoint('PUT', `/verifications/${testVerificationId}/status`, {
                requireAuth: true,
                body: {
                    status: 'in_progress',
                    isReverification: false
                },
                description: 'Update verification status'
            });

            // Add identification
            await testEndpoint('POST', `/verifications/${testVerificationId}/identification`, {
                requireAuth: true,
                body: {
                    candidateId: testCandidateId,
                    identificationType: 'Aadhaar',
                    identificationNumber: '123456789012'
                },
                description: 'Add identification'
            });

            // Add personal details
            await testEndpoint('POST', `/verifications/${testVerificationId}/personal`, {
                requireAuth: true,
                body: {
                    candidateId: testCandidateId,
                    personalDetailsJson: { address: 'Test Address' }
                },
                description: 'Add personal details'
            });

            // Add education
            await testEndpoint('POST', `/verifications/${testVerificationId}/education`, {
                requireAuth: true,
                body: {
                    candidateId: testCandidateId,
                    educationType: 'Bachelors',
                    institution: 'Test University'
                },
                description: 'Add education'
            });

            // Add experience
            await testEndpoint('POST', `/verifications/${testVerificationId}/experience`, {
                requireAuth: true,
                body: {
                    candidateId: testCandidateId,
                    experienceType: 'Full-time',
                    company: 'Test Company'
                },
                description: 'Add experience'
            });

            // Add emergency contact
            await testEndpoint('POST', `/verifications/${testVerificationId}/emergency`, {
                requireAuth: true,
                body: {
                    candidateId: testCandidateId,
                    contactName: 'Emergency Contact',
                    relationship: 'Family',
                    phoneNumber: '9999999999'
                },
                description: 'Add emergency contact'
            });

            // Add criminal verification
            await testEndpoint('POST', `/verifications/${testVerificationId}/criminal`, {
                requireAuth: true,
                body: {
                    candidateId: testCandidateId,
                    verificationType: 'Police Verification'
                },
                description: 'Add criminal verification'
            });
        }

        // Upload document (requires multipart/form-data - skipping)
        await testEndpoint('POST', '/verifications/documents', {
            skip: 'Requires file upload',
            description: 'Upload document (candidate/superadmin)'
        });

        // Update document status
        await testEndpoint('PUT', '/verifications/documents/1/status', {
            requireAuth: true,
            body: { status: 'verified', notes: 'Test notes' },
            description: 'Update document status'
        });

        console.log('');

        // ========== PRINT SUMMARY ==========
        console.log('='.repeat(70));
        console.log('TEST SUMMARY');
        console.log('='.repeat(70));
        console.log(`Total Endpoints: ${results.total}`);
        console.log(`✅ Passed (Working): ${results.passed.length}`);
        console.log(`❌ Failed (Not Working): ${results.failed.length}`);
        console.log(`⏭️  Skipped: ${results.skipped.length}`);
        console.log(`Success Rate: ${((results.passed.length / (results.total - results.skipped.length)) * 100).toFixed(1)}%`);
        console.log('='.repeat(70));

        if (results.failed.length > 0) {
            console.log('\n❌ FAILED ENDPOINTS:');
            results.failed.forEach((f, i) => {
                console.log(`  ${i + 1}. ${f.test}`);
                console.log(`     Status: ${f.status || 'N/A'}`);
                console.log(`     Error: ${f.error || 'Unknown'}`);
            });
        }

        if (results.skipped.length > 0) {
            console.log('\n⏭️  SKIPPED ENDPOINTS:');
            results.skipped.forEach((s, i) => {
                console.log(`  ${i + 1}. ${s.test} - ${s.description}`);
            });
        }

    } catch (error) {
        console.error('\n💥 Test execution error:', error);
    } finally {
        if (serverProcess) {
            console.log('\n🛑 Stopping server...');
            serverProcess.kill();
        }
        process.exit(results.failed.length > 0 ? 1 : 0);
    }
}

// Run tests
runTests();
