import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import type { Repository } from "typeorm";
import { PostEntity, ProfileEntity, TagEntity } from "./user-relations.entity.js";
import { UserEntity } from "./user.entity.js";

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly usersRepository: Repository<UserEntity>,
    @InjectRepository(ProfileEntity)
    private readonly profilesRepository: Repository<ProfileEntity>,
    @InjectRepository(PostEntity)
    private readonly postsRepository: Repository<PostEntity>,
  ) {}

  findAll() {
    return this.usersRepository.find({ order: { id: "ASC" } });
  }

  findProfile(userId: string) {
    return this.profilesRepository.findOneBy({ userId });
  }

  findPosts(userId: string) {
    return this.postsRepository.find({ where: { userId }, order: { id: "ASC" } });
  }

  async findPostTags(postId: string) {
    const tags = await this.postsRepository
      .createQueryBuilder()
      .relation(PostEntity, "tags")
      .of(postId)
      .loadMany<TagEntity>();

    return tags.sort((left, right) => left.id.localeCompare(right.id));
  }
}
