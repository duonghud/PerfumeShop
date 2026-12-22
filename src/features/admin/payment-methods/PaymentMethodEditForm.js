import React, { useRef, useState } from 'react';
import { useToast } from '../../../shared/components/ToastProvider';
import { updatePaymentMethod } from '../../../shared/api/paymentMethodApi';

export default function PaymentMethodEditForm({ paymentMethod, onBack, onSuccess }) {
    const id = paymentMethod.paymentMethodId || paymentMethod.id;
    const [name, setName] = useState(paymentMethod.name || '');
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

            await updatePaymentMethod(id, { name: name.trim() });

            toast.success('Cập nhật phương thức thanh toán thành công.');
            onSuccess(); // Quay về danh sách và load lại dữ liệu
        } catch (err) {
            toast.error(err.message || 'Không thể cập nhật phương thức thanh toán.');
        } finally {
            savingRef.current = false;
            setSaving(false);
        }
    };

    return (
        <div className="customer-modal" style={{ position: 'relative', margin: '20px auto', maxWidth: '500px' }}>
            <h2>Cập nhật phương thức thanh toán (ID: {id})</h2>

            <form onSubmit={handleSubmit} noValidate>
                <label htmlFor="name">Tên phương thức thanh toán</label>
                <input
                    id="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                />

                <div className="customer-modal-actions">
                    <button type="submit" disabled={saving}>
                        {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
                    </button>
                    <button type="button" onClick={onBack} disabled={saving}>
                        Quay lại
                    </button>
                </div>
            </form>
        </div>
    );
}