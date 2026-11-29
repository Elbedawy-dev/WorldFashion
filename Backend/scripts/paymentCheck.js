const crypto = require("crypto");
const paymobProvider = require("../src/services/payment/paymob.provider");
const mockProvider = require("../src/services/payment/mock.provider");
const { getProvider } = require("../src/services/payment");
const { toPiasters, fromPiasters } = require("../src/utils/money");

console.log("Starting Payment System Self-Check...");

// 1. Check Providers
const cash = getProvider("cod");
if (cash.method !== "cod") throw new Error("Cash provider failed");
console.log("✅ COD provider loaded");

const online = getProvider("online");
if (online.method !== "online") throw new Error("Online provider failed");
console.log("✅ Online provider loaded:", online.providerName);

// 2. Mock Provider initiate
const fakeOrder = {
  _id: "670123456789abcdef123456",
  orderNumber: "WF-261030-XYZ12",
  totals: { grandTotal: 50000 },
  contact: { name: "Ahmed Ali", phone: "01012345678" },
  deliveryAddress: { city: "Cairo", street: "Tahrir St" },
  subOrders: [],
};

mockProvider.initiate(fakeOrder).then((res) => {
  if (!res.paymentUrl || !res.paymentRef) throw new Error("Mock initiate failed");
  console.log("✅ Mock initiate passed, generated URL:", res.paymentUrl);
});

// 3. Test Paymob HMAC verification logic
const testSecret = "test_hmac_secret_123456789";
process.env.PAYMOB_HMAC_SECRET = testSecret;

const sampleObj = {
  amount_cents: 50000,
  created_at: "2026-10-30T12:00:00Z",
  currency: "EGP",
  error_occured: false,
  has_parent_transaction: false,
  id: 12345678,
  integration_id: 99999,
  is_3d_secure: true,
  is_auth: false,
  is_capture: true,
  is_refunded: false,
  is_standalone_payment: true,
  is_voided: false,
  order: { id: 87654321 },
  owner: 100,
  pending: false,
  source_data: {
    pan: "2346",
    sub_type: "MasterCard",
    type: "card",
  },
  success: true,
};

// Compute expected HMAC manually
const fields = [
  String(sampleObj.amount_cents),
  String(sampleObj.created_at),
  String(sampleObj.currency),
  "false",
  "false",
  String(sampleObj.id),
  String(sampleObj.integration_id),
  "true",
  "false",
  "true",
  "false",
  "true",
  "false",
  String(sampleObj.order.id),
  String(sampleObj.owner),
  "false",
  String(sampleObj.source_data.pan),
  String(sampleObj.source_data.sub_type),
  String(sampleObj.source_data.type),
  "true",
];

const concatenated = fields.join("");
const validHmac = crypto.createHmac("sha512", testSecret).update(concatenated).digest("hex");

const reqMock = {
  query: { hmac: validHmac },
  body: { obj: sampleObj },
  headers: {},
};

const isHmacValid = paymobProvider.verifyHmac(reqMock);
if (!isHmacValid) {
  throw new Error("Paymob HMAC verification failed on valid test vector");
}
console.log("✅ Paymob HMAC verification passed with SHA-512 standard");

// Check invalid HMAC is rejected
reqMock.query.hmac = "invalid_hash_value";
const isInvalidRejected = !paymobProvider.verifyHmac(reqMock);
if (!isInvalidRejected) {
  throw new Error("Paymob HMAC verification failed to reject invalid signature");
}
console.log("✅ Paymob invalid HMAC rejected correctly");

console.log("All payment self-check tests passed successfully!");
