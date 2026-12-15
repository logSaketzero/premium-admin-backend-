const pastMatchService = require("../services/pastMatchService");

class pastMatchController {
  static async getAllPastMatches(req, res, next) {
    try {
        const result = await pastMatchService.getAllPastMatches(req.query);
        return res.status(200).json(result);
    } catch (error) {
        return next(error);
    }
    }

    static async resetPastMatches(req,res,next){
        try{
            const result = await pastMatchService.resetPastMatches(req.params.id);
            return res.status(200).json(result);
        } catch (error) {
            return next(error); 
        }
    }

    static async archivePastMatch(req, res, next) {
        try {
            const result = await pastMatchService.archivePastMatch(req.params.id);
            return res.status(200).json(result);
        } catch (error) {
            return next(error);
        }
    }
}

module.exports = pastMatchController;
