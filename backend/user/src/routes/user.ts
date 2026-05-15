import express from "express";
import { getAllUsers, getUserById, getUserProfile, loginUser, updateName, verifyUser } from "../controllers/user.js";
import { isAuth } from "../middleware/isAuth.js";

const router = express.Router();

router.post("/login", loginUser)
router.post("/verify", verifyUser)
router.get("/get-user", isAuth, getUserProfile)
router.get("/get-all-users",isAuth, getAllUsers)
router.get("/get-user-by-id/:id", getUserById)
router.post("/update-name", isAuth, updateName)

export default router;