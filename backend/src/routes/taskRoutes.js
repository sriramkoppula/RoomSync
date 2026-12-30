const router = require("express").Router();
const controller = require("../controllers/taskController");
const { protect } = require("../middleware/authMiddleware");

router.use(protect);
router.post("/", controller.createTask);
router.get("/:householdId", controller.getTasks);
router.patch("/:id/status", controller.updateTaskStatus);
router.put("/:id", controller.updateTask);
router.delete("/:id", controller.deleteTask);

module.exports = router;
