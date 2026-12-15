/**
 * @swagger
 * tags:
 *   name: Withdrawal Report
 *   description: APIs for withdrawal summary reports and analytics
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     WithdrawalReportItem:
 *       type: object
 *       properties:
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
 *         total_withdrawals:
 *           type: integer
 *           description: Total number of withdrawal transactions
 *           example: 3
 *         total_amount:
 *           type: number
 *           description: Total amount withdrawn
 *           example: 9000.00
 *         last_withdrawal_date:
 *           type: string
 *           format: date-time
 *           example: "2026-06-15 16:00:00"
 *         processed_by:
 *           type: string
 *           description: Admin username who processed the withdrawals
 *           example: superadmin
 *     WithdrawalReportSummary:
 *       type: object
 *       properties:
 *         total_count:
 *           type: integer
 *           description: Total number of withdrawals in the filtered period
 *           example: 150
 *         total_amount:
 *           type: number
 *           description: Total amount withdrawn in the filtered period
 *           example: 450000.00
 */

/**
 * @swagger
 * /api/withdrawal-report/summary:
 *   get:
 *     summary: Get withdrawal summary totals
 *     description: Returns aggregate counts and amounts for withdrawals matching the given filters.
 *     tags: [Withdrawal Report]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: admin_by
 *         schema:
 *           type: integer
 *         description: Filter by admin ID who processed the withdrawal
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
 *         description: Withdrawal summary fetched successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/WithdrawalReportSummary'
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/withdrawal-report/list:
 *   get:
 *     summary: Get paginated withdrawal report
 *     tags: [Withdrawal Report]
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
 *         name: admin_by
 *         schema:
 *           type: integer
 *         description: Filter by admin ID who processed the withdrawal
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
 *         description: Withdrawal report fetched successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/WithdrawalReportItem'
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
 *                       example: 150
 *                     totalPages:
 *                       type: integer
 *                       example: 15
 *       401:
 *         description: Unauthorized
 */
