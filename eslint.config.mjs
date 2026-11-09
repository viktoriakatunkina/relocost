import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { FlatCompat } from "@eslint/eslintrc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// eslint-config-next (15.x) ещё не публикует flat-config экспорты напрямую —
// "next/core-web-vitals.js"/"next/typescript.js" содержат legacy-формат
// (module.exports = { extends: [...] }), который flat config ESLint 9 не
// умеет импортировать как массив конфигов. FlatCompat — официальный способ
// Next.js подключить такие shareable-конфиги в flat config (тот же паттерн,
// что генерирует `create-next-app` для новых App Router проектов на Next 15+).
const compat = new FlatCompat({
  baseDirectory: __dirname,
});

// `next lint` (удалён в Next 16, см. миграцию на `eslint .` в package.json)
// по умолчанию проверял ТОЛЬКО pages/, app/, components/, lib/, src/ — своего
// `eslintConfig.dirs` в package.json не было. У проекта нет pages/ и src/,
// реально проверялись app/ + components/ + lib/.
//
// Голый `eslint .` без ограничения области подхватывает ВСЁ дерево —
// в первую очередь scripts/ (~1600 одноразовых сид/бэкафилл-скриптов,
// никогда не проходивших lint) и корневые конфиги (next.config.mjs,
// tailwind.config.ts и т.п.). Проверено: без этого ограничения `npm run
// lint` выдаёт 12900+ проблем из файлов, которые никогда не были частью
// линтуемой поверхности — это не находка от апгрейда, а результат смены
// scope, который сам по себе не входит в задачу security-апгрейда Next.js.
// Сохраняем старую область явно, чтобы `npm run lint` не «ломался» тем, что
// раньше просто не проверялось.
const NEXT_LINT_DIRS = ["app/**/*.{js,jsx,mjs,ts,tsx}", "components/**/*.{js,jsx,mjs,ts,tsx}", "lib/**/*.{js,jsx,mjs,ts,tsx}"];

const eslintConfig = [
  { ignores: ["scripts/**", "supabase/**", "content/**", "docs/**", "public/**", "**/*.config.{js,mjs,ts}"] },
  ...compat.extends("next/core-web-vitals", "next/typescript").map((config) => ({
    ...config,
    files: NEXT_LINT_DIRS,
  })),
];

export default eslintConfig;
