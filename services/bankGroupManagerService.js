const bankGroupManagerModel = require("../models/bankGroupManagerModel");
const AppError = require("../errors/AppError");

class BankGroupManagerService {
  /**
   * Save a new bank range (converted from PHP Bankgroup save() method)
   * @param {Object} body - { min_value / min_amount, max_value / max_amount }
   */
  async save(body) {
    const min_amount = body.min_value !== undefined ? body.min_value : body.min_amount;
    const max_amount = body.max_value !== undefined ? body.max_value : body.max_amount;

    if (min_amount === undefined || min_amount === null || min_amount === "") {
      throw new AppError("Min amount is required", 400);
    }

    if (max_amount === undefined || max_amount === null || max_amount === "") {
      throw new AppError("Max amount is required", 400);
    }

    const minNum = Number(min_amount);
    const maxNum = Number(max_amount);

    if (isNaN(minNum) || isNaN(maxNum)) {
      throw new AppError("Min amount and max amount must be valid numbers", 400);
    }

    if (minNum > maxNum) {
      throw new AppError("Min amount cannot be greater than max amount", 400);
    }

    const result = await bankGroupManagerModel.createBankRange({
      min_amount: minNum,
      max_amount: maxNum
    });

    return {
      success: true,
      message: "Range Added!",
      data: {
        id: result.insertId,
        min_amount: minNum,
        max_amount: maxNum
      }
    };
  }

  /**
   * Fetch all bank ranges (converted from PHP Bankgroup index() method)
   */
  async getBankRanges() {
    const data = await bankGroupManagerModel.getBankRanges();

    return {
      success: true,
      message: "Bank ranges fetched successfully",
      data
    };
  }

  /**
   * Get single bank range by ID (converted from PHP Bankgroup edit($id) method)
   * @param {number|string} id
   */
  async editRange(id) {
    if (!id) {
      throw new AppError("Range ID is required", 400);
    }

    const range = await bankGroupManagerModel.getBankRangeById(id);
    if (!range) {
      throw new AppError("Bank range not found", 404);
    }

    return {
      success: true,
      data: range
    };
  }

  /**
   * Update an existing bank range (converted from PHP Bankgroup update() method)
   * @param {Object} body - { id, min_value / min_amount, max_value / max_amount }
   */
  async updateRange(body) {
    const id = body.id;
    const min_amount = body.min_value !== undefined ? body.min_value : body.min_amount;
    const max_amount = body.max_value !== undefined ? body.max_value : body.max_amount;

    if (!id) {
      throw new AppError("Range ID is required", 400);
    }

    if (min_amount === undefined || min_amount === null || min_amount === "") {
      throw new AppError("Min amount is required", 400);
    }

    if (max_amount === undefined || max_amount === null || max_amount === "") {
      throw new AppError("Max amount is required", 400);
    }

    const minNum = Number(min_amount);
    const maxNum = Number(max_amount);

    if (isNaN(minNum) || isNaN(maxNum)) {
      throw new AppError("Min amount and max amount must be valid numbers", 400);
    }

    if (minNum > maxNum) {
      throw new AppError("Min amount cannot be greater than max amount", 400);
    }

    const existing = await bankGroupManagerModel.getBankRangeById(id);
    if (!existing) {
      throw new AppError("Bank range not found", 404);
    }

    await bankGroupManagerModel.updateBankRange({
      id: Number(id),
      min_amount: minNum,
      max_amount: maxNum
    });

    return {
      success: true,
      message: "Range Updated!"
    };
  }

  /**
   * Enable/Disable bank range (converted from PHP Bankgroup active($id, $status) method)
   * @param {Object} data - { id, status }
   */
  async toggleStatus({ id, status }) {
    if (!id) {
      throw new AppError("Range ID is required", 400);
    }

    if (status === undefined || status === null || status === "") {
      throw new AppError("Status is required", 400);
    }

    const statusNum = Number(status) === 1 || status === "1" ? 1 : 0;
    const existing = await bankGroupManagerModel.getBankRangeById(id);

    if (!existing) {
      throw new AppError("Bank range not found", 404);
    }

    await bankGroupManagerModel.updateRangeStatus({
      id: Number(id),
      status: statusNum
    });

    const message = statusNum === 1 ? "Range Enabled!" : "Range Disabled!";

    return {
      success: true,
      message,
      data: {
        id: Number(id),
        status: statusNum
      }
    };
  }

  /**
   * Manage groups listing for a specific range_id (converted from PHP Bankgroup manage_groups($range_id))
   * @param {number|string} rangeId
   */
  async manageGroups(rangeId) {
    if (!rangeId) {
      throw new AppError("Range ID is required", 400);
    }

    const range = await bankGroupManagerModel.getBankRangeById(rangeId);
    if (!range) {
      throw new AppError("Bank range not found", 404);
    }

    const groups = await bankGroupManagerModel.getBankGroupsByRangeId(rangeId);

    return {
      success: true,
      message: "Groups fetched successfully",
      data: {
        range_id: Number(rangeId),
        groups
      }
    };
  }

