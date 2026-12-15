// swagger/matchDocs.js

/**
 * @swagger
 * tags:
 *   name: Matches
 *   description: Match Management APIs
 */

/**
 * @swagger
 * /api/matches/manage-team/team-list:
 *   get:
 *     summary: Get team dropdown list
 *     tags: [Matches]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Team list fetched successfully
 */

/**
 * @swagger
 * /api/matches/manage-team/change-status/{id}:
 *   patch:
 *     summary: Change team status (Active/Inactive)
 *     tags: [Matches]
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
 *         description: Status changed successfully
 *       404:
 *         description: Team not found
 */

/**
 * @swagger
 * /api/matches/manage-team/archive/{id}:
 *   patch:
 *     summary: Archive/Unarchive team
 *     tags: [Matches]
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
 *         description: Archive status changed successfully
 *       404:
 *         description: Team not found
 */

/**
 * @swagger
 * /api/matches/manage-team/list:
 *   get:
 *     summary: Get team listing with pagination & search
 *     tags: [Matches]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         required: false
 *         description: Search team name
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *         required: false
 *         description: Page number (default 1)
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *         required: false
 *         description: Number of records per page (default 30)
 *     responses:
 *       200:
 *         description: Team listing fetched successfully
 */

/**
 * @swagger
 * /api/matches/manage-team/delete/{id}:
 *   delete:
 *     summary: Delete team by ID (soft delete)
 *     tags: [Matches]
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
 *         description: Team deleted successfully
 *       404:
 *         description: Team not found or already deleted
 */