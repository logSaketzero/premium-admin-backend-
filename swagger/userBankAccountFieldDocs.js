/**
 * @swagger
 * tags:
 *   name: User Bank Account Field
 *   description: User bank account field configuration APIs
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     UserBankAccountField:
 *       type: object
 *       required:
 *         - bank_name
 *         - bank_enable
 *         - bank_required
 *         - bank_account
 *         - account_enable
 *         - account_required
 *         - bank_ifsc
 *         - ifsc_enable
 *         - ifsc_required
 *         - holder_name
 *         - holder_enable
 *         - holder_required
 *         - acc_type
 *         - acc_type_enable
 *         - acc_type_required
 *         - pan_card
 *         - pan_enable
 *         - pan_required
 *         - addhar_card
 *         - addhar_enable
 *         - addhar_required
 *         - upi_id
 *         - upi_enable
 *         - upi_required
 *         - phone_pay
 *         - phone_enable
 *         - phone_required
 *         - g_pay
 *         - g_enable
 *         - g_required
 *         - paytm
 *         - paytm_enable
 *         - paytm_required
 *       properties:
 *         bank_name:
 *           type: string
 *           example: Bank Name
 *         bank_enable:
 *           type: integer
 *           enum: [0, 1]
 *           example: 1
 *         bank_required:
 *           type: integer
 *           enum: [0, 1]
 *           example: 1
 *         bank_account:
 *           type: string
 *           example: Bank A/C Number
 *         account_enable:
 *           type: integer
 *           enum: [0, 1]
 *           example: 1
 *         account_required:
 *           type: integer
 *           enum: [0, 1]
 *           example: 1
 *         bank_ifsc:
 *           type: string
 *           example: IFSC CODE
 *         ifsc_enable:
 *           type: integer
 *           enum: [0, 1]
 *           example: 1
 *         ifsc_required:
 *           type: integer
 *           enum: [0, 1]
 *           example: 1
 *         holder_name:
 *           type: string
 *           example: Account Holder Name
 *         holder_enable:
 *           type: integer
 *           enum: [0, 1]
 *           example: 1
 *         holder_required:
 *           type: integer
 *           enum: [0, 1]
 *           example: 1
 *         acc_type:
 *           type: string
 *           example: Account Type
 *         acc_type_enable:
 *           type: integer
 *           enum: [0, 1]
 *           example: 1
 *         acc_type_required:
 *           type: integer
 *           enum: [0, 1]
 *           example: 1
 *         pan_card:
 *           type: string
 *           example: Pan Card
 *         pan_enable:
 *           type: integer
 *           enum: [0, 1]
 *           example: 0
 *         pan_required:
 *           type: integer
 *           enum: [0, 1]
 *           example: 1
 *         addhar_card:
 *           type: string
 *           example: Addhar Card
 *         addhar_enable:
 *           type: integer
 *           enum: [0, 1]
 *           example: 0
 *         addhar_required:
 *           type: integer
 *           enum: [0, 1]
 *           example: 1
 *         upi_id:
 *           type: string
 *           example: UPI ID
 *         upi_enable:
 *           type: integer
 *           enum: [0, 1]
 *           example: 1
 *         upi_required:
 *           type: integer
 *           enum: [0, 1]
 *           example: 1
 *         phone_pay:
 *           type: string
 *           example: Phone Pay Number
 *         phone_enable:
 *           type: integer
 *           enum: [0, 1]
 *           example: 1
 *         phone_required:
 *           type: integer
 *           enum: [0, 1]
 *           example: 1
 *         g_pay:
 *           type: string
 *           example: Google Pay Number
 *         g_enable:
 *           type: integer
 *           enum: [0, 1]
 *           example: 1
 *         g_required:
 *           type: integer
 *           enum: [0, 1]
 *           example: 1
 *         paytm:
 *           type: string
 *           example: Paytm Number
 *         paytm_enable:
 *           type: integer
 *           enum: [0, 1]
 *           example: 1
 *         paytm_required:
 *           type: integer
 *           enum: [0, 1]
 *           example: 1
 */

/**
 * @swagger
 * /api/user-bank-account-field/get-account-fields:
 *   get:
 *     summary: Get user bank account field configuration
 *     tags: [User Bank Account Field]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: User bank account fields fetched successfully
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
 *                   example: User bank account fields fetched successfully
 *                 data:
 *                   allOf:
 *                     - type: object
 *                       properties:
 *                         id:
 *                           type: integer
 *                           example: 1
 *                     - $ref: '#/components/schemas/UserBankAccountField'
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/user-bank-account-field/update-account-fields:
 *   patch:
 *     summary: Update user bank account field configuration
 *     tags: [User Bank Account Field]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/UserBankAccountField'
 *     responses:
 *       200:
 *         description: User bank account fields updated successfully
 *       400:
 *         description: Missing or invalid fields
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: User bank account fields not found
 */
