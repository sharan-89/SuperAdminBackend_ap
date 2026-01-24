import { getCandidatesCollection } from '../db/index.js';
import { findOne, find, updateOne, insertOne } from '../db/mysql.js';
import { v4 as uuidv4 } from 'uuid';

/**
 * Get candidate profile by ID
 * @param {string} candidateId - Candidate ID
 * @returns {Promise<Object>} Candidate profile
 */
export async function getCandidateProfile(candidateId) {
    const collection = await getCandidatesCollection('superadmin');
    const candidate = await findOne(collection, { id: candidateId });

    if (!candidate) {
        throw new Error('Candidate not found');
    }

    // Remove sensitive or unnecessary fields
    const { otp, otp_expires_at, ...profile } = candidate;
    return profile;
}

/**
 * Update candidate profile
 * @param {string} candidateId - Candidate ID
 * @param {Object} updates - Fields to update
 * @returns {Promise<Object>} Updated profile
 */
export async function updateCandidateProfile(candidateId, updates) {
    const collection = await getCandidatesCollection('superadmin');

    // Validate candidate exists
    const existing = await findOne(collection, { id: candidateId });
    if (!existing) {
        throw new Error('Candidate not found');
    }

    // Filter out fields that shouldn't be updated directly via this method
    const allowedUpdates = [
        'name', 'phone_number', 'mobile', 'college_name',
        'education', 'address', 'digital_cv', 'notes',
        'status', 'verification_status', 'email'
    ];

    const filteredUpdates = {};
    for (const key of allowedUpdates) {
        if (updates[key] !== undefined) {
            filteredUpdates[key] = updates[key];
        }
    }

    if (Object.keys(filteredUpdates).length === 0) {
        return existing;
    }

    filteredUpdates.updated_at = new Date();

    await updateOne(collection, { id: candidateId }, { $set: filteredUpdates });

    return { ...existing, ...filteredUpdates };
}

/**
 * Get all candidates (for admin)
 * @returns {Promise<Array>} List of candidates
 */
export async function getAllCandidates(includeDeleted = false) {
    const collection = await getCandidatesCollection('superadmin');

    // Prefer soft-delete filter, but fall back gracefully if column is missing
    try {
        if (includeDeleted) {
            return await find(collection, {}); // no filter
        }
        return await find(collection, { is_deleted: 0 });
    } catch (error) {
        const isMissingColumn =
            error?.code === 'ER_BAD_FIELD_ERROR' ||
            (error?.message && error.message.includes('is_deleted'));
        if (isMissingColumn) {
            // Column not present in this schema; return all rows instead of failing
            return await find(collection, {});
        }
        throw error;
    }
}

/**
 * Get candidate profile by email
 * @param {string} email - Candidate email
 * @returns {Promise<Object>} Candidate profile
 */
export async function getCandidateByEmail(email) {
    const collection = await getCandidatesCollection('superadmin');
    return await findOne(collection, { email });
}

// Helper to generate human-readable candidate codes (CAN001, CAN002, ...)
async function generateCandidateCode(collection) {
    const connection = await collection.pool.getConnection();
    try {
        const [rows] = await connection.execute(
            'SELECT candidate_code FROM candidates WHERE candidate_code IS NOT NULL ORDER BY candidate_code DESC LIMIT 1'
        );
        if (!rows.length || !rows[0].candidate_code) {
            return 'CAN001';
        }
        const last = rows[0].candidate_code; // e.g. CAN010
        const num = parseInt(last.replace(/^CAN/, ''), 10) || 0;
        const next = num + 1;
        return `CAN${next.toString().padStart(3, '0')}`;
    } finally {
        connection.release();
    }
}

/**
 * Create a new candidate
 * @param {Object} candidateData - Candidate data
 * @returns {Promise<Object>} Created candidate
 */
export async function createCandidate(candidateData) {
    const collection = await getCandidatesCollection('superadmin');

    // Check if email already exists
    const existing = await findOne(collection, { email: candidateData.email });
    if (existing) {
        throw new Error('Candidate with this email already exists');
    }

    const candidateCode = await generateCandidateCode(collection);

    const newCandidate = {
        id: uuidv4(),
        candidate_code: candidateCode,
        name: candidateData.name,
        email: candidateData.email,
        phone_number: candidateData.phoneNumber || candidateData.mobile || null,
        mobile: candidateData.mobile || candidateData.phoneNumber || null, // Ensure both fields are populated if possible
        college_name: candidateData.collegeName || null,
        education: candidateData.education || null,
        address: candidateData.address || null,
        status: 'active',
        verification_status: 'not_submitted',
        is_deleted: false,
        created_at: new Date(),
        updated_at: new Date()
    };

    await insertOne(collection, newCandidate);
    return newCandidate;
}
