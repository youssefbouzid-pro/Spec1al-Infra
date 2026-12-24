import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { UsersService, SafeUser } from '../users/users.service';
import { UserRole } from '../common/enums/user-role.enum';
import {
  ChangePasswordDto,
  LoginDto,
  RegisterDto,
  UpdateProfileDto,
} from './dto/auth.dto';

export interface AuthTokenResponse {
  accessToken: string;
  tokenType: 'Bearer';
  expiresIn: string;
  user: SafeUser;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async registerInitialAdmin(dto: RegisterDto): Promise<AuthTokenResponse> {
    const existing = await this.usersService.count();
    if (existing > 0) {
      throw new ConflictException(
        'Initial administrator already exists. Sign in and use the users API to create more accounts.',
      );
    }
    const user = await this.usersService.createInitialAdmin({
      email: dto.email,
      password: dto.password,
      fullName: dto.fullName,
      role: UserRole.ADMIN,
    });
    return this.buildTokenResponse(user);
  }

  async login(dto: LoginDto): Promise<AuthTokenResponse> {
    const user = await this.usersService.findByEmailWithPassword(dto.email);
    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }
    const valid = await this.usersService.verifyPassword(dto.password, user.password);
    if (!valid) {
      throw new UnauthorizedException('Invalid email or password');
    }
    const { password: _password, ...safeUser } = user;
    return this.buildTokenResponse(safeUser);
  }

  getProfile(userId: number): Promise<SafeUser> {
    return this.usersService.findById(userId);
  }

  updateProfile(userId: number, dto: UpdateProfileDto): Promise<SafeUser> {
    return this.usersService.updateProfile(userId, dto);
  }

  async changePassword(
    userId: number,
    dto: ChangePasswordDto,
  ): Promise<void> {
    const user = await this.usersService.findByIdWithPassword(userId);
    const valid = await this.usersService.verifyPassword(
      dto.currentPassword,
      user.password,
    );
    if (!valid) {
      throw new BadRequestException('Current password is incorrect');
    }
    if (await this.usersService.verifyPassword(dto.newPassword, user.password)) {
      throw new BadRequestException(
        'New password must be different from the current password',
      );
    }
    await this.usersService.setPassword(userId, dto.newPassword);
  }

  private buildTokenResponse(user: SafeUser): AuthTokenResponse {
    const expiresIn = this.configService.get<string>('JWT_EXPIRES_IN', '1h');
    const accessToken = this.jwtService.sign({
      sub: user.id,
      email: user.email,
      role: user.role,
    });
    return {
      accessToken,
      tokenType: 'Bearer',
      expiresIn,
      user,
    };
  }
}
