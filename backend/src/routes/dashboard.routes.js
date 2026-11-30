import express from "express";
import { getDashboardMetrics } from "../controllers/dashboard.controller.js";

import { getDashboardOverview, saveDashboardTarget } from "../controllers/dashboardOverview.controller.js";

const router = express.Router();

router.get("/metrics", getDashboardMetrics);
router.get("/overview", getDashboardOverview);
router.put("/target", saveDashboardTarget);

export default router;
