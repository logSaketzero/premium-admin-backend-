// swagger/blogDocs.js

/**
 * @swagger
 * tags:
 *   name: Blogs
 *   description: Blog Management APIs
 */

/**
 * @swagger
 * /api/blogs/blog-list:
 *   get:
 *     summary: Get blog list
 *     tags: [Blogs]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Blog list fetched successfully
 */

/**
 * @swagger
 * /api/blogs/delete-blog/{id}:
 *   delete:
 *     summary: Delete blog by ID
 *     tags: [Blogs]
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
 *         description: Blog deleted successfully
 *       404:
 *         description: Blog already deleted or not found
 */