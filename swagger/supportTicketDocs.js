/**
 * @swagger
 * /api/support-ticket/listing:
 *   get:
 *     summary: Get support ticket listing
 *     tags:
 *       - Support Tickets
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: filter
 *         schema:
 *           type: string
 *           enum: [all, new]
 *           default: all
 *           example: all
 *         description: Use all to fetch all tickets, or new to fetch unread tickets where read_msg = 1
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *           example: Aarav
 *         description: Search by user first name, last name, full name, or phone number within the selected listing
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *           example: 1
 *         description: Current page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *           example: 10
 *         description: Number of records per page
 *       - in: query
 *         name: pageSize
 *         schema:
 *           type: integer
 *           example: 10
 *         description: Alias for limit
 *     responses:
 *       200:
 *         description: Ticket listing fetched successfully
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
 *                   example: Ticket listing fetched successfully
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       token_no:
 *                         type: string
 *                         example: "393363106600"
 *                       issue_name:
 *                         type: string
 *                         example: Payment Issue
 *                       userBy:
 *                         type: integer
 *                         example: 3079
 *                       first_name:
 *                         type: string
 *                         example: Aarav
 *                       last_name:
 *                         type: string
 *                         example: Sharma
 *                       phone:
 *                         type: string
 *                         example: "9876543210"
 *                       status:
 *                         type: string
 *                         example: Open
 *                       modified:
 *                         type: string
 *                         example: 2026-06-01T10:30:00.000Z
 *                       read_msg:
 *                         type: integer
 *                         example: 1
 *                       read_by_user:
 *                         type: integer
 *                         example: 0
 *                 meta:
 *                   type: object
 *                   properties:
 *                     total:
 *                       type: integer
 *                       example: 25
 *                     currentPage:
 *                       type: integer
 *                       example: 1
 *                     page:
 *                       type: integer
 *                       example: 1
 *                     limit:
 *                       type: integer
 *                       example: 10
 *                     totalPages:
 *                       type: integer
 *                       example: 13
 *                     total_pages:
 *                       type: integer
 *                       example: 13
 *                     hasNextPage:
 *                       type: boolean
 *                       example: true
 *                     hasPrevPage:
 *                       type: boolean
 *                       example: false
 */

/**
 * @swagger
 * /api/support-ticket/details/{token_no}:
 *   get:
 *     summary: Get support ticket details with remarks
 *     tags:
 *       - Support Tickets
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: token_no
 *         required: true
 *         schema:
 *           type: string
 *         example: 393363106600
 *     responses:
 *       200:
 *         description: Ticket details fetched successfully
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
 *                   example: Ticket details fetched successfully
 *                 data:
 *                   type: object
 *                   properties:
 *                     token_no:
 *                       type: string
 *                       example: "393363106600"
 *                     issue_name:
 *                       type: string
 *                       example: Payment Issue
 *                     userBy:
 *                       type: integer
 *                       example: 3079
 *                     first_name:
 *                       type: string
 *                       example: Aarav
 *                     last_name:
 *                       type: string
 *                       example: Sharma
 *                     phone:
 *                       type: string
 *                       example: "9876543210"
 *                     status:
 *                       type: string
 *                       example: Open
 *                     modified:
 *                       type: string
 *                       example: 2026-06-01T10:30:00.000Z
 *                     remarks:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           id:
 *                             type: integer
 *                             example: 106562
 *                           message:
 *                             type: string
 *                             example: Are aage ke match hi ni aa rhe
 *                           modified:
 *                             type: string
 *                             example: 2026-02-17T08:07:47.000Z
 *       404:
 *         description: Ticket not found
 */

/**
 * @swagger
 * /api/support-ticket/delete:
 *   delete:
 *     summary: Soft delete single or multiple support tickets
 *     tags:
 *       - Support Tickets
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               all_tokens:
 *                 type: array
 *                 items:
 *                   type: string
 *                 example:
 *                   - "393363106600"
 *                   - "845930106601"
 *     responses:
 *       200:
 *         description: Tickets deleted successfully
 *       404:
 *         description: Tickets already deleted or not found
 */

/**
 * @swagger
 * /api/support-ticket/mark-as-new/{token_no}:
 *   patch:
 *     summary: Mark support ticket as new
 *     tags:
 *       - Support Tickets
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: token_no
 *         required: true
 *         schema:
 *           type: string
 *         example: 393363106600
 *     responses:
 *       200:
 *         description: Ticket marked as new successfully
 *       404:
 *         description: Ticket not found
 */

/**
 * @swagger
 * /api/support-ticket/mark-as-read/{token_no}:
 *   patch:
 *     summary: Mark support ticket as read when admin opens ticket
 *     tags:
 *       - Support Tickets
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: token_no
 *         required: true
 *         schema:
 *           type: string
 *         example: 393363106600
 *     responses:
 *       200:
 *         description: Ticket marked as read successfully
 *       404:
 *         description: Ticket not found
 */


/**
 * @swagger
 * /api/support-ticket/reply:
 *   post:
 *     summary: Reply to support ticket
 *     tags:
 *       - Support Tickets
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               token_no:
 *                 type: string
 *                 example: "393363106600"
 *               issues:
 *                 type: integer
 *                 example: 1
 *               remarks:
 *                 type: string
 *                 example: Testing reply from postman
 *               status:
 *                 type: string
 *                 example: Open
 *               userBy:
 *                 type: integer
 *                 example: 3079
 *               admin_id:
 *                 type: integer
 *                 example: 1
 *     responses:
 *       200:
 *         description: Reply submitted successfully
 *       400:
 *         description: token_no and remarks are required
 *       500:
 *         description: Internal Server Error
 */

/**
 * @swagger
 * /api/support-ticket/new-count:
 *   get:
 *     summary: Get count of new/unread support tickets
 *     tags:
 *       - Support Tickets
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: New tickets count fetched successfully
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
 *                   example: New tickets count fetched successfully
 *                 data:
 *                   type: object
 *                   properties:
 *                     count:
 *                       type: integer
 *                       example: 5
 *       500:
 *         description: Internal Server Error
 */

/**
 * @swagger
 * /api/support-ticket/close:
 *   post:
 *     summary: Close a support ticket by changing its status to Close
 *     tags:
 *       - Support Tickets
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - token_no
 *             properties:
 *               token_no:
 *                 type: string
 *                 description: The token number of the ticket to close
 *                 example: "393363106600"
 *     responses:
 *       200:
 *         description: Operation status response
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
 *                   example: Ticket has been closed successfully.
 *       500:
 *         description: Internal Server Error
 */
