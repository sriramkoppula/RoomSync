const router = require("express").Router();
const controller = require("../controllers/householdController");
const { protect } = require("../middleware/authMiddleware");

router.use(protect);
router.post("/", controller.createHousehold);
router.get("/", controller.getMyHouseholds);
router.post("/join", controller.joinHousehold);
router.get("/:id", controller.getHousehold);
router.get("/:id/members", controller.getMembers);
router.delete("/:id/members/:userId", controller.removeMember);

module.exports = router;
