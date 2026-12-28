import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { db } from "@/lib/db";
import * as authSchema from "@/lib/db/auth-schema";

const googleClientId =
    process.env.GOOGLE_CLIENT_ID;
const googleClientSecret =
    process.env.GOOGLE_CLIENT_SECRET;

if (!googleClientId || !googleClientSecret) {
    throw new Error(
        "GOOGLE_CLIENT_ID or GOOGLE_CLIENT_SECRET is not set. Copy .env.example to .env.",
    );
};

// Only these emails can create an account. Everyone else uses demo mode.
// Comma separated in .env; compared without case or spaces.
const allowedEmails = new Set(
    (process.env.ALLOWED_EMAILS ?? "")
        .split(",")
        .map((email) => email.trim().toLowerCase())
        .filter(Boolean),
);

if (allowedEmails.size === 0) {
    throw new Error("ALLOWED_EMAILS is not set. Add your Google email to .env.");
}

export const auth = betterAuth({
    database: drizzleAdapter(db, {
        provider: "pg",
        schema: authSchema,
    }),
    socialProviders: {
        google: {
            clientId: googleClientId,
            clientSecret: googleClientSecret,
            prompt: "select_account",
        },
    },
    databaseHooks: {
        user: {
            create: {
                // Runs only for new accounts. false stops the sign-up, and
                // the Google callback redirects with an error instead.
                before: async (user) =>
                    allowedEmails.has(user.email.toLowerCase()),
            },
        },
    },
    plugins: [nextCookies()],
});
