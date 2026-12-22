import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { PageHeader, Panel, PaginatedList } from '../components/AdminUI';
import AdminConfirmDialog from '../components/AdminConfirmDialog';
import { useToast } from '../../../shared/components/ToastProvider';
import { deletePaymentMethod, getPaymentMethods } from '../../../shared/api/paymentMethodApi';

// Import các component con đã tách
import PaymentMethodToolbar from './PaymentMethodToolbar';
import PaymentMethodTable from './PaymentMethodTable';
import PaymentMethodCreateForm from './PaymentMethodCreateForm';
import PaymentMethodEditForm from './PaymentMethodEditForm';


export default function PaymentMethodsPage() {
    const [paymentMethods, setPaymentMethods] = useState([]);
    const [loading, setLoading] = useState(true);
    const [deleting, setDeleting] = useState(false);
    const [pendingDelete, setPendingDelete] = useState(null);
    const [keyword, setKeyword] = useState('');
    const toast = useToast();

    // Quản lý trạng thái hiển thị view: 'list' | 'create' | 'edit'
    const [currentView, setCurrentView] = useState('list');
    const [editingPaymentMethod, setEditingPaymentMethod] = useState(null);

    // 1. Tải danh sách phương thức thanh toán (GET /payment-methods)
    const loadPaymentMethods = useCallback(async () => {
        try {
            setLoading(true);

            const data = await getPaymentMethods();

            if (Array.isArray(data)) {
                setPaymentMethods(data);
            } else if (data && Array.isArray(data.content)) {
                setPaymentMethods(data.content);
            } else if (data && Array.isArray(data.data)) {
                setPaymentMethods(data.data);
            } else {
                setPaymentMethods([]);
                toast.error('Dữ liệu phương thức thanh toán trả về không đúng định dạng.');
            }
        } catch (err) {
            console.error('Lỗi tải phương thức thanh toán:', err);
            toast.error(err.message || 'Không thể tải danh sách phương thức thanh toán.');
        } finally {
            setLoading(false);
        }
    }, [toast]);

    useEffect(() => {
        loadPaymentMethods();
    }, [loadPaymentMethods]);

    // 2. Tìm kiếm theo từ khóa
    const filteredPaymentMethods = useMemo(() => {
        const value = keyword.trim().toLowerCase();
        if (!value) return paymentMethods;

        return paymentMethods.filter((item) =>
            [
                item.name,
                item.paymentMethodId || item.id,
            ].some((val) =>
                String(val ?? '').toLowerCase().includes(value)
            )
        );
    }, [paymentMethods, keyword]);

    // 3. Xóa phương thức thanh toán
    const handleDelete = (item) => {
        setPendingDelete(item);
    };

    const confirmDelete = async () => {
        if (!pendingDelete) return;
        const item = pendingDelete;
        const id = item.paymentMethodId || item.id;

        try {
            setDeleting(true);
            await deletePaymentMethod(id);

            setPaymentMethods((previous) =>
                previous.filter((el) => (el.paymentMethodId || el.id) !== id)
            );
            toast.success('Xóa phương thức thanh toán thành công.');
            setPendingDelete(null);
        } catch (err) {
            toast.error(err.message || 'Không thể xóa phương thức thanh toán.');
        } finally {
            setDeleting(false);
        }
    };

    return (
        <>
            <PageHeader>
                <div>
                    <h1>Quản lý Phương thức thanh toán</h1>
                    <p>Quản lý các hình thức thanh toán trong cửa hàng.</p>
                </div>
            </PageHeader>

            <Panel>
                {/* Hiển thị danh sách (List View) */}
                {currentView === 'list' && (
                    <>
                        <PaymentMethodToolbar
                            keyword={keyword}
                            setKeyword={setKeyword}
                            onOpenCreate={() => setCurrentView('create')}
                        />

                        {loading ? (
                            <p>Đang tải danh sách phương thức thanh toán...</p>
                        ) : (
                            <PaginatedList items={filteredPaymentMethods}>
                                {(pagePaymentMethods) => (
                                    <PaymentMethodTable
                                        paymentMethods={pagePaymentMethods}
                                        onEdit={(item) => {
                                            setEditingPaymentMethod(item);
                                            setCurrentView('edit');
                                        }}
                                        onDelete={handleDelete}
                                    />
                                )}
                            </PaginatedList>
                        )}
                    </>
                )}

                {currentView === 'create' && (
                    <PaymentMethodCreateForm
                        onBack={() => setCurrentView('list')}
                        onSuccess={() => {
                            setCurrentView('list');
                            loadPaymentMethods();
                        }}
                    />
                )}
                {currentView === 'edit' && (
                    <PaymentMethodEditForm
                        paymentMethod={editingPaymentMethod}
                        onBack={() => setCurrentView('list')}
                        onSuccess={() => {
                            setCurrentView('list');
                            loadPaymentMethods();
                        }}
                    />
                )}
            </Panel>
            <AdminConfirmDialog
                open={Boolean(pendingDelete)}
                title="Xóa phương thức thanh toán?"
                message={`Bạn có chắc muốn xóa "${pendingDelete?.name || ''}" không?`}
                loading={deleting}
                onCancel={() => setPendingDelete(null)}
                onConfirm={confirmDelete}
            />
        </>
    );
}