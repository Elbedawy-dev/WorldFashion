const express = require("express");
const auth = require("../middlewares/auth");
const authorize = require("../middlewares/authorize");
const validate = require("../middlewares/validate");
const { validateQuery } = validate;
const {
  createAdminUserSchema,
  listUsersQuerySchema,
  updateUserActiveSchema,
  createAdminUser,
  listUsers,
  getUserById,
  updateUserActive,
} = require("../controllers/admin.users.controller");

const router = express.Router();

router.use(auth);

// Admin only: create support or admin user
router.post(
  "/",
  authorize("admin"),
  validate(createAdminUserSchema),
  createAdminUser
);

// Admin & Support: list users (basic info for support)
router.get(
  "/",
  authorize("admin", "support"),
  validateQuery(listUsersQuerySchema),
  listUsers
);

// Admin & Support: read user detail
router.get("/:id", authorize("admin", "support"), getUserById);

// Admin only: toggle user active state
router.patch(
  "/:id/active",
  authorize("admin"),
  validate(updateUserActiveSchema),
  updateUserActive
);

module.exports = router;

