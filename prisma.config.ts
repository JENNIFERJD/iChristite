// prisma.config.ts (in your project root)
import { defineConfig } from "prisma/config";

export default defineConfig({
  // Your seed command (replaces package.json prisma.seed)
  migrations: {
    seed: "node prisma/seed.js"
  }
});
