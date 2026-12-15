/**
 * @swagger
 * tags:
 *   - name: Register User
 *     description: Register User Management & IP Filter APIs
 */

/**
 * @swagger
 * /api/register-user/list:
 *   get:
 *     summary: Get paginated list of registered users with filters (default 50 limit)
 *     tags:
 *       - Register User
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
 *         description: Number of records per page (default 50)
 *       - in: query
 *         name: by_user
 *         schema:
 *           type: integer
 *         description: Filter by User ID
 *       - in: query
 *         name: by_ip_address
 *         schema:
 *           type: string
 *         description: Filter by IP address
 *       - in: query
 *         name: by_account_number
 *         schema:
 *           type: string
 *         description: Filter by Account Number
 *       - in: query
 *         name: account_number
 *         schema:
 *           type: string
 *         description: Filter by Account Number
 *       - in: query
 *         name: source
 *         schema:
 *           type: string
 *         description: Filter by traffic source
 *       - in: query
 *         name: day_type
 *         schema:
 *           type: string
 *           enum: ["1", "2"]
 *         description: "Date filter type: '1' for single date, '2' for date range"
 *       - in: query
 *         name: ddate
 *         schema:
 *           type: string
 *           format: date
 *         description: Single date filter (YYYY-MM-DD)
 *       - in: query
 *         name: from_date
 *         schema:
 *           type: string
 *           format: date
 *         description: Range start date (YYYY-MM-DD)
 *       - in: query
 *         name: to_date
 *         schema:
 *           type: string
 *           format: date
 *         description: Range end date (YYYY-MM-DD)
 *     responses:
 *       200:
 *         description: Registered users fetched successfully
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
 *                   example: Registered users fetched successfully.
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
 *                       traffic_source:
 *                         type: string
 *                         example: "Google"
 *                       status:
 *                         type: integer
 *                         example: 1
 *                       created:
 *                         type: string
 *                         example: "2026-07-22 10:30:00"
 *                       ip_address:
 *                         type: string
 *                         example: "152.58.195.67"
 *                       ip_status:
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
 *                       example: 50
 *                     totalRecords:
 *                       type: integer
 *                       example: 120
 *                     totalPages:
 *                       type: integer
 *                       example: 3
 */

/**
 * @swagger
 * /api/register-user/blocked-ips:
 *   get:
 *     summary: Get list of blocked IP addresses
 *     tags:
 *       - Register User
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Blocked IP addresses fetched successfully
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
 *                   example: Blocked IP addresses fetched successfully.
 *                 data:
 *                   type: object
 *                   properties:
 *                     ip_addresses:
 *                       type: array
 *                       items:
 *                         type: string
 *                       example: ["192.168.1.1", "10.0.0.1"]
 */

/**
 * @swagger
 * /api/register-user/duplicate-ips:
 *   get:
 *     summary: Get list of duplicate IP addresses with usage count
 *     tags:
 *       - Register User
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Duplicate IP addresses fetched successfully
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
 *                   example: Duplicate IP addresses fetched successfully.
 *                 ip_addresses:
 *                   type: array
 *                   items:
 *                     type: string
 *                   example: ["2409:408c:1c18:3153:2ba1:8080:1a87:6eaf (3 times);"]
 */

/**
 * @swagger
 * /api/register-user/traffic-sources:
 *   get:
 *     summary: Get list of distinct traffic sources
 *     tags:
 *       - Register User
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Traffic sources fetched successfully
 */

/**
 * @swagger
 * /api/register-user/block-ip:
 *   post:
 *     summary: Toggle block or unblock user IP address
 *     tags:
 *       - Register User
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - id
 *             properties:
 *               id:
 *                 type: integer
 *                 example: 101
 *               ip_address:
 *                 type: string
 *                 example: "152.58.195.67"
 *               ip_status:
 *                 type: string
 *                 example: "0"
 *     responses:
 *       200:
 *         description: User IP status updated successfully
 */

/**
 * @swagger
 * /api/register-user/active:
 *   post:
 *     summary: Change user active/block status (1 for Unblock/Active, 0 for Block/Inactive)
 *     tags:
 *       - Register User
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - id
 *             properties:
 *               id:
 *                 type: integer
 *                 example: 101
 *               status:
 *                 type: integer
 *                 example: 0
 *                 description: "0 to Block/Inactivate user, 1 to Unblock/Activate user. If omitted, toggles automatically."
 *     responses:
 *       200:
 *         description: User status changed successfully
 */

/**
 * @swagger
 * /api/register-user/change-password:
 *   post:
 *     summary: Change user password
 *     tags:
 *       - Register User
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - userId
 *               - newPassword
 *             properties:
 *               userId:
 *                 type: integer
 *                 example: 101
 *               newPassword:
 *                 type: string
 *                 example: "newSecret123"
 *               confirmPassword:
 *                 type: string
 *                 example: "newSecret123"
 *     responses:
 *       200:
 *         description: Password updated successfully
 */

