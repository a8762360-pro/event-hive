import type { RequestHandler } from "express";
import type { JwtPayload } from "jsonwebtoken";
import { jwt_helpers } from "../utils/jwt_helpers";

const verify_token: RequestHandler = async (req, res, next) => {
  const auth_header = req.headers.authorization;

  if (!auth_header) {
    res.status(401).json({
      success: false,
      message: "unauthorized access",
    });
    return;
  }

  try {
    const token = auth_header.startsWith("Bearer ")
      ? auth_header.split(" ")[1]
      : auth_header;

    if (!token) {
      res.status(401).json({
        success: false,
        message: "unauthorized access",
      });
      return;
    }

    const decoded = jwt_helpers.verify_token(token);
    req.user = decoded as JwtPayload;
    next();
  } catch (error: any) {
    res.status(401).json({
      success: false,
      message: "unauthorized access",
    });
    return;
  }
};

const authorizes_roles = (...roles: string[]): RequestHandler => {
  return (req, res, next) => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: "unauthorized access",
      });
      return;
    }

    if (!roles.includes(req.user.role)) {
      res.status(403).json({
        success: false,
        message: "Forbidden: you do not have permission",
      });
      return;
    }

    next();
  };
};

export const auth = { verify_token, authorizes_roles };