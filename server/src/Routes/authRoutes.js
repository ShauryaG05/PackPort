const express = require("express");
const bcrypt = require("bcrypt")
const router = express.Router();
const User = require("../models/userModel")
const jwt = require("jsonwebtoken")
const generateCode = require("../scripts/agentCode")
const authMiddleware = require("../middleware/authMiddleware")
const rateLimit = require("../middleware/rateLimit")

const limitLogin = rateLimit({
    max: 10,
    windowMs: 60 * 1000,
    message: "Too many login attempts. Please wait a minute and try again."
});

const getCookieOptions = (req) => {
    const isHttps = req.secure || req.headers["x-forwarded-proto"] === "https";
    const isProduction = process.env.NODE_ENV === "production" || isHttps;
    return {
        httpOnly: true,
        secure: isProduction,
        sameSite: isProduction ? "none" : "lax",
        path: "/",
        maxAge: 7 * 24 * 60 * 60 * 1000
    };
};

router.post("/signup", async (req, res) => {

    const { name, email, password } = req.body;
    const confirm_password = req.body.confirm_password || req.body.confirmPassword;
    try {
        if (!name || !email || !password || !confirm_password) {
            return res.status(400).json({
                success: false,
                message: "All fields are required"
            });
        }
        else {

            const existingUser = await User.exists({ email: email })
            if (existingUser) {
                res.status(400).json({
                    success: false,
                    message: "User already exist",
                })
            }
            else {
                if (password === confirm_password) {
                    const hassedPassword = await bcrypt.hash(password, 10)

                    const code = generateCode();

                    const user = await User.create({
                        name: name,
                        email: email,
                        password: hassedPassword,
                        agentCode: code
                    })
                    const token = jwt.sign({ id: user._id, email: email }, process.env.JWT_SECRET, { expiresIn: "100h" });
                    const cookieOptions = getCookieOptions(req);
                    res.cookie("accessToken", token, cookieOptions);
                    res.cookie("packport_session", "active", { ...cookieOptions, httpOnly: false });
                    return res.status(200).json({
                        success: true,
                        message: "User created successfully",
                        token,
                        user: { id: user._id, name: user.name, email: user.email, agentCode: user.agentCode }
                    });
                }
                else {
                    res.status(400).json({
                        success: false,
                        message: "Passwords do not match"
                    })
                }

            }
        }

    }
    catch (err) {
        console.error("Signup Error:", err);
        res.status(500).json({
            success: false,
            message: "Server Error",
            error: err.message
        })
    }

})

router.post("/login", limitLogin, async (req, res) => {
    const { email, password } = req.body || {}
    // Objects such as { "$ne": null } must never reach the database query.
    if (typeof email !== "string" || typeof password !== "string" || !email || !password) {
        return res.status(400).json({
            success: false,
            message: "Email and password are required"
        })
    }
    // Same answer for unknown email and wrong password, so accounts cannot be discovered.
    const rejectCredentials = () => res.status(401).json({
        success: false,
        message: "Invalid email or password"
    })
    try {
        const user = await User.findOne({ email }).select("name email password agentCode")
        if (!user) {
            rejectCredentials()
        } else {
            const isPasswordValid = await bcrypt.compare(password, user.password)
            if (isPasswordValid) {
                const token = jwt.sign({ id: user._id, email: email }, process.env.JWT_SECRET, { expiresIn: "100h" })
                const cookieOptions = getCookieOptions(req);
                res.cookie("accessToken", token, cookieOptions);
                res.cookie("packport_session", "active", { ...cookieOptions, httpOnly: false });
                return res.status(200).json({
                    success: true,
                    message: "Login Successfull",
                    token,
                    user: { id: user._id, name: user.name, email: user.email, agentCode: user.agentCode }
                });
            } else {
                rejectCredentials()
            }
        }
    } catch (err) {
        console.error(err)
        res.status(500).json({
            success: false,
            message: "Server Error"
        })

    }
})

router.get("/check", authMiddleware, (req, res) => {
    res.status(200).json({
        status: true,
        user: req.user
    });
});

router.get("/logout", (req, res) => {
    const clearVariants = [
        { path: "/", httpOnly: true, secure: true, sameSite: "none" },
        { path: "/", httpOnly: true, secure: false, sameSite: "lax" },
        { path: "/", httpOnly: true, secure: true, sameSite: "lax" },
        { path: "/auth", httpOnly: true, secure: true, sameSite: "none" },
        { path: "/auth", httpOnly: true, secure: false, sameSite: "lax" },
        { path: "/auth", httpOnly: true, secure: true, sameSite: "lax" },
        { path: "/" },
        { path: "/auth" },
    ];

    clearVariants.forEach((opt) => {
        res.clearCookie("accessToken", opt);
        res.clearCookie("packport_session", { ...opt, httpOnly: false });
    });

    return res.status(200).json({
        success: true,
        message: "Logout Successfull"
    });
});

module.exports = router;
