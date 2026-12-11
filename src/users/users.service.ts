import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { In, MoreThan, type Repository } from "typeorm";
import { PostEntity, ProfileEntity } from "./user-relations.entity.js";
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

  async findPage(first: number, after?: string) {
    const rows = await this.usersRepository.find({
      where: after ? { id: MoreThan(after) } : {},
      order: { id: "ASC" },
      take: first + 1,
    });

    return {
      items: rows.slice(0, first),
      nextCursor: rows.length > first ? rows[first - 1].id : null,
    };
  }

  async create(name: string) {
    const user = this.usersRepository.create({ name });
    const saved = await this.usersRepository.save(user);
    return { id: saved.id, name: saved.name };
  }

  async update(id: string, name: string) {
    const result = await this.usersRepository.update(id, { name });
    if (result.affected !== 1) {
      throw new NotFoundException("User not found.");
    }
    return { id, name };
  }

  async remove(id: string) {
    const result = await this.usersRepository.delete(id);
    return result.affected === 1;
  }

  findProfiles(userIds: readonly string[]) {
    return this.profilesRepository.findBy({ userId: In(userIds) });
  }

  findPostsByUserIds(userIds: readonly string[]) {
    return this.postsRepository.find({
      where: { userId: In(userIds) },
      order: { id: "ASC" },
    });
  }

  findPostsWithTags(postIds: readonly string[]) {
    return this.postsRepository.find({
      where: { id: In(postIds) },
      relations: { tags: true },
      order: { tags: { id: "ASC" } },
    });
  }
}
