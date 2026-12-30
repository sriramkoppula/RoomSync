function toPaise(amount) {
  if (!Number.isFinite(Number(amount))) throw new Error("Amount must be a number");
  return Math.round(Number(amount) * 100);
}

function fromPaise(paise) {
  return Number((paise / 100).toFixed(2));
}

module.exports = { toPaise, fromPaise };
