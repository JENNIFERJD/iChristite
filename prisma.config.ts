// prisma.config.ts (in your project root)
import { defineConfig } from "prisma/config";
import * as dotenv from 'dotenv'

dotenv.config()

export default defineConfig({
  
  migrations: {
    seed: "node prisma/seed.js"
  }
});
