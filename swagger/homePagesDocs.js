/**
 * @swagger
 * tags:
 *   name: Home Pages
 *   description: Home Pages Management APIs
 */

/**
 * @swagger
 * /api/home-introduction/introduction-list:
 *   get:
 *     summary: Get introduction list
 *     tags: [Home Pages]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Introduction list fetched successfully
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/home-introduction/delete-introduction/{id}:
 *   delete:
 *     summary: Delete introduction by ID
 *     tags: [Home Pages]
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
 *         description: Introduction deleted successfully
 *       404:
 *         description: Introduction already deleted or not found
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/home-introduction/edit-introduction/{id}:
 *   put:
 *     summary: Update introduction by ID
 *     tags: [Home Pages]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Introduction ID to update
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - title
 *               - description
 *             properties:
 *               title:
 *                 type: string
 *                 example: Welcome to Gaming Helper
 *               description:
 *                 type: string
 *                 example: <p>This is the updated introduction description</p>
 *               introduction_image:
 *                 type: string
 *                 format: binary
 *     responses:
 *       200:
 *         description: Introduction updated successfully
 *       400:
 *         description: Validation error - title and description are required
 *       404:
 *         description: Introduction not found
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/sliders/slider-list:
 *   get:
 *     summary: Get slider list
 *     tags: [Home Pages]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Slider list fetched successfully
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/sliders/delete-slider/{id}:
 *   delete:
 *     summary: Delete slider by ID
 *     tags: [Home Pages]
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
 *         description: Slider deleted successfully
 *       404:
 *         description: Slider already deleted or not found
 *       401:
 *         description: Unauthorized
 */