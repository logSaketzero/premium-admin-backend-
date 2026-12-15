/**
 * @swagger
 * /api/wallet/pending-deposits-withdrawal:
 *   get:
 *     summary: Get Pending Deposits Withdrawal Listing
 *     description: Fetch pending deposits withdrawal list with pagination.
 *
 *     tags:
 *       - Pending Deposits Withdrawal
 *
 *     security:
 *       - bearerAuth: []
 *
 *     parameters:
 *
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           example: 1
 *         description: Page number
 *
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           example: 10
 *         description: Number of records per page
 *
 *     responses:
 *
 *       200:
 *         description: Pending deposits fetched successfully
 *
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *
 *               properties:
 *
 *                 status:
 *                   type: boolean
 *                   example: true
 *
 *                 message:
 *                   type: string
 *                   example: Pending deposits fetched successfully
 *
 *                 total:
 *                   type: integer
 *                   example: 53
 *
 *                 currentPage:
 *                   type: integer
 *                   example: 1
 *
 *                 totalPages:
 *                   type: integer
 *                   example: 6
 *
 *                 transactionTableUsed:
 *                   type: string
 *                   example: tbl_transaction_history
 *
 *                 data:
 *                   type: array
 *
 *                   items:
 *                     type: object
 *
 *                     properties:
 *
 *                       id:
 *                         type: integer
 *                         example: 339198
 *
 *                       user_id:
 *                         type: integer
 *                         example: 3079
 *
 *                       deposit_id:
 *                         type: string
 *                         example: 54128431252
 *
 *                       deposit_amount:
 *                         type: number
 *                         example: 500
 *
 *                       deposit_screenshot:
 *                         type: string
 *                         example: screenshot.jpg
 *
 *                       bank_owner_name:
 *                         type: string
 *                         example: Dev
 *
 *                       fake_deposit:
 *                         type: integer
 *                         example: 1
 *
 *                       verified:
 *                         type: integer
 *                         example: 0
 *
 *                       status:
 *                         type: integer
 *                         example: 1
 *
 *                       approved_date:
 *                         type: string
 *                         example: 2026-04-06T11:20:10.000Z
 *
 *                       first_name:
 *                         type: string
 *                         example: Dheeraj
 *
 *                       last_name:
 *                         type: string
 *                         example: Saluja
 *
 *                       phone:
 *                         type: string
 *                         example: 0987654321
 *
 *       500:
 *         description: Internal server error
 */