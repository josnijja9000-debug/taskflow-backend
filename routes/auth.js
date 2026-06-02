const express = require('express')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const { body, validationResult } = require('express-validator')
const { createClient } = require('@supabase/supabase-js')

const router = express.Router()
const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY)

const validarRegistro = [
  body('nombre').trim().notEmpty().withMessage('Nombre requerido').isLength({ max: 50 }),
  body('email').isEmail().withMessage('Email inválido').normalizeEmail(),
  body('password').isLength({ min: 6 }).withMessage('Mínimo 6 caracteres'),
]

const validarLogin = [
  body('email').isEmail().normalizeEmail(),
  body('password').notEmpty(),
]

function manejarErrores(req, res, next) {
  const errores = validationResult(req)
  if (!errores.isEmpty()) {
    return res.status(400).json({ error: errores.array()[0].msg })
  }
  next()
}

router.post('/register', validarRegistro, manejarErrores, async (req, res) => {
  const { nombre, email, password } = req.body

  const { data: existe } = await supabase
    .from('usuarios')
    .select('id')
    .eq('email', email)
    .single()

  if (existe)
    return res.status(400).json({ error: 'El email ya está registrado' })

  const hash = await bcrypt.hash(password, 12) // 12 rondas es más seguro

  const { data, error } = await supabase
    .from('usuarios')
    .insert([{ nombre, email, password: hash }])
    .select()
    .single()

  if (error)
    return res.status(500).json({ error: 'Error al crear el usuario' })

  const token = jwt.sign(
    { id: data.id, email: data.email },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  )

  res.status(201).json({ token, usuario: { id: data.id, nombre: data.nombre, email: data.email } })
})

router.post('/login', validarLogin, manejarErrores, async (req, res) => {
  const { email, password } = req.body

  const { data: usuario } = await supabase
    .from('usuarios')
    .select('*')
    .eq('email', email)
    .single()

  // Mismo mensaje para usuario no encontrado y password incorrecto (anti enumeración)
  const mensajeError = 'Credenciales inválidas'

  if (!usuario)
    return res.status(401).json({ error: mensajeError })

  const passwordValido = await bcrypt.compare(password, usuario.password)
  if (!passwordValido)
    return res.status(401).json({ error: mensajeError })

  const token = jwt.sign(
    { id: usuario.id, email: usuario.email },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  )

  res.json({ token, usuario: { id: usuario.id, nombre: usuario.nombre, email: usuario.email } })
})

module.exports = router