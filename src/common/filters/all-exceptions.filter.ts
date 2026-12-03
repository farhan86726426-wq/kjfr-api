import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { QueryFailedError } from 'typeorm';
import { extractRequestMetadata } from '../decorators/request-meta.decorator';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    if (host.getType() !== 'http') {
      return;
    }

    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    const meta = extractRequestMetadata(request);

    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Internal server error';
    let errors: unknown[] = [];

    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      if (typeof exceptionResponse === 'string') {
        message = exceptionResponse;
      } else if (
        typeof exceptionResponse === 'object' &&
        exceptionResponse !== null
      ) {
        const resObj = exceptionResponse as Record<string, unknown>;
        if (Array.isArray(resObj.message)) {
          message = 'Validation failed';
          errors = resObj.message;
        } else if (typeof resObj.message === 'string') {
          message = resObj.message;
        }
        if (Array.isArray(resObj.errors)) {
          errors = resObj.errors;
        }
      }
    } else if (exception instanceof QueryFailedError) {
      // Never leak internal database details or SQL queries
      const driverError = exception.driverError as { code?: string } | undefined;
      if (driverError?.code === '23505') {
        statusCode = HttpStatus.CONFLICT;
        message = 'A record with the provided unique identifier already exists';
      } else if (driverError?.code === '23503') {
        statusCode = HttpStatus.BAD_REQUEST;
        message = 'Referenced resource does not exist';
      } else {
        statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
        message = 'A database error occurred while processing your request';
      }
      this.logger.error(
        `Database error [${meta.requestId}] ${meta.httpMethod} ${meta.endpoint}`,
        exception.message,
      );
    } else if (exception instanceof Error) {
      this.logger.error(
        `Unhandled error [${meta.requestId}] ${meta.httpMethod} ${meta.endpoint}: ${exception.message}`,
        exception.stack,
      );
    }

    if (statusCode === HttpStatus.UNAUTHORIZED || statusCode === HttpStatus.FORBIDDEN) {
      this.logger.warn(
        `Security event status=${statusCode} requestId=${meta.requestId} ip=${meta.ipAddress} method=${meta.httpMethod} endpoint=${meta.endpoint}`,
      );
    }

    response.status(statusCode).json({
      success: false,
      message,
      errors,
    });
  }
}
