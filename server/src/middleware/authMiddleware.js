const jwt = require("jsonwebtoken");
const User = require("../models/userModel");
require("dotenv").config();

// Heavy or secret fields that must not be loaded (or sent to the browser) on every request.
const SESSION_EXCLUDED_FIELDS = "-password -python_Packages -node_Packages -agentTokens";

async function authMiddleware(req, res, next) {
    const authHeader = req.headers.authorization;
    const bearerToken = authHeader && authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;
    const token = req.cookies?.accessToken || bearerToken;
    if (!token) {
        return res.status(401).json({
            success: false,
            message: "Authentication token missing. Please log in."
        });
    }

    let decoded;
    try {
        decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
        return res.status(403).json({
            success: false,
            message: "Invalid or expired authentication session."
        });
    }

    try {
        const user = await User.findById(decoded.id).select(SESSION_EXCLUDED_FIELDS);
        if (!user) {
            return res.status(401).json({
                success: false,
                message: "User account not found."
            });
        }
        req.user = user;
        next();
    } catch (err) {
        // A database problem must not look like a bad session, or clients sign the user out.
        console.error("Auth Middleware Error:", err.message);
        return res.status(503).json({
            success: false,
            message: "Service temporarily unavailable. Please try again."
        });
    }
}

module.exports = authMiddleware;
