import { eq } from 'drizzle-orm';
import { db } from './index.ts';
import { users } from './schema.ts';

export type DbUser = typeof users.$inferSelect;

export async function getOrCreateFirebaseUser(params: {
  uid: string;
  email: string;
  fullName?: string | null;
  emailVerified?: boolean;
}): Promise<DbUser> {
  const email = params.email.trim().toLowerCase();
  const displayName =
    (params.fullName || '').trim() ||
    email.split('@')[0]?.replace(/[._]+/g, ' ').trim() ||
    'Student';

  try {
    // Only link an existing password-registered account when Firebase confirms email ownership
    if (params.emailVerified) {
      const [byEmail] = await db.select().from(users).where(eq(users.email, email)).limit(1);
      if (byEmail && byEmail.uid !== params.uid) {
        const [updated] = await db
          .update(users)
          .set({
            uid: params.uid,
            fullName: byEmail.fullName || displayName,
          })
          .where(eq(users.id, byEmail.id))
          .returning();
        return updated;
      }
    }

    const result = await db
      .insert(users)
      .values({
        uid: params.uid,
        email,
        fullName: displayName,
        registrationNo: null,
        passwordHash: null,
        role: 'student',
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: { email },
      })
      .returning();

    return result[0];
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function findUserByEmail(email: string): Promise<DbUser | null> {
  try {
    const [row] = await db
      .select()
      .from(users)
      .where(eq(users.email, email.trim().toLowerCase()))
      .limit(1);
    return row ?? null;
  } catch (error) {
    console.error('Database user lookup failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function findUserById(id: number): Promise<DbUser | null> {
  try {
    const [row] = await db.select().from(users).where(eq(users.id, id)).limit(1);
    return row ?? null;
  } catch (error) {
    console.error('Database user lookup failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function findUserByRegNo(registrationNo: string): Promise<DbUser | null> {
  try {
    const [row] = await db
      .select()
      .from(users)
      .where(eq(users.registrationNo, registrationNo.trim().toUpperCase()))
      .limit(1);
    return row ?? null;
  } catch (error) {
    console.error('Database user lookup failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}
