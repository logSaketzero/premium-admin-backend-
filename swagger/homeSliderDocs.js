/**
 * @swagger
 * tags:
 *   name: Home Slider
 *   description: Home Slider Management APIs
 */

/**
 * @swagger
 * /api/home-slider/add-slider:
 *   post:
 *     summary: Add home slider
 *     tags: [Home Slider]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - slider_name
 *               - heading
 *               - slider
 *             properties:
 *               slider_name:
 *                 type: string
 *                 example: Main Banner
 *               heading:
 *                 type: string
 *                 example: Play smarter with Gaming Helper
 *               slider:
 *                 type: string
 *                 format: binary
 *                 description: JPG, JPEG, PNG, or WEBP image. Max size 2MB.
 *     responses:
 *       201:
 *         description: Slider added successfully
 *       400:
 *         description: Validation error
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/home-slider/edit-slider/{id}:
 *   put:
 *     summary: Edit home slider
 *     tags: [Home Slider]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Slider ID to update
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - slider_name
 *               - heading
 *             properties:
 *               slider_name:
 *                 type: string
 *                 example: Updated Main Banner
 *               heading:
 *                 type: string
 *                 example: Updated home slider heading
 *               slider:
 *                 type: string
 *                 format: binary
 *                 description: Optional new JPG, JPEG, PNG, or WEBP image. Max size 2MB.
 *     responses:
 *       200:
 *         description: Slider updated successfully
 *       400:
 *         description: Validation error
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Slider not found
 */
