const registerUserService = require("../services/registerUserService");

class RegisterUserController {
  async getBlockedIps(req, res, next) {
    try {
      const ipAddresses = await registerUserService.getBlockedIps();

      return res.status(200).json({
        success: true,
        message: "Blocked IP addresses fetched successfully.",
        ip_addresses: ipAddresses,
        data: {
          ip_addresses: ipAddresses,
        },
      });
    } catch (error) {
      console.error("RegisterUser Controller getBlockedIps Error =>", error);
      return next(error);
    }
  }

  async getDuplicateIps(req, res, next) {
    try {
      const result = await registerUserService.getDuplicateIps();

      return res.status(200).json({
        success: true,
        message: "Duplicate IP addresses fetched successfully.",
        ip_addresses: result.formatted,
        data: {
          ip_addresses: result.formatted,
          formatted_string: result.joinedString,
          details: result.details,
        },
      });
    } catch (error) {
      console.error("RegisterUser Controller getDuplicateIps Error =>", error);
      return next(error);
    }
  }

  async getRegisteredUsersList(req, res, next) {
    try {
      const response = await registerUserService.getRegisteredUsersList(req.query);

      return res.status(200).json({
        success: true,
        message: "Registered users fetched successfully.",
        data: response.rows,
        pagination: response.pagination,
      });
    } catch (error) {
      console.error("RegisterUser Controller getRegisteredUsersList Error =>", error);
      return next(error);
    }
  }

  async getTrafficSources(req, res, next) {
    try {
      const sources = await registerUserService.getTrafficSources();

      return res.status(200).json({
        success: true,
        message: "Traffic sources fetched successfully.",
        data: sources,
      });
    } catch (error) {
      console.error("RegisterUser Controller getTrafficSources Error =>", error);
      return next(error);
    }
  }

  async suggestIpAddresses(req, res, next) {
    try {
      const query = req.query.q || req.query.search || "";
      const ips = await registerUserService.suggestIpAddresses(query);

      return res.status(200).json({
        success: true,
        message: "IP address suggestions fetched successfully.",
        ip_addresses: ips,
        data: ips,
      });
    } catch (error) {
      console.error("RegisterUser Controller suggestIpAddresses Error =>", error);
      return next(error);
    }
  }

  async toggleBlockIp(req, res, next) {
    try {
      const id = req.body?.id || req.query?.id || req.params?.id;
      const ip_address = req.body?.ip_address || req.query?.ip_address || req.params?.ip_address;
      const ip_status =
        req.body?.ip_status !== undefined
          ? req.body.ip_status
          : req.query?.ip_status !== undefined
          ? req.query.ip_status
          : req.params?.ip_status;

      if (!id && !ip_address) {
        return res.status(400).json({
          success: false,
          message: "User ID or IP address is required.",
        });
      }

      const result = await registerUserService.toggleBlockIp({ id, ip_address, ip_status });

      return res.status(200).json({
        success: true,
        message: "User IP status updated successfully.",
        data: result,
      });
    } catch (error) {
      console.error("RegisterUser Controller toggleBlockIp Error =>", error);
      return next(error);
    }
  }

  async updateUserStatus(req, res, next) {
    try {
      const id = req.body?.id || req.params?.id || req.query?.id;
      const status =
        req.body?.status !== undefined
          ? req.body.status
          : req.params?.status !== undefined
          ? req.params.status
          : req.query?.status;

      if (!id) {
        return res.status(400).json({
          success: false,
          message: "User ID is required.",
        });
      }

      const result = await registerUserService.updateUserStatus({ id, status });

      return res.status(200).json({
        success: true,
        message: "User status changed successfully.",
        data: result,
      });
    } catch (error) {
      console.error("RegisterUser Controller updateUserStatus Error =>", error);
      return next(error);
    }
  }

  async changeUserPassword(req, res, next) {
    try {
      const userId = req.body?.userId || req.body?.id || req.query?.userId || req.query?.id;
      const newPassword = req.body?.newPassword || req.body?.password || req.query?.newPassword || req.query?.password;
      const confirmPassword = req.body?.confirmPassword || req.query?.confirmPassword;

      if (!userId || !newPassword) {
        return res.status(400).json({
          success: false,
          message: "User ID and new password are required.",
        });
      }

      if (confirmPassword && newPassword !== confirmPassword) {
        return res.status(400).json({
          success: false,
          message: "Passwords do not match.",
        });
      }

      // Who set it and from where goes into tbl_user_email_pwd_log (never the password itself).
      const forwarded = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim();
      const ip = (forwarded || req.ip || "").slice(0, 45) || null;

      const result = await registerUserService.changeUserPassword({
        userId,
        newPassword,
        adminId: Number(req.user?.id) || null,
        ip,
      });

      return res.status(200).json({
        success: result.success,
        message: result.message,
        data: result,
      });
    } catch (error) {
      console.error("RegisterUser Controller changeUserPassword Error =>", error);
      return next(error);
    }
  }

  async changeUserEmail(req, res, next) {
    try {
      const forwarded = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim();
      const ip = (forwarded || req.ip || "").slice(0, 45) || null;

      const result = await registerUserService.changeUserEmail({
        userId: req.body.user_id,
        email: req.body.email,
        adminId: Number(req.user.id),
        ip,
      });

      return res.status(200).json({
        success: true,
        message: result.message,
        data: result.data,
      });
    } catch (error) {
      console.error("RegisterUser Controller changeUserEmail Error =>", error);
      return next(error);
    }
  }

