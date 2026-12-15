// Guards internal-only endpoints called by peer backends
// (GamingBackend → gamingAdminNode). Same INTERNAL_WEBHOOK_SECRET
// value must be set in both services' .env files.
module.exports = (req, res, next) => {
    const expected = process.env.INTERNAL_WEBHOOK_SECRET;
    if (!expected) {
        return res.status(500).json({ message: 'Server misconfigured: INTERNAL_WEBHOOK_SECRET missing' });
    }
    const provided = req.headers['x-internal-secret'];
    if (!provided || provided !== expected) {
        return res.status(401).json({ message: 'Unauthorized' });
    }
    next();
};
