const express = require("express");
const commonController = require("../controllers/commonController");
const protect = require("../middleware/protect");

const router = express.Router();

router.get(
  "/users-dropdown",
  protect,
  commonController.getUsersDropdown
);

router.get(
  "/admins-dropdown",
  protect,
  commonController.getAdminsDropdown
);

router.get(
  "/matches-dropdown",
  protect,
  commonController.getMatchesDropdown
);

router.get(
  "/active-admins",
  protect,
  commonController.getActiveAdmins
);

router.get(
  "/bank-list",
  protect,
  commonController.getDistinctBankNames
);

module.exports = router;
