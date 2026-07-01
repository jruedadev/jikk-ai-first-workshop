import { useState, type FormEvent } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

export default function Login() {
  const { login } = useAuth()
  const nav = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  async function submit(e: FormEvent) {
    e.preventDefault()
    try { await login(email, password); nav('/browse') }
    catch { setError('Credenciales inválidas') }
  }

  return (
    <div className="max-w-sm mx-auto">
      <h2 className="text-2xl font-semibold mb-6">Entrar</h2>
      {error && <div className="bg-red-50 text-red-600 p-3 rounded mb-4 text-sm">{error}</div>}
      <form onSubmit={submit} className="flex flex-col gap-4">
        <input type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} required
          className="border rounded px-3 py-2" />
        <input type="password" placeholder="Contraseña" value={password} onChange={e => setPassword(e.target.value)} required
          className="border rounded px-3 py-2" />
        <button type="submit" className="bg-blue-600 text-white py-2 rounded hover:bg-blue-700">Entrar</button>
      </form>
      <p className="mt-4 text-sm text-gray-500">¿No tenés cuenta? <Link to="/register" className="text-blue-600">Registrate</Link></p>
    </div>
  )
}
