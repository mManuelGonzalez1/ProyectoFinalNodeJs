# Proyecto final Node.js

Aplicación para administrar servicios y reservas. Incluye una API REST, páginas
renderizadas con Handlebars y actualizaciones en tiempo real del catálogo de
servicios mediante Socket.IO. Los datos se almacenan en MongoDB con Mongoose.

## Funcionalidades

- CRUD de servicios mediante la API.
- Filtros por categoría y disponibilidad.
- Paginación y ordenamiento por precio en la lista de servicios.
- Validación con Zod para filtros, paginación y creación/actualización de servicios.
- Creación y consulta de reservas.
- Asociación de servicios a reservas, guardando la cantidad de cada uno.
- Consulta de una reserva con los datos completos de sus servicios asociados
  mediante Mongoose `populate`.
- Vistas Handlebars para el catálogo, los detalles de un servicio y el flujo de
  reserva.
- Socket.IO para enviar el catálogo al conectarse un cliente y sincronizar cambios.

## Tecnologías y requisitos

- Node.js 20.19.0 o superior
- npm
- MongoDB
- Express 5
- Mongoose
- Zod
- Handlebars
- Socket.IO

La sincronización en tiempo real usa MongoDB change streams, que requieren una
instancia configurada como replica set (por ejemplo, MongoDB Atlas).

## Instalación y configuración

1. Clona el repositorio y entra a su carpeta:

   ```bash
   git clone <URL_DEL_REPOSITORIO>
   cd proyectoFinalNodeJS
   ```

2. Instala las dependencias:

   ```bash
   npm install
   ```

3. Copia `.env.example` a `.env`:

   ```powershell
   Copy-Item .env.example .env
   ```

   En Linux o macOS:

   ```bash
   cp .env.example .env
   ```

4. Configura las variables en `.env`:

   ```env
   PORT=8080
   NODE_ENV=development
   MONGO_URI=mongodb+srv://USUARIO:CONTRASENA@cluster0.example.mongodb.net/nombre_base
   ```

   Reemplaza `MONGO_URI` con la URI de tu instancia de MongoDB. No uses la URI de
   ejemplo como credencial real ni subas el archivo `.env` al repositorio.

## Ejecución

Desde la raíz del proyecto:

```bash
node src/server.js
```

La aplicación queda disponible en `http://localhost:8080` si `PORT` está
configurado en `8080`. El servidor conecta a MongoDB antes de empezar a escuchar.

## Estructura

```text
src/
├── app.js
├── server.js
├── config/             # MongoDB, variables de entorno y Handlebars
├── controllers/        # Controladores de API y vistas
├── dao/                # Acceso a datos y modelos de Mongoose
├── middlewares/        # Middleware de validación de solicitudes
├── repositories/       # Abstracción entre servicios y DAO
├── routes/             # Rutas de API y vistas
├── schemas/            # Esquemas de validación Zod
├── services/           # Lógica de negocio
├── public/             # CSS y JavaScript del cliente
└── views/              # Plantillas Handlebars
```

El flujo de datos de la API sigue la estructura:

```text
Rutas → middleware → controladores → servicios → repositorios → DAO → MongoDB
```

## API REST

La API recibe y responde JSON. La URL base local es `http://localhost:8080`.

### Servicios

Base: `/api/services`

| Método | Ruta | Descripción |
| --- | --- | --- |
| GET | `/api/services` | Lista servicios con filtros, paginación y ordenamiento |
| GET | `/api/services/:sid` | Obtiene un servicio por su ID |
| POST | `/api/services` | Crea un servicio |
| PUT | `/api/services/:sid` | Actualiza uno o más campos de un servicio |
| DELETE | `/api/services/:sid` | Elimina un servicio |

#### Filtros, paginación y ordenamiento

Parámetros opcionales para `GET /api/services`:

| Parámetro | Valores | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `category` | Texto | — | Filtra por categoría |
| `available` | `true` o `false` | — | Filtra por disponibilidad |
| `page` | Entero desde `1` | `1` | Página solicitada |
| `limit` | Entero entre `1` y `100` | `10` | Resultados por página |
| `sortBy` | `price` o `duration` | `price` | Campo utilizado para ordenar |
| `order` | `asc` o `desc` | `asc` | Dirección del ordenamiento |

Ejemplos:

```text
GET /api/services?category=Maintenance
GET /api/services?available=true
GET /api/services?category=Maintenance&available=true
GET /api/services?category=Maintenance&available=true&page=2&limit=5&sortBy=price&order=asc
GET /api/services?sortBy=duration&order=desc
```

La respuesta incluye la lista en `payload` y los metadatos directamente en el
objeto de respuesta:

```json
{
  "status": "success",
  "payload": [
    {
      "_id": "<ObjectId>",
      "name": "Reparación de computadora",
      "description": "Diagnóstico y reparación",
      "duration": 120,
      "price": 100,
      "category": "Maintenance",
      "available": true
    }
  ],
  "total": 1,
  "page": 1,
  "limit": 10,
  "totalPages": 1,
  "hasPrevPage": false,
  "hasNextPage": false
}
```

