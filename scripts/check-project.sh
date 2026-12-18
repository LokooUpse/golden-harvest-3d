#!/usr/bin/env bash
set -euo pipefail

echo "=== 1. Проверка синтаксиса sw.js ==="
node --check sw.js

echo "=== 2. Проверка ES-модулей js/**/*.js ==="
for f in $(find js -name '*.js' | sort); do
  node --input-type=module --check < "$f"
  echo "  OK: $f"
done

echo "=== 3. Проверка локального vendor/three ==="
for vf in vendor/three/three.module.js vendor/three/three.core.js vendor/three/three.webgpu.js vendor/three/three.tsl.js; do
  if [[ ! -f "$vf" ]]; then
    echo "ERROR: отсутствует $vf"
    exit 1
  fi
done

echo "=== 4. Проверка синхронизации версий ==="
PKG_VER=$(node -e "console.log(require('./package.json').version)")
grep -q "golden-harvest-v${PKG_VER}" sw.js || { echo "ERROR: версия в sw.js не совпадает с ${PKG_VER}"; exit 1; }
grep -q "style.css?v=${PKG_VER}" index.html || { echo "ERROR: версия style.css в index.html не совпадает с ${PKG_VER}"; exit 1; }
grep -q "main.js?v=${PKG_VER}" index.html || { echo "ERROR: версия main.js в index.html не совпадает с ${PKG_VER}"; exit 1; }
grep -q "GAME_VERSION = '${PKG_VER}'" js/config/balance.js || { echo "ERROR: GAME_VERSION в balance.js не совпадает с ${PKG_VER}"; exit 1; }

echo "=== Все проверки пройдены успешно (v${PKG_VER}) ==="
