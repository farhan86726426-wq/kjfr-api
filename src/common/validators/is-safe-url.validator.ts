import {
  registerDecorator,
  ValidationArguments,
  ValidationOptions,
} from 'class-validator';

export interface SafeUrlOptions {
  allowRelative?: boolean;
}

export function isValidSafeUrl(
  value: unknown,
  options: SafeUrlOptions = {},
): boolean {
  if (typeof value !== 'string') {
    return false;
  }

  const trimmed = value.trim();
  if (!trimmed || /[\s\u0000-\u001f]/.test(trimmed)) {
    return false;
  }

  if (options.allowRelative && trimmed.startsWith('/')) {
    // Disallow protocol-relative URLs like //evil.com
    return !trimmed.startsWith('//');
  }

  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function IsSafeUrl(
  options: SafeUrlOptions = { allowRelative: true },
  validationOptions?: ValidationOptions,
) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'isSafeUrl',
      target: object.constructor,
      propertyName,
      constraints: [options],
      options: validationOptions,
      validator: {
        validate(value: unknown, args: ValidationArguments) {
          const opts = (args.constraints[0] || {}) as SafeUrlOptions;
          return isValidSafeUrl(value, opts);
        },
        defaultMessage(args: ValidationArguments) {
          const opts = (args.constraints[0] || {}) as SafeUrlOptions;
          return opts.allowRelative
            ? `${args.property} must be a valid http(s) URL or relative path starting with /`
            : `${args.property} must be a valid http(s) URL`;
        },
      },
    });
  };
}
