import { Query, Resolver } from "@nestjs/graphql";
import { User } from "./user.model.js";
import { UsersService } from "./users.service.js";

@Resolver(() => User)
export class UsersResolver {
  constructor(private readonly usersService: UsersService) {}

  @Query(() => [User], { name: "users" })
  findAll(): User[] {
    return this.usersService.findAll();
  }
}
