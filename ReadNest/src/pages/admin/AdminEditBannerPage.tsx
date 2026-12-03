import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Swal from 'sweetalert2';
import { ImageCropperModal } from '../../components/common/ImageCropperModal';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { AdminLayout } from '../../components/layout/AdminLayout';
import { useUI } from '../../context/UIContext';
import { adminService } from '../../services/admin.service';
import { extractErrorMessage } from '../../services/api';
import type { BreadcrumbItem } from '../../types/user.types';
import { toDateInputValue } from '../../utils/formatters';

export function AdminEditBannerPage() {
  const navigate = useNavigate();
  const { showToast } = useUI();
  const [searchParams] = useSearchParams();
  const id = searchParams.get('id') || '';

  const [breadcrumbs, setBreadcrumbs] = useState<BreadcrumbItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [title, setTitle] = useState('');
  const [status, setStatus] = useState('ACTIVE');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [existingImage, setExistingImage] = useState('');
  const [croppedFile, setCroppedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [pendingCrop, setPendingCrop] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!id) {
      navigate('/admin/banner', { replace: true });
      return;
    }
    let active = true;
    adminService
      .getEditBanner(id)
      .then((res) => {
        if (!active || !res.data) return;
        const b = res.data;
        setTitle(b.title);
        setStatus(b.status);
        setStartDate(toDateInputValue(b.startDate));
        setEndDate(toDateInputValue(b.endDate));
        setExistingImage(b.bannerImage);
        setPreviewUrl(b.bannerImage);
        setBreadcrumbs(res.breadcrumbs ?? []);
      })
      .catch(() => {
        if (active) navigate('/admin/banner', { replace: true });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, navigate]);

  const handleFilePick = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) setPendingCrop(file);
    e.target.value = '';
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const formData = new FormData();
    formData.append('title', title.trim());
    formData.append('status', status);
    formData.append('startDate', startDate);
    formData.append('endDate', endDate);
    formData.append('existingImage', existingImage);
    if (croppedFile) {
      formData.append('bannerImage', croppedFile);
    }

    try {
      setSubmitting(true);
      const res = await adminService.updateBanner(id, formData);
      if (!res.success) {
        showToast(res.message || 'Update failed', 'error');
        return;
      }
      showToast('Banner updated!', 'success');
      navigate('/admin/banner?status=updated');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to update banner'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    const confirm = await Swal.fire({
      title: 'Delete Banner?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      confirmButtonText: 'Delete',
    });
    if (!confirm.isConfirmed) return;

    try {
      await adminService.deleteBanner(id);
      showToast('Banner deleted', 'success');
      navigate('/admin/banner');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to delete banner'), 'error');
    }
  };

  return (
    <AdminLayout breadcrumbs={breadcrumbs}>
      {loading ? (
        <LoadingSpinner message="Loading banner..." />
      ) : (
        <div className="max-w-3xl mx-auto bg-white rounded-3xl shadow-sm border border-gray-100 p-6 sm:p-10 space-y-6">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <Link
                to="/admin/banner"
                className="w-10 h-10 flex items-center justify-center bg-gray-100 rounded-full text-gray-500 hover:text-gray-900"
              >
                <i className="fas fa-arrow-left" />
              </Link>
              <h1 className="text-2xl font-black text-gray-900 uppercase tracking-tight">
                Edit Banner
              </h1>
            </div>
            <button
              type="button"
              onClick={() => void handleDelete()}
              className="px-4 py-2 rounded-xl bg-rose-50 text-rose-600 text-xs font-bold hover:bg-rose-100 cursor-pointer"
            >
              Delete
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5 text-sm">
            <div>
              <label className="block text-xs font-bold uppercase text-gray-500 mb-1">
                Title *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                className="w-full border border-gray-200 rounded-xl px-4 py-3 font-semibold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-gray-500 mb-1">
                Banner Image
              </label>
              <div className="space-y-3">
                {previewUrl && (
                  <img
                    src={previewUrl}
                    alt="Banner preview"
                    className="w-full h-48 object-cover rounded-2xl border"
                  />
                )}
                <label className="inline-block px-4 py-2 rounded-xl bg-indigo-50 text-indigo-600 text-xs font-bold cursor-pointer hover:bg-indigo-100">
                  Swap Image
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFilePick}
                    className="hidden"
                  />
                </label>
              </div>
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
                  Start Date
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-gray-500 mb-1">
                  End Date *
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  required
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-4 rounded-2xl bg-indigo-600 text-white text-xs font-black uppercase tracking-widest hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Updating...' : 'Update Banner'}
            </button>
          </form>
        </div>
      )}

      <ImageCropperModal
        file={pendingCrop}
        aspectRatio={16 / 9}
        title="Crop Banner Image (16:9)"
        onCancel={() => setPendingCrop(null)}
        onConfirm={(cropped) => {
          setPendingCrop(null);
          setCroppedFile(cropped);
          setPreviewUrl(URL.createObjectURL(cropped));
        }}
      />
    </AdminLayout>
  );
}
