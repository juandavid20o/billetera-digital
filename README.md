# Billetera Digital API REST

Sistema de Billetera Digital desarrollado en TypeScript utilizando **Clean Architecture**, **Domain-Driven Design (DDD)**, **TDD (Test-Driven Development)**, **SQLite (better-sqlite3)** con transacciones ACID atómicas, **Idempotencia** (`Idempotency-Key`) y **Autenticación por API Key** (`x-api-key`).

---

## 🏛️ Arquitectura del Proyecto

El proyecto sigue estrictamente los principios de **Clean Architecture** y **Domain-Driven Design (DDD)**, desacoplando el núcleo de negocio de los detalles de infraestructura (base de datos y frameworks HTTP).

```text
src/
├── domain/                  # Núcleo de negocio (Entidades, Value Objects, Errores, Servicios de Dominio, Puertos/Repositorios)
├── application/             # Casos de uso de la aplicación (CreateWallet, Deposit, Withdraw, Transfer, GetBalance, GetTransactionHistory)
└── infrastructure/          # Detalles técnicos (Servidor Express, Controladores, Rutas, Middlewares, Persistencia SQLite)
```

---

## 🚀 Requisitos Previos

- **Node.js** (versión 18 o superior recomendada)
- **npm**

---

## 📦 Instalación y Configuración

1. Instalar dependencias:
   ```bash
   npm install
   ```

2. Compilar el proyecto TypeScript:
   ```bash
   npm run build
   ```

3. Iniciar el servidor en producción:
   ```bash
   npm start
   ```

4. Modo desarrollo (con recarga en vivo):
   ```bash
   npm run dev
   ```

El servidor estará disponible por defecto en `http://localhost:3000`. También incluye una interfaz web interactiva en la raíz (`/`).

---

## 🔒 Seguridad y Cabeceras Requeridas

Todas las peticiones a la API bajo `/wallets` requieren autenticación mediante **API Key**:
- **Header:** `x-api-key: dev-secret-key` (o el valor configurado en `process.env.API_KEY`).

Las operaciones de modificación de saldo (`POST /wallets/:id/deposit`, `POST /wallets/:id/withdraw`, `POST /wallets/transfer`) soportan **Idempotencia**:
- **Header:** `Idempotency-Key: <UUID>` para prevenir cargos duplicados ante reintentos de red.

---

## 🔌 Endpoints de la API REST

### 1. Crear Billetera
- **POST** `/wallets`
- **Headers:** `x-api-key: dev-secret-key`, `Content-Type: application/json`
- **Body:**
  ```json
  {
    "id": "wallet-1",
    "initialBalance": 100.00
  }
  ```
- **Ejemplo cURL:**
  ```bash
  curl -X POST http://localhost:3000/wallets \
    -H "x-api-key: dev-secret-key" \
    -H "Content-Type: application/json" \
    -d '{"id": "wallet-1", "initialBalance": 100.00}'
  ```

### 2. Consultar Saldo
- **GET** `/wallets/:id/balance`
- **Headers:** `x-api-key: dev-secret-key`
- **Ejemplo cURL:**
  ```bash
  curl -X GET http://localhost:3000/wallets/wallet-1/balance \
    -H "x-api-key: dev-secret-key"
  ```

### 3. Depositar Dinero
- **POST** `/wallets/:id/deposit`
- **Headers:** `x-api-key: dev-secret-key`, `Idempotency-Key: <UUID>`, `Content-Type: application/json`
- **Body:**
  ```json
  {
    "amount": 50.00
  }
  ```
- **Ejemplo cURL:**
  ```bash
  curl -X POST http://localhost:3000/wallets/wallet-1/deposit \
    -H "x-api-key: dev-secret-key" \
    -H "Idempotency-Key: unique-deposit-key-1" \
    -H "Content-Type: application/json" \
    -d '{"amount": 50.00}'
  ```

### 4. Retirar Dinero
- **POST** `/wallets/:id/withdraw`
- **Headers:** `x-api-key: dev-secret-key`, `Idempotency-Key: <UUID>`, `Content-Type: application/json`
- **Body:**
  ```json
  {
    "amount": 25.00
  }
  ```
- **Ejemplo cURL:**
  ```bash
  curl -X POST http://localhost:3000/wallets/wallet-1/withdraw \
    -H "x-api-key: dev-secret-key" \
    -H "Idempotency-Key: unique-withdraw-key-1" \
    -H "Content-Type: application/json" \
    -d '{"amount": 25.00}'
  ```

### 5. Transferir entre Cuentas
- **POST** `/wallets/transfer`
- **Headers:** `x-api-key: dev-secret-key`, `Idempotency-Key: <UUID>`, `Content-Type: application/json`
- **Body:**
  ```json
  {
    "sourceId": "wallet-1",
    "targetId": "wallet-2",
    "amount": 30.00
  }
  ```
- **Ejemplo cURL:**
  ```bash
  curl -X POST http://localhost:3000/wallets/transfer \
    -H "x-api-key: dev-secret-key" \
    -H "Idempotency-Key: unique-transfer-key-1" \
    -H "Content-Type: application/json" \
    -d '{"sourceId": "wallet-1", "targetId": "wallet-2", "amount": 30.00}'
  ```

### 6. Consultar Historial de Movimientos
- **GET** `/wallets/:id/transactions`
- **Headers:** `x-api-key: dev-secret-key`
- **Query params:**
  - `limit` (opcional): número máximo de movimientos a retornar. Por defecto `50`, máximo `100`. Valores inválidos o no positivos usan el valor por defecto.
- **Respuesta:** arreglo de movimientos ordenados del más reciente al más antiguo. Cada movimiento incluye `id`, `type` (`DEPOSIT`, `WITHDRAW`, `TRANSFER`), `sourceWalletId`, `targetWalletId`, `amount` y `createdAt`.
- **Ejemplo cURL:**
  ```bash
  curl -X GET "http://localhost:3000/wallets/wallet-1/transactions?limit=10" \
    -H "x-api-key: dev-secret-key"
  ```
- **Respuesta de ejemplo:**
  ```json
  [
    {
      "id": "9b1c...",
      "type": "DEPOSIT",
      "sourceWalletId": null,
      "targetWalletId": "wallet-1",
      "amount": 50,
      "createdAt": "2026-01-01T12:00:00.000Z"
    }
  ]
  ```

---

## 🖥️ Interfaz Web

El servidor sirve una interfaz web interactiva en `http://localhost:3000/` (archivo `public/index.html`) desde la cual se pueden realizar todas las operaciones:

- **Crear Billetera:** formulario con ID y saldo inicial opcional.
- **Operar Billetera:** consultar saldo, depositar, retirar y ver el historial de movimientos de la billetera seleccionada.
- **Historial de Movimientos:** consulta `GET /wallets/:id/transactions` y muestra una tabla con fecha, tipo (`DEPOSIT`, `WITHDRAW`, `TRANSFER`), monto, billetera origen y billetera destino. Incluye un mensaje cuando la billetera no tiene movimientos.
- **Transferencias:** transferir fondos entre dos billeteras.

La interfaz incluye automáticamente el header `x-api-key: dev-secret-key` y genera un `Idempotency-Key` único en cada operación `POST`.

---

## 🧪 Ejecución de Pruebas

Para ejecutar la suite de pruebas unitarias y de integración (con SQLite en memoria y Supertest):

```bash
npm test
```

Para modo watch durante desarrollo:
```bash
npx vitest
```
