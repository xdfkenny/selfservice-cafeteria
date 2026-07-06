import { defineWorkspace } from 'vitest/config';

export default defineWorkspace([
  'packages/domain-core',
  'packages/infrastructure',
  'packages/testing',
  'packages/types',
  'apps/api-gateway',
  'apps/kiosk',
]);
