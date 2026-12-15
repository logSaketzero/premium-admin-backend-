/**
 * @swagger
 * tags:
 *   name: Bank Group Manager
 *   description: APIs for managing bank ranges and bank groups
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     BankRangeItem:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *           example: 1
 *         min_amount:
 *           type: number
 *           example: 100
 *         max_amount:
 *           type: number
 *           example: 50000
 *         status:
 *           type: integer
 *           example: 1
 *         deleted:
 *           type: integer
 *           example: 0
 *         created_at:
 *           type: string
 *           format: date-time
 *           example: "2026-07-31 11:30:00"
 *     SaveBankRangeInput:
 *       type: object
 *       required:
 *         - min_value
 *         - max_value
 *       properties:
 *         min_value:
 *           type: number
 *           example: 100
 *           description: Minimum range amount
 *         max_value:
 *           type: number
 *           example: 50000
 *           description: Maximum range amount
 *     UpdateBankRangeInput:
 *       type: object
 *       required:
 *         - id
 *         - min_value
 *         - max_value
 *       properties:
 *         id:
 *           type: integer
 *           example: 1
 *           description: Bank range ID
 *         min_value:
 *           type: number
 *           example: 100
 *           description: Minimum range amount
 *         max_value:
 *           type: number
 *           example: 50000
 *           description: Maximum range amount
 *     ToggleRangeStatusInput:
 *       type: object
 *       required:
 *         - id
 *         - status
 *       properties:
 *         id:
 *           type: integer
 *           example: 1
 *           description: Bank range ID
 *         status:
 *           type: integer
 *           enum: [0, 1]
 *           example: 1
 *           description: "1 = Enable, 0 = Disable"
 *     BankGroupItem:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *           example: 5
 *         range_id:
 *           type: integer
 *           example: 1
 *         group_name:
 *           type: string
 *           example: Group A
 *         priority:
 *           type: integer
 *           example: 1
 *         max_daily_amount:
 *           type: number
 *           example: 50000.00
 *         consumed_amount:
 *           type: number
 *           example: 12500.00
 *         is_active:
 *           type: integer
 *           example: 1
 *         created_at:
 *           type: string
 *           format: date-time
 *           example: "2026-07-31 12:00:00"
 *     SaveBankGroupInput:
 *       type: object
 *       required:
 *         - range_id
 *         - name
 *         - priority
 *         - group_limit
 *       properties:
 *         range_id:
 *           type: integer
 *           example: 1
 *           description: Bank range ID
 *         name:
 *           type: string
 *           example: Group A
 *           description: Group name
 *         priority:
 *           type: integer
 *           example: 1
 *           description: Priority (0 = Universal Group)
 *         group_limit:
 *           type: number
 *           example: 50000
 *           description: Group daily limit amount
 *     UpdateBankGroupInput:
 *       type: object
 *       required:
 *         - id
 *         - name
 *         - priority
 *         - group_limit
 *       properties:
 *         id:
 *           type: integer
 *           example: 5
 *           description: Bank group ID
 *         range_id:
 *           type: integer
 *           example: 1
 *           description: Bank range ID
 *         name:
 *           type: string
 *           example: Group A Updated
 *           description: Group name
 *         priority:
 *           type: integer
 *           example: 2
 *           description: Priority (0 = Universal Group)
 *         group_limit:
 *           type: number
 *           example: 60000
 *           description: Group daily limit amount
 */

