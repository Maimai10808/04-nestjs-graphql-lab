import { Field, InputType, PartialType } from "@nestjs/graphql";
import { Transform } from "class-transformer";
import { IsString, Length } from "class-validator";

@InputType()
export class CreateUserInput {
  @Field(() => String)
  @Transform(
    ({ value }) => (typeof value === "string" ? value.trim() : value),
    {
      toClassOnly: true,
    },
  )
  @IsString()
  @Length(1, 100)
  name!: string;
}

@InputType()
export class UpdateUserInput extends PartialType(CreateUserInput, {
  skipNullProperties: false,
}) {}
