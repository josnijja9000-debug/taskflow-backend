const request = require('supertest')
const express = require('express')
const cors = require('cors')
const helmet = require('helmet')
const rateLimit = require('express-rate-limit')
require('dotenv').config()

// Setup app de prueba
const authRoutes = require('../routes/auth')

const app = express()
app.use(helmet())
app.use(cors())
app.use(express.json())
app.use('/api/auth', authRoutes)

describe('Auth API', () => {

  const emailPrueba = `test_${Date.now()}@test.com`

  test('Registro exitoso', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ nombre: 'Test User', email: emailPrueba, password: '123456' })

    expect(res.statusCode).toBe(201)
    expect(res.body).toHaveProperty('token')
    expect(res.body.usuario).toHaveProperty('email', emailPrueba)
  })

  test('Registro con email duplicado falla', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ nombre: 'Test User', email: emailPrueba, password: '123456' })

    expect(res.statusCode).toBe(400)
    expect(res.body).toHaveProperty('error')
  })

  test('Registro sin campos requeridos falla', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'incompleto@test.com' })

    expect(res.statusCode).toBe(400)
  })

  test('Login exitoso', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: emailPrueba, password: '123456' })

    expect(res.statusCode).toBe(200)
    expect(res.body).toHaveProperty('token')
  })

  test('Login con password incorrecto falla', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: emailPrueba, password: 'wrongpassword' })

    expect(res.statusCode).toBe(401)
  })

  test('Login con email inexistente falla', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'noexiste@test.com', password: '123456' })

    expect(res.statusCode).toBe(401)
  })

})