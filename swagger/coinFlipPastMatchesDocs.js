/**
 * @swagger
 * tags:
 *   name: Coin Flip - Past Matches
 *   description: APIs for viewing past coin flip match results and winners
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     CoinFlipPastMatch:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *           example: 5
 *         match_title:
 *           type: string
 *           example: IPL Coin Flip Round 1
 *         match_sub_title:
 *           type: string
 *           example: Opening Match
 *         match_date:
 *           type: string
 *           format: date
 *           example: "2026-06-10"
 *         match_time:
 *           type: string
 *           example: "18:30"
 *         win_ratio:
 *           type: number
 *           example: 95.00
 *         result:
 *           type: string
 *           enum: [Head, Tail]
 *           example: Head
 *         total_bets:
 *           type: integer
 *           example: 120
 *         total_amount:
 *           type: number
 *           example: 120000.00
 *     CoinFlipWinner:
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
 *         bet_amount:
 *           type: number
 *           example: 500.00
 *         credit_amount:
 *           type: number
 *           example: 975.00
 *         side:
 *           type: string
 *           enum: [Head, Tail]
 *           example: Head
 */

/**
 * @swagger
 * /api/coin-flip-past-matches/listing:
 *   get:
 *     summary: Get paginated past coin flip match results
 *     tags: [Coin Flip - Past Matches]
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
 *         description: "1 = single date + time range, 2 = date range"
 *       - in: query
 *         name: date
 *         schema:
 *           type: string
 *           format: date
 *         description: Exact date filter (YYYY-MM-DD), used when day_type=1
 *       - in: query
 *         name: from_time
 *         schema:
 *           type: string
 *         description: "Start time filter (HH:MM), used when day_type=1"
 *       - in: query
 *         name: to_time
 *         schema:
 *           type: string
 *         description: "End time filter (HH:MM), used when day_type=1"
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
 *         description: Past matches fetched successfully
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
 *                     $ref: '#/components/schemas/CoinFlipPastMatch'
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
 *                       example: 85
 *                     totalPages:
 *                       type: integer
 *                       example: 9
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/coin-flip-past-matches/{id}/winners:
 *   get:
 *     summary: Get winners for a past coin flip match
 *     description: Returns users who won and were credited for the specified past match.
 *     tags: [Coin Flip - Past Matches]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Past match ID
 *     responses:
 *       200:
 *         description: Winners fetched successfully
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
 *                     $ref: '#/components/schemas/CoinFlipWinner'
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Match not found
 */
