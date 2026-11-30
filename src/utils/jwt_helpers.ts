import jwt, { type JwtPayload } from "jsonwebtoken";
import config from "../config";

const genarate_token = (payload: JwtPayload) => {
    return jwt.sign(payload, config.jwt_secret as string, {
        expiresIn: "7d"
    });
}


const verify_token = (token : string) => {
    return jwt.verify(token, config.jwt_secret as string);
}


export const jwt_helpers = {
    genarate_token, verify_token
}