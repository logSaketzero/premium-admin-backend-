// controllers/withdrawalReqController.js

const withdrawalReqService = require("../services/withdrawalReqService");

class WithdrawalReqController {
  getAllowedBetUsers = async (req, res) => {
    try {
      const response = await withdrawalReqService.getAllowedBetUsers(req);

      return res.status(200).json({
        success: true,
        message: "Allowed bet users fetched successfully.",
        data: response.data,
        pagination: response.pagination,
      });
    } catch (error) {
      console.log("Allowed Bet Users Controller Error =>", error);

      return res.status(500).json({
        success: false,
        message: error.message || "Something went wrong.",
      });
    }
  };

  getWithdrawalList = async (req, res) => {
    try {
      const response = await withdrawalReqService.getWithdrawalList(req);

      return res.status(200).json({
        success: true,
        message: "Withdrawal request list fetched successfully.",
        data: response.data,
        pagination: response.pagination,
      });
    } catch (error) {
      console.log("Withdrawal Request Controller Error =>", error);

      return res.status(500).json({
        success: false,
        message: error.message || "Something went wrong.",
      });
    }
  };

  getWithdrawalInfo = async (req, res) => {
    try {
      const response = await withdrawalReqService.getWithdrawalInfo(req);

      return res.status(200).json({
        success: true,
        message: "Withdrawal info fetched successfully.",
        data: response,
      });
    } catch (error) {
      console.log("Withdrawal Info Controller Error =>", error);

      return res.status(500).json({
        success: false,
        message: error.message || "Something went wrong.",
      });
    }
  };

  cancelWithdrawalRequest = async (req, res) => {
    try {
      const response =
        await withdrawalReqService.cancelWithdrawalRequest(req);

      return res.status(200).json(response);
    } catch (error) {
      console.log("Cancel Withdrawal Controller Error =>", error);

      return res.status(500).json({
        success: false,
        message: error.message || "Something went wrong.",
      });
    }
  };

  toggleBetStatus = async (req, res) => {
    try {
      const response = await withdrawalReqService.toggleBetStatus(req);

      return res.status(200).json(response);
    } catch (error) {
      console.log("Toggle Bet Controller Error =>", error);

      return res.status(500).json({
        success: false,
        message: error.message || "Something went wrong.",
      });
    }
  };

  toggleArchiveWithReq = async (req, res) => {
    try {
      const response = await withdrawalReqService.toggleArchiveWithReq(req);

      return res.status(200).json(response);
    } catch (error) {
      console.log("Toggle Archive Controller Error =>", error);
      return res.status(500).json({
        success: false,
        message: error.message || "Something went wrong.",
      });
    }
  };

  getArchWithReq = async (req, res) => {
    try {
      const response = await withdrawalReqService.getArchWithReq(req);

      return res.status(200).json(response);
    } catch (error) {
      console.log("Get Archived Withdrawal Requests Controller Error =>", error);
      return res.status(500).json({
        success: false,
        message: error.message || "Something went wrong.",
      });
    }
  };

  assignWithdrawal = async (req, res) => {
    try {
      const response = await withdrawalReqService.assignWithdrawal(req.body);

      return res.status(200).json(response);
    } catch (error) {
      console.log("Assign Withdrawal Controller Error =>", error);
      return res.status(error.statusCode || 400).json({
        success: false,
        code: error.errorCode,
        message: error.message || "Something went wrong.",
      });
    }
  };

  unassignWithdrawal = async (req, res) => {
    try {
      const response = await withdrawalReqService.unassignWithdrawal(req);

      return res.status(200).json(response);
    } catch (error) {
      console.log("Unassign Withdrawal Controller Error =>", error);
      return res.status(error.statusCode || 400).json({
        success: false,
        message: error.message || "Something went wrong.",
      });
    }
  };

