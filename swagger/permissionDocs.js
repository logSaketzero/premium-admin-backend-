// docs/swagger/permissionDocs.js

/**
 * @swagger
 * tags:
 *   name: Permissions
 *   description: Permission management APIs
 */

/**
 * @swagger
 * /api/admin/permissions/listing:
 *   get:
 *     summary: Get list of all permissions
 *     tags: [Permissions]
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
 *         description: Items per page
 *       - in: query
 *         name: admin_id
 *         schema:
 *           type: integer
 *         description: Optional. ID of the admin user to fetch a checklist of permissions with assigned status.
 *     responses:
 *       200:
 *         description: Permissions fetched successfully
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
 *                   example: Permissions fetched successfully
 *                 data:
 *                   oneOf:
 *                     - type: object
 *                       description: Response when admin_id query parameter is provided
 *                       properties:
 *                         admin:
 *                           type: object
 *                           properties:
 *                             id:
 *                               type: integer
 *                               example: 5
 *                             name:
 *                               type: string
 *                               example: John Doe
 *                             user_name:
 *                               type: string
 *                               example: johndoe
 *                             email:
 *                               type: string
 *                               example: john@example.com
 *                             status:
 *                               type: integer
 *                               example: 1
 *                         permissions:
 *                           type: array
 *                           items:
 *                             type: object
 *                             properties:
 *                               id:
 *                                 type: integer
 *                                 example: 1
 *                               name:
 *                                 type: string
 *                                 example: withdrawal_view
 *                               assigned:
 *                                 type: boolean
 *                                 example: true
 *                     - type: array
 *                       description: Response when admin_id query parameter is NOT provided
 *                       items:
 *                         type: object
 *                         properties:
 *                           id:
 *                             type: integer
 *                             example: 1
 *                           name:
 *                             type: string
 *                             example: Manage Users
 *                 meta:
 *                   type: object
 *                   description: Present only when admin_id is NOT provided (pagination meta).
 *                   properties:
 *                     total:
 *                       type: integer
 *                       example: 42
 *                     page:
 *                       type: integer
 *                       example: 1
 *                     limit:
 *                       type: integer
 *                       example: 10
 *                     totalPages:
 *                       type: integer
 *                       example: 5
 */



