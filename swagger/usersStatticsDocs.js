/**
 * @swagger
 * tags:
 *   - name: Users Statistics
 *     description: Users Statistics APIs
 */

/**
 * @swagger
 * /api/users-statistics/filter:
 *   get:
 *     summary: Get filtered user transaction statistics
 *     tags:
 *       - Users Statistics
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: userId
 *         schema:
 *           type: integer
 *         description: Optional ID of the user to filter transactions for
 *       - in: query
 *         name: dayType
 *         schema:
 *           type: string
 *           enum: ["1", "2"]
 *         required: false
 *         description: "Date type filter: '1' for a single date, '2' for a date range"
 *       - in: query
 *         name: ddate
 *         schema:
 *           type: string
 *           format: date
 *         description: "Date for single day filter (required if dayType is '1')"
 *       - in: query
 *         name: fromDate
 *         schema:
 *           type: string
 *           format: date
 *         description: "Start date for date range filter (required if dayType is '2')"
 *       - in: query
 *         name: toDate
 *         schema:
 *           type: string
 *           format: date
 *         description: "End date for date range filter (required if dayType is '2')"
 *     responses:
 *       200:
 *         description: Users statistics data fetched successfully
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
 *                   example: User statistics fetched successfully.
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       t_status:
 *                         type: string
 *                         example: Deposit
 *                       total_credit:
 *                         type: number
 *                         example: 50000
 *                       total_debit:
 *                         type: number
 *                         example: 0
 *       400:
 *         description: Invalid or missing parameters
 *       401:
 *         description: Authorization token is required or invalid
 *       500:
 *         description: Internal server error
 */
