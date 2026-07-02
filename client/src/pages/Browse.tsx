import { useState, useEffect } from 'react'
import { convocatorias } from '../lib/api'

type Convocatoria = {
  id: string
  entidad: string
  titulo: string
  estado: string
  fecha_publicacion: string
}

const PAGE_SIZE = 20

export default function Browse() {
  const [entidad, setEntidad] = useState('')
  const [estado, setEstado] = useState('')
  const [results, setResults] = useState<Convocatoria[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const [searched, setSearched] = useState(false)

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  async function fetchPage(pageNum: number, searchFilters?: { entidad?: string; estado?: string }) {
    setLoading(true)
    try {
      const filters = searchFilters ?? { entidad: entidad || undefined, estado: estado || undefined }
      const offset = (pageNum - 1) * PAGE_SIZE
      const resp = await convocatorias.search({
        ...filters,
        limit: String(PAGE_SIZE),
        offset: String(offset),
      } as Record<string, string>)
      setResults(resp.data || [])
      setTotal(resp.total || 0)
      setSearched(true)
    } finally { setLoading(false) }
  }

  // ponytail: auto-load first page on mount
  useEffect(() => { fetchPage(1) }, [])

  function search() {
    setPage(1)
    fetchPage(1, { entidad: entidad || undefined, estado: estado || undefined })
  }

  function goTo(nextPage: number) {
    setPage(nextPage)
    fetchPage(nextPage)
  }

  return (
    <div>
      <h2 className="text-2xl font-semibold mb-6">Buscar Convocatorias</h2>
      <div className="flex gap-3 mb-6">
        <input type="text" placeholder="Entidad (ej: ALCALDIA)" value={entidad}
          onChange={e => setEntidad(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && search()}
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
          <div key={c.id} className="bg-white border rounded-lg p-4 hover:shadow">
            <h3 className="font-semibold text-blue-600">{c.titulo}</h3>
            <p className="text-sm text-gray-500 mt-1">{c.entidad}</p>
            <div className="flex gap-3 mt-2 text-xs">
              <span className="bg-gray-100 px-2 py-0.5 rounded">{c.estado}</span>
              <span className="text-gray-400">{c.fecha_publicacion}</span>
            </div>
          </div>
        ))}
      </div>

      {total > PAGE_SIZE && (
        <div className="flex items-center justify-center gap-4 mt-6">
          <button onClick={() => goTo(page - 1)} disabled={page <= 1 || loading}
            className="px-3 py-1 border rounded disabled:opacity-30 hover:bg-gray-50">
            ← Anterior
          </button>
          <span className="text-sm text-gray-500">
            Página {page} de {totalPages} ({total} resultados)
          </span>
          <button onClick={() => goTo(page + 1)} disabled={page >= totalPages || loading}
            className="px-3 py-1 border rounded disabled:opacity-30 hover:bg-gray-50">
            Siguiente →
          </button>
        </div>
      )}
    </div>
  )
}
