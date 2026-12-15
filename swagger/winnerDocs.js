/**
 * @swagger
 * tags:
 *   name: Winner
 *   description: APIs for declaring match winners and managing betting status
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     WinnerItem:
 *       type: object
 *       properties:
 *         wid:
 *           type: integer
 *           example: 12
 *         match_id:
 *           type: integer
 *           example: 45
 *         team_id:
 *           type: integer
 *           example: 3
 *         win_ratio:
 *           type: array
 *           items:
 *             type: string
 *           example: ["98", "80"]
 *         win_date:
 *           type: string
 *           format: date-time
 *           example: "2026-06-15 18:30:00"
 *         userBy:
 *           type: integer
 *           example: 1
 *         team_name:
 *           type: string
 *           example: Bengaluru Blasters
 *         match_name:
 *           type: string
 *           example: Bengaluru Blasters vs Coastal Kings
 *         match_date:
 *           type: string
 *           format: date
 *           example: "2026-06-15"
 *         match_time:
 *           type: array
 *           items:
 *             type: string
 *           example: ["06:07", "08:15"]
 *         announced_by:
 *           type: string
 *           example: superadmin
 *     WinnerUserItem:
 *       type: object
 *       properties:
 *         trans_id:
 *           type: integer
 *           example: 201
 *         credit_amount:
 *           type: number
 *           example: 980.00
 *         transaction_date:
 *           type: string
 *           format: date-time
 *           example: "2026-06-15 18:35:00"
 *         user_id:
 *           type: integer
 *           example: 88
 *         first_name:
 *           type: string
 *           example: Ravi
 *         last_name:
 *           type: string
 *           example: Kumar
 *         email:
 *           type: string
 *           example: ravi@example.com
 *         phone:
 *           type: string
 *           example: "9876543210"
 *         wid:
 *           type: integer
 *           example: 12
 *     MatchForWinner:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *           example: 45
 *         match_name:
 *           type: string
 *           example: Bengaluru Blasters vs Coastal Kings
 *     MatchTeam:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *           example: 3
 *         team_name:
 *           type: string
 *           example: Bengaluru Blasters
 *     BetStatus:
 *       type: object
 *       properties:
 *         on_off_value:
 *           type: string
 *           enum: ["0", "1"]
 *           example: "1"
 *         open_time:
 *           type: string
 *           format: date-time
 *           example: "2026-06-15 06:00:00"
 */

/**
 * @swagger
 * /api/winner/list:
 *   get:
 *     summary: Get paginated list of declared winners
 *     tags: [Winner]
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
 *         name: pageSize
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Records per page
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Filter by match name (fuzzy search)
 *       - in: query
 *         name: match_id
 *         schema:
 *           type: integer
 *         description: Filter by match ID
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
 *         description: Exact date filter (used when day_type=1)
 *       - in: query
 *         name: from_date
 *         schema:
 *           type: string
 *           format: date
 *         description: Start of date range (used when day_type=2)
 *       - in: query
 *         name: to_date
 *         schema:
 *           type: string
 *           format: date
 *         description: End of date range (used when day_type=2)
 *     responses:
 *       200:
 *         description: Winner list fetched successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 total:
 *                   type: integer
 *                   example: 50
 *                 page:
 *                   type: integer
 *                   example: 1
 *                 limit:
 *                   type: integer
 *                   example: 10
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/WinnerItem'
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/winner/users/{winId}:
 *   get:
 *     summary: Get users credited for a specific winner declaration
 *     tags: [Winner]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: winId
 *         required: true
 *         schema:
 *           type: integer
 *         description: Winner ID (wid)
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: pageSize
 *         schema:
 *           type: integer
 *           default: 10
 *     responses:
 *       200:
 *         description: Winner users fetched successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 total:
 *                   type: integer
 *                   example: 25
 *                 page:
 *                   type: integer
 *                   example: 1
 *                 limit:
 *                   type: integer
 *                   example: 10
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/WinnerUserItem'
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Winner not found
 */

/**
 * @swagger
 * /api/winner/matches:
 *   get:
 *     summary: Get live matches available for winner declaration
 *     description: Returns matches that are live, active, not cancelled, and do not already have a winner declared.
 *     tags: [Winner]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Matches fetched successfully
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
 *                     $ref: '#/components/schemas/MatchForWinner'
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/winner/match-teams/{matchId}:
 *   get:
 *     summary: Get teams and time windows for a match
 *     description: Returns both teams, match time windows, and win ratios for the selected match. Used to populate the Add Winner dialog.
 *     tags: [Winner]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: matchId
 *         required: true
 *         schema:
 *           type: integer
 *         description: Match ID
 *     responses:
 *       200:
 *         description: Match teams fetched successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     match_id:
 *                       type: integer
 *                       example: 45
 *                     match_name:
 *                       type: string
 *                       example: Bengaluru Blasters vs Coastal Kings
 *                     match_time:
 *                       type: array
 *                       items:
 *                         type: string
 *                       example: ["06:07", "08:15"]
 *                     win_ratio:
 *                       type: array
 *                       items:
 *                         type: string
 *                       example: ["98", "80"]
 *                     teams:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/MatchTeam'
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Match not found
 */

/**
 * @swagger
 * /api/winner/add:
 *   post:
 *     summary: Declare a winner for a match
 *     description: Creates a winner record, calculates win amounts based on time-slot ratios, and credits all winning bettors in a single transaction.
 *     tags: [Winner]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - match_id
 *               - team_id
 *             properties:
 *               match_id:
 *                 type: integer
 *                 description: ID of the match
 *                 example: 45
 *               team_id:
 *                 type: integer
 *                 description: ID of the winning team
 *                 example: 3
 *     responses:
 *       201:
 *         description: Winner declared successfully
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
 *                   example: Winner declared successfully
 *                 data:
 *                   type: object
 *                   properties:
 *                     winId:
 *                       type: integer
 *                       example: 12
 *                     betsProcessed:
 *                       type: integer
 *                       example: 38
 *       400:
 *         description: Bad Request - missing fields
 *       401:
 *         description: Unauthorized
 *       409:
 *         description: A winner has already been declared for this match
 */

/**
 * @swagger
 * /api/winner/bet-status:
 *   get:
 *     summary: Get current global betting on/off status
 *     tags: [Winner]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Bet status fetched successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/BetStatus'
 *       401:
 *         description: Unauthorized
 *   post:
 *     summary: Toggle global betting on or off
 *     tags: [Winner]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - on_off
 *             properties:
 *               on_off:
 *                 type: string
 *                 enum: ["0", "1"]
 *                 description: '"1" to enable betting, "0" to disable'
 *                 example: "1"
 *     responses:
 *       200:
 *         description: Betting status updated successfully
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
 *                   example: Betting turned ON successfully
 *                 data:
 *                   $ref: '#/components/schemas/BetStatus'
 *       400:
 *         description: Bad Request
 *       401:
 *         description: Unauthorized
 */
