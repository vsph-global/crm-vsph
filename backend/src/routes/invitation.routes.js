import express from "express";
import { create, reissue, accept, preview } from "../controllers/invitation.controller.js";
import { requireTenantAdmin } from "../middleware/tenantAdmin.middleware.js";
import { authMiddleware } from "../middleware/auth.middleware.js";

const router = express.Router();

router.post("/", authMiddleware, requireTenantAdmin, create);
router.post("/reissue", authMiddleware, requireTenantAdmin, reissue);
router.get("/:token", preview);
router.post("/accept", accept);

export default router;
