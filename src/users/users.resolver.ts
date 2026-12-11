import { BadRequestException, ParseUUIDPipe, UseGuards } from "@nestjs/common";
import {
  Args,
  ID,
  Mutation,
  Parent,
  Query,
  ResolveField,
  Resolver,
} from "@nestjs/graphql";
import { Role } from "../auth/auth-account.entity.js";
import { GqlAuthGuard, GqlRolesGuard, Roles } from "../auth/auth.guards.js";
import { CreateUserInput, UpdateUserInput } from "./user.input.js";
import { Post, Profile, Tag, User } from "./user.model.js";
import { UsersService } from "./users.service.js";

@Resolver(() => User)
@UseGuards(GqlAuthGuard, GqlRolesGuard)
export class UsersResolver {
  constructor(private readonly usersService: UsersService) {}

  @Query(() => [User], { name: "users" })
  async findAll(): Promise<User[]> {
    const users = await this.usersService.findAll();
    return users.map(({ id, name }) => ({ id, name }));
  }

  @Mutation(() => User)
  @Roles(Role.ADMIN)
  createUser(@Args("input") input: CreateUserInput) {
    return this.usersService.create(input.name);
  }

  @Mutation(() => User)
  @Roles(Role.ADMIN)
  updateUser(
    @Args("id", { type: () => ID }, new ParseUUIDPipe({ version: "4" }))
    id: string,
    @Args("input") input: UpdateUserInput,
  ) {
    if (input.name === undefined) {
      throw new BadRequestException("Provide a name to update.");
    }

    return this.usersService.update(id, input.name);
  }

  @Mutation(() => Boolean)
  @Roles(Role.ADMIN)
  removeUser(
    @Args("id", { type: () => ID }, new ParseUUIDPipe({ version: "4" }))
    id: string,
  ) {
    return this.usersService.remove(id);
  }

  @ResolveField(() => Profile, { nullable: true })
  profile(@Parent() user: User) {
    return this.usersService.findProfile(user.id);
  }

  @ResolveField(() => [Post])
  posts(@Parent() user: User) {
    return this.usersService.findPosts(user.id);
  }
}

@Resolver(() => Post)
export class PostsResolver {
  constructor(private readonly usersService: UsersService) {}

  @ResolveField(() => [Tag])
  tags(@Parent() post: Post) {
    return this.usersService.findPostTags(post.id);
  }
}
