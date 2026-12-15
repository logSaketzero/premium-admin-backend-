/**
 * @swagger
 * tags:
 *   name: Manage Match
 *   description: Manage Match APIs
 */

/**
 * @swagger
 * /api/manage-match/upcoming-matches:
 *   get:
 *     summary: Get upcoming matches list with pagination
 *     tags: [Manage Match]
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
 *         description: Number of records per page
 *     responses:
 *       200:
 *         description: Upcoming matches fetched successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Upcoming matches fetched successfully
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
 *                     type: object
 *                     properties:
 *                       match_name:
 *                         type: string
 *                         example: India vs Australia
 *                       team_one_name:
 *                         type: string
 *                         example: India
 *                       team_two_name:
 *                         type: string
 *                         example: Australia
 *                       match_date:
 *                         type: string
 *                         example: 2026-05-10
 *                       match_time:
 *                         type: array
 *                         items:
 *                           type: string
 *                         example: ["17:25", "17:30"]
 *                       win_ratio:
 *                         type: array
 *                         items:
 *                           type: string
 *                         example: ["60", "40"]
 *                       status:
 *                         type: integer
 *                         example: 1
 *                       isLive:
 *                         type: integer
 *                         example: 0
 *                       userBy:
 *                         type: integer
 *                         example: 1
 *                       modified:
 *                         type: string
 *                         example: 2026-05-06 12:00:00
 *       401:
 *         description: Unauthorized
 */



/**
 * @swagger
 * /api/manage-match/change-status/{id}:
 *   patch:
 *     summary: Toggle match status (active/inactive)
 *     tags: [Manage Match]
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
 *         description: Match status updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Match status updated successfully
 *                 data:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: integer
 *                       example: 32119
 *                     status:
 *                       type: integer
 *                       example: 0
 *       400:
 *         description: Invalid match ID
 *       404:
 *         description: Match not found
 *       401:
 *         description: Unauthorized
 */


/**
 * @swagger
 * /api/manage-match/change-live-status/{id}:
 *   patch:
 *     summary: Toggle live status of match
 *     tags: [Manage Match]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Live status updated successfully
 *       400:
 *         description: Invalid ID
 *       404:
 *         description: Match not found
 */


/**
 * @swagger
 * /api/manage-match/mark-as-past/{id}:
 *   post:
 *     summary: Mark match as past
 *     tags: [Manage Match]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Match ID
 *         example: 32125
 *     responses:
 *       200:
 *         description: Match marked as past successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Match marked as past successfully
 *                 data:
 *                   type: object
 *                   properties:
 *                     matchId:
 *                       type: integer
 *                       example: 32125
 *       400:
 *         description: Invalid match ID, match not found, or already marked as past
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/manage-match/cancel-match/{id}:
 *   patch:
 *     summary: Cancel upcoming match and process refunds
 *     tags: [Manage Match]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Match ID
 *         example: 32125
 *     responses:
 *       200:
 *         description: Match cancelled and refunds processed successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Match cancelled and refunds processed successfully
 *                 data:
 *                   type: object
 *                   properties:
 *                     matchId:
 *                       type: integer
 *                       example: 32125
 *                     cancelledBets:
 *                       type: integer
 *                       example: 12
 *                     walletRefunds:
 *                       type: integer
 *                       example: 10
 *                     bonusRefunds:
 *                       type: integer
 *                       example: 4
 *       400:
 *         description: Invalid match ID, match not found, already cancelled, or winner already announced
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/manage-match/add-match:
 *   post:
 *     summary: Add upcoming match
 *     tags: [Manage Match]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - match_name
 *               - team_one_name
 *               - team_two_name
 *               - match_date
 *               - match_time
 *               - win_ratio
 *               - match_address
 *               - max_bet
 *             properties:
 *               match_name:
 *                 type: string
 *                 example: Testing
 *               team_one_name:
 *                 type: integer
 *                 example: 1
 *               team_two_name:
 *                 type: integer
 *                 example: 2
 *               match_date:
 *                 type: string
 *                 example: 2026-05-01
 *               match_time:
 *                 type: array
 *                 items:
 *                   type: string
 *                 example: ["16:20", "16:30"]
 *               status:
 *                 type: integer
 *                 example: 1
 *               isHomePage:
 *                 type: integer
 *                 example: 0
 *               isLive:
 *                 type: integer
 *                 example: 0
 *               match_address:
 *                 type: string
 *                 example: test game 1
 *               win_ratio:
 *                 type: array
 *                 items:
 *                   type: string
 *                 example: ["98", "98"]
 *               max_bet:
 *                 type: integer
 *                 example: 100000
 *     responses:
 *       201:
 *         description: Match added successfully
 *       400:
 *         description: Validation error
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/manage-match/edit-match/{id}:
 *   put:
 *     summary: Update upcoming match
 *     tags: [Manage Match]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Match ID
 *         example: 32125
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - match_name
 *               - team_one_name
 *               - team_two_name
 *               - match_date
 *               - match_time
 *               - win_ratio
 *               - match_address
 *             properties:
 *               match_name:
 *                 type: string
 *                 example: Testing
 *               team_one_name:
 *                 type: integer
 *                 example: 1
 *               team_two_name:
 *                 type: integer
 *                 example: 2
 *               match_date:
 *                 type: string
 *                 example: 2026-05-01
 *               match_time:
 *                 type: array
 *                 items:
 *                   type: string
 *                 example: ["16:20", "16:30"]
 *               status:
 *                 type: integer
 *                 example: 1
 *               timer:
 *                 type: integer
 *                 example: 0
 *               match_address:
 *                 type: string
 *                 example: test game 1
 *               win_ratio:
 *                 type: array
 *                 items:
 *                   type: string
 *                 example: ["98", "98"]
 *               max_bet:
 *                 type: integer
 *                 example: 100000
 *     responses:
 *       200:
 *         description: Match updated successfully
 *       400:
 *         description: Validation error or match not found
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/manage-match/view-ratio/{matchId}:
 *   get:
 *     summary: Get match details with teams, logos and live ratio
 *     tags: [Manage Match]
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
 *         description: Match details fetched successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     match_name:
 *                       type: string
 *                       example: India vs Australia
 *                     venue:
 *                       type: string
 *                       example: Match Location
 *                     match_date:
 *                       type: string
 *                       example: 2026-05-10
 *                     match_time:
 *                       type: string
 *                       example: 19:30:00
 *                     teamOne:
 *                       type: object
 *                       properties:
 *                         id:
 *                           type: integer
 *                           example: 1
 *                         name:
 *                           type: string
 *                           example: India
 *                         logo:
 *                           type: string
 *                           example: india.png
 *                         percentage:
 *                           type: string
 *                           example: 60.0
 *                     teamTwo:
 *                       type: object
 *                       properties:
 *                         id:
 *                           type: integer
 *                           example: 2
 *                         name:
 *                           type: string
 *                           example: Australia
 *                         logo:
 *                           type: string
 *                           example: aus.png
 *                         percentage:
 *                           type: string
 *                           example: 40.0
 *                     totalUsers:
 *                       type: integer
 *                       example: 50
 *       404:
 *         description: Match not found
 *       401:
 *         description: Unauthorized
 */
