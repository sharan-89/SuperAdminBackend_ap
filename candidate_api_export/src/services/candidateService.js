import { getCandidatesCollection } from '../db/index.js';
import { findOne, find, updateOne } from '../db/mysql.js';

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
        'education', 'address', 'digital_cv', 'notes'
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
export async function getAllCandidates() {
    const collection = await getCandidatesCollection('superadmin');
    return await find(collection, { is_deleted: 0 });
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
