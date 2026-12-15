const { notifyMatchIdAdmins } = require('../helpers/notifyMatchIdAdmins');

class InternalNotifyController {
    // Currently only handles the match_id_transfer_request event. New
    // event types can be routed here by adding cases to the switch.
    async handle(req, res) {
        try {
            const { type, payload } = req.body || {};
            console.log(`[toast-debug] admin webhook received type=${type} payload=${JSON.stringify(payload)}`);
            if (!type || typeof type !== 'string') {
                return res.status(400).json({ message: 'type is required' });
            }

            switch (type) {
                case 'match_id_transfer_request':
                case 'match_id_password_change_request':
                    // Fire-and-forget; the response is not gated on fanout completing.
                    // Both types fan out to the same eligible-admin set
                    // (anyone with any Match-Id sub-module permission or
                    // super admin), so they share this branch.
                    setImmediate(() => notifyMatchIdAdmins(type, payload || {}));
                    return res.status(200).json({ ok: true, queued: true });

                default:
                    return res.status(400).json({ message: `Unknown notify type: ${type}` });
            }
        } catch (err) {
            console.error(`InternalNotifyController error: ${err.message}`);
            return res.status(500).json({ message: err.message });
        }
    }
}

module.exports = new InternalNotifyController();
