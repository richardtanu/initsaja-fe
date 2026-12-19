import { NavLink, Outlet } from 'react-router'
import { DEPARTMENTS, DEPARTMENT_LABELS, isMockApi } from '../api'
import { useAuth } from '../auth/AuthContext'

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `block rounded-lg px-3 py-2 text-sm ${isActive ? 'bg-indigo-50 font-medium text-indigo-700' : 'text-slate-600 hover:bg-slate-100'}`

export function Layout() {
  const { user, logout } = useAuth()
  return (
    <div className="flex min-h-screen">
      <aside className="flex w-60 shrink-0 flex-col border-r border-slate-200 bg-white p-4">
        <div className="mb-6 px-3">
          <div className="text-lg font-bold text-indigo-700">initsaja</div>
          <div className="text-xs text-slate-500">{user?.tenant?.name}</div>
        </div>
        <nav className="space-y-1">
          <NavLink to="/" end className={linkClass}>Home</NavLink>
          <NavLink to="/analysis" className={linkClass}>AI analysis &amp; alerts</NavLink>
          <NavLink to="/uploads" className={linkClass}>Data uploads</NavLink>
        </nav>
        <div className="mt-6 mb-2 px-3 text-xs font-semibold tracking-wide text-slate-400 uppercase">Departments</div>
        <nav className="space-y-1">
          {DEPARTMENTS.filter((d) => user?.departments.includes(d)).map((d) => (
            <NavLink key={d} to={`/departments/${d}`} className={linkClass}>{DEPARTMENT_LABELS[d]}</NavLink>
          ))}
        </nav>
        <div className="mt-auto border-t border-slate-200 px-3 pt-4 text-sm">
          <div className="font-medium text-slate-800">{user?.name}</div>
          <div className="truncate text-xs text-slate-500">{user?.email}</div>
          <button onClick={logout} className="mt-2 text-xs text-indigo-600 hover:underline">Sign out</button>
        </div>
      </aside>
      <main className="flex-1 overflow-x-hidden">
        {isMockApi && (
          <div className="bg-amber-50 px-6 py-1.5 text-xs text-amber-800">Mock data: not connected to the backend yet.</div>
        )}
        <div className="mx-auto max-w-6xl p-6">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
