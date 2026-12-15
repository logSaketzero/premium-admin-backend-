/**
 * @swagger
 * tags:
 *   name: Events
 *   description: Event Management APIs
 */

/**
 * @swagger
 * /api/events/event-list:
 *   get:
 *     summary: Get all events list
 *     tags: [Events]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Event list fetched successfully
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/events/delete-event/{id}:
 *   delete:
 *     summary: Delete event by ID
 *     tags: [Events]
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
 *         description: Event deleted successfully
 *       404:
 *         description: Event not found
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/events/add-event:
 *   post:
 *     summary: Add new event
 *     tags: [Events]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - event_title
 *               - editor1
 *               - event_image
 *             properties:
 *               event_title:
 *                 type: string
 *                 example: IPL 2026 Mega Event
 *               event_date:
 *                 type: string
 *                 format: date
 *                 example: 2026-05-01
 *               short_description:
 *                 type: string
 *                 example: Biggest IPL cricket event
 *               editor1:
 *                 type: string
 *                 example: <p><strong>Full event description</strong></p>
 *               seo_title:
 *                 type: string
 *                 example: IPL SEO Title
 *               seo_keywords:
 *                 type: string
 *                 example: IPL, Cricket, Tournament
 *               seo_description:
 *                 type: string
 *                 example: IPL full SEO description
 *               event_image:
 *                 type: string
 *                 format: binary
 *     responses:
 *       200:
 *         description: Event added successfully
 *       400:
 *         description: Validation error
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/events/edit-event/{id}:
 *   put:
 *     summary: Update existing event
 *     tags: [Events]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Event ID to update
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - event_title
 *               - editor1
 *             properties:
 *               event_title:
 *                 type: string
 *                 example: Updated IPL Event
 *               event_date:
 *                 type: string
 *                 format: date
 *                 example: 2026-05-02
 *               short_description:
 *                 type: string
 *                 example: Updated short description
 *               editor1:
 *                 type: string
 *                 example: <p><strong>Updated full description</strong></p>
 *               seo_title:
 *                 type: string
 *                 example: Updated SEO Title
 *               seo_keywords:
 *                 type: string
 *                 example: IPL, Updated, Cricket
 *               seo_description:
 *                 type: string
 *                 example: Updated SEO description
 *               event_image:
 *                 type: string
 *                 format: binary
 *     responses:
 *       200:
 *         description: Event updated successfully
 *       400:
 *         description: Validation error
 *       404:
 *         description: Event not found
 *       401:
 *         description: Unauthorized
 */