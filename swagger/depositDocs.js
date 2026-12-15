/**
 * @swagger
 * tags:
 *   name: Deposit
 *   description: Deposit Management APIs
 */

/**
 * @swagger
 * /api/wallet/deposit-list:
 *   get:
 *     summary: Get deposit list with filters
 *     tags: [Deposit]
 *     security:
 *       - bearerAuth: []
 *
 *     parameters:
 *       - in: query
 *         name: user_id
 *         schema:
 *           type: integer
 *         required: false
 *         description: Filter by user id
 *
 *       - in: query
 *         name: today
 *         schema:
 *           type: integer
 *           example: 1
 *         required: false
 *         description: Get today's approved deposits by approved_date
 *
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date
 *           example: 2026-01-01
 *         required: false
 *         description: Start date filter by approved_date
 *
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date
 *           example: 2026-01-31
 *         required: false
 *         description: End date filter by approved_date
 *
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           example: 1
 *         required: false
 *
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           example: 30
 *         required: false
 *
 *     responses:
 *       200:
 *         description: Deposit list fetched successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *
 *                 tableUsed:
 *                   type: string
 *                   example: tbl_transaction_history
 *
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: integer
 *                         example: 339146
 *
 *                       user_id:
 *                         type: integer
 *                         example: 16148
 *
 *                       deposit_amount:
 *                         type: number
 *                         example: 350
 *
 *                       deposit_date:
 *                         type: string
 *                         example: 2026-01-26 08:35:41
 *
 *                       deposit_screenshot:
 *                         type: string
 *                         example: Screenshot_20260126.jpg
 *
 *                       approved_date:
 *                         type: string
 *                         example: 2026-01-26 08:40:12
 *
 *                       bank_owner_name:
 *                         type: string
 *                         example: BGMI STREAMER
 *
 *                 pagination:
 *                   type: object
 *                   properties:
 *                     page:
 *                       type: integer
 *                       example: 1
 *
 *                     limit:
 *                       type: integer
 *                       example: 30
 *
 *                     total:
 *                       type: integer
 *                       example: 100
 *
 *                     totalPages:
 *                       type: integer
 *                       example: 4
 *
 *       400:
 *         description: Bad request
 *
 *       500:
 *         description: Internal server error
 */

/**
 * @swagger
 * /api/wallet/deposit-screenshot/{id}:
 *   get:
 *     summary: Get deposit screenshot by ID
 *     tags: [Deposit]
 *     security:
 *       - bearerAuth: []
 *
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Deposit ID
 *
 *     responses:
 *       200:
 *         description: Screenshot fetched successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *
 *                 data:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: integer
 *                       example: 339146
 *
 *                     deposit_screenshot:
 *                       type: string
 *                       example: Screenshot_20260126_083525.jpg
 *
 *                     deposit_date:
 *                       type: string
 *                       example: 2026-01-26 08:35:41
 *
 *                     user_id:
 *                       type: integer
 *                       example: 16148
 *
 *       404:
 *         description: Screenshot not found
 *
 *       500:
 *         description: Internal server error
 */



/**
 * @swagger
 * /api/wallet/deposit-change-status:
 *   patch:
 *     summary: Change deposit status
 *     tags: [Deposit]
 *     security:
 *       - bearerAuth: []
 *
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - deposit_id
 *               - status
 *             properties:
 *               deposit_id:
 *                 type: integer
 *                 example: 339146
 *
 *               status:
 *                 type: integer
 *                 example: 1
 *                 description: |
 *                   Status values:
 *                   0 = Pending
 *                   1 = Approved
 *                   2 = Rejected
 *
 *     responses:
 *       200:
 *         description: Deposit status updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *
 *                 message:
 *                   type: string
 *                   example: Deposit status updated successfully
 *
 *                 data:
 *                   type: object
 *                   properties:
 *                     deposit_id:
 *                       type: integer
 *                       example: 339146
 *
 *                     status:
 *                       type: integer
 *                       example: 1
 *
 *       400:
 *         description: Bad request
 *
 *       500:
 *         description: Internal server error
 */

/**
 * @swagger
 * /api/wallet/fake-deposit:
 *   patch:
 *     summary: Update fake deposit status
 *     tags: [Deposit]
 *     security:
 *       - bearerAuth: []
 *
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - deposit_id
 *               - fake_deposit
 *             properties:
 *               deposit_id:
 *                 type: integer
 *                 example: 339146
 *
 *               fake_deposit:
 *                 type: integer
 *                 example: 1
 *                 description: |
 *                   Fake deposit values:
 *                   0 = No
 *                   1 = Yes
 *
 *     responses:
 *       200:
 *         description: Fake deposit updated successfully
 *
 *       500:
 *         description: Internal server error
 */

/**
 * @swagger
 * /api/wallet/bulk-fake-deposit:
 *   patch:
 *     summary: Update bulk fake deposit status
 *     tags: [Deposit]
 *     security:
 *       - bearerAuth: []
 *
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - deposit_ids
 *               - fake_deposit
 *             properties:
 *               deposit_ids:
 *                 type: array
 *                 items:
 *                   type: integer
 *                 example: [339146, 339147, 339148]
 *
 *               fake_deposit:
 *                 type: integer
 *                 enum: [0, 1]
 *                 example: 1
 *
 *     responses:
 *       200:
 *         description: Bulk fake deposit updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *
 *                 message:
 *                   type: string
 *                   example: Bulk fake deposit updated successfully
 *
 *                 data:
 *                   type: object
 *                   properties:
 *                     deposit_ids:
 *                       type: array
 *                       items:
 *                         type: integer
 *                       example: [339146, 339147]
 *
 *                     fake_deposit:
 *                       type: integer
 *                       example: 1
 *
 *       400:
 *         description: Bad request
 *
 *       500:
 *         description: Internal server error
 */
