import { useState } from 'react'
import { convocatorias } from '../lib/api'

type Convocatoria = {
  id_convocatoria: string
  nombre_entidad: string
  objeto_contrato: string
  estado: string
  fecha_publicacion: string
}

export default function Browse() {
  const [entidad, setEntidad] = useState('')
  const [estado, setEstado] = useState('')
  const [results, setResults] = useState<Convocatoria[]>([])
  const [loading, setLoading] = useState(false)
  const [searched, setSearched] = useState(false)

  async function search() {
    setLoading(true)
    try {
      const data = await convocatorias.search({ 
        entidad: entidad || undefined, 
        estado: estado || undefined 
      } as Record<string, string>)
      setResults(data)
      setSearched(true)
    } finally { setLoading(false) }
  }

  return (
    <div>
      <h2 className="text-2xl font-semibold mb-6">Buscar Convocatorias</h2>
      <div className="flex gap-3 mb-6">
        <input type="text" placeholder="Entidad (ej: ALCALDIA)" value={entidad}
          onChange={e => setEntidad(e.target.value)}
          className="border rounded px-3 py-2 flex-1" />
        <select value={estado} onChange={e => setEstado(e.target.value)}
          className="border rounded px-3 py-2">
          <option value="">Todos los estados</option>
          <option value="Convocado">Convocado</option>
          <option value="Adjudicado">Adjudicado</option>
          <option value="Liquidado">Liquidado</option>
        </select>
        <button onClick={search} disabled={loading}
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:opacity-50">
          {loading ? 'Buscando...' : 'Buscar'}
        </button>
      </div>

      {searched && results.length === 0 && (
        <p className="text-gray-500 text-center py-8">Sin resultados</p>
      )}

      <div className="grid gap-4">
        {results.map(c => (
          <div key={c.id_convocatoria} className="bg-white border rounded-lg p-4 hover:shadow">
            <h3 className="font-semibold text-blue-600">{c.objeto_contrato}</h3>
            <p className="text-sm text-gray-500 mt-1">{c.nombre_entidad}</p>
            <div className="flex gap-3 mt-2 text-xs">
              <span className="bg-gray-100 px-2 py-0.5 rounded">{c.estado}</span>
              <span className="text-gray-400">{c.fecha_publicacion}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
