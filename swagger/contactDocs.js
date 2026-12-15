/**
 * @swagger
 * tags:
 *   name: Contact Info
 *   description: Contact information management APIs
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     ContactInfo:
 *       type: object
 *       properties:
 *         email:
 *           type: string
 *           format: email
 *           example: support@gaminghelper.com
 *         phone:
 *           type: string
 *           example: "+91 9876543210"
 *         address:
 *           type: string
 *           example: 123 Gaming Street, Mumbai
 *         website:
 *           type: string
 *           example: https://gaminghelper.com
 *         facebook:
 *           type: string
 *           example: https://facebook.com/gaminghelper
 *         twitter:
 *           type: string
 *           example: https://twitter.com/gaminghelper
 *         linkedin:
 *           type: string
 *           example: https://linkedin.com/company/gaminghelper
 *         instagram:
 *           type: string
 *           example: https://instagram.com/gaminghelper
 *         telegram:
 *           type: string
 *           example: https://t.me/gaminghelper
 *         whatsapp:
 *           type: string
 *           example: "+91 9876543210"
 *         title:
 *           type: string
 *           example: Gaming Helper
 *         footer_description:
 *           type: string
 *           example: Your trusted gaming helper platform.
 */

/**
 * @swagger
 * /api/contact/get-contact-info:
 *   get:
 *     summary: Get contact information
 *     tags: [Contact Info]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Contact details fetched successfully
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
 *                   example: Contact details fetched successfully
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/ContactInfo'
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/contact/update-contact-info:
 *   patch:
 *     summary: Update contact information
 *     tags: [Contact Info]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ContactInfo'
 *     responses:
 *       200:
 *         description: Contact details updated successfully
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
 *                   example: Contact details updated successfully
 *                 data:
 *                   type: object
 *                   properties:
 *                     affectedRows:
 *                       type: integer
 *                       example: 1
 *                     changedRows:
 *                       type: integer
 *                       example: 1
 *       401:
 *         description: Unauthorized
 */
