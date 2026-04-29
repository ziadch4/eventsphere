import { v4 as uuidv4 } from "uuid";

export const generateBookingReference = () =>
  `BK-${new Date().getFullYear()}-${uuidv4().slice(0, 8).toUpperCase()}`;

export const simulatePaymentDecision = ({ amount, forceSuccess }) => {
  if (forceSuccess === false) {
    return { success: false, transactionId: null };
  }

  if (amount < 0) {
    return { success: false, transactionId: null };
  }

  return {
    success: true,
    transactionId: `TXN-${uuidv4().slice(0, 10).toUpperCase()}`,
  };
};
