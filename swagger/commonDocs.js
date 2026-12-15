/**
 * @swagger
 * tags:
 *   name: Common
 *   description: Common reusable APIs
 */

/**
 * @swagger
 * /api/common/users-dropdown:
 *   get:
 *     summary: Common User Dropdown API
 *     tags: [Common]
 *
 *     security:
 *       - bearerAuth: []
 *
 *     parameters:
 *       - in: query
 *         name: search
 *         required: false
 *         schema:
 *           type: string
 *         example: Kajal
 *         description: Search users by first name, last name, full name, or phone number
 *
 *       - in: query
 *         name: page
 *         required: false
 *         schema:
 *           type: integer
 *           default: 1
 *         example: 1
 *
 *       - in: query
 *         name: limit
 *         required: false
 *         schema:
 *           type: integer
 *           default: 20
 *         example: 20
 *
 *     responses:
 *       200:
 *         description: Users dropdown fetched successfully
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
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: integer
 *                         example: 11663
 *
 *                       name:
 *                         type: string
 *                         example: Kajal Gupta
 *
 *                       phone:
 *                         type: string
 *                         example: "7054603314"
 *
 *                 pagination:
 *                   type: object
 *                   properties:
 *                     currentPage:
 *                       type: integer
 *                       example: 1
 *
 *                     perPage:
 *                       type: integer
 *                       example: 20
 *
 *                     totalRecords:
 *                       type: integer
 *                       example: 145
 *
 *                     totalPages:
 *                       type: integer
 *                       example: 8
 *
 *                     hasMore:
 *                       type: boolean
 *                       example: true
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     ActiveAdminDropdownItem:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *           description: The database ID of the admin
 *           example: 1
 *         user_name:
 *           type: string
 *           description: The username of the admin
 *           example: admin_user
 *     BankDropdownItem:
 *       type: object
 *       properties:
 *         bank_name:
 *           type: string
 *           description: The name of the bank
 *           example: HDFC BANK
 */

/**
 * @swagger
 * /api/common/active-admins:
 *   get:
 *     summary: Fetch active admins for selection dropdown
 *     description: Returns a list of active admins with only id and user_name, sorted alphabetically by user_name.
 *     tags: [Common]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Active admins fetched successfully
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
 *                   example: Active admins fetched successfully
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/ActiveAdminDropdownItem'
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/common/bank-list:
 *   get:
 *     summary: Fetch distinct bank names for selection dropdown
 *     description: Returns a list of distinct bank names from tbl_admin_bank_accounts, sorted alphabetically.
 *     tags: [Common]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Bank names fetched successfully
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
 *                   example: Bank names fetched successfully
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/BankDropdownItem'
 *       401:
 *         description: Unauthorized
 */
