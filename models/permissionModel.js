const db = require("../config/database");
const { getISTTime } = require("../utils/timeHelper");

class PermissionModel {
  async getAllPermissions() {
    // This method kept for backward compatibility; prefers paginated variant
    const query = `
      SELECT
        id,
        name
      FROM tbl_permission
      ORDER BY name ASC
    `;

    const [rows] = await db.query(query);

    return rows;
  }

  async getPermissionsCount() {
    const query = `SELECT COUNT(*) as total FROM tbl_permission`;
    const [rows] = await db.query(query);
    return rows[0].total || 0;
  }

  async getPermissionsPaginated(limit, offset) {
    const query = `
      SELECT
        id,
        name
      FROM tbl_permission
      ORDER BY name ASC
      LIMIT ? OFFSET ?
    `;

    const [rows] = await db.query(query, [limit, offset]);
    return rows;
  }

  async getPermissionsByAdminId(adminId) {
    const query = `
      SELECT p.name
      FROM tbl_admin_permissions ap
      JOIN tbl_permission p ON ap.permission_id = p.id
      WHERE ap.admin_id = ?
    `;

    const [rows] = await db.query(query, [adminId]);
    return rows.map((row) => row.name);
  }

  async getAdminUsersList() {
    const query = `
      SELECT name, user_name, email,status, modified, id
      FROM tbl_admin
      ORDER BY id DESC
    `;

    const [rows] = await db.query(query);
    return rows;
  }

  async updateAdminStatus(adminId, status) {
    const query = `
      UPDATE tbl_admin
      SET status = ?
      WHERE id = ?
    `;

    const [result] = await db.query(query, [status, adminId]);
    return result.affectedRows > 0;
  }

  async checkDuplicateAdmin(userName, email) {
    const query = `
      SELECT id, user_name, email 
      FROM tbl_admin 
      WHERE TRIM(user_name) = ? OR email = ?
      LIMIT 1
    `;
    const [rows] = await db.query(query, [userName, email]);
    return rows[0] || null;
  }

  async createAdmin(adminData) {
    const { name, user_name, email, user_password, status } = adminData;
    const query = `
      INSERT INTO tbl_admin (name, user_name, email, user_password, status, is_type, modified)
      VALUES (?, ?, ?, ?, ?, 'Admin', ?)
    `;

    const [result] = await db.query(query, [
      name,
      user_name,
      email,
      user_password,
      status,
      getISTTime(),
    ]);

    return result.insertId;
  }

  async checkDuplicateAdminForEdit(adminId, userName, email) {
    const query = `
      SELECT id, user_name, email 
      FROM tbl_admin 
      WHERE (TRIM(user_name) = ? OR email = ?) AND id != ?
      LIMIT 1
    `;
    const [rows] = await db.query(query, [userName, email, adminId]);
    return rows[0] || null;
  }

  async updateAdmin(adminId, updateData) {
    const { name, user_name, email, status, user_password } = updateData;
    
    let query;
    let params;
    
    if (user_password) {
      query = `
        UPDATE tbl_admin
        SET name = ?, user_name = ?, email = ?, status = ?, user_password = ?, modified = ?
        WHERE id = ?
      `;
      params = [name, user_name, email, status, user_password, getISTTime(), adminId];
    } else {
      query = `
        UPDATE tbl_admin
        SET name = ?, user_name = ?, email = ?, status = ?, modified = ?
        WHERE id = ?
      `;
      params = [name, user_name, email, status, getISTTime(), adminId];
    }

    const [result] = await db.query(query, params);
    return result.affectedRows > 0;
  }

  async getPermissionsByNames(names) {
    if (!names || names.length === 0) return [];
    const query = `
      SELECT id, name
      FROM tbl_permission
      WHERE name IN (?)
    `;
    const [rows] = await db.query(query, [names]);
    return rows;
  }

