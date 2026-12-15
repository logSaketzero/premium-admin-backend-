/**
 * @swagger
 * tags:
 *   name: Deposit Report
 *   description: APIs for deposit summary reports and analytics
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     DepositReportItem:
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
 *         total_deposits:
 *           type: integer
 *           description: Total number of deposit transactions
 *           example: 5
 *         total_amount:
 *           type: number
 *           description: Total deposit amount
 *           example: 15000.00
 *         last_deposit_date:
 *           type: string
 *           format: date-time
 *           example: "2026-06-15 14:30:00"
 *     DepositReportSummary:
 *       type: object
 *       properties:
 *         total_count:
 *           type: integer
 *           description: Total number of deposits in the filtered period
 *           example: 320
 *         total_amount:
 *           type: number
 *           description: Total deposit amount in the filtered period
 *           example: 850000.00
 */

/**
 * @swagger
 * /api/deposit-report/summary:
 *   get:
 *     summary: Get deposit summary totals
 *     description: Returns aggregate totals for deposits matching the given filters.
 *     tags: [Deposit Report]
 *     security:
 *       - bearerAuth: []
 *     parameters:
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
 *       - in: query
 *         name: min_amount
 *         schema:
 *           type: number
 *         description: Minimum deposit amount filter
 *       - in: query
 *         name: max_amount
 *         schema:
 *           type: number
 *         description: Maximum deposit amount filter
 *     responses:
 *       200:
 *         description: Deposit summary fetched successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/DepositReportSummary'
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/deposit-report/list:
 *   get:
 *     summary: Get paginated deposit report with summary
 *     tags: [Deposit Report]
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
 *       - in: query
 *         name: min_amount
 *         schema:
 *           type: number
 *         description: Minimum deposit amount filter
 *       - in: query
 *         name: max_amount
 *         schema:
 *           type: number
 *         description: Maximum deposit amount filter
 *     responses:
 *       200:
 *         description: Deposit report fetched successfully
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
 *                     $ref: '#/components/schemas/DepositReportItem'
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
 *                       example: 320
 *                     totalPages:
 *                       type: integer
 *                       example: 32
 *                 summary:
 *                   $ref: '#/components/schemas/DepositReportSummary'
 *       401:
 *         description: Unauthorized
 */