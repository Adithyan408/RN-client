import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import Swal from 'sweetalert2';
import { useAppDispatch } from '../../app/hooks';
import { ImageCropperModal } from '../../components/common/ImageCropperModal';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { StatusBanner } from '../../components/common/StatusBanner';
import { AccountLayout } from '../../components/layout/AccountLayout';
import { useUI } from '../../context/UIContext';
import { setUser as setReduxUser } from '../../features/auth/authSlice';
import { setCartCount } from '../../features/cart/cartSlice';
import { extractErrorMessage } from '../../services/api';
import { profileService } from '../../services/profile.service';
import type { User } from '../../types/user.types';

export function ProfilePage() {
  const dispatch = useAppDispatch();
  const { showToast } = useUI();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [profile, setProfile] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [statusBanner, setStatusBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [editingInfo, setEditingInfo] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [savingInfo, setSavingInfo] = useState(false);

  const [cropFile, setCropFile] = useState<File | null>(null);

  // Email modal
  const [emailModalOpen, setEmailModalOpen] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [emailOtpSent, setEmailOtpSent] = useState(false);
  const [emailOtp, setEmailOtp] = useState('');
  const [emailBusy, setEmailBusy] = useState(false);

  // Set password modal (for OAuth accounts without password)
  const [setPassOpen, setSetPassOpen] = useState(false);
  const [setPassOtpSent, setSetPassOtpSent] = useState(false);
  const [setPassOtp, setSetPassOtp] = useState('');
  const [setPassVal, setSetPassVal] = useState('');
  const [setPassConfirm, setSetPassConfirm] = useState('');
  const [setPassBusy, setSetPassBusy] = useState(false);

  // Change password modal
  const [changePassOpen, setChangePassOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [changePassBusy, setChangePassBusy] = useState(false);

  const loadProfile = useCallback(async () => {
    try {
      const res = await profileService.getProfile();
      if (res.user) {
        setProfile(res.user);
        dispatch(setReduxUser(res.user));
        dispatch(setCartCount(res.cartCount ?? 0));
        const parts = (res.user.name || '').trim().split(/\s+/);
        setFirstName(parts[0] ?? '');
        setLastName(parts.slice(1).join(' '));
        setPhone(res.user.phone ?? '');
      }
      if (res.message) {
        setStatusBanner({
          type: res.status === 'error' ? 'error' : 'success',
          text: res.message,
        });
      }
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to load profile'), 'error');
    } finally {
      setLoading(false);
    }
  }, [dispatch, showToast]);

  useEffect(() => {
    void Promise.resolve().then(loadProfile);
  }, [loadProfile]);

  const handleSaveBasicInfo = async (e: FormEvent) => {
    e.preventDefault();
    if (!firstName.trim()) {
      showToast('First name is required', 'error');
      return;
    }
    try {
      setSavingInfo(true);
      const res = await profileService.updateProfile({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone: phone.trim(),
      });
      if (!res.success) {
        showToast(res.message || 'Update failed', 'error');
        return;
      }
      setEditingInfo(false);
      showToast('Profile updated successfully', 'success');
      await loadProfile();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to update profile'), 'error');
    } finally {
      setSavingInfo(false);
    }
  };

  const handleFilePick = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setCropFile(file);
    }
    e.target.value = '';
  };

  const handleUploadCroppedAvatar = async (croppedFile: File) => {
    setCropFile(null);
    try {
      const res = await profileService.uploadProfileImage(croppedFile);
      if (res.success === false) {
        showToast(res.message || 'Photo upload failed', 'error');
      } else {
        showToast('Profile photo updated successfully!', 'success');
        await loadProfile();
      }
    } catch (err) {
      showToast(extractErrorMessage(err, 'Photo upload failed'), 'error');
    }
  };

  const handleDeleteAvatar = async () => {
    const confirm = await Swal.fire({
      title: 'Remove Profile Photo?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      confirmButtonText: 'Remove',
    });
    if (!confirm.isConfirmed) return;

    try {
      await profileService.deleteProfileImage();
      showToast('Profile photo removed', 'success');
      await loadProfile();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to remove photo'), 'error');
    }
  };

  const handleSendEmailOtp = async () => {
    if (!newEmail.trim()) return;
    try {
      setEmailBusy(true);
      const res = await profileService.requestEmailUpdateOtp(newEmail.trim());
      if (!res.success) {
        showToast(res.message || 'Failed to send OTP', 'error');
        return;
      }
      setEmailOtpSent(true);
      showToast('OTP sent to your new email', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Unable to send OTP'), 'error');
    } finally {
      setEmailBusy(false);
    }
  };

  const handleVerifyEmailOtp = async () => {
    try {
      setEmailBusy(true);
      const res = await profileService.verifyEmailUpdateOtp(emailOtp.trim());
      if (!res.success) {
        showToast(res.message || 'Invalid OTP', 'error');
        return;
      }
      setEmailModalOpen(false);
      setEmailOtpSent(false);
      setEmailOtp('');
      setNewEmail('');
      showToast('Email updated successfully', 'success');
      await loadProfile();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Email verification failed'), 'error');
    } finally {
      setEmailBusy(false);
    }
  };

  const handleSendSetPassOtp = async () => {
    if (!profile?.email) return;
    try {
      setSetPassBusy(true);
      const res = await profileService.requestSetPasswordOtp(profile.email);
      if (!res.success) {
        showToast(res.message || 'Failed to send OTP', 'error');
        return;
      }
      setSetPassOtpSent(true);
      showToast('OTP sent to your email', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to send OTP'), 'error');
    } finally {
      setSetPassBusy(false);
    }
  };

  const handleSubmitSetPassword = async (e: FormEvent) => {
    e.preventDefault();
    if (!profile?.email) return;
    if (setPassVal !== setPassConfirm) {
      showToast('Passwords do not match', 'error');
      return;
    }
    try {
      setSetPassBusy(true);
      const res = await profileService.verifyAndSetPassword({
        email: profile.email,
        otp: setPassOtp.trim(),
        password: setPassVal,
        confirmPassword: setPassConfirm,
      });
      if (!res.success) {
        showToast(res.message || 'Failed to set password', 'error');
        return;
      }
      setSetPassOpen(false);
      setSetPassOtpSent(false);
      setSetPassOtp('');
      setSetPassVal('');
      setSetPassConfirm('');
      showToast('Password set successfully!', 'success');
      await loadProfile();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to set password'), 'error');
    } finally {
      setSetPassBusy(false);
    }
  };

  const handleSubmitChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      showToast('New password must be at least 6 characters', 'error');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      showToast('New passwords do not match', 'error');
      return;
    }
    try {
      setChangePassBusy(true);
      const res = await profileService.changePassword({
        currentPassword,
        newPassword,
      });
      if (!res.success) {
        showToast(res.message || 'Failed to change password', 'error');
        return;
      }
      setChangePassOpen(false);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      showToast('Password updated successfully!', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Password change failed'), 'error');
    } finally {
      setChangePassBusy(false);
    }
  };

  const handleCopyReferral = async () => {
    if (!profile?.referralCode) return;
    try {
      await navigator.clipboard.writeText(profile.referralCode);
      showToast('Referral code copied!', 'success');
    } catch {
      showToast('Unable to copy referral code', 'error');
    }
  };

  return (
    <AccountLayout>
      {loading || !profile ? (
        <LoadingSpinner message="Loading profile..." />
      ) : (
        <div className="max-w-4xl mx-auto space-y-6">
          {statusBanner && (
            <StatusBanner
              type={statusBanner.type}
              message={statusBanner.text}
              onDismiss={() => setStatusBanner(null)}
            />
          )}

          {/* Avatar + Basic Info Card */}
          <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-gray-200">
            <div className="flex flex-col sm:flex-row items-center gap-6 pb-6 border-b border-gray-100">
              <div className="relative group w-24 h-24 rounded-full overflow-hidden bg-indigo-100 flex items-center justify-center shrink-0">
                {profile.profileImage ? (
                  <img
                    src={profile.profileImage}
                    alt={profile.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-3xl font-black text-indigo-600">
                    {profile.name.charAt(0).toUpperCase()}
                  </span>
                )}
              </div>

              <div className="flex-1 text-center sm:text-left">
                <h1 className="text-2xl font-bold text-gray-900">{profile.name}</h1>
                <p className="text-sm text-gray-500">{profile.email}</p>
                <div className="flex flex-wrap justify-center sm:justify-start gap-2 mt-3">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFilePick}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3.5 py-1.5 rounded-lg bg-indigo-50 text-indigo-600 text-xs font-bold hover:bg-indigo-100 cursor-pointer"
                  >
                    <i className="fas fa-camera mr-1.5" />
                    Change Photo
                  </button>
                  {profile.profileImage && (
                    <button
                      type="button"
                      onClick={() => void handleDeleteAvatar()}
                      className="px-3.5 py-1.5 rounded-lg bg-red-50 text-red-600 text-xs font-bold hover:bg-red-100 cursor-pointer"
                    >
                      <i className="fas fa-trash mr-1.5" />
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </div>

            <form onSubmit={handleSaveBasicInfo} className="pt-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-gray-900">Personal Information</h2>
                <button
                  type="button"
                  onClick={() => setEditingInfo((prev) => !prev)}
                  className="text-sm font-bold text-indigo-600 hover:underline cursor-pointer"
                >
                  {editingInfo ? 'Cancel' : 'Edit'}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">
                    First Name
                  </label>
                  <input
                    type="text"
                    disabled={!editingInfo}
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-sm disabled:bg-gray-50 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">
                    Last Name
                  </label>
                  <input
                    type="text"
                    disabled={!editingInfo}
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-sm disabled:bg-gray-50 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-gray-500 mb-1">
                    Phone Number
                  </label>
                  <input
                    type="text"
                    disabled={!editingInfo}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Add phone number"
                    className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-sm disabled:bg-gray-50 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              {editingInfo && (
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={savingInfo}
                    className="px-6 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-bold hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
                  >
                    {savingInfo ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              )}
            </form>
          </div>

          {/* Email & Security Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-200 flex flex-col justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-gray-900 mb-1">Email Address</h2>
                <p className="text-sm text-gray-500 break-all">{profile.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setEmailModalOpen(true)}
                className="w-fit px-4 py-2 rounded-xl bg-gray-900 text-white text-xs font-bold hover:bg-gray-800 cursor-pointer"
              >
                Update Email
              </button>
            </div>

            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-200 flex flex-col justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-gray-900 mb-1">Account Security</h2>
                <p className="text-sm text-gray-500">
                  {profile.hasPassword
                    ? 'Update your account password periodically.'
                    : 'Set a password for email login alongside Google Sign-In.'}
                </p>
              </div>
              {profile.hasPassword ? (
                <button
                  type="button"
                  onClick={() => setChangePassOpen(true)}
                  className="w-fit px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 cursor-pointer"
                >
                  Change Password
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setSetPassOpen(true)}
                  className="w-fit px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 cursor-pointer"
                >
                  Set Password
                </button>
              )}
            </div>
          </div>

          {/* Referral Program Card */}
          {profile.referralCode && (
            <div className="bg-gradient-to-r from-indigo-600 to-indigo-800 text-white rounded-2xl p-6 shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold">Invite &amp; Earn Rewards</h2>
                <p className="text-xs text-indigo-100 mt-1">
                  Share your referral code with friends to unlock special voucher rewards.
                </p>
              </div>
              <div className="flex items-center gap-2 bg-white/15 px-4 py-2.5 rounded-xl border border-white/25">
                <span className="font-mono font-bold tracking-wider text-sm">
                  {profile.referralCode}
                </span>
                <button
                  type="button"
                  onClick={() => void handleCopyReferral()}
                  className="px-2.5 py-1 bg-white text-indigo-700 rounded-lg text-xs font-bold hover:bg-indigo-50 cursor-pointer"
                >
                  Copy
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Email Update Modal */}
      {emailModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-gray-900">Update Email Address</h3>
              <button
                type="button"
                onClick={() => setEmailModalOpen(false)}
                className="text-gray-400 hover:text-gray-700 cursor-pointer"
              >
                <i className="fas fa-times" />
              </button>
            </div>
            <div className="space-y-3">
              <input
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="Enter new email"
                disabled={emailOtpSent}
                className="w-full border rounded-xl px-4 py-2.5 text-sm"
              />
              {!emailOtpSent ? (
                <button
                  type="button"
                  disabled={emailBusy}
                  onClick={() => void handleSendEmailOtp()}
                  className="w-full py-2.5 bg-indigo-600 text-white rounded-xl font-bold text-sm cursor-pointer disabled:opacity-60"
                >
                  {emailBusy ? 'Sending...' : 'Send Verification OTP'}
                </button>
              ) : (
                <>
                  <input
                    type="text"
                    value={emailOtp}
                    onChange={(e) => setEmailOtp(e.target.value)}
                    placeholder="Enter 6-digit OTP"
                    className="w-full border rounded-xl px-4 py-2.5 text-sm"
                  />
                  <button
                    type="button"
                    disabled={emailBusy}
                    onClick={() => void handleVerifyEmailOtp()}
                    className="w-full py-2.5 bg-emerald-600 text-white rounded-xl font-bold text-sm cursor-pointer disabled:opacity-60"
                  >
                    {emailBusy ? 'Verifying...' : 'Verify & Update Email'}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Set Password Modal */}
      {setPassOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-gray-900">Set Account Password</h3>
              <button
                type="button"
                onClick={() => setSetPassOpen(false)}
                className="text-gray-400 hover:text-gray-700 cursor-pointer"
              >
                <i className="fas fa-times" />
              </button>
            </div>
            {!setPassOtpSent ? (
              <div className="space-y-4">
                <p className="text-sm text-gray-600">
                  We will send an OTP to <span className="font-bold">{profile?.email}</span> to
                  authorize setting a password.
                </p>
                <button
                  type="button"
                  disabled={setPassBusy}
                  onClick={() => void handleSendSetPassOtp()}
                  className="w-full py-2.5 bg-indigo-600 text-white rounded-xl font-bold text-sm cursor-pointer disabled:opacity-60"
                >
                  {setPassBusy ? 'Sending...' : 'Send OTP'}
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmitSetPassword} className="space-y-3">
                <input
                  type="text"
                  value={setPassOtp}
                  onChange={(e) => setSetPassOtp(e.target.value)}
                  placeholder="Enter OTP"
                  required
                  className="w-full border rounded-xl px-4 py-2.5 text-sm"
                />
                <input
                  type="password"
                  value={setPassVal}
                  onChange={(e) => setSetPassVal(e.target.value)}
                  placeholder="New Password"
                  required
                  className="w-full border rounded-xl px-4 py-2.5 text-sm"
                />
                <input
                  type="password"
                  value={setPassConfirm}
                  onChange={(e) => setSetPassConfirm(e.target.value)}
                  placeholder="Confirm Password"
                  required
                  className="w-full border rounded-xl px-4 py-2.5 text-sm"
                />
                <button
                  type="submit"
                  disabled={setPassBusy}
                  className="w-full py-2.5 bg-indigo-600 text-white rounded-xl font-bold text-sm cursor-pointer disabled:opacity-60"
                >
                  {setPassBusy ? 'Saving...' : 'Save Password'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Change Password Modal */}
      {changePassOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-gray-900">Change Password</h3>
              <button
                type="button"
                onClick={() => setChangePassOpen(false)}
                className="text-gray-400 hover:text-gray-700 cursor-pointer"
              >
                <i className="fas fa-times" />
              </button>
            </div>
            <form onSubmit={handleSubmitChangePassword} className="space-y-3">
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Current Password"
                required
                className="w-full border rounded-xl px-4 py-2.5 text-sm"
              />
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="New Password"
                required
                className="w-full border rounded-xl px-4 py-2.5 text-sm"
              />
              <input
                type="password"
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                placeholder="Confirm New Password"
                required
                className="w-full border rounded-xl px-4 py-2.5 text-sm"
              />
              <div className="text-right">
                <Link to="/forgot-password" className="text-xs text-indigo-600 hover:underline">
                  Forgot current password?
                </Link>
              </div>
              <button
                type="submit"
                disabled={changePassBusy}
                className="w-full py-2.5 bg-indigo-600 text-white rounded-xl font-bold text-sm cursor-pointer disabled:opacity-60"
              >
                {changePassBusy ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          </div>
        </div>
      )}

      <ImageCropperModal
        file={cropFile}
        aspectRatio={1}
        title="Crop Profile Photo"
        onCancel={() => setCropFile(null)}
        onConfirm={(cropped) => void handleUploadCroppedAvatar(cropped)}
      />
    </AccountLayout>
  );
}
