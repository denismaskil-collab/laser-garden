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
