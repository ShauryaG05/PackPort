const express = require("express");
const route = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const rateLimit = require("../middleware/rateLimit");

const crypto = require("crypto");
const User = require("../models/userModel");

const rateLimitLink = rateLimit({
    max: 15,
    windowMs: 60 * 1000,
    message: "Too many linking attempts. Please wait a minute and try again."
});

/**
 * POST /agent/link
 * Public verification endpoint for CLI and standalone agents.
 * Validates agent code, issues device enrollment token, and authorizes linking.
 */
route.post("/link", rateLimitLink, async (req, res) => {
    try {
        const { agentCode, hostname, platform, arch } = req.body || {};
        const trimmedCode = (agentCode || "").toString().trim();

        // 1. Input validation (supports alphanumeric & special characters)
        if (!trimmedCode || !/^[a-zA-Z0-9_!@#$%^&*\/\.\-+=\~]{6,64}$/.test(trimmedCode)) {
            return res.status(400).json({
                success: false,
                message: "Invalid agent code format. Must be between 6 and 64 characters."
            });
        }

        // 2. Query database for associated user
        const user = await User.findOne({ agentCode: trimmedCode });
        if (!user) {
            return res.status(404).json({
                success: false,
                message: "Invalid or unrecognized agent code."
            });
        }

        // 3. Issue cryptographically secure device enrollment token
        const agentToken = crypto.randomBytes(32).toString("hex");

        const deviceEntry = {
            token: agentToken,
            hostname: (hostname || "unknown").toString().slice(0, 100),
            platform: (platform || "unknown").toString().slice(0, 50),
            arch: (arch || "unknown").toString().slice(0, 50),
            linkedAt: new Date(),
            lastActiveAt: new Date()
        };

        await User.updateOne(
            { _id: user._id },
            {
                $push: { agentTokens: deviceEntry },
                $set: { agentLinkedAt: new Date() }
            }
        );

        return res.status(200).json({
            success: true,
            message: "Agent linked successfully",
            agentCode: user.agentCode,
            token: agentToken,
            user: {
                name: user.name
            }
        });
    } catch (err) {
        console.error("Agent linking error:", err);
        return res.status(500).json({
            success: false,
            message: "Internal server error during agent linking"
        });
    }
});

// Alias for verification check
route.post("/verify-code", rateLimitLink, async (req, res) => {
    try {
        const { agentCode } = req.body || {};
        const trimmedCode = (agentCode || "").toString().trim();

        if (!trimmedCode || !/^[a-zA-Z0-9_!@#$%^&*\/\.\-+=\~]{6,64}$/.test(trimmedCode)) {
            return res.status(400).json({ success: false, valid: false, message: "Invalid format. Must be between 6 and 64 characters." });
        }

        const user = await User.findOne({ agentCode: trimmedCode });
        if (!user) {
            return res.status(404).json({ success: false, valid: false, message: "Unrecognized agent code." });
        }

        return res.status(200).json({ success: true, valid: true });
    } catch (err) {
        return res.status(500).json({ success: false, valid: false, message: "Verification check error." });
    }
});

// Package telemetry is large, so it is loaded only by the routes that return it.
const findTelemetry = (userId) => User.findById(userId).select("python_Packages node_Packages");

const AGENT_OFFLINE_MESSAGE = "Your agent is offline. Start it on your machine and try again.";

// Commands go to the owner's agent only. Never broadcast them.
function findAgentRoom(io, agentCode) {
    const room = `agent:${agentCode}`;
    return io?.sockets.adapter.rooms.get(room)?.size ? room : null;
}

// All routes below require authMiddleware
route.use(authMiddleware);

/**
 * GET /agent/status
 * Returns current user's agent code, ecosystems metadata, and last scanned timestamps
 */
route.get("/status", async (req, res) => {
    try {
        const user = req.user;
        const telemetry = await findTelemetry(user._id);
        const io = req.app.get("io");
        let isOnline = false;

        if (io && user.agentCode) {
            const agentRoom = io.sockets.adapter.rooms.get(`agent:${user.agentCode}`);
            isOnline = Boolean(agentRoom && agentRoom.size > 0);
        }

        res.status(200).json({
            success: true,
            online: isOnline,
            agentCode: user.agentCode,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                agentCode: user.agentCode,
                createdAt: user.createdAt,
            },
            telemetry: {
                python: {
                    hasData: Boolean(telemetry.python_Packages && (telemetry.python_Packages.all_packages || telemetry.python_Packages.outdated_packages)),
                    version: telemetry.python_Packages?.version || null,
                    lastScanned: telemetry.python_Packages?.lastScanned || null
                },
                node: {
                    hasData: Boolean(telemetry.node_Packages && (telemetry.node_Packages.all_packages || telemetry.node_Packages.outdated_packages)),
                    version: telemetry.node_Packages?.version || null,
                    lastScanned: telemetry.node_Packages?.lastScanned || null
                }
            }
        });
    } catch (err) {
        console.error("Agent status error:", err);
        res.status(500).json({ success: false, message: "Internal server error" });
    }
});

/**
 * GET /agent/packages
 * GET /agent/packages/:language
 * Retrieves actual package telemetry stored for the authenticated user
 */
const getPackages = async (req, res) => {
    try {
        const user = req.user;
        const requestedLang = (req.params.language || "").toLowerCase();
        const telemetry = await findTelemetry(user._id);

        return res.status(200).json({
            success: true,
            agentCode: user.agentCode,
            python_Packages: telemetry.python_Packages || { outdated_packages: null, all_packages: null, version: null, lastScanned: null },
            node_Packages: telemetry.node_Packages || { outdated_packages: null, all_packages: null, version: null, lastScanned: null },
            data: requestedLang === "python"
                ? (telemetry.python_Packages || { outdated_packages: null, all_packages: null, version: null, lastScanned: null })
                : requestedLang === "node"
                    ? (telemetry.node_Packages || { outdated_packages: null, all_packages: null, version: null, lastScanned: null })
                    : {
                        python: telemetry.python_Packages || null,
                        node: telemetry.node_Packages || null
                    }
        });
    } catch (err) {
        console.error("Get packages error:", err);
        return res.status(500).json({
            success: false,
            message: "Failed to retrieve package telemetry",
            error: err.message
        });
    }
};

route.get("/packages", getPackages);
route.get("/packages/:language", getPackages);

/**
 * Scan trigger endpoints:
 * - GET /agent/python_scan & POST /agent/python_scan
 * - GET /agent/node_scan & POST /agent/node_scan
 * - GET /agent/scan/:language & POST /agent/scan/:language
 */
function handleScan(lang) {
    return async (req, res) => {
        try {
            const user = req.user;
            const io = req.app.get("io");

            if (!io) {
                return res.status(500).json({
                    success: false,
                    message: "Real-time socket server is not initialized"
                });
            }

            const agentRoom = findAgentRoom(io, user.agentCode);
            if (!agentRoom) {
                return res.status(409).json({ success: false, message: AGENT_OFFLINE_MESSAGE });
            }
            io.to(agentRoom).emit(`${lang}_scan`, user.agentCode);

            return res.status(200).json({
                success: true,
                message: `${lang.charAt(0).toUpperCase() + lang.slice(1)} package scan initiated for agent ${user.agentCode}`
            });
        } catch (err) {
            console.error(`${lang}_scan error:`, err);
            return res.status(500).json({
                success: false,
                message: "Failed to initiate package scan",
                error: err.message
            });
        }
    };
}

route.get("/python_scan", handleScan("python"));
route.post("/python_scan", handleScan("python"));

route.get("/node_scan", handleScan("node"));
route.post("/node_scan", handleScan("node"));

route.get("/scan/:language", (req, res, next) => {
    const lang = (req.params.language || "").toLowerCase();
    if (lang === "python" || lang === "node") {
        return handleScan(lang)(req, res, next);
    }
    return res.status(400).json({ success: false, message: `Unsupported ecosystem '${lang}'` });
});

route.post("/scan/:language", (req, res, next) => {
    const lang = (req.params.language || "").toLowerCase();
    if (lang === "python" || lang === "node") {
        return handleScan(lang)(req, res, next);
    }
    return res.status(400).json({ success: false, message: `Unsupported ecosystem '${lang}'` });
});

const PACKAGE_NAME_REGEX = /^(@[a-z0-9-~][a-z0-9-._~]*\/)?[a-z0-9-~][a-z0-9-._~]*$/i;


route.post("/update/:pkgName", (req, res) => {
    const { language, packageName } = req.body || {};
    const pkg = packageName || req.params.pkgName;
    const lang = (language || "python").toLowerCase();
    if (!pkg || !PACKAGE_NAME_REGEX.test(pkg)) {
        return res.status(400).json({ success: false, message: "Invalid package name format" });
    }
    if (!["python", "node"].includes(lang)) {
        return res.status(400).json({ success: false, message: "Unsupported language ecosystem" });
    }
    const io = req.app.get("io");
    const taskId = `task_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const payload = {
        taskId,
        agentCode: req.user?.agentCode,
        packageName: pkg,
        language: lang
    };

    const agentRoom = findAgentRoom(io, req.user.agentCode);
    if (!agentRoom) {
        return res.status(409).json({ success: false, message: AGENT_OFFLINE_MESSAGE });
    }

    io.to(agentRoom).emit("package_update", payload);
    io.to(agentRoom).emit(`update_${lang}`, payload);
    io.to(`user:${req.user.agentCode}`).emit("package_update_started", {
        ...payload,
        timestamp: new Date()
    });

    res.json({
        success: true,
        taskId,
        message: `Upgrade initiated for ${pkg}`
    });
});

module.exports = route;