# Золотая Жатва 3D (WebGPU + TSL)

Мультяшная 3D-игра от первого лица про косьбу гигантского пшеничного поля на Three.js r187 (WebGPU + TSL с автоматическим откатом на WebGL2 Node и Legacy WebGL).

## Как запустить локально

Из-за политики ES-модулей (`importmap`) игру нужно открывать через локальный HTTP-сервер (не через `file://`):

### Вариант 1 (Python 3)
```bash
cd golden-harvest-3d
python3 -m http.server 8080
```
Откройте в браузере: `http://localhost:8080`

### Вариант 2 (Node.js)
```bash
cd golden-harvest-3d
npx serve .
```

### Вариант 3 (Android / Acode / Termux)
Распакуйте архив в папку проекта и запустите встроенный Live Server в Acode или `python3 -m http.server 8080` в Termux. Все библиотеки Three.js уже лежат локально в `./vendor/three/` — интернет не требуется.

## Полезные параметры URL
- `?renderer=webgpu` / `?renderer=webgl2` / `?renderer=legacy` — принудительный выбор бэкенда рендеринга
- `?perf=1` — включить счётчик FPS и рендерера сразу при запуске

## Проверка кода и тесты
```bash
bash scripts/check-project.sh
npm test
```
