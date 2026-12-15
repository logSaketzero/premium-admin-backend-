/**
 * @swagger
 * /api/admin/wallet-report/total-count:
 *   get:
 *     summary: Wallet Report Total Count API
 *     tags: [Wallet Report]
 *
 *     security:
 *       - bearerAuth: []
 *
 *     parameters:
 *       - in: query
 *         name: type
 *         required: false
 *         schema:
 *           type: string
 *           enum:
 *             - current
 *             - archive
 *             - all
 *         example: current
 *         description: Select wallet report data source
 *
 *     responses:
 *       200:
 *         description: Wallet report total count fetched successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *
 *                 message:
 *                   type: string
 *                   example: Wallet report total count fetched successfully.
 *
 *                 data:
 *                   type: object
 *
 *                   properties:
 *                     totalAmount:
 *                       type: string
 *                       example: "28205222134.42"
 *
 *                     totalCredited:
 *                       type: string
 *                       example: "3319269882.04"
 *
 *                     totalDebited:
 *                       type: string
 *                       example: "3286756067.07"
 */

/**
 * @swagger
 * /api/admin/wallet-report/view-all-result:
 *   get:
 *     summary: Wallet Report View All Result API
 *     tags: [Wallet Report]
 *
 *     security:
 *       - bearerAuth: []
 *
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         example: Dheeraj
 *
 *       - in: query
 *         name: user_id
 *         schema:
 *           type: integer
 *         example: 3079
 *
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *         example: Bet
 *
 *       - in: query
 *         name: dataType
 *         schema:
 *           type: string
 *           enum:
 *             - current
 *             - archive
 *             - all
 *         example: all
 *
 *     responses:
 *       200:
 *         description: Wallet report view all result fetched successfully. Transaction rows include match_id, match_name, match_time, match_date, and win_ratio when match details are available.
 */

/**
 * @swagger
 * /api/admin/wallet-report/filter-listing:
 *   get:
 *     summary: Wallet Report Filter & Listing API
 *     tags: [Wallet Report]
 *
 *     security:
 *       - bearerAuth: []
 *
 *     parameters:
 *
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *
 *       - in: query
 *         name: userId
 *         schema:
 *           type: integer
 *         example: 3079
 *
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum:
 *             - Bet
 *             - Cancel
 *             - Deposit
 *             - Withdrawal
 *             - Win
 *             - Deposit by Admin
 *             - Withdrawal by Admin
 *         example: Deposit
 *
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         example: Dheeraj
 *
 *       - in: query
 *         name: dayType
 *         schema:
 *           type: string
 *           enum:
 *             - today
 *             - yesterday
 *             - last7days
 *             - custom
 *         example: today
 *
 *       - in: query
 *         name: fromDate
 *         schema:
 *           type: string
 *         example: 2026-05-01
 *
 *       - in: query
 *         name: toDate
 *         schema:
 *           type: string
 *         example: 2026-05-13
 *
 *     responses:
 *       200:
 *         description: Wallet report filter listing fetched successfully. Transaction rows include match_id, match_name, match_time, match_date, and win_ratio when match details are available.
 */
