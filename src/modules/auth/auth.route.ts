import { Router, } from "express";
import { authController } from "./auth.controller";
const authRouter = Router();

authRouter.post("/signup", authController.registerUser);
authRouter.post("/login", authController.loginUser);


export default authRouter;
