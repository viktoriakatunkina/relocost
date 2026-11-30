#!/usr/bin/env bash
# Деплой Relocost для машины с малым объёмом RAM (8 ГБ Mac).
# Идентичен deploy.sh, но heap V8 = 4 ГБ вместо 8 ГБ: на 8-гиг машине
# --max-old-space-size=8192 == вся память, и сборка 1549 страниц уходит в
# OOM-kill (процесс убивают, .next остаётся неполным → 502 при старте).
# 4 ГБ заставляют V8 чистить память агрессивнее и укладываться в физическую RAM.
#
# Перед запуском желательно: перезагрузить Мак и открыть только VS Code/Терминал
# (свежая память = надёжная сборка). Запуск:  ./deploy-lowmem.sh
set -euo pipefail

HOST="root@168.222.143.151"
KEY="$HOME/.ssh/relocost_vps"
APP="/opt/relocost"
SITE="https://relocost.ru"
SSH="ssh -i $KEY -o StrictHostKeyChecking=accept-new -o ServerAliveInterval=10 -o ServerAliveCountMax=6 -o ConnectTimeout=20"
# 2026-10-13: ServerAlive* — без них долгие rsync-передачи при нестабильной
# сети (например, фоновые SSH-брутфорс-атаки ботов на порт 22 временно
# переполняют очередь sshd) рвутся по-тихому без явной ошибки. Через
# RSYNC_RSH (переменная окружения), а не inline `-e "$SSH"` — на связке
# "старый rsync 2.6.9 из macOS + сложная цитируемая -e строка" однажды
# поймали нестабильный парсинг аргументов под высокой нагрузкой системы
# (rsync принимал саму ssh-команду за путь файла) — RSYNC_RSH эту
# неоднозначность исключает.
export RSYNC_RSH="ssh -i $KEY -o StrictHostKeyChecking=accept-new -o ServerAliveInterval=10 -o ServerAliveCountMax=6 -o ConnectTimeout=20"

cd "$(dirname "$0")"

# Повторяет команду до 5 раз с паузой — устойчивость к временным сетевым
# сбоям (см. комментарий про RSYNC_RSH выше). Используем для ВСЕХ rsync к
# серверу, не только первого шага заливки.
retry() {
  local attempt=1 max=5
  until "$@"; do
    if [ "$attempt" -ge "$max" ]; then
      echo "!! Не удалось после $max попыток: $*" >&2
      return 1
    fi
    echo "   попытка $attempt не удалась, пробую снова через 10с..."
    attempt=$((attempt + 1))
    sleep 10
  done
}

# --rollback: откат на .next.prev (билд, который был живым непосредственно
# ДО последнего успешного деплоя). Без пересборки — просто меняет .next и
# .next.prev местами и рестартует сервис.
#
# 2026-09-03: раньше .next.prev не поддерживался деплой-скриптом вообще —
# был разовым ручным бэкапом от 19 августа, который никто не обновлял. При
# сбое 2026-09-03 "откат" выполнили через него вручную и улетели на билд
# двухнедельной давности, потеряв P0-фикс оплаты и весь свежий контент. Теперь
# .next.prev — часть штатного пайплайна (см. блок 4/4 ниже) и всегда содержит
# билд, живший непосредственно до текущего .next.
if [[ "${1:-}" == "--rollback" ]]; then
  echo "==> Rollback: меняю $APP/.next на $APP/.next.prev"
  if ! $SSH "$HOST" "test -d $APP/.next.prev"; then
    echo "!! $APP/.next.prev не найден — откатывать нечего."
    echo "   Проверь вручную: ssh -i $KEY $HOST 'ls -la $APP'"
    exit 1
  fi
  $SSH "$HOST" "cd $APP \
    && rm -rf .next.rollback_from \
    && mv .next .next.rollback_from \
    && mv .next.prev .next \
    && (rsync -a --ignore-existing .next.rollback_from/static/ .next/static/ 2>/dev/null || true) \
    && systemctl restart relocost"
  echo "==> Жду готовности $SITE (до ~30с)"
  if curl -fsS --retry 30 --retry-delay 1 --retry-all-errors -o /dev/null "$SITE/"; then
    # Билд, с которого откатились, сохраняем как новый .next.prev — это даёт
    # возможность "откатить откат" (снова ./deploy-lowmem.sh --rollback) при ошибке.
    $SSH "$HOST" "cd $APP && rm -rf .next.prev && mv .next.rollback_from .next.prev"
    echo "==> Rollback выполнен ✓  Сайт отвечает 200."
    exit 0
  else
    echo "!! После отката сайт всё равно не поднялся."
    echo "   Логи: ssh -i $KEY $HOST 'journalctl -u relocost -n 80 --no-pager'"
    exit 1
  fi
fi

# 2026-11-16: .next/cache/fetch-cache переживал билды (не чистился), и Next
# подшивал в SSG-страницы данные из fetch-cache по их СОБСТВЕННОМУ revalidate-
# окну, а не свежие — правка в Supabase (например склонение городов) могла
# не попасть в прод даже после полного деплоя, пока это окно не истекло само.
# Чистим только fetch-cache (не весь .next/cache — webpack/Turbopack-кэш
# сборки трогать не нужно, он про код, а не про данные) перед каждой сборкой.
rm -rf .next/cache/fetch-cache

