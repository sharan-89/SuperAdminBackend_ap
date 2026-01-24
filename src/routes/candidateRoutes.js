import express from 'express';
import { body, validationResult } from 'express-validator';
import {
  createOrGetVerification,
  upsertVerificationIdentificationDetails,
  upsertVerificationIdentificationDetailsMongo
} from '../services/verificationService.js';
import {
  getCandidateProfile,
  updateCandidateProfile,
  getAllCandidates,
  createCandidate
} from '../services/candidateService.js';
import { authenticateJWT, requireSuperAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

/**
 * @swagger
 * /candidates:
 *   post:
 *     summary: Create a new candidate
 *     tags: [Candidates]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, email]
 *             properties:
 *               name:
 *                 type: string
 *               email:
 *                 type: string
 *               phoneNumber:
 *                 type: string
 *               collegeName:
 *                 type: string
 *               education:
 *                 type: string
 *               address:
 *                 type: string
 *     responses:
 *       201:
 *         description: Candidate created successfully
 *       400:
 *         description: Invalid input or candidate already exists
 */
router.post('/', authenticateJWT, requireSuperAdmin, [
  body('name').notEmpty().withMessage('Name is required'),
  body('email').isEmail().withMessage('Valid email is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    const candidate = await createCandidate(req.body);
    res.status(201).json({ message: 'Candidate created successfully', candidate });
  } catch (error) {
    res.status(400).json({ error: error.message || 'Failed to create candidate' });
  }
});

/**
 * @swagger
 * /candidates/profile:
 *   get:
 *     summary: Get logged-in candidate profile
 *     tags: [Candidates]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Candidate profile details
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden (Not a candidate)
 */
router.get('/profile', authenticateJWT, async (req, res) => {
  try {
    if (req.user.userType !== 'CANDIDATE') {
      return res.status(403).json({ error: 'Access denied: Not a candidate' });
    }
    const profile = await getCandidateProfile(req.user.id);
    res.json(profile);
  } catch (error) {
    res.status(400).json({ error: error.message || 'Failed to fetch profile' });
  }
});

/**
 * @swagger
 * /candidates/profile:
 *   put:
 *     summary: Update logged-in candidate profile
 *     tags: [Candidates]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               phone_number:
 *                 type: string
 *               college_name:
 *                 type: string
 *               education:
 *                 type: string
 *               address:
 *                 type: string
 *     responses:
 *       200:
 *         description: Profile updated successfully
 */
router.put('/profile', authenticateJWT, async (req, res) => {
  try {
    if (req.user.userType !== 'CANDIDATE') {
      return res.status(403).json({ error: 'Access denied: Not a candidate' });
    }
    const updated = await updateCandidateProfile(req.user.id, req.body);
    res.json({ message: 'Profile updated successfully', candidate: updated });
  } catch (error) {
    res.status(400).json({ error: error.message || 'Failed to update profile' });
  }
});

/**
 * @swagger
 * /candidates/all:
 *   get:
 *     summary: Get all candidates (Admin only)
 *     tags: [Candidates]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of all candidates
 */
router.get('/all', authenticateJWT, requireSuperAdmin, async (req, res) => {
  try {
    const candidates = await getAllCandidates();
    res.json({ candidates, total: candidates.length });
  } catch (error) {
    res.status(500).json({ error: error.message || 'Failed to fetch candidates' });
  }
});

/**
 * @swagger
 * /candidates/{id}:
 *   get:
 *     summary: Get a specific candidate by ID (Admin only)
 *     tags: [Candidates]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Candidate details
 */
router.get('/:id', authenticateJWT, async (req, res) => {
  try {
    const allowed = ['SUPERADMIN', 'ADMIN', 'SUPERADMIN_USER', 'SUPER_ADMIN'];
    if (!allowed.includes(req.user.userType)) {
      return res.status(403).json({ error: 'Access denied: Admin only' });
    }
    const profile = await getCandidateProfile(req.params.id);
    res.json(profile);
  } catch (error) {
    res.status(404).json({ error: error.message || 'Candidate not found' });
  }
});

/**
 * @swagger
 * /candidates/{id}:
 *   put:
 *     summary: Update a specific candidate by ID (Admin only)
 *     tags: [Candidates]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [active, inactive, suspended, pending]
 *               verification_status:
 *                 type: string
 *                 enum: [not_submitted, pending, verified, rejected]
 *               name:
 *                 type: string
 *               email:
 *                 type: string
 *               phone_number:
 *                 type: string
 *               college_name:
 *                 type: string
 *               education:
 *                 type: string
 *               address:
 *                 type: string
 *               notes:
 *                 type: string
 *     responses:
 *       200:
 *         description: Candidate updated successfully
 */
router.put('/:id', authenticateJWT, async (req, res) => {
  try {
    const allowed = ['SUPERADMIN', 'ADMIN', 'SUPERADMIN_USER', 'SUPER_ADMIN'];
    if (!allowed.includes(req.user.userType)) {
      return res.status(403).json({ error: 'Access denied: Admin only' });
    }
    const updated = await updateCandidateProfile(req.params.id, req.body);
    res.json({ message: 'Candidate updated successfully', candidate: updated });
  } catch (error) {
    res.status(400).json({ error: error.message || 'Failed to update candidate' });
  }
});

export default router;