/**
 * @swagger
 * /api/register-user/user-account/{uid}:
 *   get:
 *     summary: Get user bank and account details by User ID
 *     tags:
 *       - Register User
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: uid
 *         required: true
 *         schema:
 *           type: integer
 *         description: User ID
 *     responses:
 *       200:
 *         description: User account details fetched successfully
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
 *                   example: User account details fetched successfully.
 *                 data:
 *                   type: object
 *                   nullable: true
 *                   properties:
 *                     ac_id:
 *                       type: integer
 *                       example: 50
 *                     user_id:
 *                       type: integer
 *                       example: 101
 *                     bank_name:
 *                       type: string
 *                       example: "State Bank of India"
 *                     account_number:
 *                       type: string
 *                       example: "1234567890"
 *                     ifsc:
 *                       type: string
 *                       example: "SBIN0001234"
 *                     account_type:
 *                       type: string
 *                       example: "Savings"
 *                     ac_holder_name:
 *                       type: string
 *                       example: "John Doe"
 *                     pan_number:
 *                       type: string
 *                       example: "ABCDE1234F"
 *                     addhar_number:
 *                       type: string
 *                       example: "123456789012"
 *                     upi_id:
 *                       type: string
 *                       example: "john@upi"
 *                     phone_pay:
 *                       type: string
 *                       example: "9876543210"
 *                     g_pay:
 *                       type: string
 *                       example: "9876543210"
 *                     paytm:
 *                       type: string
 *                       example: "9876543210"
 */

/**
 * @swagger
 * /api/register-user/primary-account/{uid}:
 *   get:
 *     summary: Get primary account details for a user (primary_account = 1)
 *     tags:
 *       - Register User
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: uid
 *         required: true
 *         schema:
 *           type: integer
 *         description: User ID
 *     responses:
 *       200:
 *         description: Primary account details fetched successfully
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
 *                   example: Primary account details fetched successfully.
 *                 data:
 *                   type: object
 *                   nullable: true
 *                   properties:
 *                     ac_id:
 *                       type: integer
 *                       example: 50
 *                     user_id:
 *                       type: integer
 *                       example: 101
 *                     primary_account:
 *                       type: integer
 *                       example: 1
 *                     bank_name:
 *                       type: string
 *                       example: "State Bank of India"
 *                     account_number:
 *                       type: string
 *                       example: "1234567890"
 *                     ifsc:
 *                       type: string
 *                       example: "SBIN0001234"
 *                     account_type:
 *                       type: string
 *                       example: "Savings"
 *                     ac_holder_name:
 *                       type: string
 *                       example: "John Doe"
 */

/**
 * @swagger
 * /api/register-user/account-history/{uid}:
 *   get:
 *     summary: Get all accounts history for a user (ORDER BY ac_id DESC)
 *     tags:
 *       - Register User
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: uid
 *         required: true
 *         schema:
 *           type: integer
 *         description: User ID
 *     responses:
 *       200:
 *         description: User account history fetched successfully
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
 *                   example: User account history fetched successfully.
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       ac_id:
 *                         type: integer
 *                         example: 50
 *                       user_id:
 *                         type: integer
 *                         example: 101
 *                       primary_account:
 *                         type: integer
 *                         example: 1
 *                       bank_name:
 *                         type: string
 *                         example: "State Bank of India"
 *                       account_number:
 *                         type: string
 *                         example: "1234567890"
 *                       ifsc:
 *                         type: string
 *                         example: "SBIN0001234"
 */

/**
 * @swagger
 * /api/register-user/wallet-history/{uid}:
 *   get:
 *     summary: Get paginated wallet transaction history for a user (default 50 per page)
 *     tags:
 *       - Register User
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: uid
 *         required: true
 *         schema:
 *           type: integer
 *         description: User ID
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
 *     responses:
 *       200:
 *         description: User wallet history fetched successfully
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
 *                   example: User wallet history fetched successfully.
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       transaction_id:
 *                         type: string
 *                       d_w_id:
 *                         type: integer
 *                       bet_id:
 *                         type: integer
 *                       win_id:
 *                         type: integer
 *                       match_id:
 *                         type: integer
 *                       credit_amount:
 *                         type: number
 *                       debit_amount:
 *                         type: number
 *                       total_amount:
 *                         type: number
 *                       type:
 *                         type: string
 *                       t_status:
 *                         type: string
 *                       transaction_date:
 *                         type: string
 *                       cancel_charge:
 *                         type: number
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
 *                       example: 120
 *                     totalPages:
 *                       type: integer
 *                       example: 3
 */

/**
 * @swagger
 * /api/register-user/bonus-history/{uid}:
 *   get:
 *     summary: Get paginated bonus history for a user (default 50 per page)
 *     tags:
 *       - Register User
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: uid
 *         required: true
 *         schema:
 *           type: integer
 *         description: User ID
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
 *     responses:
 *       200:
 *         description: User bonus history fetched successfully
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
 *                   example: User bonus history fetched successfully.
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                 pagination:
 *                   type: object
 *                   properties:
 *                     currentPage:
 *                       type: integer
 *                       example: 1
 *                     perPage:
 *                       type: integer
 *                       example: 50
 *                     totalPages:
 *                       type: integer
 */

/**
 * @swagger
 * /api/register-user/referral-history/{uid}:
 *   get:
 *     summary: Get user referral history and total bonus amount
 *     tags:
 *       - Register User
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: uid
 *         required: true
 *         schema:
 *           type: integer
 *         description: User ID
 *     responses:
 *       200:
 *         description: Referral history fetched successfully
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
 *                   example: Referral history fetched successfully.
 *                 data:
 *                   type: object
 *                   properties:
 *                     user:
 *                       type: object
 *                       properties:
 *                         first_name:
 *                           type: string
 *                           example: "John"
 *                         last_name:
 *                           type: string
 *                           example: "Doe"
 *                     total_referral_amount:
 *                       type: number
 *                       example: 500
 *                     referral_list:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           first_name:
 *                             type: string
 *                             example: "Alice"
 *                           last_name:
 *                             type: string
 *                             example: "Smith"
 *                           referal_amount:
 *                             type: number
 *                             example: 100
 *                           modified:
 *                             type: string
 *                             example: "2026-07-20 10:00:00"
 */
