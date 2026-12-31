# Party Games

Статическое приложение: HTML, CSS, Vanilla JS, Canvas, Firestore. Сборки нет.

## Запуск на компьютере

```powershell
python -m http.server 8123
```

Откройте http://localhost:8123. Открывать `index.html` двойным щелчком нельзя: модули не загрузятся.
Без конфига Firebase приложение работает в локальном режиме (данные в этом браузере).

## Подключение Firebase

1. https://console.firebase.google.com → **Add project** (Analytics не нужен).
2. **Build → Firestore Database → Create database**, режим production, регион поближе.
3. Вкладка **Rules**: вставьте содержимое `firestore.rules`, замените `ПРИДУМАЙ-ПАРОЛЬ` на свой пароль (только в консоли, не в файле) → **Publish**.
   Сброс всех результатов: 5 быстрых касаний по заголовку вверху приложения → пароль.
4. **Project settings → Your apps → Web (`</>`)** → зарегистрируйте приложение.
5. Скопируйте значения `firebaseConfig` в `js/config/firebase.js`.

`apiKey` веб-приложения Firebase не секрет, его можно публиковать. Но паролей здесь нет:
любой, у кого есть ссылка, может менять очки. Делитесь ссылкой только со своими.

## Деплой на GitHub Pages

1. Создайте на github.com пустой репозиторий, например `party-games`.
2. В папке проекта (подставьте свой логин):

```powershell
git init -b main
git add .
git commit -m "Party Games"
git remote add origin https://github.com/ВАШ_ЛОГИН/party-games.git
git push -u origin main
```

3. В репозитории: **Settings → Pages → Deploy from a branch → main / (root) → Save**.
4. Через пару минут сайт будет на `https://ВАШ_ЛОГИН.github.io/party-games/`.

Всё из `assets/`, включая фото, доступно любому по ссылке.
Наклон телефона работает только по https (на GitHub Pages так и есть).

## Что где редактировать

| Что | Файл |
|---|---|
| Конфиг Firebase | `js/config/firebase.js` |
| Очки за королей и мини-игры | `js/config/scoring.js` |
| Напитки и их очки | `js/config/drinks.js` |
| Ачивки | `js/config/achievements.js` |
| Правила карт и звук каждой карты | `js/config/cards.js` |
| Картинка платформы (необязательно) | положите `assets/platform.png`, пропорции сохраняются |
| Звуки | `assets/sounds/*.mp3` (замените файл с тем же именем) |
| Новый персонаж | PNG в `assets/avatars/` и имя в `AVATARS` в `js/ui.js` |

Не меняйте `id` напитков и ачивок после начала игры: по ним хранятся результаты.

## Новая мини-игра

Файл в `js/games/` с `{ id, title, icon, desc, mount(root, app) }`, где `mount` возвращает функцию
остановки, и добавить его в `GAMES` в `js/sections/games.js`. Кнопка «назад»: элемент с `data-back`.

## Данные Firestore

Коллекция `players`, документ на игрока (id из имени без учёта регистра):

```
{ name, avatar, createdAt, drinks: {beer: 5}, kings: {cups, plays},
  doodleBest: 520, records: {bike: 800}, achievements: {rapper: {by, at}} }
```

Очки нигде не хранятся, а считаются из этих фактов и конфигов (`js/score.js`).

## Проверка

```powershell
node --test
```
