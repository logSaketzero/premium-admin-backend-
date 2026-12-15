/**
 * @swagger
 * tags:
 *   name: Check Balance
 *   description: APIs to support the Check Balance module
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     CheckBalanceItem:
 *       type: object
 *       properties:
 *         bank_id:
 *           type: integer
 *           description: The database ID of the bank account
 *           example: 47
 *         bank_name:
 *           type: string
 *           description: The name of the bank
 *           example: HDFC BANK
 *         user_name:
 *           type: string
 *           description: The username of the admin who owns the bank
 *           example: normal_admin
 *         difference_id:
 *           type: integer
 *           description: The ID of the morning balance difference entry (can be null if not entered yet today)
 *           example: 5
 *         morning_balance:
 *           type: number
 *           description: The morning balance amount (can be null)
 *           example: 250000.00
 *         approved:
 *           type: integer
 *           description: Approval status of the morning balance (0 = pending, 1 = approved)
 *           example: 0
 *         created_at:
 *           type: string
 *           format: date-time
 *           description: The date-time when the morning balance was created (can be null if not entered)
 *           example: 2026-06-30T10:00:00Z
 *         morning_image:
 *           type: string
 *           description: The screenshot image filename of the morning entry (can be null)
 *           example: balance_attachment.jpg
 */

/**
 * @swagger
 * /api/check-balance:
 *   get:
 *     summary: Fetch morning balance differences for checking
 *     description: Returns a list of bank accounts with their corresponding morning balance differences and screenshot images.
 *     tags: [Check Balance]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: admin_id
 *         schema:
 *           type: integer
 *         description: Filter by administrator ID
 *       - in: query
 *         name: bank_name
 *         schema:
 *           type: string
 *         description: Filter by bank name (fuzzy search)
 *       - in: query
 *         name: date
 *         schema:
 *           type: string
 *           format: date
 *         description: Filter by specific entry date (YYYY-MM-DD)
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date
 *         description: Filter by start date of range (YYYY-MM-DD)
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date
 *         description: Filter by end date of range (YYYY-MM-DD)
 *       - in: query
 *         name: approved
 *         schema:
 *           type: integer
 *         description: Filter by approval status (0 = pending, 1 = approved)
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number for pagination
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Number of records to load per page
 *     responses:
 *       200:
 *         description: Balances fetched successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Balances fetched successfully
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/CheckBalanceItem'
 *                 pagination:
 *                   type: object
 *                   properties:
 *                     currentPage:
 *                       type: integer
 *                       example: 1
 *                     perPage:
 *                       type: integer
 *                       example: 10
 *                     totalRecords:
 *                       type: integer
 *                       example: 25
 *                     totalPages:
 *                       type: integer
 *                       example: 3
 *                     hasMore:
 *                       type: boolean
 *                       example: true
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/check-balance/approve:
 *   post:
 *     summary: Approve a morning balance difference
 *     description: Sets the approved flag to 1 for the specified morning balance difference ID.
 *     tags: [Check Balance]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - difference_id
 *             properties:
 *               difference_id:
 *                 type: integer
 *                 description: The ID of the morning balance difference entry to approve
 *                 example: 5
 *     responses:
 *       200:
 *         description: Approved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Balance difference approved successfully
 *       400:
 *         description: Bad Request - Missing difference_id
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Difference record not found
 */

/**
 * @swagger
 * /api/check-balance/total:
 *   get:
 *     summary: Fetch the total approved morning balance sum
 *     description: Returns the sum of morning balances for all matching approved records (approved = 1).
 *     tags: [Check Balance]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: admin_id
 *         schema:
 *           type: integer
 *         description: Filter by administrator ID
 *       - in: query
 *         name: bank_name
 *         schema:
 *           type: string
 *         description: Filter by bank name (exact case-insensitive match)
 *       - in: query
 *         name: ddate
 *         schema:
 *           type: string
 *           format: date
 *         description: Exact date filter for single day query
 *       - in: query
 *         name: from_date
 *         schema:
 *           type: string
 *           format: date
 *         description: Start date range filter
 *       - in: query
 *         name: to_date
 *         schema:
 *           type: string
 *           format: date
 *         description: End date range filter
 *     responses:
 *       200:
 *         description: Total balance fetched successfully.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Total balance fetched successfully.
 *                 data:
 *                   type: object
 *                   properties:
 *                     total_balance:
 *                       type: number
 *                       example: 1250000.00
 *       401:
 *         description: Unauthorized
 */
