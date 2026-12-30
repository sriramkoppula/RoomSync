const { toPaise, fromPaise } = require("../utils/money");
const httpError = require("../utils/httpError");

function buildSplits(amount, splitType, participants) {
  if (!Array.isArray(participants) || participants.length === 0) {
    throw httpError(400, "At least one participant is required");
  }

  const ids = participants.map((p) => String(p.user));
  if (new Set(ids).size !== ids.length) throw httpError(400, "Duplicate split participants are not allowed");

  const totalPaise = toPaise(amount);
  if (totalPaise <= 0) throw httpError(400, "Amount must be greater than zero");

  let shares;
  if (splitType === "equal") {
    const base = Math.floor(totalPaise / participants.length);
    const remainder = totalPaise % participants.length;
    shares = participants.map((_, i) => base + (i < remainder ? 1 : 0));
  } else if (splitType === "custom") {
    shares = participants.map((p) => toPaise(p.share));
    if (shares.some((n) => n < 0) || shares.reduce((a, b) => a + b, 0) !== totalPaise) {
      throw httpError(400, "Custom shares must be non-negative and add up exactly to the expense amount");
    }
  } else if (splitType === "percentage") {
    const percentages = participants.map((p) => Number(p.percentage));
    if (percentages.some((n) => !Number.isFinite(n) || n < 0) ||
        Math.abs(percentages.reduce((a, b) => a + b, 0) - 100) > 0.0001) {
      throw httpError(400, "Percentages must be non-negative and total exactly 100");
    }
    shares = percentages.map((p) => Math.floor(totalPaise * p / 100));
    let remainder = totalPaise - shares.reduce((a, b) => a + b, 0);
    for (let i = 0; remainder > 0; i = (i + 1) % shares.length, remainder--) shares[i]++;
  } else {
    throw httpError(400, "splitType must be equal, custom, or percentage");
  }

  return participants.map((p, i) => ({
    user: p.user,
    sharePaise: shares[i]
  }));
}

function presentExpense(expense) {
  const item = expense.toObject ? expense.toObject() : expense;
  return {
    ...item,
    amount: fromPaise(item.amountPaise),
    splits: item.splits.map((s) => ({
      user: s.user,
      share: fromPaise(s.sharePaise)
    }))
  };
}

module.exports = { buildSplits, presentExpense };
