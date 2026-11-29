module.exports = {
  method: "cod",
  requiresOnlinePayment: false,
  async initiate(order) {
    return { status: "pending_on_delivery" };
  },
  async refund(order, amount, { reason } = {}) {
    // For COD, cash was collected at doorstep or order was cancelled before collection.
    return { success: true, method: "cod", note: "COD refund handled offline if cash was collected." };
  },
};
