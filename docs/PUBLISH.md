# GitHub Pages

Страница опубликована: https://stolzie071.github.io/novaskill-test/

GitHub Actions успешно завершил проверки, сборку и деплой. Опубликованная версия проверена в браузере без авторизации на 360 и 1440 px 18.12.2026: все четыре обязательных интерактива работают, ошибок JavaScript и горизонтальной прокрутки нет.

Сайт самодостаточный: `dist/` содержит HTML, CSS, JS и favicon. Он не обращается к боту, Google Таблице, Apps Script или серверному API. Google Fonts необязателен: при недоступности используется Arial.

Vite настроен с `base: './'`, поэтому сборка работает в подкаталоге GitHub Pages. Workflow `.github/workflows/pages.yml` проверяет код, собирает сайт и публикует только `dist/`.

## Первый запуск

1. Создать GitHub-репозиторий `novaskill-test` (без README / .gitignore при создании: они уже есть локально).
2. Добавить remote этого репозитория и отправить локальную ветку `main`.
3. В репозитории открыть **Settings → Pages → Build and deployment → Source → GitHub Actions**.
4. В **Actions → Publish NovaSkill to GitHub Pages** дождаться завершения запуска; если первый запуск был до включения Pages, повторить через **Run workflow**.
5. Открыть URL из шага Deploy: `https://stolzie071.github.io/novaskill-test/`.

Токен Telegram хранится только в свойствах Apps Script. GitHub Pages и Actions не требуют его. Локальные `.env` исключены из Git.

Публичный доступ уже проверен после реального деплоя. Доступность из конкретной сети проверяющего / кандидата без VPN нужно подтвердить отдельно.
