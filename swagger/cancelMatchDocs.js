/**
 * @swagger
 * tags:
 *   name: Cancel Matches
 *   description: Cancel Match APIs
 */

/**
 * @swagger
 * /api/cancel-matches/list:
 *   get:
 *     summary: Get cancel match list
 *     tags: [Cancel Matches]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         required: false
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         required: false
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Number of records per page
 *       - in: query
 *         name: search
 *         required: false
 *         schema:
 *           type: string
 *         description: Search by team one, team two, or match name
 *     responses:
 *       200:
 *         description: Cancel match list fetched successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 status:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Cancel match list fetched successfully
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
 *                       id:
 *                         type: integer
 *                         example: 32125
 *                       team_one_name:
 *                         type: string
 *                         example: India
 *                       team_two_name:
 *                         type: string
 *                         example: Australia
 *                       userBy:
 *                         type: integer
 *                         example: 1
 *                       status:
 *                         type: integer
 *                         example: 1
 *                       match_date:
 *                         type: string
 *                         example: 2026-05-29
 *                       match_time:
 *                         oneOf:
 *                           - type: array
 *                             items:
 *                               type: string
 *                           - type: string
 *                         example: ["17:25", "17:30"]
 *                       win_ratio:
 *                         oneOf:
 *                           - type: object
 *                           - type: array
 *                           - type: string
 *                         example:
 *                           team_one: 50
 *                           team_two: 50
 *                       cancel:
 *                         type: integer
 *                         example: 0
 *                       added_by:
 *                         type: string
 *                         example: Admin
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/cancel-matches/users/{matchId}:
 *   get:
 *     summary: Get cancel user list by match ID
 *     tags: [Cancel Matches]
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
 *         required: false
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         required: false
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Number of records per page
 *     responses:
 *       200:
 *         description: Cancel user list fetched successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 status:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Cancel user list fetched successfully
 *                 total:
 *                   type: integer
 *                   example: 12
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
 *                       first_name:
 *                         type: string
 *                         example: Rahul
 *                       last_name:
 *                         type: string
 *                         example: Sharma
 *                       email:
 *                         type: string
 *                         example: rahul@example.com
 *                       phone:
 *                         type: string
 *                         example: "9876543210"
 *                       match_id:
 *                         type: integer
 *                         example: 32125
 *                       user_id:
 *                         type: integer
 *                         example: 45
 *       401:
 *         description: Unauthorized
 */
