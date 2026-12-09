import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ImageCropperModal } from '../../components/common/ImageCropperModal';
import { AdminLayout } from '../../components/layout/AdminLayout';
import { useUI } from '../../context/UIContext';
import { adminService } from '../../services/admin.service';
import { extractErrorMessage } from '../../services/api';

export function AdminAddBannerPage() {
  const navigate = useNavigate();
  const { showToast } = useUI();

  const [title, setTitle] = useState('');
  const [status, setStatus] = useState('ACTIVE');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [croppedFile, setCroppedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [pendingCrop, setPendingCrop] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const handleFilePick = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) setPendingCrop(file);
    e.target.value = '';
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (!title.trim()) next.title = 'Banner title is required';
    if (!croppedFile) next.bannerImage = 'Banner image is required';
    if (!startDate) next.startDate = 'Start date is required';
    if (!endDate) next.endDate = 'End date is required';
    if (Object.keys(next).length > 0) {
      setErrors(next);
      return;
    }

    const formData = new FormData();
    formData.append('title', title.trim());
    formData.append('status', status);
    formData.append('startDate', startDate);
    formData.append('endDate', endDate);
    if (croppedFile) formData.append('bannerImage', croppedFile);

    try {
      setSubmitting(true);
      const res = await adminService.addBanner(formData);
      if (!res.success) {
        if (res.errors) setErrors(res.errors);
        showToast(res.message || 'Please check banner fields', 'error');
        return;
      }
      showToast('Banner added successfully!', 'success');
      navigate('/admin/banner?status=added');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to add banner'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AdminLayout>
      <div className="max-w-3xl mx-auto bg-white rounded-3xl shadow-sm border border-gray-100 p-6 sm:p-10 space-y-6">
        <div className="flex items-center gap-4">
          <Link
            to="/admin/banner"
            className="w-10 h-10 flex items-center justify-center bg-gray-100 rounded-full text-gray-500 hover:text-gray-900"
          >
            <i className="fas fa-arrow-left" />
          </Link>
          <h1 className="text-2xl font-black text-gray-900 uppercase tracking-tight">
            Add Banner
          </h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 text-sm">
          <div>
            <label className="block text-xs font-bold uppercase text-gray-500 mb-1">
              Campaign Title *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="home-page"
              className="w-full border border-gray-200 rounded-xl px-4 py-3 font-semibold"
            />
            {errors.title && <p className="text-xs text-red-500 mt-1">{errors.title}</p>}
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-gray-500 mb-1">
              Banner Image (16:9) *
            </label>
            <label className="block border-2 border-dashed border-gray-200 rounded-2xl p-6 text-center cursor-pointer hover:border-indigo-400 transition">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Banner preview"
                  className="w-full h-48 object-cover rounded-xl"
                />
              ) : (
                <div className="text-gray-400 space-y-2 py-6">
                  <i className="fas fa-cloud-upload-alt text-3xl" />
                  <p className="text-xs font-bold uppercase">Click to upload &amp; crop banner</p>
                </div>
              )}
              <input type="file" accept="image/*" onChange={handleFilePick} className="hidden" />
            </label>
            {errors.bannerImage && (
              <p className="text-xs text-red-500 mt-1">{errors.bannerImage}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase text-gray-500 mb-1">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-3 py-2.5 bg-white font-semibold"
              >
                <option value="ACTIVE">ACTIVE</option>
                <option value="INACTIVE">INACTIVE</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-gray-500 mb-1">
                Start Date *
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-3 py-2.5"
              />
              {errors.startDate && (
                <p className="text-xs text-red-500 mt-1">{errors.startDate}</p>
              )}
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-gray-500 mb-1">
                End Date *
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-3 py-2.5"
              />
              {errors.endDate && <p className="text-xs text-red-500 mt-1">{errors.endDate}</p>}
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-4 rounded-2xl bg-indigo-600 text-white text-xs font-black uppercase tracking-widest hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
          >
            {submitting ? 'Publishing...' : 'Create Banner'}
          </button>
        </form>
      </div>

      <ImageCropperModal
        file={pendingCrop}
        aspectRatio={16 / 9}
        title="Crop Banner Image (16:9)"
        onCancel={() => setPendingCrop(null)}
        onConfirm={(cropped) => {
          setPendingCrop(null);
          if (previewUrl) URL.revokeObjectURL(previewUrl);
          setCroppedFile(cropped);
          setPreviewUrl(URL.createObjectURL(cropped));
        }}
      />
    </AdminLayout>
  );
}
