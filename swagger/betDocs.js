/**
 * @swagger
 * tags:
 *   name: Bets
 *   description: Bet Management APIs
 */

/**
 * @swagger
 * /api/bets/match-bets/{matchId}:
 *   get:
 *     summary: Get bets by match ID
 *     tags: [Bets]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: matchId
 *         required: true
 *         schema:
 *           type: integer
 *         description: Match ID
 *         example: 32125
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
 *         description: Number of records per page
 *     responses:
 *       200:
 *         description: Match bets fetched successfully
 *       400:
 *         description: Invalid match ID or match not found
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/bets/total-bet-amount/{matchId}:
 *   get:
 *     summary: Get total bet amount by team for a match
 *     tags: [Bets]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: matchId
 *         required: true
 *         schema:
 *           type: integer
 *         description: Match ID
 *         example: 32125
 *     responses:
 *       200:
 *         description: Total bet amount fetched successfully
 *       400:
 *         description: Invalid match ID or match not found
 *       401:
 *         description: Unauthorized
 */
