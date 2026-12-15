/**
 * @swagger
 * tags:
 *   name: Notifications
 *   description: Notification management APIs
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     Notification:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *           example: 174
 *         notification:
 *           type: string
 *           example: Our official Telegram channel is available for updates.
 *         notification_image:
 *           type: string
 *           example: 1781750000000.png
 *         notification_link:
 *           type: string
 *           example: https://t.me/gaminghelperofficial
 *         status:
 *           type: integer
 *           enum: [0, 1]
 *           example: 1
 *         userBy:
 *           type: integer
 *           example: 11
 *         created:
 *           type: string
 *           format: date-time
 *         modified:
 *           type: string
 *           format: date-time
 *         view_count:
 *           type: integer
 *           example: 25
 *           description: Number of unique users who viewed the notification
 */

/**
 * @swagger
 * /api/notifications/list:
 *   get:
 *     summary: Fetch all notifications
 *     tags: [Notifications]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Notification list fetched successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Notification list fetched successfully
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Notification'
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/notifications/view/{id}:
 *   post:
 *     summary: Mark a notification as viewed by the authenticated user
 *     tags: [Notifications]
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
 *         description: Notification marked as viewed
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Notification marked as viewed
 *                 data:
 *                   type: object
 *                   properties:
 *                     notification_id:
 *                       type: integer
 *                       example: 174
 *                     viewed:
 *                       type: integer
 *                       enum: [1]
 *                       example: 1
 *       400:
 *         description: Invalid notification or user ID
 *       404:
 *         description: Notification not found
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/notifications/details/{id}:
 *   get:
 *     summary: Fetch an individual notification
 *     tags: [Notifications]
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
 *         description: Notification details fetched successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Notification details fetched successfully
 *                 data:
 *                   $ref: '#/components/schemas/Notification'
 *       400:
 *         description: Invalid notification ID
 *       404:
 *         description: Notification not found
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/notifications/delete/{id}:
 *   delete:
 *     summary: Delete a notification
 *     tags: [Notifications]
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
 *         description: Notification deleted successfully
 *       400:
 *         description: Invalid notification ID
 *       404:
 *         description: Notification not found
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/notifications/create:
 *   post:
 *     summary: Create a notification
 *     tags: [Notifications]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - notification
 *             properties:
 *               notification:
 *                 type: string
 *               notification_image:
 *                 type: string
 *                 format: binary
 *               notification_link:
 *                 type: string
 *               status:
 *                 type: integer
 *                 enum: [0, 1]
 *                 default: 1
 *     responses:
 *       201:
 *         description: Notification created successfully
 *       400:
 *         description: Invalid request data
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/notifications/status/{id}:
 *   patch:
 *     summary: Update notification publish status
 *     tags: [Notifications]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - status
 *             properties:
 *               status:
 *                 type: integer
 *                 enum: [0, 1]
 *                 example: 1
 *     responses:
 *       200:
 *         description: Notification status updated successfully
 *       400:
 *         description: Invalid ID or status
 *       404:
 *         description: Notification not found
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/notifications/update/{id}:
 *   put:
 *     summary: Update a notification
 *     tags: [Notifications]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - notification
 *             properties:
 *               notification:
 *                 type: string
 *               notification_image:
 *                 type: string
 *                 format: binary
 *               notification_link:
 *                 type: string
 *     responses:
 *       200:
 *         description: Notification updated successfully
 *       400:
 *         description: Invalid request data
 *       404:
 *         description: Notification not found
 *       401:
 *         description: Unauthorized
 */
