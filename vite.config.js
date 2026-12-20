import base44 from "@base44/vite-plugin"
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    base44({
      // Support for legacy code that imports the base44 SDK with @/integrations, @/entities, etc.
      // can be removed if the code has been updated to use the new SDK imports from @base44/sdk
      legacySDKImports: process.env.BASE44_LEGACY_SDK_IMPORTS === 'true',
      hmrNotifier: true,
      navigationNotifier: true,
      // Analytics tracking disabled: privacy policy states no accounts /
      // no collection, so the scaffold tracker must not ship enabled.
      // Re-enable only with a matching privacy/Data-safety disclosure.
      analyticsTracker: false,
      visualEditAgent: true
    }),
    react(),
  ]
});
