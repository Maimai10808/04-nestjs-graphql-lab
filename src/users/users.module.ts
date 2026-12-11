import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { PostEntity, ProfileEntity } from "./user-relations.entity.js";
import { UserEntity } from "./user.entity.js";
import { PostsResolver, UsersResolver } from "./users.resolver.js";
import { UsersService } from "./users.service.js";

@Module({
  imports: [TypeOrmModule.forFeature([UserEntity, ProfileEntity, PostEntity])],
  providers: [UsersResolver, PostsResolver, UsersService],
})
export class UsersModule {}
