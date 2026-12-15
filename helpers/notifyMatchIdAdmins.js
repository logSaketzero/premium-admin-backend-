const pool = require('../config/database');
const { SUPER_ADMINS } = require('../config/superAdmins');
const { emitToAdmins } = require('../sockets/emitToAdmin');

// Permissions that gate access to any of the 5 Match-Id sub-modules.
// An admin with ANY ONE of these should receive the toast. Super admins
// bypass permission checks in requirePermission.js, so we OR them in.
const MATCH_ID_PERMISSIONS = [
    'demo_Ids_access',
    'match_id_request_access',
    'transfer_request_access',
    'transfer_history_access',
    'password_change_request_access',
];

async function getEligibleAdminIds() {
    const superPlaceholders = SUPER_ADMINS.map(() => '?').join(', ') || 'NULL';
    const permPlaceholders = MATCH_ID_PERMISSIONS.map(() => '?').join(', ');

    const [rows] = await pool.query(
        `SELECT DISTINCT a.id
           FROM tbl_admin a
      LEFT JOIN tbl_admin_permissions ap ON ap.admin_id = a.id
      LEFT JOIN tbl_permission p         ON p.id = ap.permission_id
          WHERE a.status = 1
            AND (
                  a.id IN (${superPlaceholders})
                  OR p.name IN (${permPlaceholders})
                )`,
        [...SUPER_ADMINS, ...MATCH_ID_PERMISSIONS]
    );

    return rows.map((r) => r.id);
}

// Fanout a Match-Id-scoped toast (e.g. new transfer request) to every
// admin who can view any of the 4 sub-modules. Fire-and-forget.
async function notifyMatchIdAdmins(type, payload = {}) {
    try {
        const ids = await getEligibleAdminIds();
        console.log(`[toast-debug] notifyMatchIdAdmins type=${type} eligible ids:`, ids);
        if (!ids.length) {
            console.warn('[toast-debug] notifyMatchIdAdmins: no eligible admins — nothing emitted');
            return;
        }
        await emitToAdmins(ids, type, payload);
    } catch (err) {
        console.error(`notifyMatchIdAdmins error: ${err.message}`);
    }
}

module.exports = { notifyMatchIdAdmins, MATCH_ID_PERMISSIONS };
