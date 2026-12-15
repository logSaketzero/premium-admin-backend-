/**
 * @swagger
 * tags:
 *   - name: Dashboard
 *     description: Dashboard APIs
 */

/**
 * @swagger
 * /api/dashboard:
 *   get:
 *     summary: Get dashboard summary data
 *     tags:
 *       - Dashboard
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Dashboard data fetched successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     totalUsers:
 *                       type: integer
 *                       example: 125
 *                     totalBets:
 *                       type: integer
 *                       example: 890
 *                     totalWithdrawals:
 *                       type: integer
 *                       example: 42
 *                     totalTeams:
 *                       type: integer
 *                       example: 8
 *                     totalMatches:
 *                       type: integer
 *                       example: 24
 *       401:
 *         description: Authorization token is required or invalid
 */
