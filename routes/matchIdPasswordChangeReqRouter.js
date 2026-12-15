const express = require('express');
const router = express.Router();
const protect = require('../middleware/protect');
const requirePermission = require('../middleware/requirePermission');
const controller = require('../controllers/matchIdPasswordChangeReqController');

// Server-side permission enforcement (spec Q2 answer B) — the four
// existing Match Id sub-modules gate only on the frontend; we tighten
// this one to enforce on the router so a spoofed request without the
// permission can't hit the endpoint.
router.use(protect);

// LIST endpoint — anyone in the Password Change Requests page needs the
// _listing permission (mirrors match_id_request_listing pattern).
router.get(
    '/',
    requirePermission(['password_change_request_access', 'password_change_request_listing']),
    controller.list
);

// APPROVE endpoint — dedicated approve permission.
router.post(
    '/approve/:id',
    requirePermission('password_change_request_approve'),
    controller.approve
);

module.exports = router;
