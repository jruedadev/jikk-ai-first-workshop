import { Link } from 'react-router-dom'

export default function Home() {
  return (
    <div className="text-center py-16">
      <h1 className="text-8xl font-bold text-blue-600">Convocatorias</h1>
      <p className="mt-4 text-gray-500">Busca convocatorias públicas de SECOP</p>
      <Link to="/browse" className="mt-8 inline-block bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700">
        Explorar
      </Link>
    </div>
  )
}