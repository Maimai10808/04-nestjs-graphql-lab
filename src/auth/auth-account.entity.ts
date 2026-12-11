import {
  Check,
  Column,
  Entity,
  JoinColumn,
  OneToOne,
  PrimaryColumn,
  Unique,
} from "typeorm";
import { UserEntity } from "../users/user.entity.js";

export enum Role {
  USER = "user",
  ADMIN = "admin",
}

@Entity("auth_accounts")
@Unique("UQ_auth_accounts_email", ["email"])
@Check("CK_auth_accounts_role", `"role" IN ('user', 'admin')`)
export class AuthAccountEntity {
  @PrimaryColumn("uuid", {
    name: "user_id",
    primaryKeyConstraintName: "PK_auth_accounts",
  })
  userId!: string;

  @OneToOne(() => UserEntity, { nullable: false, onDelete: "CASCADE" })
  @JoinColumn({
    name: "user_id",
    foreignKeyConstraintName: "FK_auth_accounts_user",
  })
  user!: UserEntity;

  @Column("varchar", { length: 254 })
  email!: string;

  @Column("varchar", { name: "password_hash", length: 161, select: false })
  passwordHash!: string;

  @Column("varchar", { length: 5, default: Role.USER })
  role!: Role;
}