  /**
   * Save a new bank group for a range (converted from PHP Bankgroup save_group($range_id))
   * @param {Object} body - { range_id, name / group_name, priority, group_limit / max_daily_amount }
   */
  async saveGroup(body) {
    const range_id = body.range_id || body.rangeId;
    const group_name = body.name !== undefined ? body.name : body.group_name;
    const priority = body.priority;
    const max_daily_amount = body.group_limit !== undefined ? body.group_limit : body.max_daily_amount;

    if (!range_id) {
      throw new AppError("Range ID is required", 400);
    }

    if (!group_name || !String(group_name).trim()) {
      throw new AppError("Group name is required", 400);
    }

    if (priority === undefined || priority === null || priority === "") {
      throw new AppError("Priority is required", 400);
    }

    if (max_daily_amount === undefined || max_daily_amount === null || max_daily_amount === "") {
      throw new AppError("Group limit (max daily amount) is required", 400);
    }

    const priorityNum = Number(priority);
    const limitNum = Number(max_daily_amount);

    if (isNaN(priorityNum) || priorityNum < 0) {
      throw new AppError("Priority must be a valid number >= 0", 400);
    }

    if (isNaN(limitNum) || limitNum <= 0) {
      throw new AppError("Group limit must be a valid number > 0", 400);
    }

    const existingRange = await bankGroupManagerModel.getBankRangeById(range_id);
    if (!existingRange) {
      throw new AppError("Bank range not found", 404);
    }

    const result = await bankGroupManagerModel.createBankGroup({
      range_id: Number(range_id),
      group_name: String(group_name).trim(),
      priority: priorityNum,
      max_daily_amount: limitNum
    });

    return {
      success: true,
      message: "Group Added!",
      data: {
        id: result.insertId,
        range_id: Number(range_id),
        group_name: String(group_name).trim(),
        priority: priorityNum,
        max_daily_amount: limitNum
      }
    };
  }

  /**
   * Enable/Disable bank group (converted from PHP Bankgroup active_group($range_id, $id, $status))
   * @param {Object} data - { id, status }
   */
  async toggleGroupStatus({ id, status }) {
    if (!id) {
      throw new AppError("Group ID is required", 400);
    }

    if (status === undefined || status === null || status === "") {
      throw new AppError("Status is required", 400);
    }

    const statusNum = Number(status) === 1 || status === "1" ? 1 : 0;
    const existing = await bankGroupManagerModel.getBankGroupById(id);

    if (!existing) {
      throw new AppError("Bank group not found", 404);
    }

    await bankGroupManagerModel.updateGroupStatus({
      id: Number(id),
      status: statusNum
    });

    const message = statusNum === 1 ? "Group Enabled!" : "Group Disabled!";

    return {
      success: true,
      message,
      data: {
        id: Number(id),
        range_id: existing.range_id,
        is_active: statusNum
      }
    };
  }

  /**
   * Get single group details for editing (converted from PHP Bankgroup edit_group($range_id, $group_id))
   * @param {number|string} groupId
   */
  async editGroup(groupId) {
    if (!groupId) {
      throw new AppError("Group ID is required", 400);
    }

    const group = await bankGroupManagerModel.getBankGroupById(groupId);
    if (!group) {
      throw new AppError("Bank group not found", 404);
    }

    return {
      success: true,
      data: group
    };
  }

  /**
   * Update an existing bank group (converted from PHP Bankgroup update_group($range_id, $group_id))
   * @param {Object} body - { id / group_id, range_id, name / group_name, priority, group_limit / max_daily_amount }
   */
  async updateGroup(body) {
    const id = body.id || body.group_id;
    const range_id = body.range_id || body.rangeId;
    const group_name = body.name !== undefined ? body.name : body.group_name;
    const priority = body.priority;
    const max_daily_amount = body.group_limit !== undefined ? body.group_limit : body.max_daily_amount;

    if (!id) {
      throw new AppError("Group ID is required", 400);
    }

    if (!group_name || !String(group_name).trim()) {
      throw new AppError("Group name is required", 400);
    }

    if (priority === undefined || priority === null || priority === "") {
      throw new AppError("Priority is required", 400);
    }

    if (max_daily_amount === undefined || max_daily_amount === null || max_daily_amount === "") {
      throw new AppError("Group limit (max daily amount) is required", 400);
    }

    const priorityNum = Number(priority);
    const limitNum = Number(max_daily_amount);

    if (isNaN(priorityNum) || priorityNum < 0) {
      throw new AppError("Priority must be a valid number >= 0", 400);
    }

    if (isNaN(limitNum) || limitNum <= 0) {
      throw new AppError("Group limit must be a valid number > 0", 400);
    }

    const existingGroup = await bankGroupManagerModel.getBankGroupById(id);
    if (!existingGroup) {
      throw new AppError("Bank group not found", 404);
    }

    const effectiveRangeId = range_id || existingGroup.range_id;

    // Check duplicate priority (if priority != 0)
    if (priorityNum !== 0) {
      const isDuplicate = await bankGroupManagerModel.checkDuplicatePriority({
        range_id: effectiveRangeId,
        priority: priorityNum,
        group_id: id
      });

      if (isDuplicate) {
        throw new AppError("Priority already assigned to another group.", 400);
      }
    }

    await bankGroupManagerModel.updateBankGroup({
      id: Number(id),
      group_name: String(group_name).trim(),
      priority: priorityNum,
      max_daily_amount: limitNum
    });

    return {
      success: true,
      message: "Group Updated!"
    };
  }

