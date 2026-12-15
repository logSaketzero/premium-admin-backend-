// docs/swagger/withdrawalReqDocs.js

/**
 * @swagger
 * tags:
 *   name: Withdrawal Request
 *   description: Withdrawal Request APIs
 */

/**
 * @swagger
 * /api/admin/withdrawal-request/allow-users-to-bet:
 *   get:
 *     summary: Get users currently allowed to bet
 *     description: Returns withdrawal records where is_bet_allowed is 1. Use withdrawal_id with the existing toggle-bet API to revoke permission.
 *     tags: [Withdrawal Request]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *           minimum: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *           minimum: 1
 *           maximum: 100
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search by user name, email, or phone
 *     responses:
 *       200:
 *         description: Allowed bet users fetched successfully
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
 *                   example: Allowed bet users fetched successfully.
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       withdrawal_id:
 *                         type: integer
 *                         example: 144378
 *                       user_id:
 *                         type: integer
 *                         example: 3075
 *                       name:
 *                         type: string
 *                         example: Aarav Sharma
 *                       email:
 *                         type: string
 *                         format: email
 *                         example: aarav@example.com
 *                       phone:
 *                         type: string
 *                         example: "9876543210"
 *                       is_bet_allowed:
 *                         type: integer
 *                         example: 1
 *                 pagination:
 *                   type: object
 *                   properties:
 *                     currentPage:
 *                       type: integer
 *                       example: 1
 *                     perPage:
 *                       type: integer
 *                       example: 10
 *                     totalRecords:
 *                       type: integer
 *                       example: 1
 *                     totalPages:
 *                       type: integer
 *                       example: 1
 *                     hasMore:
 *                       type: boolean
 *                       example: false
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/admin/withdrawal-request/transfer:
 *   post:
 *     summary: Perform withdrawal transfer (upload screenshot optional)
 *     tags: [Withdrawal Request]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               adminBy:
 *                 type: integer
 *                 example: 12
 *               chargeAmount:
 *                 type: number
 *                 format: float
 *                 example: 50.00
 *               withdrawalAmount:
 *                 type: number
 *                 format: float
 *                 example: 500.00
 *               transaction_id:
 *                 type: string
 *                 example: TXN123456789
 *               withdrawal_id:
 *                 type: integer
 *                 example: 144378
 *               user_id:
 *                 type: integer
 *                 example: 3075
 *               fast_withdrawal:
 *                 type: integer
 *                 example: 1
 *               screen_short:
 *                 type: string
 *                 format: binary
 *                 description: Optional screenshot file
 *     responses:
 *       200:
 *         description: Fund transfer completed successfully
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
 *                   example: Fund Transfer successfully!
 */

/**
 * @swagger
 * /api/admin/withdrawal-request/list:
 *   get:
 *     summary: Withdrawal Request Listing API
 *     tags: [Withdrawal Request]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Current page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Number of records per page
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search by user name, phone, admin name or withdrawal amount
 *     responses:
 *       200:
 *         description: Withdrawal request list fetched successfully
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
 *                   example: Withdrawal request list fetched successfully.
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: integer
 *                         example: 144381
 *                       user_id:
 *                         type: integer
 *                         example: 3075
 *                       name:
 *                         type: string
 *                         example: Aarav Sharma
 *                       phone:
 *                         type: string
 *                         example: 9876543210
 *                       assigned_to:
 *                         type: string
 *                         nullable: true
 *                         example: Rahul
 *                       wallet_balance:
 *                         type: number
 *                         example: 5000
 *                       withdrawal_amount:
 *                         type: number
 *                         example: 500.00
 *                       status:
 *                         type: integer
 *                         example: 0
 *                       fast_withdrawal:
 *                         type: integer
 *                         example: 1
 *                       admin_id:
 *                         type: integer
 *                         nullable: true
 *                         example: 12
 *                       highlight_row_red:
 *                         type: integer
 *                         example: 0
 *                       highlight_row:
 *                         type: integer
 *                         example: 0
 *                       archive:
 *                         type: integer
 *                         example: 0
 *                       modified:
 *                         type: string
 *                         format: date-time
 *                         example: 2026-06-01T04:30:00.000Z
 *                       consecutive_without_deposit:
 *                         type: integer
 *                         example: 5
 *                         description: Number of consecutive withdrawal requests without any deposit
 *                       earned_10_times:
 *                         type: integer
 *                         example: 1
 *                         description: 1 if total withdrawals are 10 times or more than the last deposit amount
 *                       flag_negative_amount:
 *                         type: integer
 *                         example: 0
 *                         description: 1 if wallet balance became negative and no deposit was made afterwards
 *                 pagination:
 *                   type: object
 *                   properties:
 *                     currentPage:
 *                       type: integer
 *                       example: 1
 *                     totalRecords:
 *                       type: integer
 *                       example: 50
 *                     totalPages:
 *                       type: integer
 *                       example: 5
 */

