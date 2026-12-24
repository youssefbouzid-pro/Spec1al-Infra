import { ConfigService } from '@nestjs/config';
import { JwtModuleOptions } from '@nestjs/jwt';

export function buildJwtOptions(config: ConfigService): JwtModuleOptions {
  const expiresIn = config.get<string>('JWT_EXPIRES_IN', '1h');
  return {
    secret: config.getOrThrow<string>('JWT_SECRET'),
    signOptions: {
      expiresIn: expiresIn as any,
      issuer: config.get<string>('JWT_ISSUER', 'spec1al-infra'),
    },
  };
}
