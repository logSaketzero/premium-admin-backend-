/**
 * @swagger
 * tags:
 *   name: MatchIdRequest
 *   description: APIs for Match ID Requests module
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     MatchIdRequestItem:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *           description: Unique ID of the match ID request
 *           example: 42
 *         user_id:
 *           type: integer
 *           description: ID of the requesting user
 *           example: 101
 *         site_id:
 *           type: integer
 *           description: ID of the demo site
 *           example: 5
 *         status:
 *           type: string
 *           description: Current status of the request
 *           example: pending
 *         site_name:
 *           type: string
 *           description: Name of the demo site
 *           example: Alpha Demo Site
 *         site_link:
 *           type: string
 *           description: Link to the demo site
 *           example: https://alpha-demo-site.com
 *         created_at:
 *           type: string
 *           format: date-time
 *           description: When the request was created
 *           example: 2026-07-01T10:00:00.000Z
 *         first_name:
 *           type: string
 *           description: User's first name
 *           example: John
 *         last_name:
 *           type: string
 *           description: User's last name
 *           example: Doe
 *         phone:
 *           type: string
 *           description: User's phone number
 *           example: "9876543210"
 *         transfer_id:
 *           type: integer
 *           nullable: true
 *           description: ID of the associated pending transfer request (null if none)
 *           example: 7
 *     PaginationMeta:
 *       type: object
 *       properties:
 *         page:
 *           type: integer
 *           description: Current page number
 *           example: 1
 *         limit:
 *           type: integer
 *           description: Records per page
 *           example: 10
 *         total:
 *           type: integer
 *           description: Total matching records
 *           example: 45
 *         totalPages:
 *           type: integer
 *           description: Total number of pages
 *           example: 5
 */

/**
 * @swagger
 * /api/match-id-request:
 *   get:
 *     summary: Fetch all pending match ID requests with pagination
 *     description: Returns a paginated list of all pending match ID requests with associated site, user, and transfer details.
 *     tags: [MatchIdRequest]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number for pagination
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Number of records per page
 *     responses:
 *       200:
 *         description: Match ID requests fetched successfully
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
 *                   example: Match ID requests fetched successfully
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/MatchIdRequestItem'
 *                 pagination:
 *                   $ref: '#/components/schemas/PaginationMeta'
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/match-id-request/filter:
 *   get:
 *     summary: Fetch pending match ID requests with filters and pagination
 *     description: Returns a filtered, paginated list of pending match ID requests. Filter by user ID and/or site ID.
 *     tags: [MatchIdRequest]
 *     security:
 *       - bearerAuth: []
 *     parameters:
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
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number for pagination
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Number of records per page
 *     responses:
 *       200:
 *         description: Match ID requests fetched successfully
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
 *                   example: Match ID requests fetched successfully
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/MatchIdRequestItem'
 *                 pagination:
 *                   $ref: '#/components/schemas/PaginationMeta'
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/match-id-request/cancel/{id}:
 *   patch:
 *     summary: Cancel/reject a match ID request
 *     description: Rejects a pending match ID request with a reason. Updates both tbl_match_id_reqs and tbl_transfer_requests in a transaction.
 *     tags: [MatchIdRequest]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: The match ID request ID to reject
 *         example: 42
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - cancel_reason
 *             properties:
 *               cancel_reason:
 *                 type: string
 *                 description: The reason for rejecting the request
 *                 example: Invalid user credentials provided
 *     responses:
 *       200:
 *         description: Request rejected successfully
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
 *                   example: Request Rejected Successfully!
 *       400:
 *         description: Validation error (missing reason, invalid ID, or request not found)
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: false
 *                 message:
 *                   type: string
 *                   example: Reason is required!
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/match-id-request/approve:
 *   post:
 *     summary: Approve a match ID request
 *     description: |
 *       Approves a pending match ID request. Creates the user match ID record.
 *       If a pending transfer request exists, it also debits the user's wallet
 *       and records the transaction (tbl_with_dep + tbl_transaction_history).
 *       All operations run inside a single database transaction.
 *     tags: [MatchIdRequest]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - req_id
 *               - user_id
 *               - password
 *             properties:
 *               req_id:
 *                 type: integer
 *                 description: The match ID request ID to approve
 *                 example: 42
 *               user_id:
 *                 type: string
 *                 description: Match username to assign to the user
 *                 example: john_match_01
 *               password:
 *                 type: string
 *                 description: Match password to assign to the user
 *                 example: securePass123
 *     responses:
 *       200:
 *         description: Request approved successfully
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
 *                   example: Request Approved Successfully!
 *       400:
 *         description: Validation error, request not found, cancelled, or insufficient balance
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: false
 *                 message:
 *                   type: string
 *                   example: Insufficient Wallet Balance!
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/match-id-request/check-wallet:
 *   post:
 *     summary: Pre-approval wallet balance & deposit risk check
 *     description: |
 *       Called before opening the approve modal. Checks:
 *       1. If transfer_mode is app_to_id, validates wallet balance >= transfer amount.
 *       2. Checks recent deposits for fake_deposit flag (limit varies by transfer_mode).
 *       3. Marks both tbl_match_id_reqs and tbl_transfer_requests as in_process = 1.
 *     tags: [MatchIdRequest]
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
 *                 description: The transfer request ID
 *                 example: 7
 *               req_id:
 *                 type: integer
 *                 description: The match ID request ID (optional, used to set in_process flag)
 *                 example: 42
 *     responses:
 *       200:
 *         description: Wallet check result
 *         content:
 *           application/json:
 *             schema:
 *               oneOf:
 *                 - type: object
 *                   description: Check passed
 *                   properties:
 *                     status:
 *                       type: boolean
 *                       example: true
 *                     risk:
 *                       type: boolean
 *                       description: true if recent fake deposits found
 *                       example: false
 *                 - type: object
 *                   description: Check failed
 *                   properties:
 *                     status:
 *                       type: boolean
 *                       example: false
 *                     msg:
 *                       type: string
 *                       example: Insufficient Wallet Balance!
 *       401:
 *         description: Unauthorized
 */
