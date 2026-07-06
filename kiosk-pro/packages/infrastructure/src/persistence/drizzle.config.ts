import type { Config } from 'drizzle-kit';

export default {
  schema: './src/persistence/schema.ts',
  out: './migrations',
  dialect: 'sqlite',
  dbCredentials: {
    url: './data/kiosk.db',
  },
} satisfies Config;
