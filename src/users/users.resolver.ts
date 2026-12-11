import { Query, Resolver } from "@nestjs/graphql";
import { User } from "./user.model.js";
import { UsersService } from "./users.service.js";

@Resolver(() => User)
export class UsersResolver {
  constructor(private readonly usersService: UsersService) {}

  @Query(() => [User], { name: "users" })
  async findAll(): Promise<User[]> {
    const users = await this.usersService.findAll();
    return users.map(({ id, name }) => ({ id, name }));
  }
}
