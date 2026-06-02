const express = require('express')
const jwt = require('jsonwebtoken')
const { createClient } = require('@supabase/supabase-js')

const router = express.Router()
const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY)

function authMiddleware(req, res, next) {
  const token = req.headers.authorization?.split(' ')[1]
  if (!token) return res.status(401).json({ error: 'No autorizado' })
  try {
    req.usuario = jwt.verify(token, process.env.JWT_SECRET)
    next()
  } catch {
    res.status(401).json({ error: 'Token inválido' })
  }
}

function generarCodigo() {
  return Math.random().toString(36).substring(2, 8).toUpperCase()
}

// Crear team
router.post('/', authMiddleware, async (req, res) => {
  const { nombre } = req.body
  if (!nombre) return res.status(400).json({ error: 'El nombre es requerido' })

  const codigo = generarCodigo()

  const { data: team, error } = await supabase
    .from('teams')
    .insert([{ nombre, codigo, owner_id: req.usuario.id }])
    .select()
    .single()

  if (error) {
    console.log('Error Supabase:', error)
    return res.status(500).json({ error: 'Error al crear el team' })
  }

  await supabase.from('team_members').insert([{
    team_id: team.id,
    usuario_id: req.usuario.id,
    rol: 'owner'
  }])

  res.json(team)
})

// Unirse a un team con código
router.post('/join', authMiddleware, async (req, res) => {
  const { codigo } = req.body
  if (!codigo) return res.status(400).json({ error: 'Código requerido' })

  const { data: team } = await supabase
    .from('teams')
    .select('*')
    .eq('codigo', codigo.toUpperCase())
    .single()

  if (!team) return res.status(404).json({ error: 'Código inválido' })

  const { data: yaEsMiembro } = await supabase
    .from('team_members')
    .select('id')
    .eq('team_id', team.id)
    .eq('usuario_id', req.usuario.id)
    .single()

  if (yaEsMiembro) return res.status(400).json({ error: 'Ya eres miembro de este team' })

  await supabase.from('team_members').insert([{
    team_id: team.id,
    usuario_id: req.usuario.id,
    rol: 'colaborador'
  }])

  res.json(team)
})

// Obtener mis teams
router.get('/', authMiddleware, async (req, res) => {
  const { data, error } = await supabase
    .from('team_members')
    .select('rol, teams(*)')
    .eq('usuario_id', req.usuario.id)

  if (error) return res.status(500).json({ error: 'Error al obtener teams' })
  res.json(data)
})

// Obtener miembros de un team
router.get('/:id/members', authMiddleware, async (req, res) => {
  const { data, error } = await supabase
    .from('team_members')
    .select('rol, usuarios(id, nombre, email)')
    .eq('team_id', req.params.id)

  if (error) return res.status(500).json({ error: 'Error al obtener miembros' })
  res.json(data)
})

module.exports = router