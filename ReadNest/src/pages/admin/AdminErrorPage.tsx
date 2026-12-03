import { Link, useNavigate } from 'react-router-dom';

export function AdminErrorPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-6">
      <div className="max-w-lg w-full text-center space-y-6">
        <div className="w-20 h-20 rounded-3xl bg-rose-500/15 border border-rose-500/30 text-rose-400 flex items-center justify-center mx-auto">
          <i className="fas fa-shield-alt text-3xl" />
        </div>

        <h1 className="text-6xl font-black tracking-tighter text-rose-400">404</h1>
        <h2 className="text-2xl font-black uppercase tracking-tight">
          Access Point Missing
        </h2>
        <p className="text-sm text-slate-400">
          Restricted Admin Zone — The requested administrative resource could not be located.
        </p>

        <div className="flex flex-col sm:flex-row gap-3 justify-center pt-4">
          <Link
            to="/admin"
            className="px-6 py-3 rounded-2xl bg-indigo-600 text-white text-xs font-black uppercase tracking-widest hover:bg-indigo-500 transition"
          >
            Dashboard
          </Link>
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="px-6 py-3 rounded-2xl bg-white/10 text-white text-xs font-black uppercase tracking-widest hover:bg-white/20 transition cursor-pointer"
          >
            Go Back
          </button>
        </div>
      </div>
    </div>
  );
}
