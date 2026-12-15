/**
 * @swagger
 * tags:
 *   name: Past Matches
 *   description: Past Match APIs
 */

/**
 * @swagger
 * /api/past-matches/list:
 *   get:
 *     summary: Get past match list
 *     tags: [Past Matches]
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
 *         description: Search by match name or added by admin name
 *       - in: query
 *         name: today
 *         required: false
 *         schema:
 *           type: integer
 *           example: 1
 *         description: Filter today's past matches
 *       - in: query
 *         name: date
 *         required: false
 *         schema:
 *           type: string
 *           format: date
 *           example: 2026-05-22
 *         description: Filter by a single match date
 *       - in: query
 *         name: startDate
 *         required: false
 *         schema:
 *           type: string
 *           format: date
 *           example: 2026-05-01
 *         description: Date range start date
 *       - in: query
 *         name: endDate
 *         required: false
 *         schema:
 *           type: string
 *           format: date
 *           example: 2026-05-31
 *         description: Date range end date
 *     responses:
 *       200:
 *         description: Past match list fetched successfully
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
 *                   example: Past match list fetched successfully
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
 *                       match_id:
 *                         type: integer
 *                         example: 32125
 *                       match_name:
 *                         type: string
 *                         example: India vs Australia
 *                       team_one_name:
 *                         type: string
 *                         example: Team A
 *                       team_two_name:
 *                         type: string
 *                         example: Team B
 *                       date:
 *                         type: string
 *                         example: 2026-05-10
 *                       time:
 *                         type: array
 *                         items:
 *                           type: string
 *                         example: ["17:25", "17:30"]
 *                       added_by:
 *                         type: string
 *                         example: Admin
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/past-matches/reset-past-matches/{id}:
 *   patch:
 *     summary: Reset a past match
 *     tags: [Past Matches]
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
 *         description: Past match reset successfully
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
 *                   example: Past matches reset successfully
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/past-matches/archive/{id}:
 *   patch:
 *     summary: Archive a past match
 *     tags: [Past Matches]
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
 *         description: Past match archived successfully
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
 *                   example: Past match archived successfully
 *       401:
 *         description: Unauthorized
 */

