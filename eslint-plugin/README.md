# Кастомные ESLint правила для проекта

## Обзор

Этот пакет содержит кастомные ESLint правила для проекта ШРИ 2026.

## Правила

### 1. `require-exported-api-constructor`

**Тип**: `error`

**Описание**: Требует, чтобы все типы, использующие `ApiConstructor`, были экспортированы.

#### Обоснование

Типы API должны быть доступны для использования в других модулях проекта (frontend, backend). Неэкспортированные типы API являются ошибкой проектирования, так как они не могут быть использованы для типизации запросов и ответов.

#### Примеры

❌ **Неправильно** (вызовет ошибку линтера):

```typescript
// Тип не экспортирован
type PingApi = ApiConstructor<'/api/ping', ApiResponse<{ message: 'pong' }>, ApiPayload<'GET'>>;
```

✅ **Правильно**:

```typescript
// Тип экспортирован
export type PingApi = ApiConstructor<
    '/api/ping',
    ApiResponse<{ message: 'pong' }>,
    ApiPayload<'GET'>
>;
```

#### Поддерживаемые конструкции

Правило проверяет следующие TypeScript конструкции:

1. **Type Alias с прямым использованием ApiConstructor**:

```typescript
type MyApi = ApiConstructor<...>;
```

2. **Type Alias с ApiConstructor в Union типе**:

```typescript
type MyApi = ApiConstructor<...> | null;
```

3. **Type Alias с ApiConstructor в Intersection типе**:

```typescript
type MyApi = ApiConstructor<...> & { extra: string };
```

4. **Interface, расширяющий ApiConstructor**:

```typescript
interface MyApi extends ApiConstructor<...> {}
```

#### Конфигурация

Правило включено по умолчанию в конфигурации проекта:

```javascript
// eslint.config.mjs
export default [
    {
        plugins: {
            custom: customPlugin,
        },
        rules: {
            'custom/require-exported-api-constructor': 'error',
        },
    },
];
```

#### Сообщения об ошибках

При обнаружении неэкспортированного типа с `ApiConstructor`, линтер выдаст сообщение:

```
Тип "TypeName", использующий ApiConstructor, должен быть экспортирован
```

---

### 2. `require-typed-express-handlers`

**Тип**: `error`

**Описание**: Требует типизацию параметров `Request` и `Response` в Express обработчиках на основе типов из `@introductory-assignment/common`.

#### Обоснование

Типизация Express обработчиков обеспечивает:

- Безопасность типов при работе с запросами и ответами
- Автодополнение в IDE для параметров запроса и тела ответа
- Раннее обнаружение ошибок на этапе разработки
- Соответствие контракту API, определённому в common

#### Примеры

❌ **Неправильно** (вызовет ошибку линтера):

```typescript
import express from 'express';

const app = express();

// Отсутствует типизация параметров
app.get('/ping', (req, res) => {
    res.json({ success: true });
});

// Частичная типизация
app.post('/hello', (req: Request, res) => {
    res.json({ success: true });
});
```

✅ **Правильно**:

```typescript
import express, { Request, Response } from 'express';
import { PingApi, HelloToServerApi } from '@introductory-assignment/common';

const app = express();

// Полная типизация GET запроса
app.get('/ping', (req: Request<PingApi['payload']>, res: Response<PingApi['response']>) => {
    res.json({ success: true, data: { message: 'pong' } });
});

// Полная типизация POST запроса
app.post(
    '/hello',
    (req: Request<HelloToServerApi['payload']>, res: Response<HelloToServerApi['response']>) => {
        const { message } = req.body;
        res.json({ success: true, data: { message } });
    }
);
```

#### Поддерживаемые конструкции

Правило проверяет обработчики для всех HTTP методов Express:

- `app.get()`
- `app.post()`
- `app.put()`
- `app.delete()`
- `app.patch()`
- `app.use()`
- `app.all()`

#### Распознавание параметров

Правило распознаёт параметры по имени:

- `req`, `request`, `_req`, `_request` - для Request
- `res`, `response`, `_res`, `_response` - для Response

#### Исключения

Правило **не** срабатывает для:

- Функций, не являющихся обработчиками Express
- Параметров с другими именами (например, `data`, `callback`)
- Обработчиков с менее чем 2 параметрами

```typescript
// ✅ Игнорируется - не обработчик Express
function someFunction(req, res) {
    console.log(req, res);
}

// ✅ Игнорируется - другие имена параметров
app.get('/test', (data, callback) => {
    callback(data);
});
```

#### Конфигурация

Правило включено в конфигурации backend:

```javascript
// backend/eslint.config.js
const customPlugin = require('../eslint-plugin');

module.exports = [
    {
        files: ['**/*.ts'],
        plugins: {
            'custom-backend': customPlugin.backend,
        },
        rules: {
            'custom-backend/require-typed-express-handlers': 'error',
        },
    },
];
```

#### Сообщения об ошибках

При обнаружении нетипизированных параметров, линтер выдаст одно из сообщений:

```
Параметры Request и Response должны быть типизированы на основе типов из @introductory-assignment/common
```

