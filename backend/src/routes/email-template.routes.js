import express from "express";
import { requirePermission } from "../middleware/auth.middleware.js";
import {
  listEmailTemplates,
  createEmailTemplate,
  getEmailTemplate,
  updateEmailTemplate,
  deleteEmailTemplate,
  duplicateEmailTemplate,
  upgradeEmailTemplate,
} from "../controllers/email.controller.js";

const router = express.Router();

router.get("/", requirePermission("CONTACTS","VIEW"), listEmailTemplates);
router.post("/", requirePermission("CONTACTS","CREATE"), createEmailTemplate);
router.post("/:id/duplicate", requirePermission("CONTACTS","VIEW"), requirePermission("CONTACTS","CREATE"), duplicateEmailTemplate);
router.post("/:id/visual-upgrade", requirePermission("CONTACTS","VIEW"), requirePermission("CONTACTS","CREATE"), upgradeEmailTemplate);
router.get("/:id", requirePermission("CONTACTS","VIEW"), getEmailTemplate);
router.put("/:id", requirePermission("CONTACTS","EDIT"), updateEmailTemplate);
router.delete("/:id", requirePermission("CONTACTS","DELETE"), deleteEmailTemplate);

export default router;
