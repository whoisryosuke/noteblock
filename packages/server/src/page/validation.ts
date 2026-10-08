import { BadRequestException } from '@nestjs/common';
import type { ZodType } from 'zod';

/**
 * Parse unknown input with a shared zod schema, throwing a 400 with
 * per-field messages on failure (P1.3: invalid input → 4xx).
 */
export function parseOrThrow<T>(schema: ZodType<T>, data: unknown): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    const issues = result.error.issues.map((issue) => {
      const path = issue.path.join('.') || '(root)';
      return `${path}: ${issue.message}`;
    });
    throw new BadRequestException({ message: 'Invalid input', issues });
  }
  return result.data;
}