```
Параметр Request должен быть типизирован на основе типов из @introductory-assignment/common
```

```
Параметр Response должен быть типизирован на основе типов из @introductory-assignment/common
```

---

### 3. `no-direct-fetch`

**Тип**: `error`

**Описание**: Запрещает использование нативного `fetch` API и требует использовать `fetchJSON` или `fetchResponse` из `@introductory-assignment/common`.

**Автофикс**: ✅ Поддерживается

#### Обоснование

Использование типизированных обёрток над `fetch` обеспечивает:

- Автоматическую типизацию запросов и ответов
- Единообразие работы с API во всём проекте
- Упрощение рефакторинга и поддержки кода
- Предотвращение ошибок типизации

#### Примеры

❌ **Неправильно** (вызовет ошибку линтера):

```typescript
// Прямое использование fetch
async function getData() {
    const response = await fetch('/api/user', { method: 'GET' });
    const data = await response.json();
    return data;
}
```

✅ **Правильно**:

```typescript
import { fetchJSON, UserApi } from '@introductory-assignment/common';

async function getData() {
    const data = await fetchJSON<UserApi>('/api/user', { method: 'GET' });
    return data;
}
```

#### Автоматическое исправление

Правило поддерживает автофикс через `eslint --fix`:

**До:**

```typescript
const data = await fetch('/api/test', { method: 'GET' });
```

**После:**

```typescript
import { fetchJSON } from '@introductory-assignment/common';
const data = await fetchJSON('/api/test', { method: 'GET' });
```

#### Исключения

Правило **не** срабатывает для вызовов `fetch` внутри функций `fetchJSON` и `fetchResponse`:

```typescript
// ✅ Разрешено - это реализация fetchJSON
export function fetchJSON(pathname, payload) {
    return fetch(pathname, payload).then((r) => r.json());
}
```

#### Сообщения об ошибках

```
Использование нативного fetch запрещено. Используйте fetchJSON или fetchResponse из @introductory-assignment/common
```

## Тестирование

Для запуска тестов правил:

```bash
# Тест правила require-exported-api-constructor
node eslint-plugin/rules/require-exported-api-constructor.test.js

# Тест правила require-typed-express-handlers
node eslint-plugin/rules/require-typed-express-handlers.test.js

# Тест правила no-direct-fetch
node eslint-plugin/rules/no-direct-fetch.test.js
```

### Покрытие тестами

**require-exported-api-constructor**:

- ✅ Экспортированные типы (валидные случаи)
- ❌ Неэкспортированные типы (должны вызывать ошибку)
- ✅ Обычные типы без ApiConstructor (игнорируются)
- ❌ Типы с ApiConstructor в union/intersection (должны быть экспортированы)

**require-typed-express-handlers**:

- ✅ Типизированные обработчики (валидные случаи)
- ❌ Обработчики без типизации (должны вызывать ошибку)
- ❌ Обработчики с частичной типизацией (должны вызывать ошибку)
- ✅ Функции, не являющиеся обработчиками (игнорируются)

**no-direct-fetch**:

- ✅ Использование fetchJSON/fetchResponse (валидные случаи)
- ❌ Прямое использование fetch (должно вызывать ошибку)
- ✅ fetch внутри fetchJSON/fetchResponse (игнорируется)

## Структура файлов

```
eslint-plugin/
├── index.js                                          # Точка входа плагина
├── README.md                                         # Документация
└── rules/
    ├── require-exported-api-constructor.js           # Правило для экспорта API типов
    ├── require-exported-api-constructor.test.js      # Тесты
    ├── require-typed-express-handlers.js             # Правило для типизации Express
    ├── require-typed-express-handlers.test.js        # Тесты
    ├── no-direct-fetch.js                            # Правило запрета нативного fetch
    └── no-direct-fetch.test.js                       # Тесты
```

## Разработка

### Добавление нового правила

1. Создайте файл правила в `rules/`:

```javascript
// rules/my-new-rule.js
module.exports = {
    meta: {
        type: 'problem',
        docs: {
            description: 'Описание правила',
        },
        messages: {
            myMessage: 'Сообщение об ошибке',
        },
    },
    create(context) {
        return {
            // AST visitors
        };
    },
};
```

2. Добавьте правило в `index.js`:

```javascript
const myNewRule = require('./rules/my-new-rule');

module.exports = {
    rules: {
        'my-new-rule': myNewRule,
    },
};
```

3. Создайте тесты в `rules/my-new-rule.test.js`

4. Добавьте правило в конфигурацию ESLint

### Отладка правил

Для отладки используйте:

```javascript
console.log('Node type:', node.type);
console.log('Node:', JSON.stringify(node, null, 2));
```

## Полезные ссылки

- [ESLint Custom Rules](https://eslint.org/docs/latest/extend/custom-rules)
- [AST Explorer](https://astexplorer.net/) - для изучения AST
- [TypeScript ESLint Parser](https://typescript-eslint.io/packages/parser)
- [ESLint Rule Tester](https://eslint.org/docs/latest/integrate/nodejs-api#ruletester)

## Лицензия

Проект ШРИ 2026
