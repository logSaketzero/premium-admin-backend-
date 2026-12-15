const addAdminbankModel = require("../models/addAdminbankModel");
const adminModel = require("../models/AdminModel");
const AppError = require("../errors/AppError");

class AddAdminbankService {

  // Add bank accounts for selected admin
  async addAdminBanks(payload) {
    const { admin_id, bank_names } = payload;

    if (admin_id === undefined || admin_id === null) {
      throw new AppError("admin_id is required", 400);
    }

    const adminId = parseInt(admin_id, 10);
    if (isNaN(adminId)) {
      throw new AppError("Invalid admin_id", 400);
    }

    // Verify admin exists in the database
    const admin = await adminModel.findById(adminId);
    if (!admin) {
      throw new AppError("Admin not found", 404);
    }

    // Validate bank_names array
    if (!bank_names || !Array.isArray(bank_names) || bank_names.length === 0) {
      throw new AppError("bank_names must be a non-empty array", 400);
    }

    const invalidBankNames = bank_names.filter(
      (name) => typeof name !== "string" || name.trim() === ""
    );

    if (invalidBankNames.length > 0) {
      throw new AppError("All bank names must be non-empty strings", 400);
    }

    const cleanedBankNames = bank_names.map((name) => name.trim());

    const result = await addAdminbankModel.addAdminBanks(adminId, cleanedBankNames);

    return {
      success: true,
      message: "Bank account(s) added successfully",
      data: {
        admin_id: adminId,
        insertedCount: result.affectedRows,
      }
    };
  }

  // Get grouped bank accounts listing with optional filters
  async getBankAccountsListing(filters) {
    const rows = await addAdminbankModel.getBankAccountsListing(filters);

    const grouped = [];
    const adminMap = new Map();

    for (const row of rows) {
      const adminId = row.admin_id;
      const adminName = row.admin_name || row.user_name;

      if (!adminMap.has(adminId)) {
        const adminObj = {
          admin_id: adminId,
          admin_name: adminName,
          banks: []
        };
        adminMap.set(adminId, adminObj);
        grouped.push(adminObj);
      }

      adminMap.get(adminId).banks.push({
        id: row.bank_id,
        bank_name: row.bank_name
      });
    }

    return {
      success: true,
      message: "Bank accounts listing fetched successfully",
      data: grouped
    };
  }

  // Get active bank accounts of the logged-in admin
  async getMyBanks(adminId) {
    if (!adminId) {
      throw new AppError("Admin ID is required", 400);
    }

    const admin = await adminModel.findById(adminId);
    if (!admin) {
      throw new AppError("Admin not found", 404);
    }

    const banks = await addAdminbankModel.getAdminBanksByAdminId(adminId);

    const groupedData = {
      admin_id: admin.id,
      admin_name: admin.name || admin.user_name,
      banks: banks.map((bank) => ({
        id: bank.id,
        bank_name: bank.bank_name,
        today_balance: bank.today_balance,
        today_image: bank.today_image
      }))
    };

    return {
      success: true,
      message: "My bank accounts fetched successfully",
      data: groupedData
    };
  }

  // Update bank accounts details and daily balance entry
  async updateBank(loggedAdminId, isSuperAdmin, body, files) {
    let { admin_id, bank_id, bank_name, bank_delete, bank_balance } = body;

    // Determine target admin ID
    let targetAdminId = admin_id;
    if (!isSuperAdmin || !targetAdminId) {
      targetAdminId = loggedAdminId;
    } else {
      targetAdminId = parseInt(targetAdminId, 10);
      if (isNaN(targetAdminId)) {
        throw new AppError("Invalid admin_id", 400);
      }
    }

    // Normalize incoming fields to arrays
    const ensureArray = (val) => {
      if (val === undefined || val === null) return [];
      return Array.isArray(val) ? val : [val];
    };

    const bankIds = ensureArray(bank_id);
    const bankNames = ensureArray(bank_name);
    const bankDeletes = ensureArray(bank_delete);
    const bankBalances = ensureArray(bank_balance);

    if (bankNames.length === 0) {
      throw new AppError("bank_name array is required", 400);
    }

    // Helper to find file by index/key
    const getFileByKey = (filesArray, key) => {
      if (!filesArray || !Array.isArray(filesArray)) return null;

      // 1. Try matching field name like "bank_image[0]", "bank_image_0", etc.
      let matchedFile = filesArray.find(
        (f) =>
          f.fieldname === `bank_image[${key}]` ||
          f.fieldname === `bank_image_${key}`
      );
      if (matchedFile) return matchedFile;

      // 2. Fallback: match by generic "bank_image" at index `key`
      const genericFiles = filesArray.filter((f) => f.fieldname === "bank_image");
      if (genericFiles[key]) return genericFiles[key];

      return null;
    };

    // Construct bankImages array
    const bankImages = bankNames.map((_, key) => {
      const file = getFileByKey(files, key);
      return file ? file.filename : null;
    });

    // Delegate database updates inside a transaction
    await addAdminbankModel.updateBankAccountsTransaction(targetAdminId, isSuperAdmin, {
      bankIds,
      bankNames,
      bankDeletes,
      bankBalances,
      bankImages
    });

    return {
      success: true,
      message: "Updated Successfully!"
    };
  }
}

module.exports = new AddAdminbankService();
