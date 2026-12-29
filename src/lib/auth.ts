import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { anonymous } from "better-auth/plugins";
import { db } from "@/lib/db";
import * as authSchema from "@/lib/db/auth-schema";
import { categories, expenses } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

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
    session: {
        // A signed copy of the session in a cookie, so most pages skip the database lookup.
        // Trade-off: a session ended on another device stays usable here for up to 5 minutes.
        // Signing out on this device clears it at once.
        cookieCache: { enabled: true, maxAge: 5 * 60 },
    },
    socialProviders: {
        google: {
            clientId: googleClientId,
            clientSecret: googleClientSecret,
            prompt: "select_account",
        },
    },
    // The anonymous plugin's own HTTP endpoints are closed. Demos start only through the
    // startDemo server action, which applies the hourly cap and fills the sample data; it
    // calls auth.api directly, which these paths don't block. Deleting goes through
    // leaveDemo, which also removes the demo's categories.
    disabledPaths: ["/sign-in/anonymous", "/delete-anonymous-user"],
    databaseHooks: {
        user: {
            create: {
                // Runs only for new accounts. false stops the sign-up, and
                // the Google callback redirects with an error instead.
                // Demo visitors are anonymous users made by the plugin below (it sets
                // isAnonymous itself; no request can), so they skip the email check.
                before: async (user) =>
                    ("isAnonymous" in user && user.isAnonymous === true) ||
                    allowedEmails.has(user.email.toLowerCase()),
            },
        },
    },
    plugins: [
        // Demo mode: each visitor gets a temporary user of their own (see features/demo).
        // An anonymous user is never turned into a real one: signing in with Google from a
        // demo makes or uses a separate account, and the demo user is deleted.
        anonymous({
            generateName: () => "Demo visitor",
            // The plugin deletes the demo user after the link. Categories have no foreign
            // key to the user, so the demo's data is removed here first.
            onLinkAccount: async ({ anonymousUser }) => {
                const demoId = anonymousUser.user.id;
                await db.transaction(async (tx) => {
                    await tx.delete(expenses).where(eq(expenses.userId, demoId));
                    await tx.delete(categories).where(eq(categories.userId, demoId));
                });
            },
        }),
        // Last, so cookies set by the plugins above reach the browser from server actions.
        nextCookies(),
    ],
});
