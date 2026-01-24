import axios from 'axios';

const BASE_URL = 'http://localhost:5000';
let candidateToken = '';
let adminToken = '';
let candidateId = '';

async function testCandidateCRUD() {
    console.log('🚀 Starting Candidate CRUD Verification...');

    try {
        // 1. Get Admin Token (for listing/editing all candidates)
        console.log('\n--- 1. Admin Login ---');
        try {
            const loginRes = await axios.post(`${BASE_URL}/auth/login`, {
                email: 'superadmin@qwikhire.com',
                password: 'Admin@123'
            });
            adminToken = loginRes.data.token;
            console.log('✅ Admin logged in');
        } catch (error) {
            console.error('❌ Admin login failed:', error.response?.data || error.message);
            return;
        }

        // 2. Register/Login a candidate
        console.log('\n--- 2. Candidate Login ---');
        try {
            const candidateLogin = await axios.post(`${BASE_URL}/auth/candidate/login`, {
                email: 'candidate_test@example.com',
                password: 'Admin@123'
            });
            candidateToken = candidateLogin.data.token;
            candidateId = candidateLogin.data.candidate.id;
            console.log('✅ Candidate logged in, ID:', candidateId);
        } catch (error) {
            console.log('⚠️ Candidate test login failed (maybe not registered), attempting registration...');
            // Try registration if login fails
            try {
                const regRes = await axios.post(`${BASE_URL}/candidates/complete-registration`, {
                    email: 'candidate_test@example.com',
                    name: 'Test Candidate',
                    password: 'Admin@123'
                });
                console.log('✅ Candidate registered');
                const candidateLogin = await axios.post(`${BASE_URL}/auth/candidate/login`, {
                    email: 'candidate_test@example.com',
                    password: 'Admin@123'
                });
                candidateToken = candidateLogin.data.token;
                candidateId = candidateLogin.data.candidate.id;
                console.log('✅ Candidate logged in after registration');
            } catch (regError) {
                console.error('❌ Candidate registration/login failed:', regError.response?.data || regError.message);
                // If still failing, we might need a more complex flow (OTP etc)
                // but let's assume one exists or we can use another one
            }
        }

        // 3. Test GET /candidates/profile
        if (candidateToken) {
            console.log('\n--- 3. Testing GET /candidates/profile ---');
            try {
                const res = await axios.get(`${BASE_URL}/candidates/profile`, {
                    headers: { Authorization: `Bearer ${candidateToken}` }
                });
                console.log('✅ GET /profile success:', res.data.name);
            } catch (error) {
                console.error('❌ GET /profile failed:', error.response?.data || error.message);
            }

            // 4. Test PUT /candidates/profile
            console.log('\n--- 4. Testing PUT /candidates/profile ---');
            try {
                const res = await axios.put(`${BASE_URL}/candidates/profile`, {
                    college_name: 'Test University',
                    education: 'B.Tech'
                }, {
                    headers: { Authorization: `Bearer ${candidateToken}` }
                });
                console.log('✅ PUT /profile success:', res.data.message);
            } catch (error) {
                console.error('❌ PUT /profile failed:', error.response?.data || error.message);
            }
        }

        // 5. Test Admin GET /candidates/all
        if (adminToken) {
            console.log('\n--- 5. Testing Admin GET /candidates/all ---');
            try {
                const res = await axios.get(`${BASE_URL}/candidates/all`, {
                    headers: { Authorization: `Bearer ${adminToken}` }
                });
                console.log('✅ GET /all success, count:', res.data.total);
            } catch (error) {
                console.error('❌ GET /all failed:', error.response?.data || error.message);
            }

            // 6. Test Admin GET /candidates/:id
            if (candidateId) {
                console.log('\n--- 6. Testing Admin GET /candidates/:id ---');
                try {
                    const res = await axios.get(`${BASE_URL}/candidates/${candidateId}`, {
                        headers: { Authorization: `Bearer ${adminToken}` }
                    });
                    console.log('✅ GET /:id success:', res.data.name);
                } catch (error) {
                    console.error('❌ GET /:id failed:', error.response?.data || error.message);
                }

                // 7. Test Admin PUT /candidates/:id
                console.log('\n--- 7. Testing Admin PUT /candidates/:id ---');
                try {
                    const res = await axios.put(`${BASE_URL}/candidates/${candidateId}`, {
                        notes: 'Verified candidate',
                        status: 'active',
                        verification_status: 'verified'
                    }, {
                        headers: { Authorization: `Bearer ${adminToken}` }
                    });
                    console.log('✅ PUT /:id success:', res.data.message);
                } catch (error) {
                    console.error('❌ PUT /:id failed:', error.response?.data || error.message);
                }
            }
        }

    } catch (error) {
        console.error('Unexpected error during testing:', error);
    }
}

testCandidateCRUD();
