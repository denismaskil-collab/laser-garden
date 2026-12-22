# Push-сервер для «Ежедневного сада»

Маленький Cloudflare Worker (бесплатный тариф): хранит подписки в KV и раз в день в 09:00 по Москве шлёт пуш. Текст уведомления формирует `sw.js` в приложении, поэтому шифровать payload не нужно.

## Установка (один раз)

```bash
cd push-worker
node ../tools/gen-vapid.js            # напечатает публичный ключ и приватный JWK
npx wrangler kv namespace create SUBS # скопируй id в wrangler.toml
npx wrangler secret put VAPID_PRIVATE_JWK   # вставь JSON из gen-vapid
# в wrangler.toml заполни VAPID_PUBLIC, VAPID_SUBJECT, ALLOW_ORIGIN
npx wrangler deploy
```

Потом в `js/config.js` игры укажи:

```js
window.LG_CONFIG = { PUSH_URL: "https://laser-garden-push.<аккаунт>.workers.dev", VAPID_PUBLIC: "<публичный ключ>" };
```

Запушь изменение в `main`. После деплоя включи уведомления в настройках игры.

## Проверка

```bash
npx wrangler dev --test-scheduled
curl "http://localhost:8787/__scheduled"
```

Подписки с ответом 404/410 удаляются автоматически. Принимаются только endpoint'ы Apple, Google, Mozilla и Microsoft.

## Рейтинг и друзья

Тот же Worker хранит таблицы результатов (в том же KV, ключи с префиксом `lb:`):

- `POST /score` принимает результат ежедневного сада (`kind: "daily"`, ходы и звёзды) или недельного «Хаоса» (`kind: "chaos"`, число уровней). Лучший результат игрока на день или неделю сохраняется, худший не перезаписывает.
- `GET /top?kind=daily&key=2026-12-22&pid=...` возвращает топ-20 и место игрока.
- `GET /friends?kind=daily&key=...&ids=a,b,c` возвращает результаты друзей по кодам.

Игрок задаёт ник в «Рейтинге», а код друга (8 символов) показывается там же. Записи хранятся 60 дней. Рейтинг основан на честности: сервер проверяет формат и диапазоны, но не пересчитывает уровни.

В `js/config.js` можно указать `API_URL` (если не задан, используется `PUSH_URL`).
