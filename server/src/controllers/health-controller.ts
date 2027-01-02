import type { Request, Response } from "express";
import { sql } from "drizzle-orm";
import { db } from "../db/index.js";

export const checkDatabaseHealth = async (req: Request, res: Response) => {
  try {
    await db.execute(sql`SELECT 1`);
    res.json({ database: "available" });
  } catch {
    res.status(503).json({ database: "unavailable" });
  }
};
