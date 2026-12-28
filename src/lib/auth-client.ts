// Browser side of better-auth. Holds no secrets: it only calls /api/auth on this site.
import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient();
