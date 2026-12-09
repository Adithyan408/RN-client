import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Swal from 'sweetalert2';
import { ImageCropperModal } from '../../components/common/ImageCropperModal';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { AdminLayout } from '../../components/layout/AdminLayout';
import { useUI } from '../../context/UIContext';
import { adminService } from '../../services/admin.service';
import { extractErrorMessage } from '../../services/api';
import type { Category } from '../../types/book.types';
import type { BreadcrumbItem } from '../../types/user.types';
import { toDateInputValue } from '../../utils/formatters';

export function AdminEditProductPage() {
  const navigate = useNavigate();
  const { showToast } = useUI();
  const [searchParams] = useSearchParams();
  const id = searchParams.get('id') || '';

  const [categories, setCategories] = useState<Category[]>([]);
  const [breadcrumbs, setBreadcrumbs] = useState<BreadcrumbItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [productName, setProductName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [language, setLanguage] = useState('English');
  const [author, setAuthor] = useState('');
  const [publisher, setPublisher] = useState('');
  const [isbnNumber, setIsbnNumber] = useState('');
  const [yearOfPublishing, setYearOfPublishing] = useState('');
  const [pages, setPages] = useState('');
  const [regularPrice, setRegularPrice] = useState('');
  const [stock, setStock] = useState('');

  const [isOffer, setIsOffer] = useState('false');
  const [discountValue, setDiscountValue] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [existingImages, setExistingImages] = useState<string[]>([]);
  const [newImages, setNewImages] = useState<Array<{ file: File; preview: string }>>([]);
  const [cropQueue, setCropQueue] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!id) {
      navigate('/admin/products', { replace: true });
      return;
    }
    let active = true;
    adminService
      .getEditProductForm(id)
      .then((res) => {
        if (!active || !res.data) return;
        const p = res.data;
        setCategories(res.categories ?? []);
        setBreadcrumbs(res.breadcrumbs ?? []);
        setProductName(p.productName || '');
        setDescription(p.description || '');
        setCategory(p.category || '');
        setLanguage(p.language || 'English');
        setAuthor(p.author || '');
        setPublisher(p.publisher || '');
        setIsbnNumber(p.isbnNumber || '');
        setYearOfPublishing(p.yearOfPublishing ? String(p.yearOfPublishing) : '');
        setPages(p.pages ? String(p.pages) : '');
        setRegularPrice(String(p.regularPrice ?? ''));
        setStock(String(p.stock ?? 0));
        setExistingImages(p.productImage ?? []);
        const rawOffer = p.offer;
        const offerObj = rawOffer && typeof rawOffer === 'object' ? rawOffer : null;
        const legacyOfferPct = typeof rawOffer === 'number' ? rawOffer : 0;
        setIsOffer(offerObj?.isOffer || legacyOfferPct > 0 ? 'true' : 'false');
        setDiscountValue(
          offerObj?.discountValue
            ? String(offerObj.discountValue)
            : legacyOfferPct > 0
              ? String(legacyOfferPct)
              : '',
        );
        setStartDate(toDateInputValue(offerObj?.startDate ?? p.offerStart));
        setEndDate(toDateInputValue(offerObj?.endDate ?? p.offerEnd));
      })
      .catch(() => {
        if (active) navigate('/admin/products', { replace: true });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, navigate]);

  const handleFilesSelected = (e: ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (selected.length === 0) return;

    const validImages = selected.filter((file) => file.type.startsWith('image/'));
    if (validImages.length < selected.length) {
      showToast('Only image files are supported', 'error');
    }

    const totalCurrent = existingImages.length + newImages.length + cropQueue.length;
    const remainingSlots = Math.max(0, 5 - totalCurrent);
    if (remainingSlots === 0) {
      showToast('Maximum 5 cover images allowed per book', 'info');
      return;
    }

    if (validImages.length > remainingSlots) {
      showToast(`Only ${remainingSlots} more image(s) can be added (max 5)`, 'info');
    }

    if (validImages.length > 0) {
      setCropQueue((prev) => [...prev, ...validImages.slice(0, remainingSlots)]);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (existingImages.length === 0 && newImages.length === 0) {
      showToast('At least 1 image is required', 'error');
      return;
    }

    const formData = new FormData();
    formData.append('productName', productName.trim());
    formData.append('description', description.trim());
    formData.append('category', category);
    formData.append('language', language);
    formData.append('author', author.trim());
    formData.append('publisher', publisher.trim());
    formData.append('isbnNumber', isbnNumber.trim());
    formData.append('yearOfPublishing', yearOfPublishing);
    formData.append('pages', pages);
    formData.append('regularPrice', regularPrice);
    formData.append('stock', stock);
    formData.append('isOffer', isOffer);
    if (isOffer === 'true') {
      formData.append('discountValue', discountValue);
      formData.append('startDate', startDate);
      formData.append('endDate', endDate);
    }
    existingImages.forEach((imgUrl) => formData.append('oldImages', imgUrl));
    newImages.forEach((item) => formData.append('productImages', item.file));

    try {
      setSubmitting(true);
      const res = await adminService.updateProduct(id, formData);
      if (!res.success) {
        showToast(res.message || 'Failed to update product', 'error');
        return;
      }
      showToast('Product updated!', 'success');
      navigate('/admin/products?status=updated');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to update product'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    const confirm = await Swal.fire({
      title: 'Delete Product?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      confirmButtonText: 'Delete',
    });
    if (!confirm.isConfirmed) return;

    try {
      await adminService.deleteProduct(id);
      showToast('Product deleted', 'success');
      navigate('/admin/products');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to delete product'), 'error');
    }
  };

  return (
    <AdminLayout breadcrumbs={breadcrumbs}>
      {loading ? (
        <LoadingSpinner message="Loading product..." />
      ) : (
        <div className="max-w-4xl mx-auto bg-white rounded-3xl shadow-sm border border-gray-100 p-6 sm:p-10 space-y-6">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <Link
                to="/admin/products"
                className="w-10 h-10 flex items-center justify-center bg-gray-100 rounded-full text-gray-500 hover:text-gray-900"
              >
                <i className="fas fa-arrow-left" />
              </Link>
              <h1 className="text-2xl font-black text-gray-900 uppercase tracking-tight">
                Edit Book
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

          <form onSubmit={handleSubmit} className="space-y-6 text-sm">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold uppercase text-gray-500 mb-1">
                  Book Title *
                </label>
                <input
                  type="text"
                  value={productName}
                  onChange={(e) => setProductName(e.target.value)}
                  required
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 font-semibold"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold uppercase text-gray-500 mb-1">
                  Description *
                </label>
                <textarea
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  required
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-gray-500 mb-1">
                  Category *
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  required
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 bg-white"
                >
                  {categories.map((cat) => (
                    <option key={cat._id} value={cat.categoryName}>
                      {cat.categoryName}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-gray-500 mb-1">
                  Language *
                </label>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 bg-white"
                >
                  <option value="English">English</option>
                  <option value="Malayalam">Malayalam</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-gray-500 mb-1">
                  Author *
                </label>
                <input
                  type="text"
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  required
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-gray-500 mb-1">
                  Publisher
                </label>
                <input
                  type="text"
                  value={publisher}
                  onChange={(e) => setPublisher(e.target.value)}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-gray-500 mb-1">
                  ISBN
                </label>
                <input
                  type="text"
                  value={isbnNumber}
                  onChange={(e) => setIsbnNumber(e.target.value)}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-gray-500 mb-1">
                    Year
                  </label>
                  <input
                    type="number"
                    value={yearOfPublishing}
                    onChange={(e) => setYearOfPublishing(e.target.value)}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-gray-500 mb-1">
                    Pages
                  </label>
                  <input
                    type="number"
                    value={pages}
                    onChange={(e) => setPages(e.target.value)}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-gray-500 mb-1">
                  Regular Price (₹) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={regularPrice}
                  onChange={(e) => setRegularPrice(e.target.value)}
                  required
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-gray-500 mb-1">
                  Stock *
                </label>
                <input
                  type="number"
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                  required
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5"
                />
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-gray-50 border border-gray-100 space-y-4">
              <h2 className="text-xs font-black uppercase text-gray-500">Discount Offer</h2>
              <select
                value={isOffer}
                onChange={(e) => setIsOffer(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-4 py-2.5 bg-white font-semibold"
              >
                <option value="false">No Offer</option>
                <option value="true">Activate Offer</option>
              </select>

              {isOffer === 'true' && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <input
                    type="number"
                    placeholder="Discount (%)"
                    value={discountValue}
                    onChange={(e) => setDiscountValue(e.target.value)}
                    className="border rounded-xl px-3 py-2 bg-white"
                  />
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="border rounded-xl px-3 py-2 bg-white"
                  />
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="border rounded-xl px-3 py-2 bg-white"
                  />
                </div>
              )}
            </div>

            <div className="space-y-3">
              <label className="block text-xs font-bold uppercase text-gray-500">
                Gallery Images
              </label>
              <div className="flex flex-wrap gap-3">
                {existingImages.map((imgUrl) => (
                  <div key={imgUrl} className="relative w-24 h-32 rounded-xl overflow-hidden border">
                    <img src={imgUrl} alt="Existing" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() =>
                        setExistingImages((prev) => prev.filter((item) => item !== imgUrl))
                      }
                      className="absolute top-1 right-1 w-6 h-6 bg-red-600 text-white rounded-full text-xs cursor-pointer"
                    >
                      ×
                    </button>
                  </div>
                ))}
                {newImages.map((item, idx) => (
                  <div key={item.preview} className="relative w-24 h-32 rounded-xl overflow-hidden border">
                    <img src={item.preview} alt="New" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => {
                        URL.revokeObjectURL(item.preview);
                        setNewImages((prev) => prev.filter((_, i) => i !== idx));
                      }}
                      className="absolute top-1 right-1 w-6 h-6 bg-red-600 text-white rounded-full text-xs cursor-pointer"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
              <input
                type="file"
                accept="image/*"
                multiple
                disabled={existingImages.length + newImages.length >= 5}
                onChange={handleFilesSelected}
                className="block text-xs text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-indigo-50 file:text-indigo-600"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-4 rounded-2xl bg-indigo-600 text-white text-xs font-black uppercase tracking-widest hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Saving Changes...' : 'Update Product'}
            </button>
          </form>
        </div>
      )}

      <ImageCropperModal
        file={cropQueue[0] ?? null}
        aspectRatio={3 / 4}
        title="Crop Book Cover (3:4)"
        queueRemaining={cropQueue.length}
        onCancel={() => setCropQueue((prev) => prev.slice(1))}
        onConfirm={(croppedFile) => {
          const preview = URL.createObjectURL(croppedFile);
          setNewImages((prev) => [...prev, { file: croppedFile, preview }]);
          setCropQueue((prev) => prev.slice(1));
        }}
      />
    </AdminLayout>
  );
}
