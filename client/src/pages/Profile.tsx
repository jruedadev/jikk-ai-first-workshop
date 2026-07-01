import { useAuth } from '../contexts/AuthContext'
import { useState, useEffect } from 'react'
import { bookmarks } from '../lib/api'

type BM = { id: number; convocatoria_id: string; convocatoria_title: string; entidad: string; estado: string }

export default function Profile() {
  const { user } = useAuth()
  const [bms, setBms] = useState<BM[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    bookmarks.list().then(setBms).finally(() => setLoading(false))
  }, [])

  async function remove(id: number) {
    await bookmarks.remove(id)
    setBms(bms.filter(b => b.id !== id))
  }

  return (
    <div>
      <h2 className="text-2xl font-semibold mb-2">Perfil</h2>
      <p className="text-gray-500 mb-6">{user?.email}</p>

      <h3 className="text-lg font-semibold mb-4">Mis Bookmarks ({bms.length})</h3>
      {loading && <p className="text-gray-400">Cargando...</p>}
      {!loading && bms.length === 0 && <p className="text-gray-400">No tenés bookmarks</p>}
      <div className="grid gap-3">
        {bms.map(b => (
          <div key={b.id} className="bg-white border rounded-lg p-4 flex justify-between items-center">
            <div>
              <p className="font-medium">{b.convocatoria_title}</p>
              <p className="text-sm text-gray-500">{b.entidad} · {b.estado}</p>
            </div>
            <button onClick={() => remove(b.id)} className="text-red-500 hover:text-red-700 text-sm">
              Quitar
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
