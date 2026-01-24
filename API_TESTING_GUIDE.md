# API Testing Guide

This guide describes how to test the Superadmin Backend APIs using the Swagger UI or the automated test script.

## 1. Using Swagger UI

**URL**: [http://localhost:5000/api-docs/](http://localhost:5000/api-docs/)

The Swagger UI provides an interactive interface to test all API endpoints.

### Step-by-Step Testing

1.  **Authorize**: Click the green `Authorize` button at the top right.
    *   This is where you will input the `accessToken` you get from login.
    *   *Note: For the initial login, you don't need to be authorized.*

2.  **Login (Superadmin)**:
    *   Go to `POST /auth/login`.
    *   Click `Try it out`.
    *   Use the following credentials:
        ```json
        {
          "username": "superadmin@admin.com",
          "password": "SuperAdmin@123"
        }
        ```
    *   Click `Execute`.
    *   **Important**: Copy the `accessToken` from the response body.
    *   Scroll back to the top, click `Authorize`, paste the token into the `BearerAuth` (or similar) field, and click `Authorize`. Now you are logged in for all subsequent requests.

3.  **Test Core Endpoints**:
    Now that you are authorized as Superadmin, try these endpoints:
    *   **Get Dashboard Stats**: `GET /superadmin/dashboard-stats`
    *   **Get All Admins**: `GET /superadmin/all-admins`
    *   **Create Admin**: `POST /auth/create-admin` (Use a unique email/phone)
    *   **List Organizations**: `GET /organizations`

4.  **Login (Candidate)**:
    *   You can also test the Candidate flow.
    *   Endpoint: `POST /auth/candidate/login`
    *   Credentials:
        ```json
        {
          "username": "candidate@user.com",
          "password": "Candidate@123"
        }
        ```

### Default Credentials

| Role | Username | Password |
| :--- | :--- | :--- |
| **Superadmin** | `superadmin@admin.com` | `SuperAdmin@123` |
| **Admin** | `admin@organization.com` | `Admin@123` |
| **Candidate** | `candidate@user.com` | `Candidate@123` |

---

## 2. Automated Testing

We have a comprehensive test script that runs through all major flows automatically.

**To run the automated tests:**

1.  **Stop the current server**: If you have `npm start` running in a terminal, stop it (Ctrl+C).
2.  **Run the test script**:
    ```bash
    node test-apis.js
    ```
    *This script spins up its own server instance, runs tests against it, and then shuts it down.*

**What it tests:**
*   Server Health (`/health`)
*   Authentication (Login, Refresh, Logout)
*   Organization Management (Create, List)
*   User Management
*   Role Management
*   Job Management
*   Verification Workflows

## 3. Quick Health Check

*   **Endpoint**: [http://localhost:5000/health](http://localhost:5000/health)
*   **Method**: GET
*   **Expected Response**: `{"status": "healthy", ...}`
