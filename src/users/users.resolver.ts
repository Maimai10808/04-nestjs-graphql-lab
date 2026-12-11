import { Parent, Query, ResolveField, Resolver } from "@nestjs/graphql";
import { Post, Profile, Tag, User } from "./user.model.js";
import { UsersService } from "./users.service.js";

@Resolver(() => User)
export class UsersResolver {
  constructor(private readonly usersService: UsersService) {}

  @Query(() => [User], { name: "users" })
  async findAll(): Promise<User[]> {
    const users = await this.usersService.findAll();
    return users.map(({ id, name }) => ({ id, name }));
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
