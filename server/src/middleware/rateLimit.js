/** Fixed-window, in-memory rate limiter keyed by client IP. */
function rateLimit({ max, windowMs, message }) {
    const attempts = new Map();

    return (req, res, next) => {
        const ip = req.ip || "unknown";
        const now = Date.now();
        const record = attempts.get(ip);

        if (!record || now - record.startedAt > windowMs) {
            attempts.set(ip, { count: 1, startedAt: now });
            return next();
        }

        record.count++;
        if (record.count > max) {
            return res.status(429).json({ success: false, message });
        }
        next();
    };
}

module.exports = rateLimit;
