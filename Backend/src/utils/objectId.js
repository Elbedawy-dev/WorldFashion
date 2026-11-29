const AppError = require("./AppError");
const CODES = require("../constants/codes");

function isValidObjectId(id) {
  return typeof id === "string" && /^[a-fA-F0-9]{24}$/.test(id);
}

function assertObjectId(id) {
  if (!isValidObjectId(id)) {
    throw new AppError(400, CODES.INVALID_ID);
  }
}

module.exports = { isValidObjectId, assertObjectId };
