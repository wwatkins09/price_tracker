import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeAll, describe, expect, it } from "vitest";
import {
  priceSnapshots,
  products,
  sessions,
  users,
} from "@/infrastructure/db/schema";

const migrationsFolder = path.resolve(import.meta.dirname, "../../drizzle");

function errorText(error: unknown): string {
  const parts: string[] = [];
  const seen = new Set<unknown>();
  let current = error;
  while (current && !seen.has(current)) {
    seen.add(current);
    if (current instanceof Error) {
      parts.push(current.message);
      current = current.cause;
      continue;
    }
    parts.push(String(current));
    break;
  }
  return parts.join("\n");
}

async function expectDatabaseRejection(
  query: Promise<unknown>,
  constraint: string,
) {
  try {
    await query;
  } catch (error) {
    expect(errorText(error)).toContain(constraint);
    return;
  }
  throw new Error(`expected the database to reject ${constraint}`);
}

describe("schema migrations on PGlite", () => {
  let db: ReturnType<typeof drizzle>;

  beforeAll(async () => {
    const client = new PGlite();
    await client.waitReady;
    db = drizzle(client, {
      schema: { users, sessions, products, priceSnapshots },
    });
    await migrate(db, { migrationsFolder });
  }, 20_000);

  it("stores a user, a session, a product, and both kinds of price check", async () => {
    const [user] = await db
      .insert(users)
      .values({ email: "ada@example.com", passwordHash: "hash" })
      .returning();
    if (!user) {
      throw new Error("expected a user row");
    }

    await db.insert(sessions).values({
      userId: user.id,
      tokenHash: "session-hash",
      expiresAt: new Date("2026-12-30T00:00:00.000Z"),
    });

    const [product] = await db
      .insert(products)
      .values({
        userId: user.id,
        url: "https://example.com/item",
        nextCheckAt: new Date("2026-12-17T00:00:00.000Z"),
      })
      .returning();
    if (!product) {
      throw new Error("expected a product row");
    }

    await db.insert(priceSnapshots).values({
      productId: product.id,
      amount: 1099,
      currency: "USD",
    });
    await db.insert(priceSnapshots).values({
      productId: product.id,
      amount: null,
      currency: null,
    });

    const rows = await db.select().from(priceSnapshots);
    expect(rows).toHaveLength(2);
  });

  it("rejects a second product with the same user and URL", async () => {
    const [user] = await db
      .insert(users)
      .values({ email: "grace@example.com", passwordHash: "hash" })
      .returning();
    if (!user) {
      throw new Error("expected a user row");
    }

    const product = {
      userId: user.id,
      url: "https://example.com/same",
      nextCheckAt: new Date("2026-12-17T00:00:00.000Z"),
    };
    await db.insert(products).values(product);
    await expectDatabaseRejection(
      db.insert(products).values(product),
      "products_user_id_url_unique",
    );
  });

  it("rejects a price check that is neither a price nor a recorded failure", async () => {
    const [user] = await db
      .insert(users)
      .values({ email: "bea@example.com", passwordHash: "hash" })
      .returning();
    if (!user) {
      throw new Error("expected a user row");
    }
    const [product] = await db
      .insert(products)
      .values({
        userId: user.id,
        url: "https://example.com/other",
        nextCheckAt: new Date("2026-12-17T00:00:00.000Z"),
      })
      .returning();
    if (!product) {
      throw new Error("expected a product row");
    }

    await expectDatabaseRejection(
      db.insert(priceSnapshots).values({
        productId: product.id,
        amount: 500,
        currency: null,
      }),
      "price_snapshots_amount_currency",
    );
    await expectDatabaseRejection(
      db.insert(priceSnapshots).values({
        productId: product.id,
        amount: null,
        currency: "USD",
      }),
      "price_snapshots_amount_currency",
    );
    await expectDatabaseRejection(
      db.insert(priceSnapshots).values({
        productId: product.id,
        amount: -1,
        currency: "USD",
      }),
      "price_snapshots_amount_currency",
    );
  });
});
