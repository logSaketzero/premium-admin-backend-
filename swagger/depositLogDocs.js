/**
 * @swagger
 * tags:
 *   name: Deposit Log
 *   description: APIs for viewing deposit transaction logs
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     DepositLogItem:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *           example: 301
 *         user_id:
 *           type: integer
 *           example: 88
 *         first_name:
 *           type: string
 *           example: Ravi
 *         last_name:
 *           type: string
 *           example: Kumar
 *         phone:
 *           type: string
 *           example: "9876543210"
 *         amount:
 *           type: number
 *           example: 1000.00
 *         deposit_date:
 *           type: string
 *           format: date-time
 *           example: "2026-06-15 14:30:00"
 *         status:
 *           type: integer
 *           description: "1 = approved, 0 = pending, 2 = rejected"
 *           example: 1
 *         admin_name:
 *           type: string
 *           description: Name of the admin who processed the deposit
 *           example: superadmin
 */

/**
 * @swagger
 * /api/deposit-log/list:
 *   get:
 *     summary: Get paginated deposit log entries
 *     tags: [Deposit Log]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Records per page (max 100)
 *       - in: query
 *         name: by_user
 *         schema:
 *           type: integer
 *         description: Filter by user ID
 *       - in: query
 *         name: day_type
 *         schema:
 *           type: string
 *           enum: ["1", "2"]
 *         description: "1 = single date (ddate required), 2 = date range (from_date & to_date required)"
 *       - in: query
 *         name: ddate
 *         schema:
 *           type: string
 *           format: date
 *         description: Exact date filter (YYYY-MM-DD), used when day_type=1
 *       - in: query
 *         name: from_date
 *         schema:
 *           type: string
 *           format: date
 *         description: Start of date range, used when day_type=2
 *       - in: query
 *         name: to_date
 *         schema:
 *           type: string
 *           format: date
 *         description: End of date range, used when day_type=2
 *     responses:
 *       200:
 *         description: Deposit logs fetched successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/DepositLogItem'
 *                 pagination:
 *                   type: object
 *                   properties:
 *                     page:
 *                       type: integer
 *                       example: 1
 *                     limit:
 *                       type: integer
 *                       example: 10
 *                     total:
 *                       type: integer
 *                       example: 120
 *                     totalPages:
 *                       type: integer
 *                       example: 12
 *       401:
 *         description: Unauthorized
 */
