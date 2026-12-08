import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ImageCropperModal } from '../../components/common/ImageCropperModal';
import { AdminLayout } from '../../components/layout/AdminLayout';
import { useUI } from '../../context/UIContext';
import { adminService } from '../../services/admin.service';
import { extractErrorMessage } from '../../services/api';
import type { Category } from '../../types/book.types';
import type { BreadcrumbItem } from '../../types/user.types';

export function AdminAddProductPage() {
  const navigate = useNavigate();
  const { showToast } = useUI();

  const [categories, setCategories] = useState<Category[]>([]);
  const [breadcrumbs, setBreadcrumbs] = useState<BreadcrumbItem[]>([]);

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

  const [croppedImages, setCroppedImages] = useState<Array<{ file: File; preview: string }>>([]);
  const [cropQueue, setCropQueue] = useState<File[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    adminService
      .getAddProductForm()
      .then((res) => {
        setCategories(res.categories ?? []);
        setBreadcrumbs(res.breadcrumbs ?? []);
      })
      .catch(() => showToast('Failed to load product form options', 'error'));
  }, [showToast]);

  const handleFilesSelected = (e: ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (selected.length === 0) return;

    const validImages = selected.filter((file) => file.type.startsWith('image/'));
    if (validImages.length < selected.length) {
      showToast('Only image files are supported', 'error');
    }

    const remainingSlots = Math.max(0, 5 - croppedImages.length - cropQueue.length);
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

  const handleCropConfirm = (croppedFile: File) => {
    const preview = URL.createObjectURL(croppedFile);
    setCroppedImages((prev) => [...prev, { file: croppedFile, preview }]);
    setCropQueue((prev) => prev.slice(1));
  };

  const handleRemoveImage = (index: number) => {
    setCroppedImages((prev) => {
      const target = prev[index];
      if (target) URL.revokeObjectURL(target.preview);
      return prev.filter((_, i) => i !== index);
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!productName.trim()) nextErrors.productName = 'Product name is required';
    if (!description.trim()) nextErrors.description = 'Description is required';
    if (!category) nextErrors.category = 'Category is required';
    if (!author.trim()) nextErrors.author = 'Author is required';
    if (!regularPrice || Number(regularPrice) <= 0)
      nextErrors.regularPrice = 'Valid price required';
    if (stock === '' || Number(stock) < 0) nextErrors.stock = 'Valid stock required';
    if (croppedImages.length === 0) nextErrors.images = 'At least 1 image is required';

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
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
    croppedImages.forEach((item) => formData.append('productImage', item.file));

    try {
      setSubmitting(true);
      const res = await adminService.addProduct(formData);
      if (!res.success) {
        if (res.errors) setErrors(res.errors);
        showToast(res.message || 'Validation error adding product', 'error');
        return;
      }
      showToast('Product added successfully!', 'success');
      navigate('/admin/products?status=added');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to add product'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AdminLayout breadcrumbs={breadcrumbs}>
      <div className="max-w-4xl mx-auto bg-white rounded-3xl shadow-sm border border-gray-100 p-6 sm:p-10 space-y-6">
        <div className="flex items-center gap-4">
          <Link
            to="/admin/products"
            className="w-10 h-10 flex items-center justify-center bg-gray-100 rounded-full text-gray-500 hover:text-gray-900"
          >
            <i className="fas fa-arrow-left" />
          </Link>
          <div>
            <h1 className="text-2xl font-black text-gray-900 uppercase tracking-tight">
              Add New Book
            </h1>
            <p className="text-xs font-bold text-gray-400 uppercase">
              Catalog registration and asset upload
            </p>
          </div>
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
                className="w-full border border-gray-200 rounded-xl px-4 py-2.5 font-semibold"
              />
              {errors.productName && (
                <p className="text-xs text-red-500 mt-1">{errors.productName}</p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold uppercase text-gray-500 mb-1">
                Synopsis / Description *
              </label>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-4 py-2.5"
              />
              {errors.description && (
                <p className="text-xs text-red-500 mt-1">{errors.description}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-gray-500 mb-1">
                Category *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-4 py-2.5 bg-white"
              >
                <option value="">Select Category</option>
                {categories.map((cat) => (
                  <option key={cat._id} value={cat.categoryName}>
                    {cat.categoryName}
                  </option>
                ))}
              </select>
              {errors.category && (
                <p className="text-xs text-red-500 mt-1">{errors.category}</p>
              )}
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
                className="w-full border border-gray-200 rounded-xl px-4 py-2.5"
              />
              {errors.author && <p className="text-xs text-red-500 mt-1">{errors.author}</p>}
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
                ISBN Number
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
                className="w-full border border-gray-200 rounded-xl px-4 py-2.5"
              />
              {errors.regularPrice && (
                <p className="text-xs text-red-500 mt-1">{errors.regularPrice}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-gray-500 mb-1">
                Stock Quantity *
              </label>
              <input
                type="number"
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-4 py-2.5"
              />
              {errors.stock && <p className="text-xs text-red-500 mt-1">{errors.stock}</p>}
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-gray-50 border border-gray-100 space-y-4">
            <h2 className="text-xs font-black uppercase text-gray-500">
              Promotional Discount
            </h2>
            <select
              value={isOffer}
              onChange={(e) => setIsOffer(e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-4 py-2.5 bg-white font-semibold"
            >
              <option value="false">No Product Offer</option>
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
              Cover Images (Min 1, Max 5 — 3:4 Crop)
            </label>
            <input
              type="file"
              accept="image/*"
              multiple
              disabled={croppedImages.length >= 5}
              onChange={handleFilesSelected}
              className="block text-xs text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-indigo-50 file:text-indigo-600 hover:file:bg-indigo-100"
            />
            {(errors.images || errors.imageUrls) && (
              <p className="text-xs text-red-500">{errors.images || errors.imageUrls}</p>
            )}

            {croppedImages.length > 0 && (
              <div className="flex flex-wrap gap-3 pt-2">
                {croppedImages.map((img, idx) => (
                  <div key={img.preview} className="relative w-24 h-32 rounded-xl overflow-hidden border">
                    <img src={img.preview} alt="Preview" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => handleRemoveImage(idx)}
                      className="absolute top-1 right-1 w-6 h-6 bg-red-600 text-white rounded-full text-xs flex items-center justify-center cursor-pointer"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-4 rounded-2xl bg-indigo-600 text-white text-xs font-black uppercase tracking-widest hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
          >
            {submitting ? 'Publishing Book...' : 'Save Product'}
          </button>
        </form>
      </div>

      <ImageCropperModal
        file={cropQueue[0] ?? null}
        aspectRatio={3 / 4}
        title="Crop Book Cover (3:4)"
        queueRemaining={cropQueue.length}
        onCancel={() => setCropQueue((prev) => prev.slice(1))}
        onConfirm={handleCropConfirm}
      />
    </AdminLayout>
  );
}
