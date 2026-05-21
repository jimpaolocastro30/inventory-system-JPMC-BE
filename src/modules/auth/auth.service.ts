import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { RoleName } from '../../enums/role-name.enum';
import { UserStatus } from '../../enums/user-status.enum';
import { RolesService } from '../roles/roles.service';
import { UsersService } from '../users/users.service';
import { LoginDto, RefreshTokenDto, RegisterDto } from './dto/auth.dto';
import { UserDocument } from '../users/schemas/user.schema';
import { RoleDocument } from '../roles/schemas/role.schema';

interface TokenPayload {
  sub: string;
  email: string;
  roleId: string;
  permissions: string[];
}

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private rolesService: RolesService,
    private jwtService: JwtService,
    private configService: ConfigService,
  ) {}

  async register(dto: RegisterDto) {
    const adminRole = await this.rolesService.findByName(RoleName.ADMIN);
    if (!adminRole) {
      throw new UnauthorizedException('Roles not initialized');
    }

    const user = await this.usersService.create({
      fullName: dto.fullName,
      email: dto.email,
      password: dto.password,
      roleId: String(adminRole._id),
      status: UserStatus.ACTIVE,
    });

    return this.buildAuthResponse(user);
  }

  async login(dto: LoginDto) {
    const user = await this.usersService.findByEmail(dto.email, true);
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    if (user.status !== UserStatus.ACTIVE) {
      throw new UnauthorizedException('Account is not active');
    }

    const isValid = await bcrypt.compare(dto.password, user.password);
    if (!isValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    return this.buildAuthResponse(user);
  }

  async refresh(dto: RefreshTokenDto) {
    let payload: TokenPayload;
    try {
      payload = await this.jwtService.verifyAsync<TokenPayload>(dto.refreshToken, {
        secret: this.configService.get<string>('jwt.refreshSecret'),
      });
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const isValid = await this.usersService.validateRefreshToken(
      payload.sub,
      dto.refreshToken,
    );
    if (!isValid) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const user = await this.usersService.findByEmail(payload.email);
    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    return this.buildAuthResponse(user);
  }

  async logout(userId: string) {
    await this.usersService.updateRefreshToken(userId, null);
    return { message: 'Logged out successfully' };
  }

  async getMe(userId: string) {
    const user = await this.usersService.findById(userId);
    const role = user.roleId as unknown as RoleDocument;

    return {
      id: String(user._id),
      fullName: user.fullName,
      email: user.email,
      role: role?.name,
      permissions: role?.permissions ?? [],
      warehouseId: user.warehouseId ? String(user.warehouseId) : undefined,
      status: user.status,
    };
  }

  private async buildAuthResponse(user: UserDocument) {
    const role = user.roleId as unknown as RoleDocument;
    const permissions = role?.permissions ?? [];

    const payload: TokenPayload = {
      sub: String(user._id),
      email: user.email,
      roleId: String(role?._id ?? user.roleId),
      permissions,
    };

    const accessToken = await this.jwtService.signAsync(payload, {
      secret: this.configService.get<string>('jwt.secret'),
      expiresIn: this.configService.get('jwt.expiresIn'),
    });

    const refreshToken = await this.jwtService.signAsync(payload, {
      secret: this.configService.get<string>('jwt.refreshSecret'),
      expiresIn: this.configService.get('jwt.refreshExpiresIn'),
    });

    await this.usersService.updateRefreshToken(String(user._id), refreshToken);

    return {
      accessToken,
      refreshToken,
      user: {
        id: String(user._id),
        fullName: user.fullName,
        email: user.email,
        role: role?.name,
        permissions,
      },
    };
  }
}
