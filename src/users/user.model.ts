import { Field, ID, ObjectType } from "@nestjs/graphql";

@ObjectType()
export class Profile {
  @Field(() => String)
  displayName!: string;
}

@ObjectType()
export class Tag {
  @Field(() => ID)
  id!: string;

  @Field(() => String)
  name!: string;
}

@ObjectType()
export class Post {
  @Field(() => ID)
  id!: string;

  @Field(() => String)
  title!: string;

  @Field(() => [Tag])
  tags?: Tag[];
}

@ObjectType()
export class User {
  @Field(() => ID)
  id!: string;

  @Field(() => String)
  name!: string;

  @Field(() => Profile, { nullable: true })
  profile?: Profile | null;

  @Field(() => [Post])
  posts?: Post[];
}
