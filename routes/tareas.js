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

router.get('/', authMiddleware, async (req, res) => {
  const { team_id } = req.query
  const query = supabase.from('tareas').select('*').order('created_at', { ascending: false })
  if (team_id) query.eq('team_id', team_id)
  else query.eq('usuario_id', req.usuario.id)
  const { data, error } = await query
  if (error) return res.status(500).json({ error: 'Error al obtener tareas' })
  res.json(data)
})

router.post('/', authMiddleware, async (req, res) => {
  const { texto, prioridad, fecha, team_id, asignado_a } = req.body

  const { data, error } = await supabase
    .from('tareas')
    .insert([{
      texto,
      prioridad,
      fecha: fecha || null,
      completada: false,
      usuario_id: req.usuario.id,
      team_id,
      asignado_a: asignado_a || null
    }])
    .select()
    .single()

  if (error) {
    console.log('Error tareas:', error)
    return res.status(500).json({ error: 'Error al crear tarea' })
  }

  if (team_id) {
    const io = req.app.get('io')
    io.to(team_id).emit('tarea_creada', data)
  }

  res.json(data)
})

router.put('/:id', authMiddleware, async (req, res) => {
  const { id } = req.params
  const campos = req.body

  const { data: tarea } = await supabase
    .from('tareas')
    .select('*')
    .eq('id', id)
    .single()

  if (!tarea) return res.status(404).json({ error: 'Tarea no encontrada' })

  if (campos.completada !== undefined && tarea.asignado_a !== req.usuario.id) {
    return res.status(403).json({ error: 'Solo el responsable puede completar esta tarea' })
  }

  const { data, error } = await supabase
    .from('tareas')
    .update(campos)
    .eq('id', id)
    .select()
    .single()

  if (error) {
    console.log('Error PUT tareas:', error)
    return res.status(500).json({ error: 'Error al actualizar tarea' })
  }

  if (data.team_id) {
    const io = req.app.get('io')
    io.to(data.team_id).emit('tarea_actualizada', data)
  }

  res.json(data)
})

router.delete('/:id', authMiddleware, async (req, res) => {
  const { id } = req.params

  const { data: tarea } = await supabase
    .from('tareas')
    .select('team_id')
    .eq('id', id)
    .single()

  const { error } = await supabase
    .from('tareas')
    .delete()
    .eq('id', id)
    .eq('usuario_id', req.usuario.id)

  if (error) return res.status(500).json({ error: 'Error al eliminar tarea' })

  if (tarea?.team_id) {
    const io = req.app.get('io')
    io.to(tarea.team_id).emit('tarea_eliminada', { id })
  }

  res.json({ message: 'Tarea eliminada' })
})

module.exports = router