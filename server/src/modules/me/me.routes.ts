import express, { type Request, type Response } from "express";
import { requireAuth, type Authenticated } from "../../middleware/auth";

const router = express.Router();

// Everything under /me is personal: signed-in users only, and never cached
router.use(requireAuth);
router.use((_req, res, next) => {
  res.set("Cache-Control", "private, no-store");
  next();
});

router.get("/", (_req: Request, res: Response<unknown, Authenticated>) => {
  res.json({ id: res.locals.user.id });
});

export default router;
