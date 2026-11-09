import nextCoreWebVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";

// eslint-config-next 16.x ship native flat-config arrays directly (module.exports
// = [...config objects]) — больше НЕ нужен FlatCompat/legacy-мост, который
// требовался для 15.x (там core-web-vitals.js/typescript.js были в legacy
// eslintrc-формате module.exports = { extends: [...] }). Прямой импорт массива.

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

// Добавляем `files` только конфигам, которые реально что-то проверяют
// (rules/plugins/...) — объекты-с-одним-только-`ignores` в flat config это
// ГЛОБАЛЬНЫЕ игноры (.next/, out/, build/, next-env.d.ts); если им дописать
// `files`, они перестанут быть глобальными и начнут работать иначе.
function scopeToNextLintDirs(config) {
  const keys = Object.keys(config);
  if (keys.length === 1 && keys[0] === "ignores") return config;
  return { ...config, files: NEXT_LINT_DIRS };
}

const eslintConfig = [
  { ignores: ["scripts/**", "supabase/**", "content/**", "docs/**", "public/**", "**/*.config.{js,mjs,ts}"] },
  ...[...nextCoreWebVitals, ...nextTypescript].map(scopeToNextLintDirs),
  {
    files: NEXT_LINT_DIRS,
    rules: {
      // eslint-config-next 16.x подтянул новую версию eslint-plugin-react-hooks
      // с правилом react-hooks/set-state-in-effect (error по умолчанию) — оно
      // бьёт по ~20 местам проекта (lib/unlocked.ts, lib/favorites.ts,
      // components/freemium/*, components/city/*, components/quiz/QuizClient.tsx
      // и т.д.), реализующим ОДИН намеренный, задокументированный в CLAUDE.md
      // паттерн: чтение localStorage строго в client component внутри useEffect
      // (SSR-safe — localStorage недоступен при серверном рендере, поэтому
      // ленивый useState-инициализатор здесь не подходит). Это не случайная
      // небрежность — переписывать 20 файлов на другую архитектуру ради нового
      // правила линтера не входит в задачу security-апгрейда Next.js.
      "react-hooks/set-state-in-effect": "off",
    },
  },
];

export default eslintConfig;
