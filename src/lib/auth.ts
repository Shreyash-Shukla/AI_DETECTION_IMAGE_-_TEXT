import { NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";

/**
 * NextAuth configuration.
 * Uses Google OAuth and attaches the user's unique ID to the session
 * so we can scope Supabase queries to the logged-in user.
 */
export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
  ],
  secret: process.env.NEXTAUTH_SECRET,
  callbacks: {
    async jwt({ token, account, profile }) {
      // On first sign-in, persist the provider account id
      if (account && profile) {
        token.userId = account.providerAccountId;
      }
      return token;
    },
    async session({ session, token }) {
      // Expose userId on the session object for API routes
      if (session.user) {
        (session.user as Record<string, unknown>).id = token.userId as string;
      }
      return session;
    },
  },
  pages: {
    signIn: "/",
  },
};
