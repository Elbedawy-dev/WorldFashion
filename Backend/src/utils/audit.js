const AuditLog = require("../models/AuditLog");

async function logAudit({ actor, action, targetType, targetId, reason, meta }) {
  await AuditLog.create({
    actor,
    action,
    targetType,
    targetId,
    reason,
    meta,
  });
}

module.exports = { logAudit };
