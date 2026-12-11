import assert from "node:assert/strict";
import { before, test } from "node:test";

const endpoint =
  process.env.TEST_GRAPHQL_URL ?? "http://127.0.0.1:3104/graphql";
const page = `query ($first: Int!, $after: ID) {
  usersPage(first: $first, after: $after) { items { id name } nextCursor }
}`;

let token;

async function graphql(query, variables = {}, bearer) {
  const headers = { "Content-Type": "application/json" };
  if (bearer) headers.Authorization = `Bearer ${bearer}`;

  const response = await fetch(endpoint, {
    method: "POST",
    headers,
    body: JSON.stringify({ query, variables }),
  });
  assert.equal(response.status, 200);
  return response.json();
}

before(async () => {
  const result = await graphql(
    `
      mutation ($input: LoginInput!) {
        login(input: $input) {
          accessToken
        }
      }
    `,
    { input: { email: "drew@example.test", password: "Drew-Lab-Password-06" } },
  );
  token = result.data?.login?.accessToken;
  assert.ok(token, JSON.stringify(result.errors));
});

test("follows the cursor to the last page, then returns an empty page", async () => {
  const first = (await graphql(page, { first: 1 }, token)).data.usersPage;
  assert.equal(first.items.length, 1);
  assert.equal(first.items[0].name, "Nina");
  assert.equal(first.nextCursor, first.items[0].id);

  const second = (
    await graphql(page, { first: 1, after: first.nextCursor }, token)
  ).data.usersPage;
  assert.equal(second.items.length, 1);
  assert.equal(second.items[0].name, "Drew");
  assert.notEqual(first.items[0].id, second.items[0].id);
  assert.equal(second.nextCursor, null);

  const last = (
    await graphql(page, { first: 1, after: second.items[0].id }, token)
  ).data.usersPage;
  assert.deepEqual(last, { items: [], nextCursor: null });
});

test("rejects unauthenticated requests and invalid page arguments", async () => {
  const unauthenticated = await graphql(page, { first: 1 });
  assert.equal(unauthenticated.errors[0].extensions.code, "UNAUTHENTICATED");

  for (const args of [
    { first: 0 },
    { first: 51 },
    { first: 1, after: "invalid" },
  ]) {
    const result = await graphql(page, args, token);
    assert.equal(result.errors[0].extensions.code, "BAD_REQUEST");
  }
});

test("loads nested values, repeated fields, and empty relations", async () => {
  const query = `{
    usersPage(first: 2) {
      items {
        name
        profile { displayName }
        posts { title tags { name } again: tags { name } }
      }
    }
  }`;
  const result = await graphql(query, {}, token);
  assert.equal(result.errors, undefined);
  const [nina, drew] = result.data.usersPage.items;

  assert.equal(nina.name, "Nina");
  assert.deepEqual(nina.profile, { displayName: "Nina Chen" });
  assert.equal(nina.posts.length, 2);
  assert.deepEqual(
    nina.posts[0].tags.map((tag) => tag.name),
    ["GraphQL", "PostgreSQL"],
  );
  assert.deepEqual(
    nina.posts[1].tags.map((tag) => tag.name),
    ["PostgreSQL"],
  );
  for (const post of nina.posts) assert.deepEqual(post.tags, post.again);
  assert.deepEqual(drew, { name: "Drew", profile: null, posts: [] });
});
