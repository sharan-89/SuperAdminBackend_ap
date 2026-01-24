# Postman Testing Guide - Candidate APIs

## Quick Start

### 1. Import the Collection

1. Open Postman
2. Click **Import** button (top left)
3. Select the file: `Candidate_APIs_Postman_Collection.json`
4. Click **Import**

### 2. Setup

The collection is pre-configured with:
- **Base URL**: `http://localhost:5000`
- **Auto Token Management**: Access tokens are automatically saved after login
- **Variables**: `accessToken` and `candidateId` are auto-populated

### 3. Testing Flow

#### **Step 1: Start Your Server**
```bash
cd "C:\Users\R Narasimha Reddy\OneDrive\Desktop\qwik hire\Backend-Superadmin"
npm start
```

#### **Step 2: Test Authentication**

**Option A - Test as Candidate:**
1. Open `1. Authentication` → `Candidate Login`
2. Update the credentials in the body:
   ```json
   {
     "username": "your-candidate@email.com",
     "password": "YourPassword123"
   }
   ```
3. Click **Send**
4. ✅ Access token is automatically saved

**Option B - Test as SuperAdmin:**
1. Open `1. Authentication` → `Regular Login (For Testing)`
2. Default credentials:
   ```json
   {
     "username": "superadmin@exe.in",
     "password": "Admin@123"
   }
   ```
3. Click **Send**
4. ✅ Access token is automatically saved

#### **Step 3: Test Candidate Profile APIs**

**Get Profile:**
1. Open `2. Candidate Profile (Self)` → `Get My Profile`
2. Click **Send**
3. ✅ Should return candidate profile data

**Update Profile:**
1. Open `2. Candidate Profile (Self)` → `Update My Profile`
2. Modify the body as needed
3. Click **Send**
4. ✅ Profile should be updated

#### **Step 4: Test Admin APIs**

> **Note**: You must be logged in as SuperAdmin for these endpoints

**Get All Candidates:**
1. Open `3. Admin - Candidate Management` → `Get All Candidates`
2. Click **Send**
3. ✅ Returns list of all candidates
4. ✅ First candidate's ID is automatically saved to `{{candidateId}}`

**Get Specific Candidate:**
1. Open `3. Admin - Candidate Management` → `Get Candidate by ID`
2. Click **Send** (uses auto-saved `{{candidateId}}`)
3. ✅ Returns detailed candidate information

**Update Candidate:**
1. Open `3. Admin - Candidate Management` → `Update Candidate by ID`
2. Modify status/notes in body
3. Click **Send**
4. ✅ Candidate is updated

#### **Step 5: Test SuperAdmin Advanced Features**

**View Deleted Candidates:**
1. Open `4. SuperAdmin - Advanced Management` → `Get All Candidates (with Deleted)`
2. Click **Send**
3. ✅ Shows both active and soft-deleted candidates

**Soft Delete:**
1. Open `4. SuperAdmin - Advanced Management` → `Soft Delete Candidate`
2. Click **Send**
3. ✅ Candidate is soft-deleted (not permanently removed)

**Restore:**
1. Open `4. SuperAdmin - Advanced Management` → `Restore Candidate`
2. Click **Send**
3. ✅ Candidate is restored

---

## Collection Structure

```
📁 Candidate APIs - Backend Superadmin
├── 📂 1. Authentication
│   ├── Candidate Login (saves token automatically)
│   ├── Regular Login (for admin testing)
│   └── Logout
├── 📂 2. Candidate Profile (Self)
│   ├── Get My Profile
│   └── Update My Profile
├── 📂 3. Admin - Candidate Management
│   ├── Get All Candidates (saves first ID)
│   ├── Get Candidate by ID
│   └── Update Candidate by ID
├── 📂 4. SuperAdmin - Advanced Management
│   ├── Get All Candidates (with Deleted)
│   ├── Get All Candidates (Active Only)
│   ├── Soft Delete Candidate
│   ├── Restore Candidate
│   └── Get Dashboard Stats
└── 📂 5. Health Check
    ├── Health Check
    └── Readiness Check
```

---

## Variables

The collection uses these variables (auto-managed):

| Variable | Description | Auto-Set |
|----------|-------------|----------|
| `{{baseUrl}}` | API base URL | ✅ Pre-configured |
| `{{accessToken}}` | JWT access token | ✅ After login |
| `{{candidateId}}` | Sample candidate ID | ✅ After Get All Candidates |

---

## Common Test Scenarios

### Scenario 1: Candidate Self-Service Flow
1. **Candidate Login** → Get access token
2. **Get My Profile** → View profile
3. **Update My Profile** → Update information
4. **Logout** → End session

### Scenario 2: Admin Management Flow
1. **Regular Login** (as SuperAdmin) → Get admin token
2. **Get All Candidates** → View all candidates
3. **Get Candidate by ID** → View specific candidate
4. **Update Candidate by ID** → Modify candidate data

### Scenario 3: Soft Delete & Restore Flow
1. **Regular Login** (as SuperAdmin)
2. **Get All Candidates** → Get candidate ID
3. **Soft Delete Candidate** → Mark as deleted
4. **Get All Candidates (with Deleted)** → Verify deletion
5. **Restore Candidate** → Restore candidate
6. **Get All Candidates (Active Only)** → Verify restoration

---

## Expected Responses

### ✅ Success (200)
```json
{
  "message": "Success message",
  "data": { ... }
}
```

### ❌ Unauthorized (401)
```json
{
  "error": "Invalid credentials"
}
```

### ❌ Forbidden (403)
```json
{
  "error": "Access denied: Not a candidate"
}
```

### ❌ Not Found (404)
```json
{
  "error": "Candidate not found"
}
```

---

## Troubleshooting

### Issue: "No token provided"
**Solution**: Run a login request first to get the access token

### Issue: "Access denied"
**Solution**: Make sure you're logged in with the correct user type:
- Candidate endpoints require candidate login
- Admin endpoints require superadmin login

### Issue: "Database does not exist"
**Solution**: This is the bug we identified. Make sure the fix in `implementation_plan.md` is applied.

### Issue: Token expired
**Solution**: Run the login request again to get a fresh token

---

## Tips

1. **Auto Token Management**: The collection automatically saves tokens after login - no manual copying needed!

2. **Auto ID Capture**: When you get all candidates, the first candidate's ID is automatically saved for use in other requests

3. **Test in Order**: Follow the folder structure from top to bottom for best results

4. **Check Console**: Postman console shows saved variables and helps with debugging

5. **Use Environments**: For testing multiple servers (dev, staging, prod), create Postman environments

---

## Next Steps

After testing in Postman:
1. ✅ Verify all endpoints work correctly
2. ✅ Document any issues found
3. ✅ Share collection with your team
4. ✅ Create automated tests using Postman's test scripts
