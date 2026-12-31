import express from "express";
import { login, getPortalConfig, portalLogin } from "../controllers/auth.controller.js";

const router = express.Router();

router.post("/login", login);
router.get("/portal/config", getPortalConfig);
router.post("/portal/exchange", portalLogin);

export default router;