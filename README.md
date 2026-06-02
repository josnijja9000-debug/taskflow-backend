 # TaskFlow — Backend

API REST para TaskFlow, una aplicación de gestión de tareas colaborativa en tiempo real.

## Tecnologías

- Node.js + Express
- Supabase (PostgreSQL)
- Socket.io (WebSockets)
- JWT + bcrypt (autenticación)
- Helmet + express-rate-limit (seguridad)
- Jest + Supertest (tests)

## Características

- Autenticación con JWT y contraseñas encriptadas con bcrypt
- Rate limiting para prevenir fuerza bruta
- WebSockets para actualización de tareas en tiempo real
- Sistema de roles (Owner / Colaborador)
- Tests automatizados

## Instalación

```bash
git clone https://github.com/josnijja9000-debug/taskflow-backend.git
cd taskflow-backend
npm install
```

Crea un archivo `.env` con las siguientes variables:

```
PORT=3001
SUPABASE_URL=tu_supabase_url
SUPABASE_ANON_KEY=tu_supabase_anon_key
JWT_SECRET=tu_jwt_secret
FRONTEND_URL=http://localhost:5173
```

```bash
npm start
```

## Tests

```bash
npm test
```

## Endpoints

| Método | Ruta | Descripción |
|--------|------|-------------|
| POST | /api/auth/register | Registro de usuario |
| POST | /api/auth/login | Login |
| GET | /api/tareas | Obtener tareas |
| POST | /api/tareas | Crear tarea |
| PUT | /api/tareas/:id | Actualizar tarea |
| DELETE | /api/tareas/:id | Eliminar tarea |
| POST | /api/teams | Crear team |
| POST | /api/teams/join | Unirse a team con código |
| GET | /api/teams | Obtener mis teams |
| GET | /api/teams/:id/members | Obtener miembros |
