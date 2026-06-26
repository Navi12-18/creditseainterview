export function calculateLoan(principal: number, tenureDays: number, ratePercent = 12) {
  const si = (principal * ratePercent * tenureDays) / (365 * 100);
  return {
    simpleInterest: Math.round(si * 100) / 100,
    totalRepayment: Math.round((principal + si) * 100) / 100,
  };
}
