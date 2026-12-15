const express = require("express");
const router = express.Router();

const protect = require("../middleware/protect");
const userBankAccountFieldController = require("../controllers/userBankAccountFieldController");

router.use(protect);

router.get(
  "/get-account-fields",
  userBankAccountFieldController.getAccountFields
);

router.patch(
  "/update-account-fields",
  userBankAccountFieldController.updateAccountFields
);

module.exports = router;
