/**
 * @swagger
 * tags:
 *   name: Team Management
 *   description: Team Management APIs
 */

/**
 * @swagger
 * /api/team/add-team:
 *   post:
 *     summary: Add new team
 *     tags: [Team Management]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - team_name
 *             properties:
 *               team_name:
 *                 type: string
 *                 example: Manchester United
 *               team_logo:
 *                 type: string
 *                 format: binary
 *     responses:
 *       201:
 *         description: Team added successfully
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
 *                   example: Team added successfully
 *                 data:
 *                   type: object
 *                   properties:
 *                     team_name:
 *                       type: string
 *                       example: Manchester United
 *                     team_logo:
 *                       type: string
 *                       example: 1715001200.jpg
 *       400:
 *         description: Validation error or team already exists
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: boolean
 *                   example: false
 *                 message:
 *                   type: string
 *                   example: Team name is required or Team already exists with this name
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/team/edit-team/{teamId}:
 *   put:
 *     summary: Edit existing team
 *     tags: [Team Management]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: teamId
 *         required: true
 *         schema:
 *           type: integer
 *         description: The ID of the team to edit
 *         example: 1
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               team_name:
 *                 type: string
 *                 example: Manchester United
 *               team_logo:
 *                 type: string
 *                 format: binary
 *     responses:
 *       200:
 *         description: Team updated successfully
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
 *                   example: Team updated successfully
 *                 data:
 *                   type: object
 *                   properties:
 *                     teamId:
 *                       type: integer
 *                       example: 1
 *                     team_name:
 *                       type: string
 *                       example: Manchester United
 *                     team_logo:
 *                       type: string
 *                       example: 1715001200.jpg
 *       400:
 *         description: Validation error or team not found
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: boolean
 *                   example: false
 *                 message:
 *                   type: string
 *                   example: Team not found or Team already exists with this name
 *       401:
 *         description: Unauthorized
 */
