const express = require("express");
const router = express.Router();

const protect = require("../middleware/protect");
const addAdminbankController = require("../controllers/addAdminbankController");

// Apply authentication middleware
router.use(protect);

// POST /api/add-adminbank/add-banks
router.post(
  "/add-banks",
  addAdminbankController.addAdminBanks
);

// GET /api/add-adminbank/listing
router.get(
  "/listing",
  addAdminbankController.getBankAccountsListing
);

// GET /api/add-adminbank/my-banks
router.get(
  "/my-banks",
  addAdminbankController.getMyBanks
);

// GET /api/add-adminbank/details/:adminId
router.get(
  "/details/:adminId",
  addAdminbankController.getAdminDetails
);

const createUploader = require("../middleware/uploads");
const bankBalanceUpload = createUploader("bank_balance");

// POST /api/add-adminbank/update-bank
router.post(
  "/update-bank",
  bankBalanceUpload.any(),
  addAdminbankController.updateBank
);

module.exports = router;
