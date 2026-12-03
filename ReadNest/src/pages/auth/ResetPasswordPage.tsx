import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { extractErrorMessage } from '../../services/api';
import { authService } from '../../services/auth.service';

export function ResetPasswordPage() {
  const navigate = useNavigate();

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const hasLength = newPassword.length >= 8;
  const hasUppercase = /[A-Z]/.test(newPassword);
  const hasLowercase = /[a-z]/.test(newPassword);
  const hasNumber = /\d/.test(newPassword);
  const strengthCount = [hasLength, hasUppercase, hasLowercase, hasNumber].filter(Boolean).length;

  const strengthLabel =
    strengthCount <= 1
      ? 'Weak'
      : strengthCount === 2
        ? 'Fair'
        : strengthCount === 3
          ? 'Good'
          : 'Strong';

  const strengthColor =
    strengthCount <= 1
      ? 'bg-red-500'
      : strengthCount === 2
        ? 'bg-yellow-500'
        : strengthCount === 3
          ? 'bg-blue-500'
          : 'bg-emerald-500';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (newPassword.length < 6) {
      setErrorMsg('Password must be at least 6 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    try {
      setSubmitting(true);
      const res = await authService.resetPassword({ newPassword, confirmPassword });
      if (!res.success) {
        setErrorMsg(res.message || 'Unable to reset password.');
        return;
      }
      setSuccessMsg(true);
      window.setTimeout(() => navigate('/login', { replace: true }), 1000);
    } catch (err) {
      setErrorMsg(extractErrorMessage(err, 'Failed to reset password.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-indigo-50 via-white to-orange-50">
      <div className="bg-white/95 backdrop-blur rounded-3xl shadow-2xl max-w-md w-full p-8 sm:p-10 border border-white/20">
        <h1 className="text-2xl sm:text-3xl font-black text-gray-900 mb-2">
          Reset Password
        </h1>
        <p className="text-sm text-gray-500 mb-6">
          Create a strong new password for your ReadNest account.
        </p>

        {successMsg && (
          <div className="mb-4 p-3.5 bg-green-50 border-l-4 border-green-500 text-green-700 rounded-r-xl text-sm font-bold">
            Password reset successfully! Redirecting to login...
          </div>
        )}

        {errorMsg && (
          <div className="mb-4 p-3.5 bg-red-50 border-l-4 border-red-500 text-red-700 rounded-r-xl text-sm font-bold">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <input
              type={showNew ? 'text' : 'password'}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New Password"
              className="w-full pl-5 pr-12 py-3.5 bg-gray-50 border-2 border-gray-100 rounded-2xl outline-none font-semibold focus:border-indigo-600 focus:bg-white"
            />
            <button
              type="button"
              onClick={() => setShowNew((prev) => !prev)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-indigo-600 cursor-pointer"
            >
              <i className={showNew ? 'fas fa-eye-slash' : 'fas fa-eye'} />
            </button>
          </div>

          {newPassword && (
            <div className="space-y-2 p-3 bg-gray-50 rounded-xl text-xs">
              <div className="flex items-center justify-between font-bold">
                <span className="text-gray-500">Strength:</span>
                <span>{strengthLabel}</span>
              </div>
              <div className="h-1.5 w-full bg-gray-200 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all ${strengthColor}`}
                  style={{ width: `${(strengthCount / 4) * 100}%` }}
                />
              </div>
              <ul className="space-y-1 pt-1 text-gray-600">
                <li className={hasLength ? 'text-emerald-600 font-semibold' : ''}>
                  <i className={`fas ${hasLength ? 'fa-check' : 'fa-circle text-[6px]'} mr-2`} />
                  At least 8 characters
                </li>
                <li className={hasUppercase ? 'text-emerald-600 font-semibold' : ''}>
                  <i className={`fas ${hasUppercase ? 'fa-check' : 'fa-circle text-[6px]'} mr-2`} />
                  One uppercase letter
                </li>
                <li className={hasLowercase ? 'text-emerald-600 font-semibold' : ''}>
                  <i className={`fas ${hasLowercase ? 'fa-check' : 'fa-circle text-[6px]'} mr-2`} />
                  One lowercase letter
                </li>
                <li className={hasNumber ? 'text-emerald-600 font-semibold' : ''}>
                  <i className={`fas ${hasNumber ? 'fa-check' : 'fa-circle text-[6px]'} mr-2`} />
                  One number
                </li>
              </ul>
            </div>
          )}

          <div className="relative">
            <input
              type={showConfirm ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm Password"
              className="w-full pl-5 pr-12 py-3.5 bg-gray-50 border-2 border-gray-100 rounded-2xl outline-none font-semibold focus:border-indigo-600 focus:bg-white"
            />
            <button
              type="button"
              onClick={() => setShowConfirm((prev) => !prev)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-indigo-600 cursor-pointer"
            >
              <i className={showConfirm ? 'fas fa-eye-slash' : 'fas fa-eye'} />
            </button>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-indigo-600 text-white font-black py-4 rounded-2xl hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition disabled:opacity-60 cursor-pointer"
          >
            {submitting ? 'Updating Password...' : 'Update Password'}
          </button>
        </form>

        <div className="text-center mt-6">
          <Link to="/login" className="text-sm font-bold text-gray-500 hover:text-indigo-600">
            Back to Login
          </Link>
        </div>
      </div>
    </div>
  );
}