/**
 * @swagger
 * /api/admin/permissions/admin-users:
 *   get:
 *     summary: Get list of all admin users
 *     tags: [Permissions]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Admin users list fetched successfully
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
 *                   example: Admin users list fetched successfully
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: integer
 *                         example: 1
 *                       name:
 *                         type: string
 *                         example: Admin User
 *                       user_name:
 *                         type: string
 *                         example: admin123
 *                       email:
 *                         type: string
 *                         example: admin@example.com
 *                       status:
 *                         type: integer
 *                         example: 1
 *                       modified:
 *                         type: string
 *                         example: 2026-06-17T12:00:00.000Z
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/admin/permissions/change-status:
 *   patch:
 *     summary: Change status of an admin user (Enable/Disable)
 *     tags: [Permissions]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - admin_id
 *               - status
 *             properties:
 *               admin_id:
 *                 type: integer
 *                 description: ID of the admin user to update
 *                 example: 5
 *               status:
 *                 type: integer
 *                 description: New status (0 for disabled, 1 for enabled)
 *                 enum: [0, 1]
 *                 example: 0
 *     responses:
 *       200:
 *         description: Status changed successfully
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
 *                   example: Status changed successfully
 *       400:
 *         description: Bad request (missing fields, invalid status value)
 *       404:
 *         description: Admin user not found or status not updated
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/admin/permissions/add-admin:
 *   post:
 *     summary: Add a new admin user
 *     tags: [Permissions]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - user_name
 *               - email
 *               - password
 *               - confirm_password
 *               - status
 *             properties:
 *               name:
 *                 type: string
 *                 description: Real name of the admin user
 *                 example: John Doe
 *               user_name:
 *                 type: string
 *                 description: Username for authentication
 *                 example: johndoe
 *               email:
 *                 type: string
 *                 description: Email address of the admin user
 *                 example: john@example.com
 *               password:
 *                 type: string
 *                 description: Password for the admin account
 *                 example: Secr3tP@ss
 *               confirm_password:
 *                 type: string
 *                 description: Confirm password to verify matches
 *                 example: Secr3tP@ss
 *               status:
 *                 type: integer
 *                 description: Status of the admin user (0 for disabled, 1 for enabled)
 *                 enum: [0, 1]
 *                 example: 1
 *     responses:
 *       201:
 *         description: Admin user created successfully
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
 *                   example: Admin created successfully
 *                 data:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: integer
 *                       example: 6
 *                     name:
 *                       type: string
 *                       example: John Doe
 *                     user_name:
 *                       type: string
 *                       example: johndoe
 *                     email:
 *                       type: string
 *                       example: john@example.com
 *                     status:
 *                       type: integer
 *                       example: 1
 *       400:
 *         description: Bad request (validation errors, passwords mismatch, username/email duplicates)
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/admin/permissions/edit-admin:
 *   put:
 *     summary: Edit an existing admin user's details
 *     tags: [Permissions]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - admin_id
 *               - name
 *               - user_name
 *               - email
 *               - status
 *             properties:
 *               admin_id:
 *                 type: integer
 *                 description: ID of the admin user to update
 *                 example: 5
 *               name:
 *                 type: string
 *                 description: Updated name of the admin user
 *                 example: John Doe
 *               user_name:
 *                 type: string
 *                 description: Updated username
 *                 example: johndoe
 *               email:
 *                 type: string
 *                 description: Updated email address
 *                 example: john@example.com
 *               status:
 *                 type: integer
 *                 description: Updated status (0 for disabled, 1 for enabled)
 *                 enum: [0, 1]
 *                 example: 1
 *               password:
 *                 type: string
 *                 description: Optional new password to replace old password
 *                 example: NewSecr3tP@ss
 *               confirm_password:
 *                 type: string
 *                 description: Optional new confirm password (must match password)
 *                 example: NewSecr3tP@ss
 *     responses:
 *       200:
 *         description: Admin user updated successfully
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
 *                   example: Admin updated successfully
 *                 data:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: integer
 *                       example: 5
 *                     name:
 *                       type: string
 *                       example: John Doe
 *                     user_name:
 *                       type: string
 *                       example: johndoe
 *                     email:
 *                       type: string
 *                       example: john@example.com
 *                     status:
 *                       type: integer
 *                       example: 1
 *       400:
 *         description: Bad request (validation errors, passwords mismatch, username/email duplicates)
 *       404:
 *         description: Admin not found or no changes made
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/admin/permissions/update-permissions:
 *   post:
 *     summary: Update permissions for an admin user (bulk update or single toggle)
 *     tags: [Permissions]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - admin_id
 *             properties:
 *               admin_id:
 *                 type: integer
 *                 description: ID of the admin user to update permissions for
 *                 example: 5
 *               permissions:
 *                 type: array
 *                 description: Optional. Array of permission IDs (integers) or names (strings) to assign. Replaces existing permissions completely.
 *                 items:
 *                   oneOf:
 *                     - type: integer
 *                     - type: string
 *                 example: [1, "withdrawal_view", "withdrawal_transfer"]
 *               permission_id:
 *                 type: integer
 *                 description: Optional. ID of a single permission to toggle/update
 *                 example: 2
 *               permission_name:
 *                 type: string
 *                 description: Optional. Name of a single permission to toggle/update
 *                 example: withdrawal_view
 *               status:
 *                 type: boolean
 *                 description: Optional. Used with single permission update to assign (true) or revoke (false)
 *                 example: true
 *               action:
 *                 type: string
 *                 description: Optional. Used with single permission update ("assign" or "revoke")
 *                 enum: [assign, revoke]
 *                 example: assign
 *     responses:
 *       200:
 *         description: Permissions updated successfully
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
 *                   example: Admin permissions updated successfully
 *       400:
 *         description: Bad request (validation errors, missing properties)
 *       404:
 *         description: Permission name not found
 *       401:
 *         description: Unauthorized
 */