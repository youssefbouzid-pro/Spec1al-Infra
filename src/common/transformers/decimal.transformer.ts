import { ValueTransformer } from 'typeorm';

export class DecimalTransformer implements ValueTransformer {
  to(value?: number | null): number | null | undefined {
    return value;
  }

  from(value?: string | number | null): number | null {
    if (value === null || value === undefined) {
      return null;
    }
    return Number(value);
  }
}
