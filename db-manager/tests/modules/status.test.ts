import { Op } from "sequelize";

// Mock @newsnexus/db-models before importing the module under test
jest.mock("@newsnexus/db-models", () => ({
  Article: {
    count: jest.fn(),
  },
  ArticleApproved: {
    findAll: jest.fn(),
    count: jest.fn(),
  },
  ArticleIsRelevant: {
    findAll: jest.fn(),
    count: jest.fn(),
  },
}));

import {
  Article,
  ArticleApproved,
  ArticleIsRelevant,
} from "@newsnexus/db-models";
import { getDatabaseStatus } from "../../src/modules/status";

describe("Database status module", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("getDatabaseStatus()", () => {
    it("returns correct counts when database has articles, relevant, and approved records", async () => {
      // Mock Article.count (first call - total articles)
      // Mock Article.count (second call - old articles)
      // Mock Article.count (third call - deletable old articles)
      (Article.count as jest.Mock)
        .mockResolvedValueOnce(100) // totalArticles
        .mockResolvedValueOnce(30) // oldArticles
        .mockResolvedValueOnce(20); // deletableOldArticles

      // Mock ArticleIsRelevant.count
      (ArticleIsRelevant.count as jest.Mock).mockResolvedValue(10); // irrelevantArticles

      // Mock ArticleApproved.count
      (ArticleApproved.count as jest.Mock).mockResolvedValue(5); // approvedArticles

      const result = await getDatabaseStatus();

      expect(result.totalArticles).toBe(100);
      expect(result.irrelevantArticles).toBe(10);
      expect(result.approvedArticles).toBe(5);
      expect(result.oldArticles).toBe(30);
      expect(result.deletableOldArticles).toBe(20);
      expect(result.cutoffDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    });

    it("returns zero counts when all tables are empty", async () => {
      // Mock empty results
      (Article.count as jest.Mock).mockResolvedValue(0);
      (ArticleIsRelevant.count as jest.Mock).mockResolvedValue(0);
      (ArticleApproved.count as jest.Mock).mockResolvedValue(0);

      const result = await getDatabaseStatus();

      expect(result.totalArticles).toBe(0);
      expect(result.irrelevantArticles).toBe(0);
      expect(result.approvedArticles).toBe(0);
      expect(result.oldArticles).toBe(0);
      expect(result.deletableOldArticles).toBe(0);
    });

    it("excludes protected articles in SQL without loading their ids", async () => {
      (Article.count as jest.Mock)
        .mockResolvedValueOnce(100) // totalArticles
        .mockResolvedValueOnce(50) // oldArticles
        .mockResolvedValueOnce(46); // deletableOldArticles
      (ArticleIsRelevant.count as jest.Mock).mockResolvedValue(0);
      (ArticleApproved.count as jest.Mock).mockResolvedValue(0);

      const result = await getDatabaseStatus();

      const conditions = (Article.count as jest.Mock).mock.calls[2][0].where[Op.and];
      const sql = conditions
        .map((condition: { val?: string }) => condition.val ?? "")
        .join(" ");
      expect(sql).toContain('NOT EXISTS (SELECT 1 FROM "ArticleIsRelevants"');
      expect(sql).toContain('NOT EXISTS (SELECT 1 FROM "ArticleApproveds"');
      expect(ArticleIsRelevant.findAll).not.toHaveBeenCalled();
      expect(ArticleApproved.findAll).not.toHaveBeenCalled();
      expect(result.deletableOldArticles).toBe(46);
    });

    it("uses the default 180-day threshold when no argument is passed", async () => {
      (Article.count as jest.Mock).mockResolvedValue(0);
      (ArticleIsRelevant.count as jest.Mock).mockResolvedValue(0);
      (ArticleApproved.count as jest.Mock).mockResolvedValue(0);

      const result = await getDatabaseStatus();

      // Calculate expected cutoff date (180 days ago)
      const expectedCutoff = new Date();
      expectedCutoff.setDate(expectedCutoff.getDate() - 180);
      const expectedCutoffString = expectedCutoff.toISOString().slice(0, 10);

      expect(result.cutoffDate).toBe(expectedCutoffString);
    });

    it("uses a custom threshold when a daysOldThreshold argument is provided", async () => {
      (Article.count as jest.Mock).mockResolvedValue(0);
      (ArticleIsRelevant.count as jest.Mock).mockResolvedValue(0);
      (ArticleApproved.count as jest.Mock).mockResolvedValue(0);

      const customThreshold = 90;
      const result = await getDatabaseStatus(customThreshold);

      // Calculate expected cutoff date (90 days ago)
      const expectedCutoff = new Date();
      expectedCutoff.setDate(expectedCutoff.getDate() - customThreshold);
      const expectedCutoffString = expectedCutoff.toISOString().slice(0, 10);

      expect(result.cutoffDate).toBe(expectedCutoffString);
    });

    it("returns a cutoffDate string in YYYY-MM-DD format", async () => {
      (Article.count as jest.Mock).mockResolvedValue(0);
      (ArticleIsRelevant.count as jest.Mock).mockResolvedValue(0);
      (ArticleApproved.count as jest.Mock).mockResolvedValue(0);

      const result = await getDatabaseStatus();

      // Check format YYYY-MM-DD
      expect(result.cutoffDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);

      // Verify it's a valid date
      const parsedDate = new Date(result.cutoffDate);
      expect(parsedDate).toBeInstanceOf(Date);
      expect(isNaN(parsedDate.getTime())).toBe(false);
    });

    it("calls ArticleIsRelevant.count with correct parameters for irrelevant articles", async () => {
      (Article.count as jest.Mock).mockResolvedValue(0);
      (ArticleIsRelevant.count as jest.Mock).mockResolvedValue(0);
      (ArticleApproved.count as jest.Mock).mockResolvedValue(0);

      await getDatabaseStatus();

      expect(ArticleIsRelevant.count).toHaveBeenCalledWith({
        where: { isRelevant: false },
        distinct: true,
        col: "articleId",
      });
    });

    it("calls ArticleApproved.count with correct parameters for approved articles", async () => {
      (Article.count as jest.Mock).mockResolvedValue(0);
      (ArticleIsRelevant.count as jest.Mock).mockResolvedValue(0);
      (ArticleApproved.count as jest.Mock).mockResolvedValue(0);

      await getDatabaseStatus();

      expect(ArticleApproved.count).toHaveBeenCalledWith({
        distinct: true,
        col: "articleId",
      });
    });
  });
});
