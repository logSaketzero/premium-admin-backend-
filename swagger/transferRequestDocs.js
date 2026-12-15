/**
 * @swagger
 * tags:
 *   name: TransferRequest
 *   description: APIs for Transfer Requests module
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     TransferRequestItem:
 *       type: object
 *       properties:
 *         transfer_id:
 *           type: integer
 *           description: Unique ID of the transfer request
 *           example: 55
 *         match_id_req_id:
 *           type: integer
 *           nullable: true
 *           description: ID of the associated match ID request (if any)
 *           example: 42
 *         transfer_mode:
 *           type: string
 *           description: Mode of the transfer (app_to_id or id_to_app)
 *           example: app_to_id
 *         amount:
 *           type: number
 *           description: Amount to transfer
 *           example: 1000
 *         status:
 *           type: string
 *           description: Status of the transfer request
 *           example: pending
 *         created_at:
 *           type: string
 *           format: date-time
 *           description: When the request was created
 *           example: 2026-07-12 18:53:06
 *         first_name:
 *           type: string
 *           description: First name of the requesting user
 *           example: Kamran
 *         last_name:
 *           type: string
 *           description: Last name of the requesting user
 *           example: LZT
 *         phone:
 *           type: string
 *           description: Phone number of the requesting user
 *           example: "9876543210"
 *         site_name:
 *           type: string
 *           description: Name of the demo site
 *           example: Premium Site
 *         site_link:
 *           type: string
 *           description: Link to the demo site
 *           example: https://premium-gaming.com
 *         match_req_id:
 *           type: integer
 *           nullable: true
 *           description: Match request ID
 *           example: 42
 *         match_req_status:
 *           type: string
 *           nullable: true
 *           description: Status of the match ID request
 *           example: pending
 *         has_match_user_id:
 *           type: integer
 *           description: Indicates if the user has a granted match user ID (0 or 1)
 *           example: 0
 *         last_fake_deposit:
 *           type: integer
 *           description: Indication if the last deposits were fake (always 0 now)
 *           example: 0
 *     TransferDetailsData:
 *       type: object
 *       properties:
 *         transfer:
 *           $ref: '#/components/schemas/TransferRequestItem'
 *         chatMessages:
 *           type: array
 *           items:
 *             type: object
 *             properties:
 *               id:
 *                 type: integer
 *                 example: 101
 *               remarks:
 *                 type: string
 *                 example: Hello, please approve my transfer.
 *               modified:
 *                 type: string
 *                 format: date-time
 *                 example: "2026-07-12 19:10:00"
 *               userBy:
 *                 type: integer
 *                 nullable: true
 *                 example: 5
 *               admin_id:
 *                 type: integer
 *                 nullable: true
 *                 example: null
 *               first_name:
 *                 type: string
 *                 example: Kamran
 *               last_name:
 *                 type: string
 *                 example: LZT
 */

/**
 * @swagger
 * /api/admin/transfer-request:
 *   get:
 *     summary: Fetch all pending transfer requests with pagination and filters
 *     description: Returns a paginated list of all pending transfer requests with filters by user and site.
 *     tags: [TransferRequest]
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
 *           default: 10
 *         description: Number of records per page
 *       - in: query
 *         name: by_user
 *         schema:
 *           type: integer
 *         description: Filter by user ID
 *       - in: query
 *         name: site_id
 *         schema:
 *           type: integer
 *         description: Filter by site ID
 *     responses:
 *       200:
 *         description: Success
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
 *                   example: Transfer requests fetched successfully
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/TransferRequestItem'
 *                 pagination:
 *                   $ref: '#/components/schemas/PaginationMeta'
 *       401:
 *         description: Unauthorized
 */
/**
 * @swagger
 * components:
 *   schemas:
 *     TransferPendingCountResponse:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *           example: true
 *         message:
 *           type: string
 *           example: Pending transfer request count fetched successfully
 *         data:
 *           type: object
 *           properties:
 *             total:
 *               type: integer
 *               example: 12
 */

/**
 * @swagger
 * /api/admin/transfer-request/count-pending:
 *   get:
 *     summary: Count pending transfer requests
 *     description: Returns the total number of transfer requests whose status is pending.
 *     tags: [TransferRequest]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Pending transfer request count fetched successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/TransferPendingCountResponse"
 */

/**
 * @swagger
 * /api/admin/transfer-request/{id}:
 *   get:
 *     summary: Get transfer request details and user chat messages
 *     description: Returns detailed info for a single transfer request and the user's support chat history.
 *     tags: [TransferRequest]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: The transfer request ID
 *     responses:
 *       200:
 *         description: Success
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
 *                   example: Transfer details retrieved successfully
 *                 data:
 *                   $ref: "#/components/schemas/TransferDetailsData"
 *       404:
 *         description: Transfer request not found
 */

/**
 * @swagger
 * /api/admin/transfer-request/check-wallet:
 *   post:
 *     summary: Pre-approval check for wallet balance and deposit risk
 *     description: Validates that the user has enough wallet balance (for app_to_id) and detects if there are fake deposit risks in recent transactions.
 *     tags: [TransferRequest]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - transfer_id
 *             properties:
 *               transfer_id:
 *                 type: integer
 *                 description: ID of the transfer request to check
 *                 example: 55
 *     responses:
 *       200:
 *         description: Verification complete
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: boolean
 *                   description: true if check succeeded (or user has enough balance). false if block/insufficient balance.
 *                   example: true
 *                 risk:
 *                   type: boolean
 *                   description: true if fake deposits were found in recent transactions
 *                   example: false
 *                 msg:
 *                   type: string
 *                   description: Message description on validation failure
 *                   example: Insufficient Wallet Balance!
 */

/**
 * @swagger
 * /api/admin/transfer-request/approve:
 *   post:
 *     summary: Approve a pending transfer request
 *     description: Validates wallet, performs transaction logging (tbl_with_dep + tbl_transaction_history), updates transfer request status, and auto-approves corresponding match ID request if present.
 *     tags: [TransferRequest]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - transfer_id
 *             properties:
 *               transfer_id:
 *                 type: integer
 *                 description: ID of the transfer request to approve
 *                 example: 55
 *     responses:
 *       200:
 *         description: Transfer request approved successfully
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
 *                   example: Transfer request approved successfully
 */

/**
 * @swagger
 * /api/admin/transfer-request/reject:
 *   post:
 *     summary: Reject a pending transfer request
 *     description: Rejects a transfer request and its corresponding Match ID request with a reason message.
 *     tags: [TransferRequest]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - transfer_id
 *               - cancel_reason
 *             properties:
 *               transfer_id:
 *                 type: integer
 *                 description: ID of the transfer request to reject
 *                 example: 55
 *               cancel_reason:
 *                 type: string
 *                 description: Reason for rejection
 *                 example: LOW BALANCE
 *     responses:
 *       200:
 *         description: Transfer request rejected successfully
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
 *                   example: Transfer request rejected successfully
 */

/**
 * @swagger
 * /api/admin/transfer-request/user-support-chats/send:
 *   post:
 *     summary: Send a support chat message directly to tbl_support_chats
 *     description: Inserts a message directly into tbl_support_chats for a user.
 *     tags: [TransferRequest]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - user_id
 *               - message
 *             properties:
 *               user_id:
 *                 type: integer
 *                 description: User ID receiving/associated with the chat message
 *                 example: 101
 *               message:
 *                 type: string
 *                 description: Content of the chat message
 *                 example: Hello, your transfer request is being processed.
 *     responses:
 *       200:
 *         description: Support chat message sent successfully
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
 *                   example: User support chat message sent successfully
 *                 data:
 *                   type: object
 */
