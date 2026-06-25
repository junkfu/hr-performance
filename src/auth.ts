import NextAuth from 'next-auth';
import { DrizzleAdapter } from '@auth/drizzle-adapter';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import * as schema from '@/db/schema';
import authConfig from '@/auth.config';

const allowedDomains =
  process.env.ALLOWED_EMAIL_DOMAINS?.split(',')
    .map((d) => d.trim())
    .filter(Boolean) ?? [];

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  adapter: DrizzleAdapter(db, {
    usersTable: schema.users,
    accountsTable: schema.accounts,
    sessionsTable: schema.sessions,
    verificationTokensTable: schema.verificationTokens,
  }),
  session: { strategy: 'jwt' },
  callbacks: {
    ...authConfig.callbacks,

    async signIn({ user }) {
      const email = user.email;
      if (!email) return false;

      const domain = email.split('@')[1]?.toLowerCase();
      if (allowedDomains.length > 0 && (!domain || !allowedDomains.includes(domain))) {
        return false;
      }

      const [employee] = await db
        .select()
        .from(schema.employees)
        .where(eq(schema.employees.email, email))
        .limit(1);

      if (!employee) return false;
      // 留職停薪 / 離職禁止登入；在職 + 免考核可登入
      if (employee.status !== 'active' && employee.status !== 'exempted') return false;
      return true;
    },

    async jwt({ token, user }) {
      // 第一次 sign in 時 user 可用，從 DB 拿 employee 資料寫進 token
      if (user?.email) {
        const [emp] = await db
          .select()
          .from(schema.employees)
          .where(eq(schema.employees.email, user.email))
          .limit(1);
        if (emp) {
          token.employeeId = emp.id;
          token.role = emp.role;
          token.departmentId = emp.departmentId;
          token.managerId = emp.managerId;
          token.jobTitle = emp.jobTitle;
          token.employeeStatus = emp.status;
        }
      }
      return token;
    },

    async session({ session, token }) {
      if (token.sub) session.user.id = token.sub;
      if (token.employeeId) session.user.employeeId = token.employeeId as number;
      if (token.role) session.user.role = token.role as 'employee' | 'manager' | 'hr' | 'ceo';
      session.user.departmentId = (token.departmentId as number | null | undefined) ?? null;
      session.user.managerId = (token.managerId as number | null | undefined) ?? null;
      session.user.jobTitle = (token.jobTitle as string) ?? '';
      session.user.employeeStatus =
        (token.employeeStatus as 'active' | 'on_leave' | 'terminated' | 'exempted' | undefined) ??
        'active';
      return session;
    },
  },
  events: {
    async signIn({ user }) {
      if (!user.email || !user.id) return;
      await db
        .update(schema.employees)
        .set({ userId: user.id })
        .where(eq(schema.employees.email, user.email));
    },
  },
});
