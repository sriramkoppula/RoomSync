const Expense = require("../models/Expense");
const Settlement = require("../models/Settlement");
const { fromPaise } = require("../utils/money");

async function calculateBalances(householdId) {
  const [expenses, settlements] = await Promise.all([
    Expense.find({ household: householdId }).lean(),
    Settlement.find({ household: householdId, status: "completed" }).lean()
  ]);

  const balances = new Map();
  const ensure = (id) => {
    const key = String(id);
    if (!balances.has(key)) balances.set(key, 0);
    return key;
  };

  for (const expense of expenses) {
    const payer = ensure(expense.paidBy);
    balances.set(payer, balances.get(payer) + expense.amountPaise);

    for (const split of expense.splits) {
      const member = ensure(split.user);
      balances.set(member, balances.get(member) - split.sharePaise);
    }
  }

  // A completed transfer reduces the receiver's receivable and the sender's debt.
  for (const payment of settlements) {
    const sender = ensure(payment.fromUser);
    const receiver = ensure(payment.toUser);
    balances.set(sender, balances.get(sender) + payment.amountPaise);
    balances.set(receiver, balances.get(receiver) - payment.amountPaise);
  }

  return balances;
}

function makeSuggestions(balanceMap) {
  const creditors = [];
  const debtors = [];

  for (const [userId, balance] of balanceMap.entries()) {
    if (balance > 0) creditors.push({ userId, remaining: balance });
    if (balance < 0) debtors.push({ userId, remaining: -balance });
  }

  const suggestions = [];
  let i = 0, j = 0;
  while (i < debtors.length && j < creditors.length) {
    const amount = Math.min(debtors[i].remaining, creditors[j].remaining);
    if (amount > 0) suggestions.push({
      fromUser: debtors[i].userId,
      toUser: creditors[j].userId,
      amountPaise: amount,
      amount: fromPaise(amount)
    });
    debtors[i].remaining -= amount;
    creditors[j].remaining -= amount;
    if (debtors[i].remaining === 0) i++;
    if (creditors[j].remaining === 0) j++;
  }
  return suggestions;
}

module.exports = { calculateBalances, makeSuggestions };
