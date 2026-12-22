import React, { useRef, useState } from 'react';
import { useToast } from '../../../shared/components/ToastProvider';
import { createPaymentMethod } from '../../../shared/api/paymentMethodApi';

export default function PaymentMethodCreateForm({ onBack, onSuccess }) {
    const [name, setName] = useState('');
    const [saving, setSaving] = useState(false);
    const savingRef = useRef(false);
    const toast = useToast();

    const handleSubmit = async (event) => {
        event.preventDefault();
        if (savingRef.current) return;

        if (!name.trim()) {
            toast.error('Vui lòng nhập tên phương thức thanh toán.');
            return;
        }

        savingRef.current = true;
        try {
            setSaving(true);

            await createPaymentMethod({ name: name.trim() });

            toast.success('Thêm phương thức thanh toán thành công.');
            onSuccess(); // Quay về danh sách và load lại dữ liệu
        } catch (err) {
            toast.error(err.message || 'Không thể thêm phương thức thanh toán.');
        } finally {
            savingRef.current = false;
            setSaving(false);
        }
    };

    return (
        <div className="customer-modal" style={{ position: 'relative', margin: '20px auto', maxWidth: '500px' }}>
            <h2>Thêm phương thức thanh toán mới</h2>

            <form onSubmit={handleSubmit} noValidate>
                <label htmlFor="name">Tên phương thức thanh toán</label>
                <input
                    id="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ví dụ: COD, Chuyển khoản ngân hàng..."
                    required
                />

                <div className="customer-modal-actions">
                    <button type="submit" disabled={saving}>
                        {saving ? 'Đang lưu...' : 'Thêm mới'}
                    </button>
                    <button type="button" onClick={onBack} disabled={saving}>
                        Quay lại
                    </button>
                </div>
            </form>
        </div>
    );
}