import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { extractErrorMessage } from '../../services/api';
import { authService } from '../../services/auth.service';

export function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [serverError, setServerError] = useState(searchParams.get('error') ?? '');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setEmailError('');
    setServerError('');

    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setEmailError('Please enter a valid email address');
      return;
    }

    try {
      setSubmitting(true);
      const res = await authService.sendForgotPasswordEmail(email.trim());
      if (!res.success) {
        setServerError(res.message || 'Unable to process request');
        return;
      }
      navigate(
        res.redirectTo || `/verify-otp?forgot=true&email=${encodeURIComponent(email.trim())}`,
      );
    } catch (err) {
      setServerError(extractErrorMessage(err, 'User not found or email error.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-indigo-50 via-white to-orange-50">
      <div className="bg-white/95 backdrop-blur rounded-3xl shadow-2xl max-w-md w-full p-8 sm:p-10 border border-white/20">
        <Link
          to="/login"
          className="inline-flex items-center gap-2 text-sm font-bold text-gray-500 hover:text-indigo-600 mb-6"
        >
          <i className="fas fa-arrow-left" />
          Back to Login
        </Link>

        <h1 className="text-2xl sm:text-3xl font-black text-gray-900 mb-2">
          Forgot Password?
        </h1>
        <p className="text-sm text-gray-500 mb-6">
          Enter your registered email and we&apos;ll send you a verification OTP.
        </p>

        {serverError && (
          <div className="mb-4 p-3.5 bg-red-50 border-l-4 border-red-500 text-red-700 rounded-r-xl text-sm font-bold">
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          <div>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter Registered Email"
              className="w-full px-5 py-4 bg-gray-50 border-2 border-gray-100 rounded-2xl outline-none text-gray-800 font-bold focus:border-indigo-600 focus:bg-white transition-all"
            />
            {emailError && (
              <p className="text-red-600 text-xs font-bold mt-2 ml-1">{emailError}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-indigo-600 text-white font-black py-4 rounded-2xl hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition disabled:opacity-60 cursor-pointer"
          >
            {submitting ? 'Sending OTP...' : 'Send Verification OTP'}
          </button>
        </form>
      </div>
    </div>
  );
}
