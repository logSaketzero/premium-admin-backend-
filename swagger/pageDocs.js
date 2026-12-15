// swagger/pageDocs.js

/**
 * @swagger
 * tags:
 *   name: Pages
 *   description: Page Management APIs
 */

/**
 * @swagger
 * /api/pages/page-list:
 *   get:
 *     summary: Get page list
 *     tags: [Pages]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Page list fetched successfully
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/pages/delete-page/{id}:
 *   delete:
 *     summary: Delete page by ID
 *     tags: [Pages]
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
 *         description: Page deleted successfully
 *       404:
 *         description: Page already deleted or not found
 */