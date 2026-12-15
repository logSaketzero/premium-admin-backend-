/**
 * @swagger
 * tags:
 *   name: Coin Flip - Current Matches
 *   description: APIs for managing live coin flip match listings and editing
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     CoinFlipCurrentMatch:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *           example: 7
 *         match_title:
 *           type: string
 *           example: IPL Coin Flip Round 3
 *         match_sub_title:
 *           type: string
 *           example: Super Over Special
 *         match_date:
 *           type: string
 *           format: date
 *           example: "2026-06-15"
 *         match_time:
 *           type: string
 *           example: "18:30"
 *         win_ratio:
 *           type: number
 *           example: 95.00
 *         result:
 *           type: string
 *           enum: [Head, Tail, Automatic]
 *           example: Automatic
 *     CoinFlipMatchStats:
 *       type: object
 *       properties:
 *         head_count:
 *           type: integer
 *           description: Number of bets placed on Head
 *           example: 42
 *         tail_count:
 *           type: integer
 *           description: Number of bets placed on Tail
 *           example: 38
 *         total_bets:
 *           type: integer
 *           description: Total number of bets placed
 *           example: 80
 *         head_amount:
 *           type: number
 *           description: Total amount bet on Head
 *           example: 42000.00
 *         tail_amount:
 *           type: number
 *           description: Total amount bet on Tail
 *           example: 38000.00
 *     CoinFlipPastResult:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *           example: 5
 *         match_title:
 *           type: string
 *           example: IPL Coin Flip Round 1
 *         result:
 *           type: string
 *           enum: [Head, Tail]
 *           example: Head
 *         match_date:
 *           type: string
 *           format: date
 *           example: "2026-06-10"
 */

/**
 * @swagger
 * /api/coin-flip-current-matches/listing:
 *   get:
 *     summary: Get all current coin flip matches
 *     tags: [Coin Flip - Current Matches]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Current matches fetched successfully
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
 *                     $ref: '#/components/schemas/CoinFlipCurrentMatch'
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/coin-flip-current-matches/{id}/stats:
 *   get:
 *     summary: Get live head/tail bet stats for a match
 *     description: Returns head count, tail count, and total bet amounts. Intended for a 3-second polling interval on the live match view.
 *     tags: [Coin Flip - Current Matches]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Match ID
 *     responses:
 *       200:
 *         description: Stats fetched successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/CoinFlipMatchStats'
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Match not found
 */

/**
 * @swagger
 * /api/coin-flip-current-matches/{id}/past-results:
 *   get:
 *     summary: Get past results in the same series as this match
 *     description: Used to populate result badges in the edit dialog. Returns previous matches from the same copyof series.
 *     tags: [Coin Flip - Current Matches]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Match ID
 *     responses:
 *       200:
 *         description: Past results fetched successfully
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
 *                     $ref: '#/components/schemas/CoinFlipPastResult'
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Match not found
 */

/**
 * @swagger
 * /api/coin-flip-current-matches/{id}:
 *   get:
 *     summary: Get a single current match for edit form prefill
 *     tags: [Coin Flip - Current Matches]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Match ID
 *     responses:
 *       200:
 *         description: Match fetched successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/CoinFlipCurrentMatch'
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Match not found
 *   put:
 *     summary: Update editable fields of a current match
 *     tags: [Coin Flip - Current Matches]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Match ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - match_title
 *               - match_date
 *               - match_time
 *               - win_ratio
 *               - result
 *             properties:
 *               match_title:
 *                 type: string
 *                 maxLength: 255
 *                 example: IPL Coin Flip Round 3
 *               match_sub_title:
 *                 type: string
 *                 maxLength: 255
 *                 example: Super Over Special
 *               match_date:
 *                 type: string
 *                 format: date
 *                 example: "2026-06-15"
 *               match_time:
 *                 type: string
 *                 description: "Format: HH:MM or HH:MM:SS"
 *                 example: "18:30"
 *               win_ratio:
 *                 type: number
 *                 minimum: 0
 *                 maximum: 100
 *                 example: 95.00
 *               result:
 *                 type: string
 *                 enum: [Head, Tail, Automatic]
 *                 example: Automatic
 *     responses:
 *       200:
 *         description: Match updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/CoinFlipCurrentMatch'
 *       400:
 *         description: Bad Request - validation error
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Match not found
 *   delete:
 *     summary: Delete a current coin flip match
 *     tags: [Coin Flip - Current Matches]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Match ID
 *     responses:
 *       200:
 *         description: Match deleted successfully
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
 *                   example: Match deleted successfully
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Match not found
 */
