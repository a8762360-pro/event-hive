import { Router } from "express";
import { auth_controller } from "./auth.controller";

const auth_router = Router();

auth_router.post("/signup", auth_controller.user_register);
auth_router.get("/login", auth_controller.user_login);



export default auth_router;