echo "==> 1/4 Сборка (heap 4 ГБ, порционный режим LOWMEM_BUILD, NEXT_PUBLIC_SITE_URL=$SITE)"
# LOWMEM_BUILD=1 → next.config включает experimental.cpus:1 + workerThreads:false:
# страницы генерятся по одной, без параллельных воркеров → минимум памяти.
LOWMEM_BUILD=1 NODE_OPTIONS="--max-old-space-size=4096" NEXT_PUBLIC_SITE_URL="$SITE" npm run build

echo "==> 2/4 Заливка сборки в staging ($APP/.next.incoming)"
# retry (не просто двойной повтор) — code 24 (file vanished) чинился и одним
# повтором, но нестабильная сеть (см. комментарий про RSYNC_RSH выше) иногда
# требует больше одной попытки.
retry rsync -az --delete --exclude 'cache' .next/ "$HOST:$APP/.next.incoming/"
# config/ — next.config.mjs читает отсюда (например config/blog-redirects.json
# для redirects()) через readFileSync при СТАРТЕ сервера. 2026-08-31: без этой
# синхронизации next.config.mjs уехал на сервер раньше config/, next start упал
# с ENOENT, systemd ушёл в restart-loop → 502 на всём сайте, и авто-откат тоже
# не спасал (откатывает только .next, не next.config.mjs). Синхронизируем
# ДО next.config.mjs, чтобы файл уже существовал к моменту рестарта.
if [ -d "config" ]; then
  retry rsync -az config/ "$HOST:$APP/config/"
fi
retry rsync -az next.config.mjs "$HOST:$APP/next.config.mjs"
# Статика из /public — синхронизируем только если папка не пуста.
if [ -d "public/images" ]; then
  retry rsync -az public/images/ "$HOST:$APP/public/images/"
fi

echo "==> 3/4 Атомарная замена + рестарт"
# .next.old — временная копия ТЕКУЩЕГО (до этого деплоя) билда, живёт только
# на время health-check ниже.
#
# 2026-09-29 (Вебвизор поймал живого пользователя с полностью неоформленной
# страницей — голый HTML без CSS): после mv .next .next.old хэшированные
# JS/CSS файлы предыдущего билда (/_next/static/css/<hash>.css и т.п.)
# физически исчезают с диска. У любого, чей браузер уже загрузил HTML со
# ссылками на СТАРЫЙ хэш (открыл страницу за секунды до этого свапа, или
# просто держит вкладку открытой и подгружает ленивый чанк) — 404 на CSS/JS,
# сайт рендерится без стилей. Имена файлов у Next.js — content-hash,
# коллизий не бывает, поэтому безопасно донести файлы старого билда,
# которых нет в новом, в новый .next/static — --ignore-existing ничего не
# перезаписывает, просто расширяет набор доступных файлов на один цикл
# деплоя вперёд. Не критично к неудаче (fresh-инсталл без .next.old/static) —
# обёрнуто в подшелл с || true, чтобы не сорвать цепочку &&.
$SSH "$HOST" "cd $APP \
  && rm -rf .next.old \
  && mv .next .next.old \
  && mv .next.incoming .next \
  && (rsync -a --ignore-existing .next.old/static/ .next/static/ 2>/dev/null || true) \
  && systemctl restart relocost"

echo "==> 4/4 Жду готовности $SITE (до ~30с)"
if curl -fsS --retry 30 --retry-delay 1 --retry-all-errors -o /dev/null "$SITE/"; then
  # БАГ (найден 2026-09-03, починен): раньше здесь было `rm -rf .next.old` —
  # бэкап предыдущего билда удалялся сразу при успехе, поэтому .next.prev
  # (для --rollback) не обновлялся деплоями вообще и протухал неделями.
  # Теперь .next.old при успехе становится новым .next.prev.
  $SSH "$HOST" "cd $APP && rm -rf .next.prev && mv .next.old .next.prev"
  echo "==> Готово ✓  Сайт отвечает 200. Прошлый билд сохранён как .next.prev (./deploy-lowmem.sh --rollback)."
  # Прогрев sitemap.xml: без этого первая регенерация (ISR, revalidate=3600)
  # приходится на первый заход краулера после рестарта процесса — именно в
  # этот момент fallback-кэш (память процесса) ещё пуст, и при любом сбое
  # Supabase нет вообще никакого снимка на подмену (см. app/sitemap.ts).
  # Делаем это сами сразу после здорового старта, пока нагрузка низкая.
  curl -s "$SITE/sitemap.xml" -o /dev/null || echo "!! Прогрев sitemap.xml не удался (не критично)"
  echo "==> IndexNow: уведомляем Яндекс и Bing о страницах"
  node scripts/indexnow.mjs || echo "!! IndexNow вернул ошибку (не критично)"
else
  echo "!! Сайт не поднялся — откат на прошлый билд"
  $SSH "$HOST" "cd $APP \
    && rm -rf .next.bad && mv .next .next.bad \
    && mv .next.old .next \
    && systemctl restart relocost"
  echo "!! Откат выполнен. Логи: ssh $HOST 'journalctl -u relocost -n 50 --no-pager'"
  exit 1
fi
