import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAppDispatch } from '../../app/hooks';
import { hydrateUserSession } from '../../features/auth/authSlice';
import { extractErrorMessage } from '../../services/api';
import { authService } from '../../services/auth.service';

export function LoginPage() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const [searchParams] = useSearchParams();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [serverError, setServerError] = useState(searchParams.get('error') ?? '');
  const [successMsg, setSuccessMsg] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    authService
      .getLoginPageData()
      .then((res) => {
        if (!active) return;
        if (res.redirectTo === '/') {
          void dispatch(hydrateUserSession());
          navigate('/', { replace: true });
          return;
        }
        if (res.message) {
          setServerError(res.message);
        }
      })
      .catch(() => {
        // Ignore initial check errors
      });
    return () => {
      active = false;
    };
  }, [dispatch, navigate]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setEmailError('');
    setPasswordError('');
    setServerError('');

    let valid = true;
    if (!email.trim()) {
      setEmailError('Email is required');
      valid = false;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setEmailError('Enter a valid email address');
      valid = false;
    }
    if (!password) {
      setPasswordError('Password is required');
      valid = false;
    }
    if (!valid) return;

    try {
      setSubmitting(true);
      const res = await authService.login({ email: email.trim(), password });
      if (!res.success) {
        setServerError(res.message || 'Invalid credentials');
        return;
      }
      setSuccessMsg(true);
      await dispatch(hydrateUserSession());
      navigate(res.redirectTo || '/', { replace: true });
    } catch (err) {
      setServerError(extractErrorMessage(err, 'Login failed. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-6 lg:p-8 bg-gradient-to-br from-indigo-50 via-white to-orange-50">
      <div className="bg-white/95 backdrop-blur rounded-3xl shadow-2xl max-w-md w-full p-6 sm:p-10 lg:p-12 border border-white/20">
        <div className="text-center mb-8">
          <h1 className="text-3xl sm:text-4xl font-black text-gray-900 leading-tight">
            Log-In
          </h1>
          <p className="text-gray-500 text-sm mt-2">Welcome back to ReadNest</p>
        </div>

        {successMsg && (
          <div className="mb-4 p-4 bg-green-50 border-l-4 border-green-500 text-green-700 rounded-r-lg text-sm font-bold flex items-center gap-3">
            <i className="fas fa-circle-check text-lg" />
            <span>Login successful! Redirecting...</span>
          </div>
        )}

        {serverError && (
          <div className="mb-4 p-4 bg-red-50 border-l-4 border-red-500 text-red-700 rounded-r-lg text-sm font-bold flex items-center gap-3">
            <i className="fas fa-circle-exclamation text-lg" />
            <span>{serverError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          <div>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter Your Email"
              className="w-full px-6 py-4 bg-gray-50 border-2 border-gray-100 rounded-2xl outline-none text-gray-800 font-bold focus:border-indigo-600 focus:bg-white transition-all placeholder:text-gray-300"
            />
            {emailError && (
              <p className="text-red-600 text-[11px] font-black uppercase tracking-wider mt-2 ml-2">
                <i className="fas fa-triangle-exclamation mr-1" />
                <span>{emailError}</span>
              </p>
            )}
          </div>

          <div>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter Password"
                className="w-full pl-6 pr-12 py-4 bg-gray-50 border-2 border-gray-100 rounded-2xl outline-none text-gray-800 font-bold focus:border-indigo-600 focus:bg-white transition-all placeholder:text-gray-300"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-5 top-1/2 -translate-y-1/2 text-gray-400 cursor-pointer hover:text-indigo-600 transition-colors"
                aria-label="Toggle password visibility"
              >
                <i className={showPassword ? 'fas fa-eye-slash' : 'fas fa-eye'} />
              </button>
            </div>
            {passwordError && (
              <p className="text-red-600 text-[11px] font-black uppercase tracking-wider mt-2 ml-2">
                <i className="fas fa-triangle-exclamation mr-1" />
                <span>{passwordError}</span>
              </p>
            )}
          </div>

          <div className="text-right">
            <Link
              to="/forgot-password"
              className="text-xs sm:text-sm font-bold text-gray-500 hover:text-indigo-600 transition-colors"
            >
              Forgot Password?
            </Link>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-indigo-600 text-white font-black text-lg py-4 rounded-2xl hover:bg-indigo-700 shadow-lg shadow-indigo-200 active:scale-[0.98] transition-all disabled:opacity-60 cursor-pointer"
          >
            {submitting ? 'Logging in...' : 'Log-In'}
          </button>
        </form>

        <div className="text-center mt-8">
          <p className="text-gray-500 text-sm font-bold">
            Don&apos;t have an account?
            <Link to="/signup" className="text-indigo-600 hover:underline ml-1">
              SignUp
            </Link>
          </p>
        </div>

        <div className="flex items-center my-8">
          <div className="flex-1 border-t border-gray-200" />
          <span className="px-4 text-[10px] uppercase tracking-widest font-black text-gray-400">
            Or Login with
          </span>
          <div className="flex-1 border-t border-gray-200" />
        </div>

        <div className="text-center">
          <a
            href={authService.getGoogleAuthUrl()}
            className="w-full inline-flex items-center justify-center bg-white border-2 border-gray-100 px-8 py-3.5 rounded-2xl shadow-sm hover:shadow-md hover:border-indigo-100 transition-all active:scale-[0.98]"
          >
            <svg className="w-5 h-5 mr-3" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            <span className="font-bold text-gray-700">Continue with Google</span>
          </a>
        </div>
      </div>
    </div>
  );
}
