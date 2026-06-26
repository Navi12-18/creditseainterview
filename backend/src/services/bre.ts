const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;

interface BREInput {
  pan: string;
  dob: Date;
  monthlySalary: number;
  employmentMode: string;
}

interface BREResult {
  approved: boolean;
  reasons: string[];
}

export function runBRE(input: BREInput): BREResult {
  const reasons: string[] = [];

  if (!PAN_REGEX.test(input.pan)) {
    reasons.push('PAN does not match valid format (e.g. ABCDE1234F)');
  }

  const today = new Date();
  let age = today.getFullYear() - input.dob.getFullYear();
  const m = today.getMonth() - input.dob.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < input.dob.getDate())) age--;
  if (age < 23 || age > 50) {
    reasons.push(`Age must be between 23 and 50 (your age: ${age})`);
  }

  if (input.monthlySalary < 25000) {
    reasons.push('Monthly salary must be at least ₹25,000');
  }

  if (input.employmentMode === 'Unemployed') {
    reasons.push('Unemployed applicants are not eligible');
  }

  return { approved: reasons.length === 0, reasons };
}
