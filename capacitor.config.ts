import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.abolfazlsoltan.polyforge',
  appName: 'PolyForge',
  webDir: 'dist',
  backgroundColor: '#0b0f14',
  server: {
    androidScheme: 'https',
  },
}

export default config