/**
 * @swagger
 * /api/admin/withdrawal-request/info/{id}:
 *   get:
 *     summary: Withdrawal Request Info API
 *     tags: [Withdrawal Request]
 *
 *     security:
 *       - bearerAuth: []
 *
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         example: 144378
 *
 *     responses:
 *       200:
 *         description: Withdrawal request info fetched successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *
 *                 message:
 *                   type: string
 *                   example: Withdrawal request info fetched successfully.
 */

/**
 * @swagger
 * /api/admin/withdrawal-request/cancel/{id}:
 *   patch:
 *     summary: Cancel Withdrawal Request API
 *     tags: [Withdrawal Request]
 *
 *     security:
 *       - bearerAuth: []
 *
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         example: 144378
 *
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               reason:
 *                 type: string
 *                 example: Invalid bank details
 *
 *     responses:
 *       200:
 *         description: Withdrawal request cancelled successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *
 *                 message:
 *                   type: string
 *                   example: Withdrawal request cancelled successfully.
 */

/**
 * @swagger
 * /api/admin/withdrawal-request/transfer/{id}:
 *   get:
 *     summary: Transfer Info API
 *     tags: [Withdrawal Request]
 *
 *     security:
 *       - bearerAuth: []
 *
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         example: 144378
 *
 *     responses:
 *       200:
 *         description: Transfer info fetched successfully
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
 *                   example: Transfer info fetched successfully.
 *                 data:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: integer
 *                       example: 144378
 *                     user_id:
 *                       type: integer
 *                       example: 3075
 *                     holder_name:
 *                       type: string
 *                       nullable: true
 *                       example: John Doe
 *                     phone_pay:
 *                       type: string
 *                       nullable: true
 *                       example: 9876543210
 *                     bank_name:
 *                       type: string
 *                       nullable: true
 *                       example: State Bank
 *                     account_number:
 *                       type: string
 *                       nullable: true
 *                       example: 123456789012
 *                     ifsc:
 *                       type: string
 *                       nullable: true
 *                       example: SBIN0001234
 *                     withdrawal_amount:
 *                       type: number
 *                       format: float
 *                       example: 500.00
 *                     status:
 *                       type: integer
 *                       example: 0
 *                     withdrawal_date:
 *                       type: string
 *                       format: date-time
 *                       nullable: true
 *                       example: 2026-06-01T04:30:00.000Z
 *                     fast_withdrawal:
 *                       type: integer
 *                       example: 1
 *                     charge_percent:
 *                       type: number
 *                       format: float
 *                       example: 2.5
 *                     is_bet_allowed:
 *                       type: integer
 *                       example: 0
 *                     upi_id:
 *                       type: string
 *                       nullable: true
 *                       example: user@upi
 *                     transactionID:
 *                       type: string
 *                       nullable: true
 *                       example: TXN123456789
 *                     first_name:
 *                       type: string
 *                       example: Aarav
 *                     last_name:
 *                       type: string
 *                       example: Sharma
 *                     phone:
 *                       type: string
 *                       example: 9876543210
 *                     wallet_balance:
 *                       type: number
 *                       format: float
 *                       example: 5000.00
 *                     last_note:
 *                       type: string
 *                       nullable: true
 *                       example: User requested urgent transfer
 *                     latest_deposit_image:
 *                       type: string
 *                       nullable: true
 *                       example: uploads/deposit_123.jpg
 */

/**
 * @swagger
 * /api/admin/withdrawal-request/toggle-bet/{id}:
 *   patch:
 *     summary: Toggle `is_bet_allowed` and `in_process` for a withdrawal request
 *     tags: [Withdrawal Request]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         example: 144378
 *     responses:
 *       200:
 *         description: Toggled bet and in_process status successfully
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
 *                   example: Toggled bet and in_process status successfully.
 *                 data:
 *                   type: object
 *                   properties:
 *                     new_bet_status:
 *                       type: integer
 *                       example: 1
 *                     new_in_process_status:
 *                       type: integer
 *                       example: 0
 */

