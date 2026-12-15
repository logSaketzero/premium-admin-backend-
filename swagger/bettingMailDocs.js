/**
 * @swagger
 * tags:
 *   name: Betting Mail
 *   description: Betting amount threshold management APIs
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     BettingMail:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *           example: 1
 *         threshold_amount:
 *           type: integer
 *           example: 5000
 *         status:
 *           type: integer
 *           example: 1
 *         userBy:
 *           type: integer
 *           example: 11
 *         created:
 *           type: string
 *           format: date-time
 */

/**
 * @swagger
 * /api/betting-mail/current:
 *   get:
 *     summary: Get the betting mail threshold setting
 *     tags: [Betting Mail]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Current threshold amount fetched successfully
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
 *                   example: Current threshold amount fetched successfully
 *                 data:
 *                   $ref: '#/components/schemas/BettingMail'
 *       404:
 *         description: No active threshold amount found
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/betting-mail/create:
 *   put:
 *     summary: Update the betting mail threshold setting
 *     description: Updates the single existing threshold row. It does not create additional rows.
 *     tags: [Betting Mail]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - thresholdAmount
 *             properties:
 *               thresholdAmount:
 *                 type: integer
 *                 minimum: 1
 *                 example: 5000
 *     responses:
 *       200:
 *         description: Threshold amount updated successfully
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
 *                   example: Threshold amount updated successfully
 *                 data:
 *                   $ref: '#/components/schemas/BettingMail'
 *       400:
 *         description: Threshold amount must be a positive integer
 *       404:
 *         description: Threshold setting not found
 *       401:
 *         description: Unauthorized
 */
