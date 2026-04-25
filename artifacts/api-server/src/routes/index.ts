import { Router, type IRouter } from "express";
import healthRouter from "./health";
import sessionsRouter from "./sessions";
import ideasRouter from "./ideas";

const router: IRouter = Router();

router.use(healthRouter);
router.use(sessionsRouter);
router.use(ideasRouter);

export default router;
