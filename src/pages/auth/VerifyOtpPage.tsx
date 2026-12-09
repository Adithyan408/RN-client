import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAppDispatch } from '../../app/hooks';
import { hydrateUserSession } from '../../features/auth/authSlice';
import { extractErrorMessage } from '../../services/api';
import { authService } from '../../services/auth.service';

export function VerifyOtpPage() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const state = (location.state as { name?: string; email?: string } | null) ?? null;

  const email = searchParams.get('email') || state?.email || '';
  const isForgot = searchParams.get('forgot') === 'true';

  const [digits, setDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [timer, setTimer] = useState(60);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (timer <= 0) return;
    const id = window.setInterval(() => {
      setTimer((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [timer]);

  const handleDigitChange = (index: number, value: string) => {
    const clean = value.replace(/\D/g, '').slice(-1);
    const updated = [...digits];
    updated[index] = clean;
    setDigits(updated);

    if (clean && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, key: string) => {
    if (key === 'Backspace' && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerify = async () => {
    const otp = digits.join('');
    if (otp.length !== 6) {
      setErrorMsg('Please enter all 6 digits.');
      return;
    }

    setErrorMsg('');
    setSuccessMsg('');

    try {
      setSubmitting(true);
      const res = isForgot
        ? await authService.verifyForgotOtp({ otp })
        : await authService.verifySignupOtp({ otp });

      if (!res.success) {
        setErrorMsg(res.message || 'Invalid OTP. Please try again.');
        return;
      }

      setSuccessMsg(res.message || 'OTP verified!');
      if (!isForgot) {
        await dispatch(hydrateUserSession());
      }
      const nextUrl = res.redirect || res.redirectTo || (isForgot ? `/reset-password?email=${encodeURIComponent(email)}` : '/');
      navigate(nextUrl, { replace: true });
    } catch (err) {
      setErrorMsg(extractErrorMessage(err, 'Invalid or expired OTP.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (timer > 0) return;
    try {
      setErrorMsg('');
      await authService.resendOtp({ name: state?.name || 'User', email });
      setTimer(60);
      setSuccessMsg('OTP resent successfully!');
    } catch (err) {
      setErrorMsg(extractErrorMessage(err, 'Failed to resend OTP.'));
    }
  };

  const formattedTimer = `00:${String(timer).padStart(2, '0')}`;

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-indigo-50 via-white to-orange-50">
      <div className="bg-white/95 backdrop-blur rounded-3xl shadow-2xl max-w-md w-full p-8 sm:p-10 text-center border border-white/20">
        <div className="w-16 h-16 bg-indigo-100 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-5">
          <i className="fas fa-shield-halved text-2xl" />
        </div>

        <h1 className="text-2xl sm:text-3xl font-black text-gray-900 mb-2">
          Verify OTP
        </h1>
        <p className="text-sm text-gray-500 mb-6">
          Enter the 6-digit code sent to{' '}
          <span className="font-semibold text-gray-800">{email || 'your email'}</span>
        </p>

        {errorMsg && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm font-medium">
            {errorMsg}
          </div>
        )}
        {successMsg && (
          <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl text-sm font-medium">
            {successMsg}
          </div>
        )}

        <div className="flex justify-center gap-2 sm:gap-3 mb-6">
          {digits.map((digit, index) => (
            <input
              key={index}
              ref={(el) => {
                inputRefs.current[index] = el;
              }}
              type="text"
              inputMode="numeric"
              maxLength={1}
              value={digit}
              onChange={(e) => handleDigitChange(index, e.target.value)}
              onKeyDown={(e) => handleKeyDown(index, e.key)}
              className="w-11 h-12 sm:w-12 sm:h-14 text-center text-xl font-black border-2 border-gray-200 rounded-xl focus:border-indigo-600 outline-none bg-gray-50 focus:bg-white transition"
            />
          ))}
        </div>

        <div className="text-sm text-gray-500 mb-6 flex items-center justify-center gap-2">
          <span>Code expires in</span>
          <span className="font-bold text-indigo-600">{formattedTimer}</span>
        </div>

        <button
          type="button"
          disabled={submitting}
          onClick={() => void handleVerify()}
          className="w-full bg-indigo-600 text-white font-bold py-3.5 rounded-2xl hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition disabled:opacity-60 cursor-pointer"
        >
          {submitting ? 'Verifying...' : 'Confirm & Verify'}
        </button>

        <div className="mt-5 flex items-center justify-between text-xs font-semibold">
          <Link to="/signup" className="text-gray-500 hover:text-gray-800">
            <i className="fas fa-arrow-left mr-1" /> Back to SignUp
          </Link>

          <button
            type="button"
            disabled={timer > 0}
            onClick={() => void handleResend()}
            className="text-indigo-600 hover:underline disabled:text-gray-400 disabled:no-underline cursor-pointer disabled:cursor-not-allowed"
          >
            Resend Code
          </button>
        </div>
      </div>
    </div>
  );
}
