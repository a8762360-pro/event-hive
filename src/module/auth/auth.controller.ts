import type { RequestHandler } from "express";
import { auth_services } from "./auth.service";

const user_register: RequestHandler = async (req, res) => {
    try {
        const result = await auth_services.register(req.body);
        console.log(req.body)
        res.status(201).json({
            success: true,
            message: "User registered successfully",
            data: result
        })
    } catch (error: any) {
        res.status(400).json({
            success: false,
            message: " email already registered",
        })
    }
}

const user_login: RequestHandler = async (req, res, next) => {
    try {
        const { email, password } = req.body
        const { user, token } = await auth_services.login(email, password);
        res.status(200).json({
            success: true,
            message: "Login  successfully",
            data: {
                token,
                user
            }
        })
    } catch (error: any) {
        // res.status(401).json({
        //     success: false,
        //     message: "invalid email or password",
        // })
        next(error)
    }
}

export const auth_controller = {
    user_register, user_login
}