/**
 * Custom HTTP error class carrying an explicit status code for Express error middleware.
 */

export class ApiError extends Error {
  public readonly statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.statusCode = statusCode;
  }
}