  async allowPrimaryAccount(req, res, next) {
    try {
      const result = await registerUserService.allowPrimaryAccount({
        acId: Number(req.params.acId),
        adminId: Number(req.user.id),
      });
      return res.status(200).json({ success: true, message: result.message, data: result.data });
    } catch (error) {
      console.error("RegisterUser Controller allowPrimaryAccount Error =>", error);
      return next(error);
    }
  }

  async getUserAccountData(req, res, next) {
    try {
      const uid = req.params?.uid || req.params?.userId || req.query?.uid || req.query?.userId || req.body?.uid || req.body?.userId;

      if (!uid) {
        return res.status(400).json({
          success: false,
          message: "User ID is required.",
        });
      }

      const accountData = await registerUserService.getUserAccountData(uid);

      if (!accountData) {
        return res.status(200).json({
          success: true,
          message: "Account details not found.",
          data: null,
        });
      }

      return res.status(200).json({
        success: true,
        message: "User account details fetched successfully.",
        data: accountData,
      });
    } catch (error) {
      console.error("RegisterUser Controller getUserAccountData Error =>", error);
      return next(error);
    }
  }

  async getPrimaryAccountDetails(req, res, next) {
    try {
      const uid = req.params?.uid || req.params?.userId || req.query?.uid || req.query?.userId || req.body?.uid || req.body?.userId;

      if (!uid) {
        return res.status(400).json({
          success: false,
          message: "User ID is required.",
        });
      }

      const accountData = await registerUserService.getPrimaryAccountDetails(uid);

      if (!accountData) {
        return res.status(200).json({
          success: true,
          message: "Primary account details not found.",
          data: null,
        });
      }

      return res.status(200).json({
        success: true,
        message: "Primary account details fetched successfully.",
        data: accountData,
      });
    } catch (error) {
      console.error("RegisterUser Controller getPrimaryAccountDetails Error =>", error);
      return next(error);
    }
  }

  async getAccountHistory(req, res, next) {
    try {
      const uid = req.params?.uid || req.params?.userId || req.query?.uid || req.query?.userId || req.body?.uid || req.body?.userId;

      if (!uid) {
        return res.status(400).json({
          success: false,
          message: "User ID is required.",
        });
      }

      const accountHistory = await registerUserService.getAccountHistory(uid);

      return res.status(200).json({
        success: true,
        message: "User account history fetched successfully.",
        data: accountHistory,
      });
    } catch (error) {
      console.error("RegisterUser Controller getAccountHistory Error =>", error);
      return next(error);
    }
  }

  async getUserWalletHistory(req, res, next) {
    try {
      const userId = req.params?.uid || req.params?.userId || req.query?.uid || req.query?.userId || req.body?.userId;
      const { page = 1, limit = 50 } = req.query;

      if (!userId) {
        return res.status(400).json({
          success: false,
          message: "User ID is required.",
        });
      }

      const result = await registerUserService.getUserWalletHistory({
        userId,
        page,
        limit,
      });

      return res.status(200).json({
        success: true,
        message: "User wallet history fetched successfully.",
        data: result.rows,
        pagination: result.pagination,
      });
    } catch (error) {
      console.error("RegisterUser Controller getUserWalletHistory Error =>", error);
      return next(error);
    }
  }

  async getUserBonusHistory(req, res, next) {
    try {
      const userId = req.params?.uid || req.params?.userId || req.query?.uid || req.query?.userId || req.body?.userId;
      const { page = 1, limit = 50 } = req.query;

      if (!userId) {
        return res.status(400).json({
          success: false,
          message: "User ID is required.",
        });
      }

      const result = await registerUserService.getUserBonusHistory({
        userId,
        page,
        limit,
      });

      return res.status(200).json({
        success: true,
        message: "User bonus history fetched successfully.",
        data: result.rows,
        pagination: result.pagination,
      });
    } catch (error) {
      console.error("RegisterUser Controller getUserBonusHistory Error =>", error);
      return next(error);
    }
  }

  async getDuplicateUsers(req, res, next) {
    try {
      const userId = req.params?.id || req.params?.uid || req.query?.id;
      if (!userId) {
        return res.status(400).json({ success: false, message: "User ID is required." });
      }
      const data = await registerUserService.getDuplicateUsers(userId);
      return res.status(200).json({ success: true, data });
    } catch (error) {
      console.error("RegisterUser Controller getDuplicateUsers Error =>", error);
      return next(error);
    }
  }

  async getReferralHistory(req, res, next) {
    try {
      const uid = req.params?.uid || req.body?.uid || req.query?.uid || req.body?.userId || req.query?.userId;

      if (!uid) {
        return res.status(400).json({
          success: false,
          message: "User ID (uid) is required.",
        });
      }

      const data = await registerUserService.getReferralHistory(uid);

      return res.status(200).json({
        success: true,
        message: "Referral history fetched successfully.",
        data,
      });
    } catch (error) {
      console.error("RegisterUser Controller getReferralHistory Error =>", error);
      return next(error);
    }
  }
}

module.exports = new RegisterUserController();