  /**
   * Check priority availability (converted from PHP Bankgroup check_priority())
   * @param {Object} data - { priority, group_id, range_id }
   */
  async checkPriority({ priority, group_id, range_id }) {
    if (priority === undefined || priority === null || priority === "") {
      throw new AppError("Priority is required", 400);
    }

    const priorityNum = Number(priority);
    if (priorityNum === 0) {
      return {
        success: true,
        exists: false
      };
    }

    const isDuplicate = await bankGroupManagerModel.checkDuplicatePriority({
      range_id,
      priority: priorityNum,
      group_id
    });

    return {
      success: true,
      exists: isDuplicate
    };
  }

  /**
   * Get accounts for assignment (converted from PHP Bankgroup assign_accounts($range_id, $group_id))
   * @param {Object} params - { range_id, group_id }
   */
  async getAssignAccounts({ range_id, group_id }) {
    if (!range_id || !group_id) {
      throw new AppError("Range ID and Group ID are required", 400);
    }

    const group = await bankGroupManagerModel.getBankGroupById(group_id);
    if (!group) {
      throw new AppError("Bank group not found", 404);
    }

    const universal = Number(group.priority) === 0;

    const bank_accounts = await bankGroupManagerModel.getActiveBankAccounts();
    const assigned_ids = await bankGroupManagerModel.getGroupAssignedBankIds(range_id, group_id);

    let range_assigned = [];
    if (!universal) {
      range_assigned = await bankGroupManagerModel.getOtherGroupsAssignedBankIds(range_id, group_id);
    }

    return {
      success: true,
      data: {
        range_id: Number(range_id),
        group_id: Number(group_id),
        universal,
        bank_accounts,
        assigned_ids,
        range_assigned
      }
    };
  }

  /**
   * Save assigned accounts to a group (converted from PHP Bankgroup save_assigned_accounts($range_id, $group_id))
   * @param {Object} params - { range_id, group_id, bank_ids }
   */
  async saveAssignedAccounts({ range_id, group_id, bank_ids = [] }) {
    if (!range_id || !group_id) {
      throw new AppError("Range ID and Group ID are required", 400);
    }

    const group = await bankGroupManagerModel.getBankGroupById(group_id);
    if (!group) {
      throw new AppError("Bank group not found", 404);
    }

    const is_universal = Number(group.priority) === 0;
    const selectedBankIds = Array.isArray(bank_ids) ? bank_ids.map(Number) : [];

    // STEP 1: Existing bank IDs for THIS group
    const existing_ids = await bankGroupManagerModel.getGroupAssignedBankIds(range_id, group_id);

    // STEP 2: VALIDATION (for non-universal groups)
    if (!is_universal && selectedBankIds.length > 0) {
      const range_existing_ids = await bankGroupManagerModel.getOtherGroupsAssignedBankIds(range_id, group_id);
      const conflicts = selectedBankIds.filter((id) => range_existing_ids.includes(id));

      if (conflicts.length > 0) {
        throw new AppError("Some accounts already exist in another group of this range!", 400);
      }
    }

    // STEP 3: DIFF LOGIC
    const to_insert = selectedBankIds.filter((id) => !existing_ids.includes(id));
    const to_delete = existing_ids.filter((id) => !selectedBankIds.includes(id));

    // STEP 4: DELETE removed accounts
    if (to_delete.length > 0) {
      await bankGroupManagerModel.deleteAssignedAccounts(range_id, group_id, to_delete);
    }

    // STEP 5: INSERT new accounts
    if (to_insert.length > 0) {
      const insert_data = to_insert.map((bank_id) => ({
        range_id: Number(range_id),
        group_id: Number(group_id),
        bank_id
      }));

      await bankGroupManagerModel.insertAssignedAccounts(insert_data);
    }

    return {
      success: true,
      message: "Accounts updated!"
    };
  }
}

module.exports = new BankGroupManagerService();
