const matchIdPasswordChangeReqService = require('../services/matchIdPasswordChangeReqService');

class MatchIdPasswordChangeReqController {
    // GET /api/match-id-password-change-request
    // Query: page, limit, search, user_id, site_id, today, date,
    //        startDate, endDate, status
    async list(req, res, next) {
        try {
            const result = await matchIdPasswordChangeReqService.list(req.query);
            return res.status(200).json(result);
        } catch (error) {
            console.error('MatchIdPasswordChangeReqController.list Error =>', error);
            return next(error);
        }
    }

    // POST /api/match-id-password-change-request/approve/:id
    // Body: { password: string }
    approve = async (req, res, next) => {
        try {
            const adminId = req.user?.id;
            const { id } = req.params;
            const result = await matchIdPasswordChangeReqService.approve(id, req.body, adminId);
            const statusCode = result.success ? 200 : 400;
            return res.status(statusCode).json(result);
        } catch (error) {
            console.error('MatchIdPasswordChangeReqController.approve Error =>', error);
            return next(error);
        }
    };
}

module.exports = new MatchIdPasswordChangeReqController();
