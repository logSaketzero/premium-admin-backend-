/**
 * @swagger
 * tags:
 *   name: Demoids
 *   description: APIs for Demoids demo sites module
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     DemoSiteItem:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *           description: The unique ID of the demo site
 *           example: 10
 *         site_name:
 *           type: string
 *           description: The name of the demo site
 *           example: Alpha Demo Site
 *     DemoSiteListingItem:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *           description: The unique ID of the demo site
 *           example: 10
 *         site_name:
 *           type: string
 *           description: The name of the demo site
 *           example: Alpha Demo Site
 *         site_link:
 *           type: string
 *           description: Link to the demo site
 *           example: https://alpha-demo-site.com
 *         site_logo:
 *           type: string
 *           description: Filename or link to site logo image
 *           example: alpha_logo.png
 *         site_info:
 *           type: string
 *           description: Additional information about the demo site
 *           example: General match details demo ids site
 *         status:
 *           type: integer
 *           description: Status of the site (1 = active, 0 = inactive)
 *           example: 1
 *         created_at:
 *           type: string
 *           format: date-time
 *           description: Date and time of record creation
 *           example: 2026-07-01T10:00:00.000Z
 *         updated_at:
 *           type: string
 *           format: date-time
 *           description: Date and time of last update
 *           example: 2026-07-01T10:00:00.000Z
 */

/**
 * @swagger
 * /api/demoids:
 *   get:
 *     summary: Fetch active demo sites list
 *     description: Returns a list of active demo sites (where is_deleted = 0) ordered by id DESC.
 *     tags: [Demoids]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Demo sites fetched successfully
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
 *                   example: Demo sites fetched successfully
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/DemoSiteItem'
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/demoids:
 *   post:
 *     summary: Add a new demo site
 *     description: Creates a new demo site with an uploaded logo image.
 *     tags: [Demoids]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - site_name
 *               - site_link
 *               - site_info
 *               - site_logo
 *             properties:
 *               site_name:
 *                 type: string
 *                 description: The name of the demo site
 *                 example: Alpha Demo Site
 *               site_link:
 *                 type: string
 *                 description: URL to the demo site
 *                 example: https://alpha-demo-site.com
 *               site_info:
 *                 type: string
 *                 description: Extra information about the demo site
 *                 example: General match details demo ids site
 *               site_logo:
 *                 type: string
 *                 format: binary
 *                 description: The logo image file (JPG, JPEG, PNG, WEBP)
 *     responses:
 *       201:
 *         description: Demo Site Added Successfully!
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
 *                   example: Demo Site Added Successfully!
 *                 data:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: integer
 *                       example: 11
 *                     site_name:
 *                       type: string
 *                       example: Alpha Demo Site
 *                     site_link:
 *                       type: string
 *                       example: https://alpha-demo-site.com
 *                     site_logo:
 *                       type: string
 *                       example: 1715001200.jpg
 *                     site_info:
 *                       type: string
 *                       example: General match details demo ids site
 *       400:
 *         description: Validation error (missing fields/file, or duplicate site)
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: false
 *                 message:
 *                   type: string
 *                   example: All fields are required!
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/demoids/listing:
 *   get:
 *     summary: Fetch detailed demo sites listing
 *     description: Returns a list of active demo sites (where is_deleted = 0) with all fields, optionally filtered by site_id.
 *     tags: [Demoids]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: site_id
 *         schema:
 *           type: integer
 *         description: Filter by specific demo site ID
 *     responses:
 *       200:
 *         description: Demo site listing fetched successfully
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
 *                   example: Demo site listing fetched successfully
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/DemoSiteListingItem'
 *       401:
 *         description: Unauthorized
 */

/**
 * @swagger
 * /api/demoids/status/{id}:
 *   patch:
 *     summary: Update/toggle the status of a demo site
 *     description: Updates the status of a demo site by its ID.
 *     tags: [Demoids]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: The demo site ID
 *         example: 10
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
 *                 description: Status to set (1 = active, 0 = inactive)
 *                 example: 1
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
 *                   example: Status Updated Successfully!
 *       400:
 *         description: Invalid parameters or missing status
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Demo site not found or failed to update
 */

/**
 * @swagger
 * /api/demoids/{id}:
 *   delete:
 *     summary: Soft delete a demo site
 *     description: Sets is_deleted = 1 for the specified demo site.
 *     tags: [Demoids]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: The demo site ID to delete
 *         example: 10
 *     responses:
 *       200:
 *         description: Demo site deleted successfully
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
 *                   example: Demo Site Deleted Successfully!
 *       400:
 *         description: Invalid demo site ID
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Delete Failed or Record Already Deleted!
 */

/**
 * @swagger
 * /api/demoids/{id}:
 *   put:
 *     summary: Update an existing demo site
 *     description: Updates an existing demo site's details, including optional logo upload.
 *     tags: [Demoids]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: The demo site ID to update
 *         example: 10
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               site_name:
 *                 type: string
 *                 description: The name of the demo site
 *                 example: Alpha Demo Site
 *               site_link:
 *                 type: string
 *                 description: URL to the demo site
 *                 example: https://alpha-demo-site.com
 *               site_info:
 *                 type: string
 *                 description: Extra information about the demo site
 *                 example: General match details demo ids site
 *               site_logo:
 *                 type: string
 *                 format: binary
 *                 description: The logo image file (JPG, JPEG, PNG, WEBP)
 *     responses:
 *       200:
 *         description: Demo Site Updated Successfully!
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
 *                   example: Demo Site Updated Successfully!
 *                 data:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: integer
 *                       example: 10
 *                     site_name:
 *                       type: string
 *                       example: Alpha Demo Site
 *                     site_link:
 *                       type: string
 *                       example: https://alpha-demo-site.com
 *                     site_logo:
 *                       type: string
 *                       example: 1715001200.jpg
 *                     site_info:
 *                       type: string
 *                       example: General match details demo ids site
 *       400:
 *         description: Validation error or duplicate site name
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: false
 *                 message:
 *                   type: string
 *                   example: Site already exists with this name!
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Demo site not found
 */
