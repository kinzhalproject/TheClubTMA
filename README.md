
<div align="center">

![header](https://capsule-render.vercel.app/api?type=waving&color=gradient&customColorList=12,20,28&height=140&section=header&text=theclub&fontSize=56&fontColor=fff&animation=twinkling&fontAlignY=36)

# ☕ theclub — Закрытое сообщество в Telegram

### Telegram Mini App для управления резидентами, событиями и нетворкингом

[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev)
[![Node.js](https://img.shields.io/badge/Node.js-Express-339933?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?style=for-the-badge&logo=mongodb&logoColor=white)](https://mongodb.com)
[![Telegram](https://img.shields.io/badge/Telegram-Mini_App-26A5E4?style=for-the-badge&logo=telegram&logoColor=white)](https://core.telegram.org/bots/webapps)
[![MUI](https://img.shields.io/badge/MUI-v7-007FFF?style=for-the-badge&logo=mui&logoColor=white)](https://mui.com)
[![Netlify](https://img.shields.io/badge/LIVE-Netlify-00C7B7?style=for-the-badge&logo=netlify&logoColor=white)](https://agent-69a4507f41393514--majestic-starship-7c86ae.netlify.app/)

### 🔗 [Live Demo →](https://agent-69a4507f41393514--majestic-starship-7c86ae.netlify.app/)

</div>

---

## 🌟 О проекте

**theclub** — закрытая платформа внутри Telegram для управления деловым сообществом. Резиденты находят друг друга, записываются на события, платят через Telegram, а умный алгоритм каждые две недели автоматически подбирает пары для Random Coffee встреч.

```
Резидент открывает бот → Mini App → смотрит события → оплачивает участие
                              ↓
                    Каждые 2 недели автоматически:
              cron → алгоритм перемешивания → пары для кофе → TG уведомление
```

---

## 💡 Ключевые технические решения

### 🎭 Telegram Mini App — специфика и сложности

Разработка внутри Telegram принципиально отличается от обычного веба:

| Ограничение | Проблема | Решение |
|---|---|---|
| **Навигация** | `history.back()` закрывает приложение | Компонентная навигация через State + `tg.BackButton` |
| **Авторизация** | Нет cookies, нет сессий браузера | `initDataUnsafe.user.id` как идентификатор резидента |
| **Платёжный редирект** | `window.open()` закрывает Mini App на iOS | `tg.openLink()` + polling статуса платежа |
| **Тема** | Цвет зависит от настроек пользователя | Принудительный dark mode поверх TG темы |
| **Viewport** | Клавиатура и адрес-бар меняют высоту | `padding-bottom` = `tg.viewportHeight` |
| **Роли** | Нет "серверного" рендера в Mini App | SubscriptionGuard на клиенте + проверка роли через API |

### ☕ Random Coffee — алгоритм двустороннего матчинга

Главная уникальная фича — автоматический подбор партнёров для нетворкинга:

```javascript
// jobs/randomCoffeeMatcher.js
async function matchRandomCoffeeParticipants() {
  // 1. Берём только активных подписчиков Random Coffee
  const eligible = await Resident.find({
    status_for_miniapp: 'active',
    isSubscribedToRandomCoffee: true
  });

  // 2. Fisher-Yates shuffle для честного перемешивания
  const shuffled = shuffle([...eligible]);

  // 3. Попарное соединение + обработка нечётного числа участников
  for (let i = 0; i < shuffled.length - 1; i += 2) {
    await RandomCoffeePair.create({
      resident1: shuffled[i]._id,
      resident2: shuffled[i + 1]._id,
      createdAt: new Date()
    });
    // 4. Telegram уведомление обоим участникам
  }
}
```

### ⏰ Cron-задача — раз в две недели, каждый понедельник

```javascript
// services/randomCoffeeCron.js
const SCHEDULE = '0 10 * * 1'; // Каждый понедельник в 10:00

cron.schedule(SCHEDULE, async () => {
  const currentWeek = getWeekNumber(new Date());

  // Запускаем только в чётные недели → раз в 2 недели
  if (currentWeek % 2 === 0) {
    await axios.post(`${API_URL}/api/random-coffee/create-pairs`);
  }
});
```

**Почему это сложно:**
- Нужно хранить историю пар чтобы не совпадать дважды подряд
- Обработка нечётного числа участников (один остаётся без пары)
- Уведомление через Telegram Bot API с `telegramId` каждого резидента
- Cron работает на сервере независимо от активности Mini App

---

## 🏗️ Архитектура

```
┌─────────────────────────────────────────────────────────┐
│                      TELEGRAM                           │
│  ┌──────────────┐     ┌─────────────────────────────┐  │
│  │  Telegram    │     │     Mini App (React)         │  │
│  │     Bot      │◄───►│  ┌─────────────────────┐    │  │
│  │  /start →    │     │  │   EventsPage        │    │  │
│  │  открывает   │     │  │   EventDetailPage   │    │  │
│  │  Mini App    │     │  │   ResidentsPage     │    │  │
│  └──────────────┘     │  │   RandomCoffeePage  │    │  │
│                       │  │   ProfilePage       │    │  │
│                       │  │   PaymentPage       │    │  │
│                       │  │   AddEventPage      │    │  │
│                       │  │   AdminRandomCoffee │    │  │
│                       │  └─────────────────────┘    │  │
│                       └─────────────────────────────┘  │
└─────────────────────────────────────────────────────────┘
                  │ REST API │
                  ▼
┌─────────────────────────────────────────────────────────┐
│            BACKEND (Node.js + Express)                  │
│                                                         │
│  Routes:  /events  /residents  /random-coffee           │
│           /profile  /payment  /subscription             │
│                                                         │
│  ┌──────────────────┐    ┌────────────────────────┐    │
│  │  randomCoffeeCron│    │  randomCoffeeMatcher   │    │
│  │  (node-cron)     │───►│  Fisher-Yates shuffle  │    │
│  │  каждые 2 недели │    │  + TG notifications    │    │
│  └──────────────────┘    └────────────────────────┘    │
└─────────────────────────────────────────────────────────┘
                  │
     ┌────────────┘
     ▼
┌─────────────┐
│  MongoDB    │
│  Resident   │
│  Event      │
│  Payment    │
│  Registration│
│  RandomCoffeePair │
└─────────────┘
```

---

## 📁 Структура проекта

```
TMAtheclub500/
├── 📂 BACKEND/
│   ├── server.js                    # Express + MongoDB + cron init
│   ├── models/
│   │   ├── Resident.js              # Резидент: роль, статус, подписки
│   │   ├── Event.js                 # Событие: дата, место, вместимость
│   │   ├── Registration.js          # Запись резидента на событие
│   │   ├── Payment.js               # История платежей
│   │   └── RandomCoffeePair.js      # Пара для кофе-встречи
│   ├── routes/
│   │   ├── events.js                # CRUD событий + регистрация
│   │   ├── residents.js             # Каталог резидентов с фильтрами
│   │   ├── randomCoffee.js          # Подписка + создание пар
│   │   ├── subscription.js          # Управление подпиской резидента
│   │   ├── paymentRoutes.js         # Обработка платежей
│   │   └── profile.js              # Профиль резидента
│   ├── jobs/
│   │   └── randomCoffeeMatcher.js   # Алгоритм матчинга + TG нотификации
│   └── services/
│       └── randomCoffeeCron.js      # Cron-расписание (раз в 2 недели)
│
└── 📂 FRONTEND/
    └── src/
        ├── App.jsx                  # TG инициализация + роутер
        ├── pages/
        │   ├── EventsPage.jsx       # Лента событий с фильтрацией
        │   ├── EventDetailPage.jsx  # Детали + кнопка регистрации
        │   ├── PaymentPage.jsx      # Оплата участия
        │   ├── ResidentsPage.jsx    # Каталог сообщества
        │   ├── RandomCoffeePage.jsx # Подписка на Random Coffee
        │   ├── ProfilePage.jsx      # Личный кабинет
        │   ├── AddEventPage.jsx     # Создание события (admin)
        │   └── AdminRandomCoffeePage.jsx  # Управление парами (admin)
        ├── components/
        │   ├── HeaderBar.jsx        # Навигация с TG BackButton
        │   ├── BottomBar.jsx        # Нижнее меню
        │   ├── EventCard.jsx        # Карточка события
        │   ├── SubscriptionGuard.jsx # Проверка подписки резидента
        │   └── ResidentsFilterPanel.jsx  # Фильтры по городу/сфере
        ├── context/
        │   └── UserContext.jsx      # Глобальный TG user state
        ├── services/
        │   └── api.js               # Единый HTTP клиент
        └── theme/
            └── clubTheme.js         # MUI тёмная тема сообщества
```

---

## 🚀 Технологический стек

### Frontend
| Технология | Применение |
|---|---|
| **React 19** | UI без class-компонентов |
| **MUI v7** | Компонентная система + тёмная тема |
| **react-router-dom v7** | Клиентская навигация |
| **Telegram WebApp SDK** | Auth, BackButton, MainButton, openLink |
| **dayjs** | Форматирование дат событий |
| **react-calendar** | Выбор даты при создании события |

### Backend
| Технология | Применение |
|---|---|
| **Node.js + Express** | REST API |
| **MongoDB + Mongoose** | 5 моделей данных |
| **node-cron** | Bi-weekly Random Coffee scheduling |
| **axios** | HTTP клиент для Telegram Bot API |
| **multer** | Загрузка обложек событий |

---

## ☕ Random Coffee — детали реализации

### Пользовательский флоу

```
Резидент → RandomCoffeePage → нажимает "Подписаться"
    ↓
API: PUT /api/random-coffee/subscribe
    ↓
Resident.isSubscribedToRandomCoffee = true
    ↓
⏰ Каждый чётный понедельник в 10:00...
    ↓
matchRandomCoffeeParticipants() →
    Fisher-Yates shuffle →
    Создание RandomCoffeePair →
    Bot.sendMessage() обоим резидентам:
    "Привет! Твой партнёр для Random Coffee: @username"
```

### Алгоритм mathing

- **Fisher-Yates shuffle** — математически честное перемешивание O(n)
- **Нечётное число** — последний участник ждёт следующего раунда
- **Historia пар** — сохраняются в MongoDB, можно посмотреть в AdminPage
- **Ручной запуск** — администратор может создать пары досрочно через `AdminRandomCoffeePage`

---

## 👥 Роли и доступы

| Роль | Доступ |
|---|---|
| `user` | Просмотр событий, регистрация, Random Coffee, профиль |
| `editor` | + Создание и редактирование событий |
| `admin` | + Управление парами, просмотр всех регистраций |

`SubscriptionGuard` — компонент-обёртка, который проверяет активность подписки резидента перед показом контента.

---



### 🔗 Live: [agent-69a4507f41393514--majestic-starship-7c86ae.netlify.app](https://agent-69a4507f41393514--majestic-starship-7c86ae.netlify.app/)

---

<div align="center">

![footer](https://capsule-render.vercel.app/api?type=waving&color=gradient&customColorList=12,20,28&height=100&section=footer&animation=twinkling)

**theclub — нетворкинг внутри Telegram** ☕

</div>
