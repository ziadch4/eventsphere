import asyncHandler from "../middleware/asyncHandler.js";
import { simulatePaymentDecision } from "../utils/bookingUtils.js";

export const simulatePayment = asyncHandler(async (req, res) => {
  const { amount, forceSuccess } = req.body;
  const result = simulatePaymentDecision({ amount, forceSuccess });

  if (!result.success) {
    res.status(400);
    throw new Error("Payment failed in simulation");
  }

  res.json({
    paymentStatus: "paid",
    transactionId: result.transactionId,
    message: "Simulated payment successful",
  });
});
