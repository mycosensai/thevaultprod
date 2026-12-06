import { createRouter, publicQuery } from "./middleware.js";
import { getDb } from "./queries/connection.js";
import { categories } from "../db/schema.js";
import { desc } from "drizzle-orm";

export const categoriesRouter = createRouter({
  list: publicQuery.query(async () => {
    const db = getDb();
    return db.select().from(categories).orderBy(desc(categories.listingCount));
  }),
});
