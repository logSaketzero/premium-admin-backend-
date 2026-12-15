/**
 * @swagger
 * tags:
 *   name: Withdrawal Submit Button
 *   description: APIs for managing withdrawal submit button settings and auto-time schedules
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     WithdrawalSubmitButton:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *           example: 1
 *         status:
 *           type: integer
 *           description: "1 = active (button visible to users), 0 = inactive"
 *           example: 1
 *         note:
 *           type: string
 *           description: Note shown to users when the button is inactive
 *           example: Withdrawals are currently closed. Please try again later.
 *         from_time1:
 *           type: string
 *           description: Start of first auto-active time window (HH:MM)
 *           example: "09:00"
 *         to_time1:
 *           type: string
 *           description: End of first auto-active time window (HH:MM)
 *           example: "12:00"
 *         from_time2:
 *           type: string
 *           description: Start of second auto-active time window (HH:MM)
 *           example: "15:00"
 *         to_time2:
 *           type: string
 *           description: End of second auto-active time window (HH:MM)
 *           example: "18:00"
 */

/**
 * @swagger
 * /api/withdrawal-submit-button/list:
 *   get:
 *     summary: Get all withdrawal submit button configurations
 *     tags: [Withdrawal Submit Button]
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
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/WithdrawalSubmitButton'
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/withdrawal-submit-button/update/{id}:
 *   put:
 *     summary: Update withdrawal button status and note
 *     description: Updates the status and note for a withdrawal submit button. Changing the status clears the auto-time slots.
 *     tags: [Withdrawal Submit Button]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Withdrawal submit button record ID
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
 *                 enum: [0, 1]
 *                 description: "1 = active, 0 = inactive"
 *                 example: 1
 *               note:
 *                 type: string
 *                 description: Note shown to users when button is inactive
 *                 example: Withdrawals are currently closed.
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
 *                   $ref: '#/components/schemas/WithdrawalSubmitButton'
 *       400:
 *         description: Bad Request - validation error
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Record not found
 */

/**
 * @swagger
 * /api/withdrawal-submit-button/auto-time/{id}:
 *   put:
 *     summary: Update auto-time schedule for withdrawal button
 *     description: Sets two optional daily time windows during which the withdrawal button is automatically activated.
 *     tags: [Withdrawal Submit Button]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Withdrawal submit button record ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               from_time1:
 *                 type: string
 *                 description: Start of first time window (HH:MM or HH:MM:SS)
 *                 example: "09:00"
 *               to_time1:
 *                 type: string
 *                 description: End of first time window (HH:MM or HH:MM:SS)
 *                 example: "12:00"
 *               from_time2:
 *                 type: string
 *                 description: Start of second time window (HH:MM or HH:MM:SS)
 *                 example: "15:00"
 *               to_time2:
 *                 type: string
 *                 description: End of second time window (HH:MM or HH:MM:SS)
 *                 example: "18:00"
 *     responses:
 *       200:
 *         description: Auto time updated successfully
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
 *                   example: Auto time updated successfully
 *                 data:
 *                   $ref: '#/components/schemas/WithdrawalSubmitButton'
 *       400:
 *         description: Bad Request - invalid time format
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Record not found
 */
