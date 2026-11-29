const PERMISSIONS = {
  admin: {
    all: true,
  },
  support: {
    can: [
      "reports:list",
      "reports:read",
      "reports:resolve_without_violations",
      "shops:list",
      "shops:read_detail", // NO phone, documents, commission, ledger
      "orders:list",
      "orders:read_detail", // NO costPrice
      "users:read_basic_info",
    ],
    cannot: [
      "verification_documents",
      "ledger",
      "commission",
      "credit_limits",
      "payouts",
      "shops:suspend",
      "shops:close",
      "users:create",
      "violations:create",
    ],
  },
};

module.exports = {
  PERMISSIONS,
};

