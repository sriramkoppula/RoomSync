const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEmail(email) {
  if (!email || !email.trim()) return 'Email address is required.';
  if (!EMAIL_REGEX.test(email.trim())) return 'Enter a valid email address.';
  return '';
}

export function validatePassword(password, minLength = 6) {
  if (!password) return 'Password is required.';
  if (password.length < minLength) {
    return `Password must be at least ${minLength} characters.`;
  }
  return '';
}

export function validateName(name) {
  if (!name || !name.trim()) return 'Full name is required.';
  if (name.trim().length < 2) return 'Name must be at least 2 characters.';
  return '';
}

export function validateExpenseSplits({ amount, splitType, participants }) {
  const total = Number(amount);
  if (!Number.isFinite(total) || total <= 0) {
    return 'Amount must be greater than zero.';
  }
  if (!participants || participants.length === 0) {
    return 'Select at least one roommate to split with.';
  }

  if (splitType === 'custom') {
    const sum = participants.reduce((acc, p) => acc + (Number(p.amount) || 0), 0);
    if (Math.abs(sum - total) > 0.01) {
      return `Custom split amounts must equal ${total.toFixed(2)} (currently ${sum.toFixed(2)}).`;
    }
    if (participants.some((p) => Number(p.amount) < 0)) {
      return 'Split amounts cannot be negative.';
    }
  }

  if (splitType === 'percentage') {
    const sum = participants.reduce((acc, p) => acc + (Number(p.percentage) || 0), 0);
    if (Math.abs(sum - 100) > 0.01) {
      return `Percentages must total 100% (currently ${sum.toFixed(2)}%).`;
    }
    if (participants.some((p) => Number(p.percentage) < 0)) {
      return 'Percentages cannot be negative.';
    }
  }

  return '';
}
