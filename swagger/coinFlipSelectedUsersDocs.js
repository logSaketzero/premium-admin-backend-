/**
 * @swagger
 * tags:
 *   name: Coin Flip - Selected Users
 *   description: APIs for managing users selected to trigger coin flip matches
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     CoinFlipSelectedUser:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *           description: Selected user record ID
 *           example: 14
 *         user_id:
 *           type: integer
 *           example: 88
 *         first_name:
 *           type: string
 *           example: Ravi
 *         last_name:
 *           type: string
 *           example: Kumar
 *         phone:
 *           type: string
 *           example: "9876543210"
 *         is_active:
 *           type: integer
 *           description: "1 = active, 0 = removed"
 *           example: 1
 */

/**
 * @swagger
 * /api/coin-flip-selected-users/listing:
 *   get:
 *     summary: Get all active selected users for coin flip triggers
 *     tags: [Coin Flip - Selected Users]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Active selected users fetched successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/CoinFlipSelectedUser'
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/coin-flip-selected-users:
 *   post:
 *     summary: Add a user to the coin flip trigger list
 *     description: Atomically adds the user. Returns 409 if the user is already active in the trigger list.
 *     tags: [Coin Flip - Selected Users]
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
 *             properties:
 *               user_id:
 *                 type: integer
 *                 description: ID of the user to add
 *                 example: 88
 *     responses:
 *       201:
 *         description: User added to trigger list successfully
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
 *                   example: User added successfully
 *                 data:
 *                   $ref: '#/components/schemas/CoinFlipSelectedUser'
 *       400:
 *         description: Bad Request - missing or invalid user_id
 *       401:
 *         description: Unauthorized
 *       409:
 *         description: User is already in the active trigger list
 */

/**
 * @swagger
 * /api/coin-flip-selected-users/{id}:
 *   delete:
 *     summary: Remove a user from the coin flip trigger list
 *     description: Soft-removes the user by setting is_active to 0.
 *     tags: [Coin Flip - Selected Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Selected user record ID (not user_id)
 *     responses:
 *       200:
 *         description: User removed from trigger list successfully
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
 *                   example: User removed successfully
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Selected user record not found
 */
