import React, { useEffect } from 'react';
import { useToast } from '../../../shared/components/ToastProvider';

const fields = [
  { name: 'name', label: 'Tên sản phẩm', type: 'text', required: true },
  { name: 'brand', label: 'Thương hiệu', type: 'text', required: true },
  { name: 'category', label: 'Danh mục', type: 'text', required: true },
  { name: 'price', label: 'Giá gốc (VND)', type: 'number', min: '0', required: true },
  { name: 'discountPrice', label: 'Giá khuyến mãi (VND)', type: 'number', min: '0' },
  { name: 'volume', label: 'Dung tích (ml)', type: 'number', min: '0', required: true },
];

export default function ProductForm({ titleId, form, error, saving, submitLabel, onChange, onSubmit, onClose }) {
  const toast = useToast();

  useEffect(() => {
    if (error) toast.error(error);
  }, [error, toast]);

  const handleSubmit = (event) => {
    const invalidField = fields.find((field) => {
      const value = form[field.name] ?? '';
      if (field.required && !String(value).trim()) return true;
      if (value !== '' && field.type === 'number') {
        return !Number.isFinite(Number(value)) || Number(value) < Number(field.min || 0);
      }
      return false;
    });

    if (invalidField) {
      event.preventDefault();
      toast.error(`Vui lòng kiểm tra trường "${invalidField.label}".`);
      return;
    }

    onSubmit(event);
  };

  return (
    <div className="products-modal-backdrop">
      <div className="products-modal" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <h2 id={titleId}>{titleId === 'product-create-title' ? 'Thêm sản phẩm' : 'Cập nhật sản phẩm'}</h2>
        <form onSubmit={handleSubmit} noValidate>
          {fields.map((field) => (
            <label className="products-field" key={field.name}>
              {field.label}
              <input
                name={field.name}
                type={field.type}
                min={field.min}
                required={field.required}
                value={form[field.name]}
                onChange={onChange}
              />
            </label>
          ))}
          <div className="products-modal-actions">
            <button type="submit" disabled={saving}>{saving ? 'Đang lưu...' : submitLabel}</button>
            <button type="button" onClick={onClose} disabled={saving}>Hủy</button>
          </div>
        </form>
      </div>
    </div>
  );
}
