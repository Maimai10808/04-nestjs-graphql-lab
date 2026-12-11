import { ArgsType, Field, ID, Int, ObjectType } from "@nestjs/graphql";
import { IsInt, IsOptional, IsUUID, Max, Min } from "class-validator";
import { User } from "./user.model.js";

@ArgsType()
export class UsersPageArgs {
  @Field(() => Int, { defaultValue: 10 })
  @IsInt()
  @Min(1)
  @Max(50)
  first!: number;

  @Field(() => ID, { nullable: true })
  @IsOptional()
  @IsUUID("4")
  after?: string | null;
}

@ObjectType()
export class UsersPage {
  @Field(() => [User])
  items!: User[];

  @Field(() => ID, { nullable: true })
  nextCursor!: string | null;
}
