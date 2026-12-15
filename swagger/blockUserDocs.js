/**
 * @swagger
 * tags:
 *   - name: Block User
 *     description: Blocked Users Management APIs
 */

/**
 * @swagger
 * /api/block-user/list:
 *   get:
 *     summary: Get list of blocked users (status = 0)
 *     tags:
 *       - Block User
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 50
 *         description: Records per page (default 50)
 *       - in: query
 *         name: orderBy
 *         schema:
 *           type: string
 *           default: id
 *         description: Sort column (id, created, first_name, last_name, email, phone)
 *     responses:
 *       200:
 *         description: Blocked users list fetched successfully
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
 *                   example: Blocked users list fetched successfully.
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: integer
 *                         example: 101
 *                       first_name:
 *                         type: string
 *                         example: John
 *                       last_name:
 *                         type: string
 *                         example: Doe
 *                       email:
 *                         type: string
 *                         example: john@example.com
 *                       phone:
 *                         type: string
 *                         example: "9876543210"
 *                       status:
 *                         type: string
 *                         example: "0"
 *                       created:
 *                         type: string
 *                         example: "2026-07-22 10:30:00"
 *                       isRefer_to:
 *                         type: string
 *                         example: "1"
 *                       referral_code:
 *                         type: string
 *                         example: "REF101"
 *                 pagination:
 *                   type: object
 *                   properties:
 *                     currentPage:
 *                       type: integer
 *                       example: 1
 *                     perPage:
 *                       type: integer
 *                       example: 50
 *                     totalRecords:
 *                       type: integer
 *                       example: 12
 *                     totalPages:
 *                       type: integer
 *                       example: 1
 */
