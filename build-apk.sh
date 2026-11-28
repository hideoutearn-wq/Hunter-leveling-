#!/usr/bin/env bash
set -euo pipefail

echo "1/5 Installing npm dependencies..."
npm install

echo "2/5 Building production web bundle..."
npm run build

echo "3/5 Adding Android platform..."
if [ ! -d "android" ]; then
  npx cap add android
fi

echo "4/5 Syncing Capacitor Android..."
npx cap sync android

echo "5/5 Building Debug APK..."
cd android
chmod +x gradlew
./gradlew assembleDebug --no-daemon

echo "DONE! APK generated at: android/app/build/outputs/apk/debug/app-debug.apk"
