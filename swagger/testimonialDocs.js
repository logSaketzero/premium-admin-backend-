// swagger/testimonialDocs.js

/**
 * @swagger
 * tags:
 *   name: Testimonials
 *   description: Testimonial Management APIs
 */

/**
 * @swagger
 * /api/testimonials/testimonial-list:
 *   get:
 *     summary: Get testimonial list
 *     tags: [Testimonials]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Testimonial list fetched successfully
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/testimonials/delete-testimonial/{id}:
 *   delete:
 *     summary: Delete testimonial by ID
 *     tags: [Testimonials]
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
 *         description: Testimonial deleted successfully
 *       404:
 *         description: Testimonial already deleted or not found
 *       401:
 *         description: Unauthorized
 */