/**
 * @swagger
 * /api/bank-group-manager/list:
 *   get:
 *     summary: Get all bank ranges
 *     tags: [Bank Group Manager]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Bank ranges fetched successfully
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
 *                   example: Bank ranges fetched successfully
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/BankRangeItem'
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/bank-group-manager/groups/{rangeId}:
 *   get:
 *     summary: Get all bank groups for a specific range
 *     tags: [Bank Group Manager]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: rangeId
 *         required: true
 *         schema:
 *           type: integer
 *         description: Bank range ID
 *     responses:
 *       200:
 *         description: Groups fetched successfully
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
 *                   example: Groups fetched successfully
 *                 data:
 *                   type: object
 *                   properties:
 *                     range_id:
 *                       type: integer
 *                       example: 1
 *                     groups:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/BankGroupItem'
 *       404:
 *         description: Bank range not found
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/bank-group-manager/edit/{id}:
 *   get:
 *     summary: Get bank range by ID for editing
 *     tags: [Bank Group Manager]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Bank range ID
 *     responses:
 *       200:
 *         description: Bank range fetched successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/BankRangeItem'
 *       404:
 *         description: Bank range not found
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/bank-group-manager/edit-group/{group_id}:
 *   get:
 *     summary: Get single bank group details for editing
 *     tags: [Bank Group Manager]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: group_id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Bank group ID
 *     responses:
 *       200:
 *         description: Bank group fetched successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/BankGroupItem'
 *       404:
 *         description: Bank group not found
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/bank-group-manager/save:
 *   post:
 *     summary: Add a new bank range
 *     tags: [Bank Group Manager]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/SaveBankRangeInput'
 *     responses:
 *       201:
 *         description: Bank range created successfully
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
 *                   example: Range Added!
 *                 data:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: integer
 *                       example: 1
 *                     min_amount:
 *                       type: number
 *                       example: 100
 *                     max_amount:
 *                       type: number
 *                       example: 50000
 *       400:
 *         description: Bad request / Invalid input
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/bank-group-manager/save-group:
 *   post:
 *     summary: Add a new bank group for a range
 *     tags: [Bank Group Manager]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/SaveBankGroupInput'
 *     responses:
 *       201:
 *         description: Group created successfully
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
 *                   example: Group Added!
 *                 data:
 *                   $ref: '#/components/schemas/BankGroupItem'
 *       400:
 *         description: Bad request / Invalid input
 *       404:
 *         description: Bank range not found
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/bank-group-manager/update:
 *   post:
 *     summary: Update an existing bank range
 *     tags: [Bank Group Manager]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/UpdateBankRangeInput'
 *     responses:
 *       200:
 *         description: Bank range updated successfully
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
 *                   example: Range Updated!
 *       400:
 *         description: Bad request / Invalid input
 *       404:
 *         description: Bank range not found
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/bank-group-manager/update-group:
 *   post:
 *     summary: Update an existing bank group (with duplicate priority check)
 *     tags: [Bank Group Manager]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/UpdateBankGroupInput'
 *     responses:
 *       200:
 *         description: Group updated successfully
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
 *                   example: Group Updated!
 *       400:
 *         description: Bad request / Priority already assigned to another group.
 *       404:
 *         description: Bank group not found
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/bank-group-manager/active:
 *   post:
 *     summary: Enable or disable bank range
 *     tags: [Bank Group Manager]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ToggleRangeStatusInput'
 *     responses:
 *       200:
 *         description: Status updated successfully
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
 *                   example: Range Enabled!
 *                 data:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: integer
 *                       example: 1
 *                     status:
 *                       type: integer
 *                       example: 1
 *       400:
 *         description: Bad request / Invalid input
 *       404:
 *         description: Bank range not found
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/bank-group-manager/active-group:
 *   post:
 *     summary: Enable or disable bank group
 *     tags: [Bank Group Manager]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ToggleGroupStatusInput'
 *     responses:
 *       200:
 *         description: Group status updated successfully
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
 *                   example: Group Enabled!
 *                 data:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: integer
 *                       example: 5
 *                     range_id:
 *                       type: integer
 *                       example: 1
 *                     is_active:
 *                       type: integer
 *                       example: 1
 *       400:
 *         description: Bad request / Invalid input
 *       404:
 *         description: Bank group not found
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/bank-group-manager/check-priority:
 *   post:
 *     summary: Check if a priority is already assigned to another group
 *     tags: [Bank Group Manager]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - priority
 *             properties:
 *               priority:
 *                 type: integer
 *                 example: 2
 *                 description: Priority number to check (0 = Universal, no duplicate check)
 *               group_id:
 *                 type: integer
 *                 example: 5
 *                 description: Group ID to exclude during edit
 *               range_id:
 *                 type: integer
 *                 example: 1
 *                 description: Bank range ID
 *     responses:
 *       200:
 *         description: Priority check result
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 exists:
 *                   type: boolean
 *                   example: false
 *       400:
 *         description: Bad request / Invalid input
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/bank-group-manager/assign-accounts/{range_id}/{group_id}:
 *   get:
 *     summary: Get bank accounts for assignment to a group
 *     tags: [Bank Group Manager]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: range_id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Bank range ID
 *       - in: path
 *         name: group_id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Bank group ID
 *     responses:
 *       200:
 *         description: Accounts data fetched successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     range_id:
 *                       type: integer
 *                       example: 1
 *                     group_id:
 *                       type: integer
 *                       example: 5
 *                     universal:
 *                       type: boolean
 *                       example: false
 *                     bank_accounts:
 *                       type: array
 *                       items:
 *                         type: object
 *                     assigned_ids:
 *                       type: array
 *                       items:
 *                         type: integer
 *                       example: [10, 12]
 *                     range_assigned:
 *                       type: array
 *                       items:
 *                         type: integer
 *                       example: [15, 18]
 *       404:
 *         description: Group not found
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/bank-group-manager/save-assigned-accounts:
 *   post:
 *     summary: Save assigned bank accounts for a group
 *     tags: [Bank Group Manager]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - range_id
 *               - group_id
 *             properties:
 *               range_id:
 *                 type: integer
 *                 example: 1
 *                 description: Bank range ID
 *               group_id:
 *                 type: integer
 *                 example: 5
 *                 description: Bank group ID
 *               bank_ids:
 *                 type: array
 *                 items:
 *                   type: integer
 *                 example: [10, 12, 14]
 *                 description: Array of selected bank account IDs
 *     responses:
 *       200:
 *         description: Accounts updated successfully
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
 *                   example: Accounts updated!
 *       400:
 *         description: Bad request / Some accounts already exist in another group of this range!
 *       404:
 *         description: Bank group not found
 *       401:
 *         description: Unauthorized
 */
