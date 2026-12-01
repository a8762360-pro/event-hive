import type { NextFunction, RequestHandler, Response } from "express";
import type { JwtPayload } from "jsonwebtoken";
import { jwt_helpers } from "../utils/jwt_helpers";


const verify_token: RequestHandler = async (req, res, next) => {
    const auth_header = req.headers.authorization;
    // console.log(auth_header)
    if (!auth_header) {
        res.status(401).json({
            success: false,
            message: "unauthorized access"
        })
        return
    }
    try {

        const decoded = jwt_helpers.verify_token(auth_header)
        // console.log(decoded)

        req.user = decoded as JwtPayload;

        next();
    } catch (error: any) {
        // throw new Error("Invalid or expired token")
        res.status(401).json({
            success: false,
            message: "unauthorized access"
        })
        return;
    }
};

const authorizes_roles = (...roles: string[]): RequestHandler => {
    return (req, res, next) => {
        if (!req.user || !roles.includes(req.user.role)) {
            res.status(401).json({
                success: false,
                message: "Unauthorized: User not found!"
            })
            return
        }

        next();
    };
};

export const auth = { verify_token, authorizes_roles };