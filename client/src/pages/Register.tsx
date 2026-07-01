import { useState, type FormEvent } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

export default function Register() {
  const { register } = useAuth()
  const nav = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirmation, setPasswordConfirmation] = useState('')
  const [error, setError] = useState('')

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError('')
    if (password.length < 8) { setError('La contraseña debe tener al menos 8 caracteres'); return }
    if (password !== passwordConfirmation) { setError('Las contraseñas no coinciden'); return }
    try {
      await register({ name, email, password, password_confirmation: passwordConfirmation })
      nav('/browse')
    } catch (err) {
      const body = (err as Response)?.status ? await (err as Response).json().catch(() => ({})) : {}
      setError(body.message || 'Error al registrarse')
    }
  }

  return (
    <div className="max-w-sm mx-auto">
      <h2 className="text-2xl font-semibold mb-6">Registro</h2>
      {error && <div className="bg-red-50 text-red-600 p-3 rounded mb-4 text-sm">{error}</div>}
      <form onSubmit={submit} className="flex flex-col gap-4">
        <input type="text" placeholder="Nombre" value={name} onChange={e => setName(e.target.value)} required
          className="border rounded px-3 py-2" />
        <input type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} required
          className="border rounded px-3 py-2" />
        <input type="password" placeholder="Contraseña" value={password} onChange={e => setPassword(e.target.value)} required
          className="border rounded px-3 py-2" />
        <input type="password" placeholder="Confirmar contraseña" value={passwordConfirmation}
          onChange={e => setPasswordConfirmation(e.target.value)} required className="border rounded px-3 py-2" />
        <button type="submit" className="bg-blue-600 text-white py-2 rounded hover:bg-blue-700">Crear cuenta</button>
      </form>
      <p className="mt-4 text-sm text-gray-500">¿Ya tenés cuenta? <Link to="/login" className="text-blue-600">Entrá</Link></p>
    </div>
  )
}
