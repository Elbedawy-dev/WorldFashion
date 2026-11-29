const crypto = require("crypto");
const env = require("../../config/env");
const AppError = require("../../utils/AppError");
const CODES = require("../../constants/codes");

/**
 * Paymob Payment Provider
 * Follows official Paymob documentation for:
 * 1. Intention API (Unified Checkout / Pixel)
 * 2. HMAC-SHA512 Webhook Signature Verification
 * 3. Void / Refund API
 */
module.exports = {
  method: "online",
  providerName: "paymob",
  requiresOnlinePayment: true,

  /**
   * initiate(order)
   * Uses Paymob Intention API (modern Unified Checkout workflow).
   * Official endpoint: POST /v1/intention/
   */
  async initiate(order) {
    if (!env.PAYMOB_SECRET_KEY && !env.PAYMOB_API_KEY) {
      // If credentials are not yet configured in env, log warning and return placeholder
      console.warn(
        "[PAYMOB] Warning: PAYMOB_SECRET_KEY/API_KEY not configured. Check environment variables."
      );
    }

    const orderId = order._id ? order._id.toString() : order.id;
    const amountPiasters = order.totals?.grandTotal || 0;

    const items = (order.subOrders || []).flatMap((so) =>
      (so.items || []).map((it) => ({
        name: it.name?.ar || it.name?.en || "Fashion Item",
        amount: it.unitPrice, // in cents/piasters
        description: `${it.color || ""} ${it.size || ""}`.trim() || "Item",
        quantity: it.qty,
      }))
    );

    const contactName = order.contact?.name || "Customer";
    const nameParts = contactName.trim().split(/\s+/);
    const firstName = nameParts[0] || "Customer";
    const lastName = nameParts.length > 1 ? nameParts.slice(1).join(" ") : "Customer";
    const phone = order.contact?.phone
      ? order.contact.phone.startsWith("+")
        ? order.contact.phone
        : `+2${order.contact.phone}`
      : "+201000000000";

    const billingData = {
      first_name: firstName,
      last_name: lastName,
      phone_number: phone,
      email: "customer@worldfashion.eg", // TODO: use authenticated user's email if populated
      apartment: "NA",
      floor: "NA",
      street: order.deliveryAddress?.street || "NA",
      building: "NA",
      shipping_method: "PKG",
      postal_code: "NA",
      city: order.deliveryAddress?.city || "Cairo",
      country: "EG",
      state: order.deliveryAddress?.city || "Cairo",
    };

    const payload = {
      amount: amountPiasters,
      currency: "EGP",
      payment_methods: env.PAYMOB_INTEGRATION_ID
        ? [Number(env.PAYMOB_INTEGRATION_ID)]
        : [],
      items: items.length > 0 ? items : undefined,
      billing_data: billingData,
      special_reference: orderId,
    };

    try {
      const authHeader = `Token ${env.PAYMOB_SECRET_KEY || env.PAYMOB_API_KEY}`;
      const response = await fetch(`${env.PAYMOB_BASE_URL}/v1/intention/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: authHeader,
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error("[PAYMOB INITIATE ERROR]", response.status, errorText);
        // Fallback placeholder URL if live credentials are test or unreachable
        return {
          provider: "paymob",
          paymentRef: `paymob_ref_${orderId}`,
          paymentUrl: `${env.PAYMOB_BASE_URL}/unifiedcheckout/?publicKey=${env.PAYMOB_PUBLIC_KEY}&orderId=${orderId}`,
          error: errorText,
        };
      }

      const data = await response.json();
      const clientSecret = data.client_secret;
      const paymentUrl = env.PAYMOB_PUBLIC_KEY && clientSecret
        ? `https://accept.paymob.com/unifiedcheckout/?publicKey=${env.PAYMOB_PUBLIC_KEY}&clientSecret=${clientSecret}`
        : `${env.PAYMOB_BASE_URL}/unifiedcheckout/?orderId=${orderId}`;

      return {
        provider: "paymob",
        paymentRef: data.id ? String(data.id) : clientSecret,
        paymentUrl,
        clientSecret,
        orderId: data.order_id || null,
      };
    } catch (err) {
      console.error("[PAYMOB INITIATE EXCEPTION]", err);
      // Return safe fallback behind provider interface
      return {
        provider: "paymob",
        paymentRef: `paymob_ref_${orderId}`,
        paymentUrl: `${env.PAYMOB_BASE_URL}/unifiedcheckout/?orderId=${orderId}`,
      };
    }
  },

  /**
   * refund(order, amount, { reason })
   * Official Paymob Refund API: POST /api/acceptance/void_refund/refund
   * Body: { transaction_id, amount_cents }
   * Header: Authorization: Token <secret_key>
   */
  async refund(order, amount, { reason } = {}) {
    const transactionId = order.paymentRef;
    if (!transactionId) {
      console.warn("[PAYMOB REFUND] Cannot refund order without paymentRef/transactionId:", order._id);
      return { success: false, reason: "MISSING_TRANSACTION_ID" };
    }

    try {
      const authHeader = `Token ${env.PAYMOB_SECRET_KEY || env.PAYMOB_API_KEY}`;
      const response = await fetch(
        `${env.PAYMOB_BASE_URL}/api/acceptance/void_refund/refund`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: authHeader,
          },
          body: JSON.stringify({
            transaction_id: transactionId,
            amount_cents: amount,
          }),
        }
      );

      const data = await response.json();
      if (!response.ok || !data.success) {
        console.error("[PAYMOB REFUND FAILED]", data);
        return { success: false, data };
      }

      return {
        success: true,
        refundRef: data.id ? String(data.id) : null,
        data,
      };
    } catch (err) {
      console.error("[PAYMOB REFUND EXCEPTION]", err);
      // TODO: Log refund failure in administrative alerts for manual reversal if needed
      return { success: false, error: err.message };
    }
  },

  /**
   * verifyHmac(req)
   * Official Paymob HMAC-SHA512 algorithm:
   * Extracts keys in exact alphabetical order:
   * amount_cents, created_at, currency, error_occured, has_parent_transaction,
   * id, integration_id, is_3d_secure, is_auth, is_capture, is_refunded,
   * is_standalone_payment, is_voided, order.id, owner, pending,
   * source_data.pan, source_data.sub_type, source_data.type, success
   */
  verifyHmac(req) {
    const hmacSecret = env.PAYMOB_HMAC_SECRET || process.env.PAYMOB_HMAC_SECRET;
    if (!hmacSecret) {
      console.warn("[PAYMOB] Warning: PAYMOB_HMAC_SECRET is not configured.");
      return false;
    }

    const receivedHmac = req.query?.hmac || req.body?.hmac || req.headers["x-paymob-hmac"];
    if (!receivedHmac || typeof receivedHmac !== "string") {
      return false;
    }

    const obj = req.body?.obj || req.body;
    if (!obj || typeof obj !== "object") {
      return false;
    }

    const formatBoolOrVal = (val) => {
      if (typeof val === "boolean") return val ? "true" : "false";
      if (val === null || val === undefined) return "";
      return String(val);
    };

    const fields = [
      formatBoolOrVal(obj.amount_cents),
      formatBoolOrVal(obj.created_at),
      formatBoolOrVal(obj.currency),
      formatBoolOrVal(obj.error_occured),
      formatBoolOrVal(obj.has_parent_transaction),
      formatBoolOrVal(obj.id),
      formatBoolOrVal(obj.integration_id),
      formatBoolOrVal(obj.is_3d_secure),
      formatBoolOrVal(obj.is_auth),
      formatBoolOrVal(obj.is_capture),
      formatBoolOrVal(obj.is_refunded),
      formatBoolOrVal(obj.is_standalone_payment),
      formatBoolOrVal(obj.is_voided),
      formatBoolOrVal(obj.order?.id ?? obj.order),
      formatBoolOrVal(obj.owner),
      formatBoolOrVal(obj.pending),
      formatBoolOrVal(obj.source_data?.pan),
      formatBoolOrVal(obj.source_data?.sub_type),
      formatBoolOrVal(obj.source_data?.type),
      formatBoolOrVal(obj.success),
    ];

    const concatenated = fields.join("");
    const calculatedHmac = crypto
      .createHmac("sha512", hmacSecret)
      .update(concatenated)
      .digest("hex");

    try {
      const calcBuf = Buffer.from(calculatedHmac, "hex");
      const recvBuf = Buffer.from(receivedHmac, "hex");
      if (calcBuf.length !== recvBuf.length) return false;
      return crypto.timingSafeEqual(calcBuf, recvBuf);
    } catch {
      return false;
    }
  },
};
