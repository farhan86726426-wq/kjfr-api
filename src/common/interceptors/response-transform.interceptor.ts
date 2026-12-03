import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { ServiceResult } from '../dto/api-response.dto';

function isServiceResult(value: unknown): value is ServiceResult<unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    'data' in value &&
    ('meta' in value || 'message' in value)
  );
}

@Injectable()
export class ResponseTransformInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== 'http') {
      return next.handle();
    }

    return next.handle().pipe(
      map((payload) => {
        if (
          typeof payload === 'object' &&
          payload !== null &&
          'success' in payload
        ) {
          return payload;
        }

        if (isServiceResult(payload)) {
          return {
            success: true,
            message: payload.message || 'Operation completed successfully',
            data: payload.data,
            meta: payload.meta ?? null,
          };
        }

        return {
          success: true,
          message: 'Data retrieved successfully',
          data: payload ?? null,
          meta: null,
        };
      }),
    );
  }
}
