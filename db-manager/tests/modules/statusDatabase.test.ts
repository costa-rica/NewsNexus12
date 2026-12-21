import {
  Article,
  ArticleApproved,
  ArticleIsRelevant,
  User,
  initModels,
  sequelize,
} from "@newsnexus/db-models";
import { getDatabaseStatus } from "../../src/modules/status";

// Runs against the database that globalSetup creates, because mocks cannot
// prove that the deletable count's SQL is right.
describe("Database status counts in Postgres", () => {
  const articleIds: number[] = [];
  let userId: number;

  async function createArticle(title: string, publishedDate: string): Promise<number> {
    const article = await Article.create({ title, publishedDate } as any);
    articleIds.push(article.id);
    return article.id;
  }

  beforeAll(async () => {
    initModels();
    const user = await User.create({
      username: "status-test",
      email: "status-test@example.com",
      password: "not-a-real-password",
    } as any);
    userId = user.id;
  });

  afterAll(async () => {
    await ArticleApproved.destroy({ where: { articleId: articleIds } });
    await ArticleIsRelevant.destroy({ where: { articleId: articleIds } });
    await Article.destroy({ where: { id: articleIds } });
    await User.destroy({ where: { id: userId } });
    await sequelize.close();
  });

  it("treats any relevance or approval row as protection", async () => {
    const before = await getDatabaseStatus();
    const old = "2000-01-01";
    const recent = new Date().toISOString().slice(0, 10);

    await createArticle("old unprotected", old);
    await createArticle("recent unprotected", recent);
    const relevant = await createArticle("old relevant", old);
    const irrelevant = await createArticle("old not relevant", old);
    const approved = await createArticle("old approved", old);
    const unapproved = await createArticle("old not approved", old);
    const both = await createArticle("old in both tables", old);

    await ArticleIsRelevant.bulkCreate([
      { userId, articleId: relevant, isRelevant: true },
      { userId, articleId: irrelevant, isRelevant: false },
      { userId, articleId: both, isRelevant: false },
    ] as any);
    await ArticleApproved.bulkCreate([
      { userId, articleId: approved, isApproved: true },
      { userId, articleId: unapproved, isApproved: false },
      { userId, articleId: both, isApproved: true },
      { userId, articleId: both, isApproved: false },
    ] as any);

    const after = await getDatabaseStatus();

    expect(after.totalArticles - before.totalArticles).toBe(7);
    expect(after.oldArticles - before.oldArticles).toBe(6);
    expect(after.deletableOldArticles - before.deletableOldArticles).toBe(1);
    expect(after.irrelevantArticles - before.irrelevantArticles).toBe(2);
    expect(after.approvedArticles - before.approvedArticles).toBe(3);
  });
});
