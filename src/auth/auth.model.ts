import type { IncomingMessage } from "node:http";
import {
  Field,
  ID,
  InputType,
  ObjectType,
  registerEnumType,
} from "@nestjs/graphql";
import { Transform } from "class-transformer";
import { IsEmail, IsString, Length, MaxLength } from "class-validator";
import { Role } from "./auth-account.entity.js";

registerEnumType(Role, { name: "Role" });

@InputType()
export class LoginInput {
  @Field(() => String)
  @Transform(({ value }) =>
    typeof value === "string" ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @Field(() => String)
  @IsString()
  @Length(1, 128)
  password!: string;
}

@ObjectType()
export class LoginResult {
  @Field(() => String)
  accessToken!: string;
}

@ObjectType()
export class Viewer {
  @Field(() => ID)
  id!: string;

  @Field(() => String)
  name!: string;

  @Field(() => Role)
  role!: Role;
}

export type AuthContext = {
  req: IncomingMessage & { viewer?: Viewer };
};
