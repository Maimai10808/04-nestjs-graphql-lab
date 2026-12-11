import DataLoader from "dataloader";
import type { AuthContext } from "../auth/auth.model.js";
import type {
  PostEntity,
  ProfileEntity,
  TagEntity,
} from "./user-relations.entity.js";
import type { UsersService } from "./users.service.js";

function createUserLoaders(users: UsersService) {
  return {
    profile: new DataLoader<string, ProfileEntity | null>(async (userIds) => {
      const profiles = await users.findProfiles(userIds);
      const byUser = new Map(
        profiles.map((profile) => [profile.userId, profile]),
      );
      return userIds.map((id) => byUser.get(id) ?? null);
    }),
    posts: new DataLoader<string, PostEntity[]>(async (userIds) => {
      const posts = await users.findPostsByUserIds(userIds);
      const byUser = new Map<string, PostEntity[]>();
      for (const post of posts) {
        const group = byUser.get(post.userId);
        if (group) {
          group.push(post);
        } else {
          byUser.set(post.userId, [post]);
        }
      }
      return userIds.map((id) => byUser.get(id) ?? []);
    }),
    tags: new DataLoader<string, TagEntity[]>(async (postIds) => {
      const posts = await users.findPostsWithTags(postIds);
      const byPost = new Map(posts.map((post) => [post.id, post.tags]));
      return postIds.map((id) => byPost.get(id) ?? []);
    }),
  };
}

export type UsersContext = AuthContext & {
  userLoaders?: ReturnType<typeof createUserLoaders>;
};

export function getUserLoaders(context: UsersContext, users: UsersService) {
  return (context.userLoaders ??= createUserLoaders(users));
}
