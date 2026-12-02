import type { Request, Response, NextFunction } from "express";

const global_error_handler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  let statusCode = err?.statusCode || 500;
  let message = err?.message || "Internal server error";

  if (err?.code === "23502") {
    statusCode = 400;
    message = `${err.column || "A required field"} is required`;
  } else if (err?.code === "22P02") {
    statusCode = 400;
    message = "Invalid input format";
  } else if (err?.code === "23505") {
    statusCode = 409;
    message = "Duplicate record already exists";
  }

  res.status(statusCode).json({
    success: false,
    message,
  });
};

export default global_error_handler;