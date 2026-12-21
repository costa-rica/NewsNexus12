import { literal, Op } from "sequelize";
import {
  Article,
  ArticleApproved,
  ArticleIsRelevant,
} from "@newsnexus/db-models";
import { DatabaseStatus } from "../types/status";

function toDateOnly(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export async function getDatabaseStatus(
  daysOldThreshold = 180,
): Promise<DatabaseStatus> {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - daysOldThreshold);
  const cutoffDateOnly = toDateOnly(cutoffDate);

  // Any relevance or approval row protects an article, whatever its flag says.
  // Postgres does the matching, so protected ids are never loaded into memory.
  const deletableConditions = [
    { publishedDate: { [Op.lt]: cutoffDateOnly } },
    literal(
      'NOT EXISTS (SELECT 1 FROM "ArticleIsRelevants" AS "relevance" WHERE "relevance"."articleId" = "Article"."id")',
    ),
    literal(
      'NOT EXISTS (SELECT 1 FROM "ArticleApproveds" AS "approval" WHERE "approval"."articleId" = "Article"."id")',
    ),
  ];

  const [
    totalArticles,
    irrelevantArticles,
    approvedArticles,
    oldArticles,
    deletableOldArticles,
  ] = await Promise.all([
    Article.count(),
    ArticleIsRelevant.count({
      where: { isRelevant: false } as any,
      distinct: true,
      col: "articleId",
    }),
    ArticleApproved.count({
      distinct: true,
      col: "articleId",
    }),
    Article.count({
      where: { publishedDate: { [Op.lt]: cutoffDateOnly } } as any,
    }),
    Article.count({ where: { [Op.and]: deletableConditions } as any }),
  ]);

  return {
    totalArticles,
    irrelevantArticles: irrelevantArticles as number,
    approvedArticles: approvedArticles as number,
    oldArticles: oldArticles as number,
    deletableOldArticles: deletableOldArticles as number,
    cutoffDate: cutoffDateOnly,
  };
}