/**
 * @swagger
 * /api/admin/withdrawal-request/highlight-row/{id}:
 *   patch:
 *     summary: Toggle highlight (red) flag for a withdrawal request
 *     tags: [Withdrawal Request]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         example: 144378
 *     responses:
 *       200:
 *         description: Highlight toggled successfully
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
 *                   example: Withdrawal marked successfully.
 */

/**
 * @swagger
 * /api/admin/withdrawal-request/toggle-archive/{id}:
 *   patch:
 *     summary: Toggle archive/unarchive for a withdrawal request
 *     tags: [Withdrawal Request]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         example: 144378
 *     responses:
 *       200:
 *         description: Archive toggled successfully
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
 *                   example: Withdrawal request archived successfully.
 */

/**
 * @swagger
 * /api/admin/withdrawal-request/archive-list:
 *   get:
 *     summary: Get Archived Withdrawal Requests (getArchWithReq)
 *     description: Fetch archived withdrawal requests where status = 0 and archive = 1 with computed risk flags.
 *     tags: [Withdrawal Request]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Archived withdrawal requests fetched successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: array
 *                 pagination:
 *                   type: object
 */

/**
 * @swagger
 * /api/admin/withdrawals/assign:
 *   post:
 *     summary: Assign Withdrawal Request to Admin
 *     tags: [Withdrawal Request]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [withdrawal_id, admin_id]
 *             properties:
 *               withdrawal_id:
 *                 type: integer
 *               admin_id:
 *                 type: integer
 *     responses:
 *       200:
 *         description: Assigned successfully
 * 
 * /api/admin/withdrawals/unassign:
 *   post:
 *     summary: Unassign Withdrawal Request
 *     tags: [Withdrawal Request]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [withdrawal_id]
 *             properties:
 *               withdrawal_id:
 *                 type: integer
 *     responses:
 *       200:
 *         description: Unassigned successfully
 * 
 * /api/admin/withdrawals/bulk-assign:
 *   post:
 *     summary: Bulk Assign Withdrawal Requests (Round Robin)
 *     tags: [Withdrawal Request]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [range, admins]
 *             properties:
 *               range:
 *                 type: string
 *                 example: "1-1000"
 *               admins:
 *                 type: array
 *                 items:
 *                   type: integer
 *                 example: [2, 5]
 *     responses:
 *       200:
 *         description: Bulk assigned successfully
 * 
 * /api/admin/withdrawals/admin-list:
 *   get:
 *     summary: Get Withdrawal Admin List
 *     tags: [Withdrawal Request]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of active full access admins
 * 
 * /api/admin/withdrawals/full-access-admins:
 *   get:
 *     summary: Get Full Access Withdrawal Admins (Excludes Super Admins)
 *     tags: [Withdrawal Request]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of admins who have Full Access permission for Withdrawal Requests
 * 
 * /api/admin/withdrawals/assign-selected:
 *   post:
 *     summary: Assign Checkbox Selected Withdrawals to an Admin
 *     tags: [Withdrawal Request]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [withdrawal_ids, admin_id]
 *             properties:
 *               withdrawal_ids:
 *                 type: array
 *                 items:
 *                   type: integer
 *               admin_id:
 *                 type: integer
 *     responses:
 *       200:
 *         description: Selected withdrawals assigned successfully
 * 
 * /api/admin/withdrawals/archive-selected:
 *   post:
 *     summary: Archive Checkbox Selected Withdrawals
 *     tags: [Withdrawal Request]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [withdrawal_ids]
 *             properties:
 *               withdrawal_ids:
 *                 type: array
 *                 items:
 *                   type: integer
 *     responses:
 *       200:
 *         description: Selected withdrawals archived successfully
 * 
 * /api/admin/withdrawals/unarchive-selected:
 *   post:
 *     summary: Restore/Unarchive Checkbox Selected Withdrawals
 *     tags: [Withdrawal Request]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [withdrawal_ids]
 *             properties:
 *               withdrawal_ids:
 *                 type: array
 *                 items:
 *                   type: integer
 *     responses:
 *       200:
 *         description: Selected withdrawals unarchived successfully
 */
