/**
 * @swagger
 * tags:
 *   name: Fast Withdrawal
 *   description: APIs for managing fast withdrawal settings
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     FastWithdrawalSettings:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *           example: 1
 *         status:
 *           type: integer
 *           description: "1 = enabled, 2 = disabled"
 *           example: 1
 *         amount:
 *           type: number
 *           description: Fast withdrawal threshold amount
 *           example: 5000.00
 *         charge:
 *           type: number
 *           description: Charge applied for fast withdrawal
 *           example: 50.00
 *         duration:
 *           type: integer
 *           description: Processing duration in minutes
 *           example: 30
 */

/**
 * @swagger
 * /api/fast-withdrawal:
 *   get:
 *     summary: Get fast withdrawal settings
 *     tags: [Fast Withdrawal]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Fetched successfully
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
 *                   example: Fetched successfully
 *                 data:
 *                   $ref: '#/components/schemas/FastWithdrawalSettings'
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/fast-withdrawal/update:
 *   post:
 *     summary: Update fast withdrawal settings
 *     tags: [Fast Withdrawal]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - status
 *             properties:
 *               status:
 *                 type: integer
 *                 enum: [1, 2]
 *                 description: "1 = enabled, 2 = disabled"
 *                 example: 1
 *               amount:
 *                 type: number
 *                 description: Fast withdrawal threshold amount
 *                 example: 5000.00
 *               charge:
 *                 type: number
 *                 description: Charge applied for fast withdrawal
 *                 example: 50.00
 *               duration:
 *                 type: integer
 *                 description: Processing duration in minutes
 *                 example: 30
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
 *                   example: Updated successfully
 *                 data:
 *                   $ref: '#/components/schemas/FastWithdrawalSettings'
 *       400:
 *         description: Bad Request - validation error
 *       401:
 *         description: Unauthorized
 */