  bulkAssign = async (req, res) => {
    try {
      const response = await withdrawalReqService.bulkAssign(req.body);

      return res.status(200).json(response);
    } catch (error) {
      console.log("Bulk Assign Controller Error =>", error);
      return res.status(error.statusCode || 400).json({
        success: false,
        code: error.errorCode,
        message: error.message || "Something went wrong.",
      });
    }
  };

  getFullAccessAdmins = async (req, res) => {
    try {
      const admins = await withdrawalReqService.getFullAccessAdmins();

      return res.status(200).json(admins);
    } catch (error) {
      console.log("Get Full Access Admins Controller Error =>", error);
      return res.status(500).json({
        success: false,
        message: error.message || "Something went wrong.",
      });
    }
  };

  getWithdrawalAdminList = async (req, res) => {
    try {
      const admins = await withdrawalReqService.getWithdrawalAdminList();

      return res.status(200).json(admins);
    } catch (error) {
      console.log("Get Withdrawal Admin List Controller Error =>", error);
      return res.status(500).json({
        success: false,
        message: error.message || "Something went wrong.",
      });
    }
  };

  assignSelected = async (req, res) => {
    try {
      const response = await withdrawalReqService.assignSelected(req.body);

      return res.status(200).json(response);
    } catch (error) {
      console.log("Assign Selected Controller Error =>", error);
      return res.status(error.statusCode || 400).json({
        success: false,
        code: error.errorCode,
        message: error.message || "Something went wrong.",
      });
    }
  };

  archiveSelected = async (req, res) => {
    try {
      const response = await withdrawalReqService.archiveSelected(req.body);

      return res.status(200).json(response);
    } catch (error) {
      console.log("Archive Selected Controller Error =>", error);
      return res.status(400).json({
        success: false,
        message: error.message || "Something went wrong.",
      });
    }
  };

  unarchiveSelected = async (req, res) => {
    try {
      const response = await withdrawalReqService.unarchiveSelected(req.body);

      return res.status(200).json(response);
    } catch (error) {
      console.log("Unarchive Selected Controller Error =>", error);
      return res.status(400).json({
        success: false,
        message: error.message || "Something went wrong.",
      });
    }
  };

// controllers/withdrawalReqController.js

  getTransferInfo = async (req, res) => {
    try {
      const { id } = req.params;

      const response =
        await withdrawalReqService.getTransferInfo(id);

      if (!response) {
        return res.status(404).json({
          success: false,
          message: "Withdrawal request not found.",
        });
      }

      return res.status(200).json({
        success: true,
        message: "Transfer info fetched successfully.",
        data: response,
      });
    } catch (error) {
      console.log("Transfer Info Controller Error =>", error);

      return res.status(500).json({
        success: false,
        message: error.message || "Something went wrong.",
      });
    }
  };

  highlightRowRed = async (req, res) => {
    try {
      const { id } = req.params;

      if (!id) {
        return res.status(400).json({
          success: false,
          message: "Withdrawal id is required.",
        });
      }

      const result = await withdrawalReqService.highlightRowRed(id);

      return res.status(200).json({
        success: true,
        message: result.message,
      });
    } catch (error) {
      console.log("Highlight Row Controller Error =>", error);
      return res.status(500).json({
        success: false,
        message: error.message || "Something went wrong.",
      });
    }
  };

  getDuplicateUsers = async (req, res) => {
    try {
      const data = await withdrawalReqService.getDuplicateUsers(req);
      return res.status(200).json({ success: true, data });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message || "Something went wrong." });
    }
  };

  transferWithdrawal = async (req, res) => {
  try {
    const adminBy = req.user?.id ?? req.body?.adminBy ?? null;
    const result = await withdrawalReqService.transferWithdrawal(
      {
        ...req.body,
        adminBy,
      },
      req.file
    );

    return res.status(200).json({
      success: true,
      message: result.message,
    });

  } catch (error) {

    console.error("Transfer Withdrawal Error =>", error);

    return res.status(error.statusCode || 500).json({
      success: false,
      code: error.errorCode,
      message: error.message,
    });
  }
  };
}

module.exports = new WithdrawalReqController();
