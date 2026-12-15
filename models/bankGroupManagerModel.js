const pool = require("../config/database");
const { getISTTime } = require('../utils/timeHelper');

class BankGroupManagerModel {
  /**
   * Insert a new bank range record into tbl_bank_ranges
   * @param {Object} rangeData - { min_amount, max_amount }
   */
  async createBankRange({ min_amount, max_amount }) {
    const query = `
      INSERT INTO tbl_bank_ranges (min_amount, max_amount, created_at, updated_at)
      VALUES (?, ?, ?, ?)
    `;

    const [result] = await pool.execute(query, [
      min_amount !== undefined && min_amount !== null ? Number(min_amount) : 0,
      max_amount !== undefined && max_amount !== null ? Number(max_amount) : 0,
      getISTTime(),
      getISTTime()
    ]);

    return result;
  }

  /**
   * Get all bank ranges ordered by id DESC
   */
  async getBankRanges() {
    const query = `
      SELECT id, min_amount, max_amount, status, deleted, created_at
      FROM tbl_bank_ranges
      ORDER BY id DESC
    `;

    const [rows] = await pool.execute(query);
    return rows;
  }

  /**
   * Get a single bank range by ID
   * @param {number|string} id
   */
  async getBankRangeById(id) {
    const query = `
      SELECT id, min_amount, max_amount, status, deleted, created_at, updated_at
      FROM tbl_bank_ranges
      WHERE id = ?
      LIMIT 1
    `;

    const [rows] = await pool.execute(query, [Number(id)]);
    return rows[0] || null;
  }

  /**
   * Update an existing bank range record
   * @param {Object} rangeData - { id, min_amount, max_amount }
   */
  async updateBankRange({ id, min_amount, max_amount }) {
    const query = `
      UPDATE tbl_bank_ranges
      SET min_amount = ?, max_amount = ?, updated_at = ?
      WHERE id = ?
    `;

    const [result] = await pool.execute(query, [
      Number(min_amount),
      Number(max_amount),
      getISTTime(),
      Number(id)
    ]);

    return result;
  }

  /**
   * Update range active/inactive status (1 = enabled, 0 = disabled)
   * @param {Object} statusData - { id, status }
   */
  async updateRangeStatus({ id, status }) {
    const query = `
      UPDATE tbl_bank_ranges
      SET status = ?, updated_at = ?
      WHERE id = ?
    `;

    const [result] = await pool.execute(query, [
      Number(status),
      getISTTime(),
      Number(id)
    ]);

    return result;
  }

  /**
   * Get all bank groups for a specific range_id ordered by priority ASC
   * @param {number|string} rangeId
   */
  async getBankGroupsByRangeId(rangeId) {
    const query = `
      SELECT id, range_id, group_name, priority, max_daily_amount, consumed_amount, is_active, created_at, updated_at
      FROM tbl_bank_groups
      WHERE range_id = ?
      ORDER BY priority ASC
    `;

    const [rows] = await pool.execute(query, [Number(rangeId)]);
    return rows;
  }

  /**
   * Insert a new bank group record into tbl_bank_groups
   * @param {Object} groupData - { range_id, group_name, priority, max_daily_amount }
   */
  async createBankGroup({ range_id, group_name, priority, max_daily_amount }) {
    const query = `
      INSERT INTO tbl_bank_groups (range_id, group_name, priority, max_daily_amount, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `;

    const [result] = await pool.execute(query, [
      Number(range_id),
      String(group_name).trim(),
      Number(priority),
      Number(max_daily_amount),
      getISTTime(),
      getISTTime()
    ]);

    return result;
  }

  /**
   * Get single bank group by ID
   * @param {number|string} id
   */
  async getBankGroupById(id) {
    const query = `
      SELECT id, range_id, group_name, priority, max_daily_amount, consumed_amount, is_active, created_at, updated_at
      FROM tbl_bank_groups
      WHERE id = ?
      LIMIT 1
    `;

    const [rows] = await pool.execute(query, [Number(id)]);
    return rows[0] || null;
  }

