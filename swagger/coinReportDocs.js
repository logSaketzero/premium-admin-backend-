/**
 * @swagger
 * tags:
 *   name: Coin Report
 *   description: APIs for coin flip transaction reports and analytics
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     CoinReportItem:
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
 *         match_title:
 *           type: string
 *           example: IPL Coin Flip Round 1
 *         side:
 *           type: string
 *           enum: [Head, Tail]
 *           example: Head
 *         bet_amount:
 *           type: number
 *           example: 500.00
 *         credit_amount:
 *           type: number
 *           description: Amount credited to user (null if not yet credited)
 *           example: 975.00
 *         t_status:
 *           type: string
 *           description: Transaction status (e.g. Win, Loss, Pending)
 *           example: Win
 *         transaction_date:
 *           type: string
 *           format: date-time
 *           example: "2026-06-15 18:35:00"
 *     CoinReportTotals:
 *       type: object
 *       properties:
 *         total_bet:
 *           type: number
 *           description: Total amount bet across filtered records
 *           example: 250000.00
 *         total_credit:
 *           type: number
 *           description: Total amount credited across filtered records
 *           example: 230000.00
 *         total_debit:
 *           type: number
 *           description: Total amount debited (losses) across filtered records
 *           example: 20000.00
 */

/**
 * @swagger
 * /api/coin-report/listing:
 *   get:
 *     summary: Get coin flip transaction report
 *     description: Returns paginated report rows with credit/debit/bet totals. Supports filtering by date, user, and transaction status.
 *     tags: [Coin Report]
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
 *         description: "1 = single date (date required), 2 = date range (from_date & to_date required)"
 *       - in: query
 *         name: date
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
 *         name: by_user
 *         schema:
 *           type: integer
 *         description: Filter by user ID
 *       - in: query
 *         name: short_by
 *         schema:
 *           type: string
 *           maxLength: 64
 *         description: Filter by transaction status (e.g. Win, Loss)
 *     responses:
 *       200:
 *         description: Coin report fetched successfully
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
 *                     $ref: '#/components/schemas/CoinReportItem'
 *                 totals:
 *                   $ref: '#/components/schemas/CoinReportTotals'
 *                 total:
 *                   type: integer
 *                   description: Total number of matching records
 *                   example: 200
 *                 page:
 *                   type: integer
 *                   example: 1
 *                 limit:
 *                   type: integer
 *                   example: 10
 *                 totalPages:
 *                   type: integer
 *                   example: 20
 *       401:
 *         description: Unauthorized
 */
