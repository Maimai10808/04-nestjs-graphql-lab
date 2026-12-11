import {
  Column,
  Entity,
  Index,
  JoinColumn,
  JoinTable,
  ManyToMany,
  ManyToOne,
  OneToOne,
  PrimaryColumn,
  PrimaryGeneratedColumn,
} from "typeorm";
import { UserEntity } from "./user.entity.js";

@Entity("profiles")
export class ProfileEntity {
  @PrimaryColumn("uuid", {
    name: "user_id",
    primaryKeyConstraintName: "PK_profiles",
  })
  userId!: string;

  @OneToOne(() => UserEntity, { nullable: false, onDelete: "CASCADE" })
  @JoinColumn({ name: "user_id", foreignKeyConstraintName: "FK_profiles_user" })
  user!: UserEntity;

  @Column("varchar", { name: "display_name", length: 100 })
  displayName!: string;
}

@Entity("tags")
export class TagEntity {
  @PrimaryGeneratedColumn("uuid", { primaryKeyConstraintName: "PK_tags" })
  id!: string;

  @Column("varchar", { length: 50 })
  name!: string;
}

@Entity("posts")
@Index("IDX_posts_user_id", ["userId"])
export class PostEntity {
  @PrimaryGeneratedColumn("uuid", { primaryKeyConstraintName: "PK_posts" })
  id!: string;

  @Column("uuid", { name: "user_id" })
  userId!: string;

  @ManyToOne(() => UserEntity, { nullable: false, onDelete: "CASCADE" })
  @JoinColumn({ name: "user_id", foreignKeyConstraintName: "FK_posts_user" })
  user!: UserEntity;

  @Column("varchar", { length: 200 })
  title!: string;

  @ManyToMany(() => TagEntity)
  @JoinTable({
    name: "post_tags",
    joinColumn: {
      name: "post_id",
      foreignKeyConstraintName: "FK_post_tags_post",
    },
    inverseJoinColumn: {
      name: "tag_id",
      foreignKeyConstraintName: "FK_post_tags_tag",
    },
  })
  tags!: TagEntity[];
}
