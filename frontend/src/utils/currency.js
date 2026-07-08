// Shared currency formatter — KooraKotta prices are in Indian Rupees (INR).
export function formatINR(amount, { decimals = 0 } = {}) {
  const n = Number(amount) || 0;
  return `₹${n.toLocaleString("en-IN", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}
