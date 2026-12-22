// Настройки пуш-уведомлений. Заполни после деплоя push-worker (см. push-worker/README.md).
// Пока PUSH_URL пустой, уведомления работают как напоминания внутри приложения.
window.LG_CONFIG = {
  PUSH_URL: "",      // например "https://laser-garden-push.<аккаунт>.workers.dev"
  VAPID_PUBLIC: "",  // публичный ключ из tools/gen-vapid.js
  API_URL: "https://laser-garden-push.denismaskil.workers.dev"        // адрес рейтинга; если пусто, берётся PUSH_URL
};
