const router = require("express").Router();
const controller = require("../controllers/settlementController");
const { protect } = require("../middleware/authMiddleware");

router.use(protect);
router.get("/:householdId", controller.getSummary);
router.get("/:householdId/suggestions", controller.getSuggestions);
router.get("/:householdId/history", controller.getHistory);
router.post("/", controller.createSettlement);
router.patch("/:id/status", controller.updateSettlementStatus);

module.exports = router;