  async updateAdminPermissions(adminId, permissionIds, delegatedApproval = null) {
    const connection = await db.getConnection();
    try {
      await connection.beginTransaction();

      let hadDelegatedApproval = false;
      if (delegatedApproval?.permissionId) {
        const [currentRows] = await connection.query(
          `SELECT permission_id
             FROM tbl_admin_permissions
            WHERE admin_id = ?
            FOR UPDATE`,
          [adminId]
        );
        hadDelegatedApproval = currentRows.some(
          (row) => Number(row.permission_id) === Number(delegatedApproval.permissionId)
        );
      }

      // 1. Delete existing permissions for this admin
      await connection.query(
        "DELETE FROM tbl_admin_permissions WHERE admin_id = ?",
        [adminId]
      );

      // 2. Insert new permissions if any
      if (permissionIds && permissionIds.length > 0) {
        const insertQuery = `
          INSERT INTO tbl_admin_permissions (admin_id, permission_id)
          VALUES ?
        `;
        const values = permissionIds.map((pid) => [adminId, pid]);
        await connection.query(insertQuery, [values]);
      }

      if (delegatedApproval?.permissionId) {
        const hasDelegatedApproval = permissionIds.some(
          (permissionId) => Number(permissionId) === Number(delegatedApproval.permissionId)
        );

        if (!hadDelegatedApproval && hasDelegatedApproval) {
          await connection.query(
            `INSERT INTO tbl_deposit_super_approval_grant
               (admin_id, permission_id, granted_by, granted_at)
             VALUES (?, ?, ?, ?)`,
            [adminId, delegatedApproval.permissionId, delegatedApproval.changedBy || null, getISTTime()]
          );
        } else if (hadDelegatedApproval && !hasDelegatedApproval) {
          await connection.query(
            `UPDATE tbl_deposit_super_approval_grant
                SET revoked_by = ?, revoked_at = ?
              WHERE admin_id = ?
                AND permission_id = ?
                AND revoked_at IS NULL`,
            [
              delegatedApproval.changedBy || null,
              getISTTime(),
              adminId,
              delegatedApproval.permissionId,
            ]
          );
        }
      }

      await connection.commit();
      return true;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  async getPermissionByName(name) {
    const query = `
      SELECT id FROM tbl_permission
      WHERE name = ?
      LIMIT 1
    `;
    const [rows] = await db.query(query, [name]);
    return rows[0] || null;
  }

  async assignPermission(adminId, permissionId) {
    // Check if already assigned
    const checkQuery = `
      SELECT id FROM tbl_admin_permissions
      WHERE admin_id = ? AND permission_id = ?
      LIMIT 1
    `;
    const [check] = await db.query(checkQuery, [adminId, permissionId]);
    if (check.length > 0) return true; // already assigned

    const query = `
      INSERT INTO tbl_admin_permissions (admin_id, permission_id)
      VALUES (?, ?)
    `;
    const [result] = await db.query(query, [adminId, permissionId]);
    return result.affectedRows > 0;
  }

  async setDepositListSuperApprovalPermission({ adminId, permissionId, enabled, changedBy }) {
    const connection = await db.getConnection();
    try {
      await connection.beginTransaction();

      const [currentRows] = await connection.query(
        `SELECT id
           FROM tbl_admin_permissions
          WHERE admin_id = ? AND permission_id = ?
          FOR UPDATE`,
        [adminId, permissionId]
      );
      const isAssigned = currentRows.length > 0;

      if (enabled && !isAssigned) {
        await connection.query(
          `INSERT INTO tbl_admin_permissions (admin_id, permission_id)
           VALUES (?, ?)`,
          [adminId, permissionId]
        );
        await connection.query(
          `INSERT INTO tbl_deposit_super_approval_grant
             (admin_id, permission_id, granted_by, granted_at)
           VALUES (?, ?, ?, ?)`,
          [adminId, permissionId, changedBy || null, getISTTime()]
        );
      }

      if (!enabled && isAssigned) {
        await connection.query(
          `DELETE FROM tbl_admin_permissions
            WHERE admin_id = ? AND permission_id = ?`,
          [adminId, permissionId]
        );
        await connection.query(
          `UPDATE tbl_deposit_super_approval_grant
              SET revoked_by = ?, revoked_at = ?
            WHERE admin_id = ?
              AND permission_id = ?
              AND revoked_at IS NULL`,
          [changedBy || null, getISTTime(), adminId, permissionId]
        );
      }

      await connection.commit();
      return true;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  async revokePermission(adminId, permissionId) {
    const query = `
      DELETE FROM tbl_admin_permissions
      WHERE admin_id = ? AND permission_id = ?
    `;
    const [result] = await db.query(query, [adminId, permissionId]);
    return result.affectedRows > 0;
  }

  async getAdminById(adminId) {
    const query = `
      SELECT id, name, user_name, email, status
      FROM tbl_admin
      WHERE id = ?
      LIMIT 1
    `;
    const [rows] = await db.query(query, [adminId]);
    return rows[0] || null;
  }

  async getPermissionsChecklist(adminId) {
    const query = `
      SELECT 
        p.id, 
        p.name,
        IF(ap.admin_id IS NOT NULL, 1, 0) AS assigned
      FROM tbl_permission p
      LEFT JOIN tbl_admin_permissions ap ON p.id = ap.permission_id AND ap.admin_id = ?
      ORDER BY p.name ASC
    `;

    const [rows] = await db.query(query, [adminId]);
    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      assigned: row.assigned === 1,
    }));
  }
}

module.exports = new PermissionModel();
