import { Outlet, Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

export default function Layout() {
  const { user, logout } = useAuth()
  const nav = useNavigate()

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
          <Link to="/" className="font-bold text-lg text-blue-600">Convocatorias</Link>
          <div className="flex gap-4 items-center text-sm">
            {user ? (
              <>
                <Link to="/browse" className="hover:text-blue-600">Buscar</Link>
                <Link to="/profile" className="hover:text-blue-600">{user.name}</Link>
                <button onClick={() => { logout(); nav('/') }} className="text-gray-500 hover:text-red-600">Salir</button>
              </>
            ) : (
              <>
                <Link to="/login" className="hover:text-blue-600">Entrar</Link>
                <Link to="/register" className="bg-blue-600 text-white px-3 py-1.5 rounded hover:bg-blue-700">Registro</Link>
              </>
            )}
          </div>
        </div>
      </nav>
      <main className="max-w-5xl mx-auto px-4 py-8">
        <Outlet />
      </main>
    </div>
  )
}