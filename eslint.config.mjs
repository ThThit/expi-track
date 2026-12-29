import { existsSync, readdirSync } from "node:fs";
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// Imports go one way: app -> features -> shared.
const features = existsSync("./src/features")
  ? readdirSync("./src/features", { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
  : [];
const shared = ["components", "hooks", "lib", "utils", "types", "config"].map(
  (folder) => `./src/${folder}`,
);

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      "import/no-restricted-paths": [
        "error",
        {
          zones: [
            // A feature never imports another feature.
            ...features.map((feature) => ({
              target: `./src/features/${feature}`,
              from: "./src/features",
              except: [`./${feature}`],
            })),
            // Features never import app code.
            { target: "./src/features", from: "./src/app" },
            // Shared code imports neither features nor app code.
            ...shared.map((target) => ({
              target,
              from: ["./src/features", "./src/app"],
            })),
          ],
        },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Editor tooling, git-ignored: not this project's code.
    ".github/**",
  ]),
]);

export default eslintConfig;
