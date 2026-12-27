#!/bin/zsh
set -eu
cd "${0:A:h:h}"
bundle=build/Parleo.app/Contents
mkdir -p "$bundle/MacOS" "$bundle/Resources"
cat > "$bundle/Info.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0"><dict>
<key>CFBundleName</key><string>Parléo</string>
<key>CFBundleIdentifier</key><string>local.parleo.launcher</string>
<key>CFBundleExecutable</key><string>Parleo</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>CFBundleIconFile</key><string>Parleo.icns</string>
<key>LSUIElement</key><true/>
</dict></plist>
PLIST
printf '#!/bin/zsh\nexport PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"\nexport PARLEO_DESKTOP=1\nexec %q\n' "$PWD/Parleo.command" > "$bundle/MacOS/Parleo"
chmod +x "$bundle/MacOS/Parleo"
mkdir -p build/Parleo.iconset
for n in 16 32 128 256 512; do
    sips -Z "$n" web/icon-512.png --out "build/Parleo.iconset/icon_${n}x${n}.png" >/dev/null
    sips -Z "$((2*n))" web/icon-512.png --out "build/Parleo.iconset/icon_${n}x${n}@2x.png" >/dev/null
done
iconutil -c icns build/Parleo.iconset -o "$bundle/Resources/Parleo.icns"
plutil -lint "$bundle/Info.plist"
