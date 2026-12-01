import type { Response } from "express";

type TResponse<T> = {
  statusCode: number;
  success: boolean;
  message: string;
  data?: T;
  error?: unknown;
  errors?: { field: string; message: string }[];
};

const sendResponse = <T>(res: Response, response: TResponse<T>) => {
  return res.status(response.statusCode).json({
    success: response.success,
    message: response.message,
    data: response.data,
    error: response.error,
    errors: response.errors,
  });
};

export default sendResponse;
