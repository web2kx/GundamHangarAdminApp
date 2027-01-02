#!/bin/bash
set -eu
src="$(cd "$(dirname "$0")" && pwd)"
cd "${GH_PROJECT:-$HOME/Projects/gundam-hangar-admin-app}"
test -f capacitor.config.ts && grep -q 'com.gundamhangar.admin.app' capacitor.config.ts || exit 1
dest=resources/hangar-icons
if [ "$src" != "$PWD/$dest" ]; then
 mkdir -p "$dest"
 cp -R "$src/icons" "$src/install.sh" "$dest/"
fi
ios=ios/App/App/Assets.xcassets/AppIcon.appiconset
if test -f "$ios/Contents.json"; then
 cp "$dest/icons/icon.png" "$ios/AppIcon-512@2x.png"
 echo "Applied iOS icon"
fi
if [ "${1:-}" = "--add-android" ] && [ ! -d android ]; then
 npm install --save-exact "@capacitor/android@$(node -p "require('./node_modules/@capacitor/core/package.json').version")"
 ./node_modules/.bin/cap add android
fi
res=android/app/src/main/res
if test -d "$res"; then
 for dir in "$dest"/icons/android/mipmap-*; do
   mkdir -p "$res/$(basename "$dir")"
   cp "$dir"/* "$res/$(basename "$dir")/"
 done
 echo "Applied Android launcher icons"
else
 echo "Android assets staged. Run bash resources/hangar-icons/install.sh after cap add android."
fi