#### Crear un servicio

`POST /api/services` requiere todos los campos:

```json
{
  "name": "Reparación de computadora",
  "description": "Diagnóstico y reparación",
  "duration": 120,
  "price": 100,
  "category": "Maintenance",
  "available": true
}
```

`name`, `description` y `category` deben ser textos no vacíos; `duration` debe
ser un número mayor o igual a `1`; `price` debe ser un número no negativo;
`available` debe ser `true` o `false`.

#### Actualizar un servicio

`PUT /api/services/:sid` permite enviar uno o más campos del servicio. No es
necesario incluir los campos que no cambian, pero el cuerpo no puede estar vacío.
Los campos enviados se validan con las mismas reglas que al crear un servicio.

Ejemplo:

```json
{
  "price": 125,
  "available": false
}
```

La validación de solicitudes de servicios se implementa con Zod. Si los datos no
son válidos, la API responde `400` con un mensaje y detalles de los campos
inválidos.

### Reservas

Base: `/api/bookings`

| Método | Ruta | Descripción |
| --- | --- | --- |
| GET | `/api/bookings/:bid` | Obtiene una reserva y popula los servicios asociados |
| POST | `/api/bookings` | Crea una reserva sin servicios asociados |
| POST | `/api/bookings/:bid/services/:sid` | Agrega un servicio a una reserva |

#### Consultar una reserva

`GET /api/bookings/:bid` devuelve los datos de la reserva y, para cada elemento
de `services`, conserva `quantity` y reemplaza la referencia por el documento
completo del servicio:

```json
{
  "status": "success",
  "payload": {
    "_id": "<ObjectId-de-la-reserva>",
    "clientName": "Ana Perez",
    "clientEmail": "ana@example.com",
    "date": "2026-10-10",
    "time": "10:00",
    "status": "pending",
    "services": [
      {
        "service": {
          "_id": "<ObjectId-del-servicio>",
          "name": "Reparación de computadora",
          "description": "Diagnóstico y reparación",
          "duration": 120,
          "price": 100,
          "category": "Maintenance",
          "available": true
        },
        "quantity": 1
      }
    ]
  }
}
```

#### Crear una reserva por API

`POST /api/bookings` requiere `clientName`, `clientEmail`, `date` y `time`.
Esta ruta crea siempre la reserva con `status: "pending"` y sin servicios
asociados. No acepta un estado enviado por el cliente.

```json
{
  "clientName": "Ana Perez",
  "clientEmail": "ana@example.com",
  "date": "2026-10-10",
  "time": "10:00"
}
```

#### Agregar un servicio a una reserva

```text
POST /api/bookings/ID_DE_LA_RESERVA/services/ID_DEL_SERVICIO
```

El servicio debe existir. Si ya está asociado a la reserva, su cantidad aumenta
en uno; de lo contrario, se agrega con cantidad `1`.

### Códigos de respuesta

- `200`: consulta, actualización o asociación exitosa.
- `201`: creación exitosa.
- `400`: datos inválidos o ID con formato incorrecto.
- `404`: servicio o reserva inexistente.
- `500`: error inesperado del servidor o de la base de datos.

Los errores se responden en JSON con `status: "error"` y un `message`. Los errores
de validación Zod también incluyen un arreglo `errors` con los campos y mensajes
correspondientes.

## Vistas web

Las páginas renderizadas con Handlebars están disponibles en:

| Método | Ruta | Descripción |
| --- | --- | --- |
| GET | `/services` | Muestra el catálogo de servicios |
| GET | `/services/:id` | Muestra el detalle de un servicio |
| GET | `/bookings` | Muestra el formulario para agendar |
| POST | `/bookings` | Valida y crea una reserva desde el formulario |
| GET | `/bookings/:bid` | Muestra una reserva existente |
| GET | `/availability` | Muestra los servicios disponibles |

El formulario web de reserva requiere nombre, correo, fecha, hora e ID de un
servicio existente. El servicio se asocia a la reserva con cantidad `1`. Esto
es independiente de `POST /api/bookings`, que crea la reserva sin servicios.

## Actualizaciones en tiempo real

Socket.IO sincroniza el catálogo de servicios:

- Al conectarse, el cliente recibe el evento `services__updated` con el catálogo.
- Los cambios de MongoDB vuelven a emitir `services__updated`.
- Si no se puede sincronizar, el servidor emite `services__error`.

Los change streams requieren MongoDB en modo replica set. Si la instancia no lo
soporta, la API y las páginas pueden funcionar, pero las actualizaciones en vivo
no estarán disponibles.

## Modelos de datos

### Servicio

Un servicio incluye `name`, `description`, `duration`, `price`, `category` y
`available`, además de los campos de identificación y timestamps de Mongoose.

### Reserva

Una reserva incluye `clientName`, `clientEmail`, `date`, `time`, `status` y un
arreglo `services`. Cada elemento contiene una referencia al servicio y su
`quantity`. El modelo también registra timestamps.

## Pruebas

El proyecto no tiene una suite de pruebas automatizadas configurada. El comando
`npm test` sigue siendo un placeholder.
