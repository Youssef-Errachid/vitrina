import { Link } from 'react-router'

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center bg-slate-100 px-4 text-center">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Page not found</h1>
        <Link to="/shop" className="mt-2 inline-block text-sm text-slate-600 underline">Back to the store</Link>
      </div>
    </main>
  )
}
