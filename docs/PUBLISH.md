# GitHub Pages

Сайт самодостаточный: `dist/` содержит HTML, CSS, JS и favicon. Он не обращается к боту, Google Таблице, Apps Script или серверному API. Google Fonts необязателен: при недоступности используется Arial.

Vite настроен с `base: './'`, поэтому сборка работает в подкаталоге GitHub Pages. Workflow `.github/workflows/pages.yml` проверяет код, собирает сайт и публикует только `dist/`.

## Первый запуск

1. Создать GitHub-репозиторий `novaskill-test` (без README / .gitignore при создании: они уже есть локально).
2. Добавить remote этого репозитория и отправить локальную ветку `main`.
3. В репозитории открыть **Settings → Pages → Build and deployment → Source → GitHub Actions**.
4. В **Actions → Publish NovaSkill to GitHub Pages** дождаться завершения запуска; если первый запуск был до включения Pages, повторить через **Run workflow**.
5. Открыть URL из шага Deploy. Для репозитория `Stolzie071/novaskill-test` ожидаемый адрес: `https://stolzie071.github.io/novaskill-test/` (пока не подтверждён публикацией).

Токен Telegram хранится только в свойствах Apps Script. GitHub Pages и Actions не требуют его. Локальные `.env` исключены из Git.

Публичный доступ и доступность из сети проверяющего нужно подтвердить после реального деплоя; локальная проверка не гарантирует доступность GitHub Pages у конкретного провайдера.
