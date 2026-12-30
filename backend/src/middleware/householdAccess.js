const Household = require("../models/Household");
const httpError = require("../utils/httpError");

async function requireHouseholdMember(householdId, userId) {
  const household = await Household.findOne({
    _id: householdId,
    "members.user": userId
  });

  if (!household) throw httpError(404, "Household not found or access denied");
  return household;
}

function isAdmin(household, userId) {
  const member = household.members.find((m) => String(m.user) === String(userId));
  return Boolean(member && member.role === "admin");
}

module.exports = { requireHouseholdMember, isAdmin };
