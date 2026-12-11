import { Module, UseGuards } from "@nestjs/common";
import { Args, Mutation, Query, Resolver } from "@nestjs/graphql";
import { JwtModule } from "@nestjs/jwt";
import { TypeOrmModule } from "@nestjs/typeorm";
import { AuthAccountEntity } from "./auth-account.entity.js";
import { CurrentViewer, GqlAuthGuard, GqlRolesGuard } from "./auth.guards.js";
import { LoginInput, LoginResult, Viewer } from "./auth.model.js";
import { AuthService } from "./auth.service.js";

@Resolver()
class AuthResolver {
  constructor(private readonly auth: AuthService) {}

  @Mutation(() => LoginResult)
  login(@Args("input") input: LoginInput) {
    return this.auth.login(input.email, input.password);
  }

  @Query(() => Viewer)
  @UseGuards(GqlAuthGuard)
  me(@CurrentViewer() viewer: Viewer): Viewer {
    return viewer;
  }
}

@Module({
  imports: [
    TypeOrmModule.forFeature([AuthAccountEntity]),
    JwtModule.registerAsync({
      useFactory: () => {
        const secret = process.env.JWT_SECRET;
        if (!secret || Buffer.byteLength(secret) < 32) {
          throw new Error("JWT_SECRET must contain at least 32 bytes.");
        }
        const issuer = "graphql-lab";
        const audience = "graphql-lab";
        return {
          secret,
          signOptions: {
            algorithm: "HS256",
            issuer,
            audience,
            expiresIn: "15m",
          },
          verifyOptions: { algorithms: ["HS256"], issuer, audience },
        };
      },
    }),
  ],
  providers: [AuthResolver, AuthService, GqlAuthGuard, GqlRolesGuard],
  exports: [AuthService, GqlAuthGuard, GqlRolesGuard],
})
export class AuthModule {}
