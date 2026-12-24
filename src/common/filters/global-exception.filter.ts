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

interface ErrorResponseBody {
  statusCode: number;
  message: string | string[];
  error: string;
  path: string;
  timestamp: string;
}

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message: string | string[] = 'Internal server error';
    let error = 'Internal Server Error';

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const exceptionResponse = exception.getResponse();
      if (typeof exceptionResponse === 'string') {
        message = exceptionResponse;
        error = exception.name.replace('Exception', '');
      } else if (typeof exceptionResponse === 'object' && exceptionResponse) {
        const body = exceptionResponse as Record<string, unknown>;
        if (Array.isArray(body.message)) {
          message = body.message.map(String);
        } else if (typeof body.message === 'string') {
          message = body.message;
        }
        if (typeof body.error === 'string') {
          error = body.error;
        }
      }
    } else if (exception instanceof QueryFailedError) {
      const driverError = exception.driverError as { code?: string } | undefined;
      const code = driverError?.code;
      switch (code) {
        case 'ER_DUP_ENTRY':
          status = HttpStatus.CONFLICT;
          message = 'A resource with the same unique value already exists';
          error = 'Conflict';
          break;
        case 'ER_NO_REFERENCED_ROW_2':
          status = HttpStatus.BAD_REQUEST;
          message = 'Referenced resource does not exist';
          error = 'Bad Request';
          break;
        case 'ER_ROW_IS_REFERENCED_2':
          status = HttpStatus.CONFLICT;
          message = 'Resource is still referenced by other resources';
          error = 'Conflict';
          break;
        case 'ER_BAD_NULL_ERROR':
        case 'ER_NO_DEFAULT_FOR_FIELD':
          status = HttpStatus.BAD_REQUEST;
          message = 'A required value is missing';
          error = 'Bad Request';
          break;
        case 'ER_DATA_TOO_LONG':
          status = HttpStatus.BAD_REQUEST;
          message = 'A provided value is too long';
          error = 'Bad Request';
          break;
        default:
          this.logger.error(
            `Database error (${code ?? 'unknown'}): ${exception.message}`,
          );
      }
    } else {
      this.logger.error(
        `Unhandled exception: ${exception instanceof Error ? exception.message : String(exception)}`,
        exception instanceof Error ? exception.stack : undefined,
      );
    }

    const body: ErrorResponseBody = {
      statusCode: status,
      message,
      error,
      path: request.url,
      timestamp: new Date().toISOString(),
    };
    response.status(status).json(body);
  }
}
