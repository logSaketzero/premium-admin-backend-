/**
 * @swagger
 * tags:
 *   name: Add Admin Bank
 *   description: APIs to support the Add Admin Bank module
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     AddAdminBanksInput:
 *       type: object
 *       required:
 *         - admin_id
 *         - bank_names
 *       properties:
 *         admin_id:
 *           type: integer
 *           description: The database ID of the admin
 *           example: 1
 *         bank_names:
 *           type: array
 *           items:
 *             type: string
 *           example: ["HDFC BANK", "SBI BANK"]
 *     AdminGroupedBanks:
 *       type: object
 *       properties:
 *         admin_id:
 *           type: integer
 *           description: The database ID of the admin
 *           example: 1
 *         admin_name:
 *           type: string
 *           description: The name/username of the admin
 *           example: admin_user
 *         banks:
 *           type: array
 *           items:
 *             type: object
 *             properties:
 *               id:
 *                 type: integer
 *                 description: The database ID of the bank account mapping record
 *                 example: 12
 *               bank_name:
 *                 type: string
 *                 description: The name of the bank
 *                 example: HDFC BANK
 *               today_balance:
 *                 type: number
 *                 description: Today's balance entry amount (can be null)
 *                 example: 150000.50
 *               today_image:
 *                 type: string
 *                 description: Today's balance entry attachment filename (can be null)
 *                 example: balance_attachment.jpg
 */

/**
 * @swagger
 * /api/add-adminbank/add-banks:
 *   post:
 *     summary: Add one or more bank accounts for selected admin
 *     description: Accepts admin_id and an array of bank_names, inserting each bank into the tbl_admin_bank_accounts table.
 *     tags: [Add Admin Bank]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/AddAdminBanksInput'
 *     responses:
 *       201:
 *         description: Bank account(s) added successfully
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
 *                   example: Bank account(s) added successfully
 *                 data:
 *                   type: object
 *                   properties:
 *                     admin_id:
 *                       type: integer
 *                       example: 1
 *                     insertedCount:
 *                       type: integer
 *                       example: 2
 *       400:
 *         description: Bad Request - Missing or invalid fields
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Admin not found
 */

/**
 * @swagger
 * /api/add-adminbank/listing:
 *   get:
 *     summary: Fetch grouped bank accounts listing
 *     description: Returns all active bank accounts grouped by admin, ordered alphabetically by admin name and bank name. Supports optional filtering by admin_id and bank_name.
 *     tags: [Add Admin Bank]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: admin_id
 *         schema:
 *           type: integer
 *         description: Optional ID of the admin to filter by
 *       - in: query
 *         name: bank_name
 *         schema:
 *           type: string
 *         description: Optional name of the bank to filter by (fuzzy search)
 *     responses:
 *       200:
 *         description: Bank accounts listing fetched successfully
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
 *                   example: Bank accounts listing fetched successfully
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/AdminGroupedBanks'
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/add-adminbank/my-banks:
 *   get:
 *     summary: Fetch active bank accounts of the logged-in admin
 *     description: Returns a list of active bank accounts belonging to the authenticated admin user.
 *     tags: [Add Admin Bank]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: My bank accounts fetched successfully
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
 *                   example: My bank accounts fetched successfully
 *                 data:
 *                   $ref: '#/components/schemas/AdminGroupedBanks'
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/add-adminbank/details/{adminId}:
 *   get:
 *     summary: Fetch active bank accounts of a specific admin
 *     description: Returns a list of active bank accounts belonging to the admin specified by adminId, grouped under the admin's details.
 *     tags: [Add Admin Bank]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: adminId
 *         required: true
 *         schema:
 *           type: integer
 *         description: The ID of the admin to retrieve details for
 *     responses:
 *       200:
 *         description: Admin details fetched successfully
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
 *                   example: Admin details fetched successfully
 *                 data:
 *                   $ref: '#/components/schemas/AdminGroupedBanks'
 *       400:
 *         description: Invalid admin ID
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Admin not found
 */

/**
 * @swagger
 * /api/add-adminbank/update-bank:
 *   post:
 *     summary: Update bank account details and daily balance entry
 *     description: Handles soft deletes, updates, inserts of bank account mapping records (for super admins) and submits daily balance entries with image attachments. Blocks normal admins if balance has already been submitted for today.
 *     tags: [Add Admin Bank]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               admin_id:
 *                 type: integer
 *                 description: Optional ID of target admin (Super Admin only; for normal admins it defaults to logged-in user ID)
 *                 example: 40
 *               bank_id:
 *                 type: array
 *                 items:
 *                   type: integer
 *                 description: Array of bank account IDs
 *               bank_name:
 *                 type: array
 *                 items:
 *                   type: string
 *                 description: Array of bank names (required)
 *               bank_delete:
 *                 type: array
 *                 items:
 *                   type: integer
 *                 description: Array of flags where 1 indicates soft-delete
 *               bank_balance:
 *                 type: array
 *                 items:
 *                   type: number
 *                 description: Array of balance values
 *               bank_image:
 *                 type: array
 *                 items:
 *                   type: string
 *                   format: binary
 *                 description: Upload image files corresponding to each bank account entry
 *     responses:
 *       200:
 *         description: Updated successfully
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
 *                   example: Updated Successfully!
 *       400:
 *         description: Bad Request - Balance already submitted for today or invalid fields
 *       401:
 *         description: Unauthorized
 */
