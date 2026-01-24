async function testLogin() {
    try {
        const response = await fetch('http://localhost:5000/auth/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-tenant-id': 'superadmin'
            },
            body: JSON.stringify({
                username: 'superadmin@exe.in',
                password: 'Admin@123'
            })
        });
        const data = await response.json();
        console.log('Login response:', data);
    } catch (error) {
        console.error('Login failed:', error.message);
    }
}

testLogin();
