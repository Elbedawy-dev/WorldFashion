const express = require("express");
const rateLimit = require("express-rate-limit");
const validate = require("../middlewares/validate");
const auth = require("../middlewares/auth");
const AppError = require("../utils/AppError");
const CODES = require("../constants/codes");
const {
  registerSchema,
  loginSchema,
  refreshSchema,
  updateMeSchema,
  changePasswordSchema,
  register,
  login,
  refresh,
  logout,
  me,
  updateMe,
  changePassword,
} = require("../controllers/auth.controller");

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res, next) => {
    next(new AppError(429, CODES.TOO_MANY_REQUESTS));
  },
});

const changePasswordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) =>
    req.user ? String(req.user._id || req.user.id) : req.ip,
  handler: (req, res, next) => {
    next(new AppError(429, CODES.TOO_MANY_REQUESTS));
  },
});

router.post("/register", authLimiter, validate(registerSchema), register);
router.post("/login", authLimiter, validate(loginSchema), login);
router.post("/refresh", validate(refreshSchema), refresh);
router.post("/logout", validate(refreshSchema), logout);
router.get("/me", auth, me);
router.patch("/me", auth, validate(updateMeSchema), updateMe);
router.post(
  "/change-password",
  auth,
  changePasswordLimiter,
  validate(changePasswordSchema),
  changePassword
);

module.exports = router;

/*
Moaaz.F.a._MN_1998
 helth:
{
    "success": true,
    "data": {
        "status": "ok"
    }
}
===================================
Register:
 {
    "success": true,
    "data": {
        "user": {
            "id": "6abe64c2559bffc182cfa83c",
            "name": "Hacker",
            "email": "test4@example.com",
            "phone": "01132345678",
            "role": "admin",
            "isActive": true,
            "createdAt": "2026-10-01T13:48:50.665Z",
            "updatedAt": "2026-10-01T13:48:51.548Z"
        },
        "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI2YWJlNjRjMjU1OWJmZmMxODJjZmE4M2MiLCJyb2xlIjoiYWRtaW4iLCJpYXQiOjE3OTA4NjI1MzEsImV4cCI6MTc5MDg2MzQzMX0.CuZCtcfxvHWd1T6Fnae8kw5nbIEYGdCRjGvmuNYT8y8",
        "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI2YWJlNjRjMjU1OWJmZmMxODJjZmE4M2MiLCJpYXQiOjE3OTA4NjI1MzEsImV4cCI6MTc5MzQ1NDUzMX0.232gMNwgvyfo4g8pz9IsIEjvssRoCRKBhm6iZNZcZyM"
    }
}
Re register:
{
    "success": false,
    "code": "EMAIL_TAKEN"
}
===================================
login:
{
    "success": true,
    "data": {
        "user": {
            "id": "6abe64c2559bffc182cfa83c",
            "name": "Hacker",
            "email": "test4@example.com",
            "phone": "01132345678",
            "role": "admin",
            "isActive": true,
            "createdAt": "2026-10-01T13:48:50.665Z",
            "updatedAt": "2026-10-01T13:49:22.361Z"
        },
        "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI2YWJlNjRjMjU1OWJmZmMxODJjZmE4M2MiLCJyb2xlIjoiYWRtaW4iLCJpYXQiOjE3OTA4NjI1NjIsImV4cCI6MTc5MDg2MzQ2Mn0.Mt3rufN4g6JjGHHUvUHurLuCuGeZxjS22NbCamEDKPU",
        "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI2YWJlNjRjMjU1OWJmZmMxODJjZmE4M2MiLCJpYXQiOjE3OTA4NjI1NjIsImV4cCI6MTc5MzQ1NDU2Mn0.ZoTJeJO-b-_rgDZ6aNfdZrYHoCuz4dhnWYQ-xUb2wmw"
    }
}
===================================
auth/me: بدون توكن
{
    "success": false,
    "code": "UNAUTHORIZED"
}
===================================
auth/me: بتوكن
{
    "success": true,
    "data": {
        "user": {
            "id": "6abe64c2559bffc182cfa83c",
            "name": "Hacker",
            "email": "test4@example.com",
            "phone": "01132345678",
            "role": "admin",
            "isActive": true,
            "createdAt": "2026-10-01T13:48:50.665Z",
            "updatedAt": "2026-10-01T13:49:22.361Z"
        }
    }
}
===================================
Refresh Token:
{
    "success": true,
    "data": {
        "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI2YWJlNjRjMjU1OWJmZmMxODJjZmE4M2MiLCJyb2xlIjoiYWRtaW4iLCJpYXQiOjE3OTA4NjgzNDEsImV4cCI6MTc5MDg2OTI0MX0.yXr5WiOJYJjjBgshCzbD7duJpTjFFaD3rBAK-mWKd5s",
        "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI2YWJlNjRjMjU1OWJmZmMxODJjZmE4M2MiLCJpYXQiOjE3OTA4NjgzNDEsImV4cCI6MTc5MzQ2MDM0MX0.3GDBQyXT_AZSZZFgdS8RwZ-Ew-QOTbKnvtWItZEWe9E"
    }
}
===================================
Re Refresh Token:
{
    "success": false,
    "code": "INVALID_REFRESH_TOKEN"
}
===================================
Logout:
{
    "success": true,
    "data": {}
}

re Logout:
{
    "success": true,
    "data": {}
}
===================================
Validity test:
{
    "success": false,
    "code": "FORBIDDEN"
}

{
    "success": true,
    "data": {
        "ok": true
    }
}
 */