const AppError = require("../utils/AppError");
const CODES = require("../constants/codes");

function mapZodIssue(issue) {
  const field = issue.path.join(".") || "body";
  let code = CODES.INVALID_FORMAT;

  if (issue.code === "invalid_type") {
    code =
      issue.received === "undefined" ? CODES.REQUIRED : CODES.INVALID_TYPE;
  } else if (issue.code === "too_small") {
    code = CODES.TOO_SHORT;
  } else if (issue.code === "invalid_string") {
    if (issue.validation === "email") {
      code = CODES.INVALID_EMAIL;
    } else if (issue.validation === "regex") {
      code = field === "phone" ? CODES.INVALID_PHONE : CODES.INVALID_FORMAT;
    }
  } else if (issue.code === "custom" && CODES[issue.message]) {
    code = CODES[issue.message];
  }

  if (field === "email" && issue.code === "invalid_string") {
    code = CODES.INVALID_EMAIL;
  }
  if (field === "phone" && issue.code === "invalid_string") {
    code = CODES.INVALID_PHONE;
  }
  if (field === "role") {
    code = issue.received === "undefined" ? CODES.REQUIRED : CODES.INVALID_ROLE;
  }

  return { field, code };
}

function runSchema(schema, payload, assign, next) {
  const result = schema.safeParse(payload);
  if (!result.success) {
    const details = result.error.issues.map(mapZodIssue);
    return next(new AppError(400, CODES.VALIDATION_ERROR, details));
  }

  assign(result.data);
  next();
}

function validate(schema) {
  return (req, res, next) => {
    runSchema(
      schema,
      req.body,
      (data) => {
        req.body = data;
      },
      next
    );
  };
}

function validateQuery(schema) {
  return (req, res, next) => {
    runSchema(
      schema,
      req.query,
      (data) => {
        req.query = data;
      },
      next
    );
  };
}

module.exports = validate;
module.exports.validateQuery = validateQuery;
module.exports.mapZodIssue = mapZodIssue;
