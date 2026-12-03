/**
 * @hookform/resolvers + zod bridge. Centralized so screens import
 * from one place and we can swap validator libs later.
 */
import { zodResolver } from '@hookform/resolvers/zod';
import type { FieldValues, Resolver } from 'react-hook-form';
import { z, type ZodTypeAny } from 'zod';

export function formResolver<T extends ZodTypeAny>(
  schema: T,
): Resolver<z.infer<T> extends FieldValues ? z.infer<T> : FieldValues> {
  return zodResolver(schema) as unknown as Resolver<
    z.infer<T> extends FieldValues ? z.infer<T> : FieldValues
  >;
}

export { z };
