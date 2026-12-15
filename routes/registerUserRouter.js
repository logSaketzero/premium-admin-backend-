const express = require("express");
const registerUserController = require("../controllers/registerUserController");
const protect = require("../middleware/protect");
const requirePermission = require("../middleware/requirePermission");
const validate = require("../middleware/validate");
const requireSuperAdmin = require("../middleware/requireSuperAdmin");
const { changeEmailBody } = require("../validators/registerUserValidators");

const router = express.Router();

// 🔹 APPLY MIDDLEWARE TO ALL ROUTES BELOW
router.use(protect);

// 🔹 GET REGISTERED USERS LIST & FILTER (PAGINATED, DEFAULT 50 LIMIT)
// The Track Users filters list users of a category, so they need a Register User right (the Track Users
// right alone only shows the counts). The plain list is unchanged.
const canListRegisterUsers = requirePermission(["register_users_access", "register_users_listing", "register_users_filter"]);
const guardTrackFilters = (req, res, next) =>
  req.query.track_category || req.query.trackCategory || req.query.never_played_30d || req.query.neverPlayed30d
    ? canListRegisterUsers(req, res, next)
    : next();
router.get("/list", guardTrackFilters, registerUserController.getRegisteredUsersList);

// 🔹 GET BLOCKED IP ADDRESSES
router.get("/blocked-ips", registerUserController.getBlockedIps);

// 🔹 GET DUPLICATE IP ADDRESSES
router.get("/duplicate-ips", registerUserController.getDuplicateIps);

// 🔹 GET TRAFFIC SOURCES DROPDOWN OPTIONS
router.get("/traffic-sources", registerUserController.getTrafficSources);

// 🔹 GET IP AUTOCOMPLETE SUGGESTIONS
router.get("/fetch-ip-addresses", registerUserController.suggestIpAddresses);

// 🔹 BLOCK/UNBLOCK USER IP
router.post("/block-ip", registerUserController.toggleBlockIp);

// 🔹 CHANGE USER ACCOUNT STATUS (BLOCK/UNBLOCK USER)
router.post("/active", registerUserController.updateUserStatus);

// 🔹 CHANGE USER PASSWORD
router.post("/change-password", registerUserController.changeUserPassword);

// 🔹 CHANGE USER EMAIL WITHOUT OTP (logs the user out everywhere; recorded with the admin's name)
router.put("/change-email", requirePermission("register_users_change-email"), validate({ body: changeEmailBody }), registerUserController.changeUserEmail);

// 🔹 GET PRIMARY ACCOUNT DETAILS BY USER ID (WHERE primary_account = 1)
router.get("/primary-account/:uid", registerUserController.getPrimaryAccountDetails);

// 🔹 GET ALL USER ACCOUNTS HISTORY BY USER ID (ORDER BY ac_id DESC)
router.get("/account-history/:uid", registerUserController.getAccountHistory);

// 🔹 Super Admin lifts the 24 hour wait before a newly added account can be made primary
router.patch(
  "/account/:acId/allow-primary",
  requireSuperAdmin.because("Only a Super Admin can allow a new account to be made primary early"),
  registerUserController.allowPrimaryAccount
);

// 🔹 GET USER WALLET HISTORY BY USER ID (PAGINATED, DEFAULT 10 LIMIT)
router.get("/wallet-history/:uid", registerUserController.getUserWalletHistory);

// 🔹 GET USER BONUS HISTORY BY USER ID (PAGINATED, DEFAULT 10 LIMIT)
router.get("/bonus-history/:uid", registerUserController.getUserBonusHistory);

// 🔹 GET REFERRAL HISTORY BY USER ID
router.get("/referral-history/:uid", registerUserController.getReferralHistory);

// 🔹 GET DUPLICATE USERS BY USER ID (shared payment info)
router.get("/duplicate-users/:id", registerUserController.getDuplicateUsers);

module.exports = router;
