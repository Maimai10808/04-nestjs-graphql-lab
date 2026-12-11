import {
  type CanActivate,
  createParamDecorator,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
  SetMetadata,
  UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { GqlExecutionContext } from "@nestjs/graphql";
import { Role } from "./auth-account.entity.js";
import type { AuthContext } from "./auth.model.js";
import { AuthService } from "./auth.service.js";

const rolesKey = "graphql-lab:roles";

function getRequest(context: ExecutionContext) {
  return GqlExecutionContext.create(context).getContext<AuthContext>().req;
}

export const Roles = (...roles: Role[]) => SetMetadata(rolesKey, roles);

export const CurrentViewer = createParamDecorator(
  (_data: unknown, context: ExecutionContext) => getRequest(context).viewer,
);

@Injectable()
export class GqlAuthGuard implements CanActivate {
  constructor(private readonly auth: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = getRequest(context);
    if (request.viewer) {
      return true;
    }

    const token = /^Bearer (\S+)$/i.exec(
      request.headers.authorization ?? "",
    )?.[1];
    if (!token) {
      throw new UnauthorizedException("Bearer token required.");
    }

    request.viewer = await this.auth.authenticate(token);
    return true;
  }
}

@Injectable()
export class GqlRolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const roles = this.reflector.getAllAndOverride<Role[]>(rolesKey, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!roles?.length) {
      return true;
    }

    const viewer = getRequest(context).viewer;
    if (!viewer) {
      throw new UnauthorizedException("Authentication required.");
    }
    if (!roles.includes(viewer.role)) {
      throw new ForbiddenException("Insufficient role.");
    }
    return true;
  }
}
