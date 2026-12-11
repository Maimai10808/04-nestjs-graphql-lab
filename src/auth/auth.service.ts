import { Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { InjectRepository } from "@nestjs/typeorm";
import { isUUID } from "class-validator";
import type { Repository } from "typeorm";
import { AuthAccountEntity } from "./auth-account.entity.js";
import type { LoginResult, Viewer } from "./auth.model.js";
import { verifyPassword } from "./password.js";

const dummyHash = `${"0".repeat(32)}:${"0".repeat(128)}`;

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(AuthAccountEntity)
    private readonly accounts: Repository<AuthAccountEntity>,
    private readonly jwt: JwtService,
  ) {}

  async login(email: string, password: string): Promise<LoginResult> {
    const account = await this.accounts.findOne({
      where: { email },
      select: { userId: true, passwordHash: true },
    });
    const verified = await verifyPassword(
      password,
      account?.passwordHash ?? dummyHash,
    );
    if (!account || !verified) {
      throw new UnauthorizedException("Invalid email or password.");
    }

    return { accessToken: await this.jwt.signAsync({ sub: account.userId }) };
  }

  async authenticate(token: string): Promise<Viewer> {
    let claims: { sub?: unknown; exp?: unknown };
    try {
      claims = await this.jwt.verifyAsync(token);
    } catch {
      throw new UnauthorizedException("Invalid or expired access token.");
    }

    if (
      typeof claims?.sub !== "string" ||
      !isUUID(claims.sub, "4") ||
      typeof claims.exp !== "number"
    ) {
      throw new UnauthorizedException("Invalid access token claims.");
    }

    const account = await this.accounts.findOne({
      where: { userId: claims.sub },
      relations: { user: true },
    });
    if (!account) {
      throw new UnauthorizedException("Account unavailable.");
    }

    return { id: account.userId, name: account.user.name, role: account.role };
  }
}
