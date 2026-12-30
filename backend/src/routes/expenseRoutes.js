const router = require("express").Router();
const controller = require("../controllers/expenseController");
const { protect } = require("../middleware/authMiddleware");

router.use(protect);
router.post("/", controller.createExpense);
router.get("/:householdId", controller.getExpenses);
router.get("/:householdId/summary", controller.getSummary);
router.get("/single/:id", controller.getExpense);
router.put("/:id", controller.updateExpense);
router.delete("/:id", controller.deleteExpense);

module.exports = router;
