const app = require("./app");
require("dotenv").config();
const http = require("http");
const { Server } = require("socket.io");
const server = http.createServer(app);
const User = require("./src/models/userModel");
const jwt = require("jsonwebtoken");

const io = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

app.set("io", io);

io.on("connection", (socket) => {
    console.log(`Socket Client Connected: ${socket.id}`);

    // Helper to register agent in private room with database verification
    const registerAgent = async (code, token) => {
        if (!code) return;
        const trimmedCode = code.toString().trim();
        try {
            const user = await User.findOne({ agentCode: trimmedCode });
            if (!user) {
                console.log(`[Socket] Rejected Agent connection: Unrecognized code '${trimmedCode}' (Socket: ${socket.id})`);
                socket.emit("auth_error", { message: "Invalid or revoked Agent Code. Run 'packport unlink' and re-link." });
                socket.disconnect(true);
                return;
            }

            // Verify device token if the user has enrolled tokens
            if (user.agentTokens && user.agentTokens.length > 0 && token) {
                const tokenMatch = user.agentTokens.some(t => t.token === token);
                if (!tokenMatch) {
                    console.log(`[Socket] Rejected Agent connection: Invalid device token for code '${trimmedCode}' (Socket: ${socket.id})`);
                    socket.emit("auth_error", { message: "Invalid or expired device token. Run 'packport link --force' to re-link." });
                    socket.disconnect(true);
                    return;
                }
            }

            socket.data.agentCode = trimmedCode;
            socket.data.token = token;
            socket.data.type = "agent";
            socket.join(`agent:${trimmedCode}`);
            console.log(`[Socket] Registered Agent for code: ${trimmedCode} in room agent:${trimmedCode} (Socket: ${socket.id})`);

            // Notify user dashboard that agent is online
            io.to(`user:${trimmedCode}`).emit("agent_status", {
                online: true,
                agentCode: trimmedCode,
                timestamp: new Date()
            });
        } catch (err) {
            console.error("[Socket] Agent registration error:", err.message);
        }
    };

    // A dashboard may only watch the account its session token belongs to.
    const registerDashboard = async () => {
        try {
            const { id } = jwt.verify(socket.handshake.auth?.sessionToken, process.env.JWT_SECRET);
            const user = await User.findById(id).select("agentCode");
            if (!user?.agentCode) return;

            const code = user.agentCode;
            socket.data.agentCode = code;
            socket.data.type = "dashboard";
            socket.join(`user:${code}`);
            console.log(`[Socket] Registered Dashboard in room user:${code} (Socket: ${socket.id})`);

            // Check if agent is currently connected and notify this dashboard immediately
            const agentRoom = io.sockets.adapter.rooms.get(`agent:${code}`);
            socket.emit("agent_status", {
                online: Boolean(agentRoom && agentRoom.size > 0),
                agentCode: code,
                timestamp: new Date()
            });
        } catch (err) {
            console.log(`[Socket] Rejected Dashboard connection: ${err.message} (Socket: ${socket.id})`);
        }
    };

    // Events below are accepted only from a socket that registered as an agent.
    const onAgentEvent = (event, handler) => {
        socket.on(event, async (data) => {
            await socket.data.registration;
            if (socket.data.type !== "agent") return;
            handler(data || {}, socket.data.agentCode);
        });
    };

    // Check handshake auth or query for upfront registration
    const initialCode = socket.handshake.auth?.agentCode || socket.handshake.query?.agentCode;
    const initialToken = socket.handshake.auth?.token || socket.handshake.query?.token;

    if (socket.handshake.auth?.sessionToken) {
        registerDashboard();
    } else if (initialCode) {
        socket.data.registration = registerAgent(initialCode, initialToken);
    }

    // Explicit registration event
    socket.on("register_agent", (data) => {
        const code = typeof data === "object" ? data?.agentCode : data;
        const token = typeof data === "object" ? data?.token : null;
        socket.data.registration = registerAgent(code, token);
    });

    onAgentEvent("update_result", (data, agentCode) => {
        console.log(`[Agent ${agentCode}] Update result:`, data);
        io.to(`user:${agentCode}`).emit("package_update_finished", { ...data, agentCode, timestamp: new Date() });
    });

    // Handle update progress logs from agent
    onAgentEvent("update_progress", (data, agentCode) => {
        io.to(`user:${agentCode}`).emit("package_update_progress", { ...data, agentCode, timestamp: new Date() });
    });

    onAgentEvent("result_python_packages", async (data, effectiveCode) => {
        try {
            console.log(`[Agent ${effectiveCode || "unknown"}] Received Python Telemetry`);
            const updateData = {
                python_Packages: {
                    outdated_packages: data.outdated_packages || [],
                    all_packages: data.all_packages || [],
                    version: data.pythonVersion || data.python_version || null,
                    lastScanned: new Date()
                }
            };

            if (effectiveCode) {
                const res = await User.updateOne({ agentCode: effectiveCode }, { $set: updateData });
                console.log(`Updated Python Telemetry in DB (matched: ${res.matchedCount}, modified: ${res.modifiedCount})`);

                const scanPayload = {
                    language: "python",
                    agentCode: effectiveCode,
                    timestamp: new Date()
                };

                // Notify only the owner's dashboard
                io.to(`user:${effectiveCode}`).emit("scan_complete", scanPayload);
            }
        } catch (err) {
            console.error("Error saving python telemetry:", err);
        }
    });

    onAgentEvent("result_node_packages", async (data, effectiveCode) => {
        try {
            console.log(`[Agent ${effectiveCode || "unknown"}] Received Node Telemetry`);
            const updateData = {
                node_Packages: {
                    outdated_packages: data.outdated_packages || [],
                    all_packages: data.all_packages || [],
                    node_version: data.node_version || data.nodeVersion || null,
                    npm_version: data.npm_version || data.npmVersion || null,
                    version: data.node_version || data.nodeVersion || null,
                    lastScanned: new Date()
                }
            };

            if (effectiveCode) {
                const res = await User.updateOne({ agentCode: effectiveCode }, { $set: updateData });
                console.log(`Updated Node Telemetry in DB (matched: ${res.matchedCount}, modified: ${res.modifiedCount})`);

                const scanPayload = {
                    language: "node",
                    agentCode: effectiveCode,
                    timestamp: new Date()
                };

                // Notify only the owner's dashboard
                io.to(`user:${effectiveCode}`).emit("scan_complete", scanPayload);
            }
        } catch (err) {
            console.error("Error saving node telemetry:", err);
        }
    });

    socket.on("disconnect", () => {
        console.log(`Socket Client Disconnected: ${socket.id} (${socket.data.type || "unknown"}: ${socket.data.agentCode || "unassigned"})`);
        if (socket.data.type === "agent" && socket.data.agentCode) {
            const agentCode = socket.data.agentCode;
            setTimeout(() => {
                const agentRoom = io.sockets.adapter.rooms.get(`agent:${agentCode}`);
                const isStillOnline = Boolean(agentRoom && agentRoom.size > 0);
                if (!isStillOnline) {
                    io.to(`user:${agentCode}`).emit("agent_status", {
                        online: false,
                        agentCode: agentCode,
                        timestamp: new Date()
                    });
                }
            }, 300);
        }
    });
});

const PORT = process.env.PORT || 5600;
server.listen(PORT, () => {
    console.log(`Server is Running on port ${PORT} 🛠️ `);
});