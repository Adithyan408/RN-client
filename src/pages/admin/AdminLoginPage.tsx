import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAppDispatch } from '../../app/hooks';
import { setAdminAuthenticated } from '../../features/auth/authSlice';
import { adminService } from '../../services/admin.service';
import { extractErrorMessage } from '../../services/api';

export function AdminLoginPage() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setEmailError('');
    setPasswordError('');
    setServerError('');

    let valid = true;
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setEmailError('Valid admin email is required');
      valid = false;
    }
    if (!password) {
      setPasswordError('Password is required');
      valid = false;
    }
    if (!valid) return;

    try {
      setSubmitting(true);
      const res = await adminService.login({ email: email.trim(), password });
      if (!res.success) {
        setServerError(res.message || 'Invalid admin credentials');
        return;
      }
      dispatch(setAdminAuthenticated(true));
      navigate('/admin', { replace: true });
    } catch (err) {
      setServerError(extractErrorMessage(err, 'Invalid admin credentials'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-8 sm:p-10">
        <div className="text-center mb-8">
          <div className="w-14 h-14 bg-indigo-900 text-white rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
            <i className="fas fa-user-shield text-2xl" />
          </div>
          <h1 className="text-2xl font-black text-gray-900 uppercase tracking-tight">
            Admin Portal
          </h1>
          <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mt-1">
            ReadNest Command Center
          </p>
        </div>

        {serverError && (
          <div className="mb-5 p-3.5 bg-red-50 border-l-4 border-red-500 text-red-700 rounded-r-xl text-xs font-bold flex items-center gap-2">
            <i className="fas fa-exclamation-triangle" />
            <span>{serverError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          <div>
            <label className="block text-[10px] font-black uppercase tracking-widest text-gray-400 mb-1.5">
              Admin Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@readnest.com"
              className="w-full px-4 py-3.5 bg-gray-50 border-2 border-gray-100 rounded-xl outline-none text-sm font-bold text-gray-800 focus:border-indigo-600 focus:bg-white transition"
            />
            {emailError && (
              <p className="text-red-500 text-xs font-bold mt-1.5">{emailError}</p>
            )}
          </div>

          <div>
            <label className="block text-[10px] font-black uppercase tracking-widest text-gray-400 mb-1.5">
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full pl-4 pr-11 py-3.5 bg-gray-50 border-2 border-gray-100 rounded-xl outline-none text-sm font-bold text-gray-800 focus:border-indigo-600 focus:bg-white transition"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-indigo-600 cursor-pointer"
              >
                <i className={showPassword ? 'fas fa-eye-slash' : 'fas fa-eye'} />
              </button>
            </div>
            {passwordError && (
              <p className="text-red-500 text-xs font-bold mt-1.5">{passwordError}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-indigo-900 text-white py-4 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-indigo-800 shadow-lg transition disabled:opacity-60 cursor-pointer"
          >
            {submitting ? 'Authorizing...' : 'Authorize Session'}
          </button>
        </form>

        <div className="text-center mt-6">
          <Link to="/" className="text-xs font-bold text-gray-400 hover:text-indigo-600">
            Return to Storefront
          </Link>
        </div>
      </div>
    </div>
  );
}
