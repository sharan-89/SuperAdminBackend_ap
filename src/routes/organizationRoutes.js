import express from 'express';
import { authenticateJWT } from '../middleware/authMiddleware.js';
import { getOrganizationContext } from '../utils/organizationResolver.js';
import { getOrganizationUsersData, getOrganizationRolesData, getOrganizationVendorsData } from '../services/organizationService.js';
const router = express.Router();
function ensureTenantAccess(requesterTenantId, targetTenantId) {
  if (requesterTenantId === 'superadmin') {
    return;
  }
  if (requesterTenantId !== targetTenantId) {
    const error = new Error('Cannot access other organizations');
    error.status = 403;
    throw error;
  }
}
/**
 * @swagger
 * /organizations/{organizationId}/users:
 *   get:
 *     summary: Get users in an organization
 *     tags: [Organization]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: organizationId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of users
 */
router.get('/:organizationId/users', authenticateJWT, async (req, res) => {
  try {
    const { organizationId } = req.params;
    const context = await getOrganizationContext(organizationId);
    ensureTenantAccess(req.user.tenantId, context.tenantId);
    const result = await getOrganizationUsersData(context.tenantId, { context });
    res.json(result);
  } catch (error) {
    const status = error.status || (error.message?.includes('not found') ? 404 : 500);
    res.status(status).json({ error: error.message || 'Failed to fetch organization users' });
  }
});
/**
 * @swagger
 * /organizations/{organizationId}/roles:
 *   get:
 *     summary: Get roles in an organization
 *     tags: [Organization]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: organizationId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of roles
 */
router.get('/:organizationId/roles', authenticateJWT, async (req, res) => {
  try {
    const { organizationId } = req.params;
    const context = await getOrganizationContext(organizationId);
    ensureTenantAccess(req.user.tenantId, context.tenantId);
    const result = await getOrganizationRolesData(context.tenantId, { context });
    res.json(result);
  } catch (error) {
    const status = error.status || (error.message?.includes('not found') ? 404 : 500);
    res.status(status).json({ error: error.message || 'Failed to fetch organization roles' });
  }
});
router.get('/:organizationId/vendors', authenticateJWT, async (req, res) => {
  try {
    const { organizationId } = req.params;
    const context = await getOrganizationContext(organizationId);
    ensureTenantAccess(req.user.tenantId, context.tenantId);
    const result = await getOrganizationVendorsData(context.tenantId, { context });
    res.json(result);
  } catch (error) {
    const status = error.status || (error.message?.includes('not found') ? 404 : 500);
    res.status(status).json({ error: error.message || 'Failed to fetch organization vendors' });
  }
});
export default router;