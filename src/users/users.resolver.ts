import { BadRequestException, ParseUUIDPipe, UseGuards } from "@nestjs/common";
import {
  Args,
  Context,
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
import { UsersPage, UsersPageArgs } from "./users-page.model.js";
import { getUserLoaders, type UsersContext } from "./users.loaders.js";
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

  @Query(() => UsersPage)
  async usersPage(@Args() args: UsersPageArgs): Promise<UsersPage> {
    const page = await this.usersService.findPage(
      args.first,
      args.after ?? undefined,
    );
    return {
      items: page.items.map(({ id, name }) => ({ id, name })),
      nextCursor: page.nextCursor,
    };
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
  profile(@Parent() user: User, @Context() context: UsersContext) {
    return getUserLoaders(context, this.usersService).profile.load(user.id);
  }

  @ResolveField(() => [Post])
  posts(@Parent() user: User, @Context() context: UsersContext) {
    return getUserLoaders(context, this.usersService).posts.load(user.id);
  }
}

@Resolver(() => Post)
export class PostsResolver {
  constructor(private readonly usersService: UsersService) {}

  @ResolveField(() => [Tag])
  tags(@Parent() post: Post, @Context() context: UsersContext) {
    return getUserLoaders(context, this.usersService).tags.load(post.id);
  }
}
