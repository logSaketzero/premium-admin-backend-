const matchIdPasswordChangeReqModel = require('../models/matchIdPasswordChangeReqModel');
const { notifyUser } = require('../helpers/notifyUser');

// Password format matches what admins already type when APPROVING a Match ID
// (see matchIdRequestService.approveMatchIdReq — plaintext string, trimmed,
// non-empty). Kept minimal so any format an admin currently uses continues
// to work; expand later if you want to enforce complexity rules.
function validatePassword(raw) {
    if (typeof raw !== 'string') return { ok: false, message: 'Password is required' };
    const trimmed = raw.trim();
    if (!trimmed) return { ok: false, message: 'Password is required' };
    if (trimmed.length < 4) return { ok: false, message: 'Password must be at least 4 characters' };
    if (trimmed.length > 64) return { ok: false, message: 'Password must be 64 characters or fewer' };
    return { ok: true, value: trimmed };
}

class MatchIdPasswordChangeReqService {
    async list(params = {}) {
        const page = Number(params.page) > 0 ? Number(params.page) : 1;
        const limit = Number(params.limit) > 0 ? Number(params.limit) : 10;
        const offset = (page - 1) * limit;

        const [data, total] = await Promise.all([
            matchIdPasswordChangeReqModel.list({ ...params, limit, offset }),
            matchIdPasswordChangeReqModel.count(params),
        ]);

        return {
            success: true,
            message: 'Password change requests fetched successfully',
            data,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit),
            },
        };
    }

    // Approve a specific pending request.
    // - `body.password` is the plaintext new password the admin typed in the
    //   approve dialog (matches the approve-Match-ID pattern).
    // - Model performs the txn; we fire the user-facing toast AFTER commit
    //   using notifyUser (durable + webhook).
    async approve(requestId, body, adminId) {
        const id = Number(requestId);
        if (!Number.isInteger(id) || id <= 0) {
            return { success: false, message: 'Invalid request ID' };
        }

        const check = validatePassword(body?.password);
        if (!check.ok) {
            return { success: false, message: check.message };
        }

        const result = await matchIdPasswordChangeReqModel.approve({
            requestId: id,
            adminId,
            newPassword: check.value,
        });

        if (!result.success) {
            return result;
        }

        // Never log the plaintext password.
        notifyUser(result.user_id, 'match_id_password_updated', {
            site_id: result.site_id,
            site_name: result.site_name,
            request_id: id,
        });

        return {
            success: true,
            message: 'Match ID password updated successfully',
        };
    }
}

module.exports = new MatchIdPasswordChangeReqService();
