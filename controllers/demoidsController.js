const demoidsService = require("../services/demoidsService");

class DemoidsController {
  // Fetch active demo sites controller handler
  async getDemoSites(req, res, next) {
    try {
      const result = await demoidsService.getDemoSites();
      return res.status(200).json(result);
    } catch (error) {
      console.error("DemoidsController.getDemoSites Error =>", error);
      return next(error);
    }
  }

  // Fetch demo site listing controller handler
  async getDemoSiteListing(req, res, next) {
    try {
      const siteId = req.query.site_id || req.query.siteId || null;
      const result = await demoidsService.getDemoSiteListing(siteId);
      return res.status(200).json(result);
    } catch (error) {
      console.error("DemoidsController.getDemoSiteListing Error =>", error);
      return next(error);
    }
  }

  // Toggle/update status of a demo site
// Toggle/Update Demo Site Status
  toggleDemoidStatus = async (req, res, next) => {
    try {
      const { id } = req.params;
      const { status } = req.body;

      if (!id || ![0, 1].includes(Number(status))) {
        return res.status(400).json({
          success: false,
          message: "Invalid ID or Status",
        });
      }

      const result = await demoidsService.toggleDemoidStatus(
        Number(id),
        Number(status)
      );


      return res.status(200).json(result);
    } catch (error) {
      console.error("toggleDemoidStatus Error:", error);
      next(error);
    }
  };

  // Delete a demo site
  deleteDemoSite = async (req, res, next) => {
    try {
      const { id } = req.params;

      if (!id || isNaN(id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid demo site ID"
        });
      }

      const result = await demoidsService.deleteDemoSite(Number(id));
      if (!result.success) {
        return res.status(404).json(result);
      }
      return res.status(200).json(result);
    } catch (error) {
      console.error("DemoidsController.deleteDemoSite Error =>", error);
      return next(error);
    }
  };

  // Add a new demo site
  addDemoSite = async (req, res, next) => {
    try {
      const result = await demoidsService.addDemoSite(req.body, req.file, req.user);
      
      const statusCode = result.success ? 201 : 400;
      return res.status(statusCode).json(result);
    } catch (error) {
      console.error("DemoidsController.addDemoSite Error =>", error);
      return next(error);
    }
  };

  // Update an existing demo site
  updateDemoSite = async (req, res, next) => {
    try {
      const { id } = req.params;

      if (!id || isNaN(id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid demo site ID"
        });
      }

      const result = await demoidsService.updateDemoSite(Number(id), req.body, req.file);
      
      const statusCode = result.success ? 200 : 400;
      return res.status(statusCode).json(result);
    } catch (error) {
      console.error("DemoidsController.updateDemoSite Error =>", error);
      return next(error);
    }
  };
}

module.exports = new DemoidsController();
