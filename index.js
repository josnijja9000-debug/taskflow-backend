const express = require('express')
const cors = require('cors')
const http = require('http')
const { Server } = require('socket.io')
const helmet = require('helmet')
const rateLimit = require('express-rate-limit')
require('dotenv').config()

const authRoutes = require('./routes/auth')
const tareasRoutes = require('./routes/tareas')
const teamsRoutes = require('./routes/teams')

const app = express()
const server = http.createServer(app)
const io = new Server(server, {
  cors: { origin: process.env.FRONTEND_URL || '*' }
})

// Seguridad: headers HTTP
app.use(helmet())

// Seguridad: CORS restrictivo
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}))

app.use(express.json({ limit: '10kb' })) // Limitar tamaño del body

// Rate limit global
const limitGeneral = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 100,
  message: { error: 'Demasiadas peticiones, intenta más tarde' }
})

// Rate limit estricto para auth (anti fuerza bruta)
const limitAuth = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { error: 'Demasiados intentos, espera 15 minutos' }
})

app.use(limitGeneral)
app.use('/api/auth', limitAuth)

app.use('/api/auth', authRoutes)
app.use('/api/tareas', tareasRoutes)
app.use('/api/teams', teamsRoutes)

app.set('io', io)

io.on('connection', (socket) => {
  socket.on('join_team', (team_id) => {
    socket.join(team_id)
  })
})

app.get('/', (req, res) => {
  res.json({ message: 'TaskFlow API' })
})

// Manejo de rutas no encontradas
app.use((req, res) => {
  res.status(404).json({ error: 'Ruta no encontrada' })
})

// Manejo global de errores
app.use((err, req, res, next) => {
  console.error(err.stack)
  res.status(500).json({ error: 'Error interno del servidor' })
})

const PORT = process.env.PORT || 3001
server.listen(PORT, () => {
  console.log(`Servidor corriendo en puerto ${PORT}`)
})