  /**
   * Update group active/inactive status (1 = enabled, 0 = disabled)
   * @param {Object} statusData - { id, status }
   */
  async updateGroupStatus({ id, status }) {
    const query = `
      UPDATE tbl_bank_groups
      SET is_active = ?, updated_at = ?
      WHERE id = ?
    `;

    const [result] = await pool.execute(query, [
      Number(status),
      getISTTime(),
      Number(id)
    ]);

    return result;
  }

  /**
   * Check if priority is already assigned to another group
   * @param {Object} data - { range_id, priority, group_id }
   */
  async checkDuplicatePriority({ range_id, priority, group_id }) {
    if (Number(priority) === 0) {
      return false;
    }

    let query = `
      SELECT COUNT(*) as total
      FROM tbl_bank_groups
      WHERE priority = ?
    `;
    const params = [Number(priority)];

    if (range_id) {
      query += ` AND range_id = ?`;
      params.push(Number(range_id));
    }

    if (group_id) {
      query += ` AND id != ?`;
      params.push(Number(group_id));
    }

    const [rows] = await pool.execute(query, params);
    return rows[0].total > 0;
  }

  /**
   * Update an existing bank group record
   * @param {Object} groupData - { id, group_name, priority, max_daily_amount }
   */
  async updateBankGroup({ id, group_name, priority, max_daily_amount }) {
    const query = `
      UPDATE tbl_bank_groups
      SET group_name = ?, priority = ?, max_daily_amount = ?, updated_at = ?
      WHERE id = ?
    `;

    const [result] = await pool.execute(query, [
      String(group_name).trim(),
      Number(priority),
      Number(max_daily_amount),
      getISTTime(),
      Number(id)
    ]);

    return result;
  }

  /**
   * Get all active bank accounts from tbl_bank_details
   */
  async getActiveBankAccounts() {
    const query = `
      SELECT id, bank_name, name, ac_no, ifsc_code, upi_id, number, status, modified
      FROM tbl_bank_details
      WHERE status = 1
      ORDER BY id DESC
    `;
    const [rows] = await pool.execute(query);
    return rows;
  }

  /**
   * Get bank_ids assigned to a specific group in a range
   */
  async getGroupAssignedBankIds(range_id, group_id) {
    const query = `
      SELECT bank_id
      FROM tbl_bank_group_accounts
      WHERE range_id = ? AND group_id = ?
    `;
    const [rows] = await pool.execute(query, [Number(range_id), Number(group_id)]);
    return rows.map((r) => r.bank_id);
  }

  /**
   * Get bank_ids assigned to OTHER groups in the same range
   */
  async getOtherGroupsAssignedBankIds(range_id, group_id) {
    const query = `
      SELECT bank_id
      FROM tbl_bank_group_accounts
      WHERE range_id = ? AND group_id != ?
    `;
    const [rows] = await pool.execute(query, [Number(range_id), Number(group_id)]);
    return rows.map((r) => r.bank_id);
  }

  /**
   * Delete specific bank_id assignments for a group
   */
  async deleteAssignedAccounts(range_id, group_id, bank_ids) {
    if (!bank_ids || bank_ids.length === 0) return;
    const placeholders = bank_ids.map(() => "?").join(",");
    const query = `
      DELETE FROM tbl_bank_group_accounts
      WHERE range_id = ? AND group_id = ? AND bank_id IN (${placeholders})
    `;
    await pool.execute(query, [Number(range_id), Number(group_id), ...bank_ids.map(Number)]);
  }

  /**
   * Insert new bank_id assignments for a group
   */
  async insertAssignedAccounts(records) {
    if (!records || records.length === 0) return;
    const values = [];
    const placeholders = records
      .map((r) => {
        values.push(Number(r.range_id), Number(r.group_id), Number(r.bank_id), getISTTime());
        return "(?, ?, ?, ?)";
      })
      .join(",");

    const query = `
      INSERT INTO tbl_bank_group_accounts (range_id, group_id, bank_id, created_at)
      VALUES ${placeholders}
    `;

    await pool.execute(query, values);
  }
}

module.exports = new BankGroupManagerModel();
