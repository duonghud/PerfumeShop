import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { PageHeader, Panel, PaginatedList } from '../components/AdminUI';
import AdminConfirmDialog from '../components/AdminConfirmDialog';
import { useToast } from '../../../shared/components/ToastProvider';
import { apiRequest } from '../../../shared/api/api';

// Import các component con đã tách
import CustomerToolbar from './CustomerToolbar';
import CustomerTable from './CustomerTable';
import CustomerCreateModal from './CustomerCreateModal';
import CustomerEditModal from './CustomerEditModal';
import { updateCustomerStatus } from '../../../shared/api/customerApi';

import './CustomersPage.css';

const initialForm = {
    fullName: '',
    phone: '',
    email: '',
    password: '',
};

export default function CustomersPage() {
    const [customers, setCustomers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [pendingDelete, setPendingDelete] = useState(null);
    const [statusSaving, setStatusSaving] = useState(false);
    const [keyword, setKeyword] = useState('');
    const toast = useToast();

    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState(initialForm);

    // 1. Lấy danh sách khách hàng (GET)
    const loadCustomers = useCallback(async () => {
        try {
            setLoading(true);

            const data = await apiRequest('/customers');

            if (Array.isArray(data)) {
                setCustomers(data);
            } else if (data && Array.isArray(data.content)) {
                setCustomers(data.content);
            } else if (data && Array.isArray(data.data)) {
                setCustomers(data.data);
            } else {
                setCustomers([]);
                toast.error('Dữ liệu API khách hàng trả về không đúng định dạng.');
            }
        } catch (err) {
            console.error('Lỗi tải khách hàng:', err);
            toast.error(err.message || 'Không thể tải danh sách khách hàng.');
        } finally {
            setLoading(false);
        }
    }, [toast]);

    useEffect(() => {
        loadCustomers();
    }, [loadCustomers]);

    // Tìm kiếm khách hàng theo từ khóa
    const filteredCustomers = useMemo(() => {
        const value = keyword.trim().toLowerCase();
        if (!value) return customers;

        return customers.filter((customer) =>
            [
                customer.fullName,
                customer.phone,
                customer.email,
                customer.customerId || customer.id,
            ].some((item) =>
                String(item ?? '').toLowerCase().includes(value)
            )
        );
    }, [customers, keyword]);

    const openCreateForm = () => {
        setForm(initialForm);
        setShowCreateModal(true);
    };

    const openEditForm = (customer) => {
        const id = customer.customerId || customer.id;
        setEditingId(id);
        setForm({
            fullName: customer.fullName ?? '',
            phone: customer.phone ?? '',
            email: customer.email ?? '',
        });
        setShowEditModal(true);
    };

    const handleChange = (event) => {
        const { name, value } = event.target;
        setForm((previous) => ({
            ...previous,
            [name]: value,
        }));
    };

    // 2. Thêm mới hoặc Cập nhật khách hàng (POST / PUT)
    const handleSubmit = async (event) => {
        event.preventDefault();

        const fullName = form?.fullName ?? '';
        const phone = form?.phone ?? '';
        const email = form?.email ?? '';

        if (!fullName.trim() || !phone.trim() || !email.trim()) {
            toast.error('Vui lòng nhập đầy đủ họ tên, số điện thoại và email.');
            return;
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
            toast.error('Vui lòng nhập địa chỉ email hợp lệ.');
            return;
        }

        const payload = {
            fullName: fullName.trim(),
            phone: phone.trim(),
            email: email.trim(),
        };

        if (!editingId) {
            const password = form?.password ?? '';
            if (!password.trim()) {
                toast.error('Vui lòng nhập mật khẩu cho khách hàng mới.');
                return;
            }
            payload.password = password;
        }

        try {
            setSaving(true);

            const url = editingId
                ? `/customers/update/${encodeURIComponent(editingId)}`
                : '/customers/create';
            
            const method = editingId ? 'PUT' : 'POST';

            await apiRequest(url, {
                method: method,
                body: JSON.stringify(payload),
            });

            if (editingId) {
                toast.success('Cập nhật khách hàng thành công.');
                setShowEditModal(false);
            } else {
                toast.success('Thêm khách hàng thành công.');
                setShowCreateModal(false);
            }

            setForm(initialForm);
            setEditingId(null);
            await loadCustomers();
        } catch (err) {
            toast.error(err.message || 'Không thể lưu khách hàng.');
        } finally {
            setSaving(false);
        }
    };

    // 3. Xóa khách hàng (DELETE)
    const handleSetStatus = async (customer, active) => {
        if (active) {
            const customerId = customer.customerId || customer.id;
            try {
                setStatusSaving(true);
                const updated = await updateCustomerStatus(customerId, true);
                setCustomers((previous) => previous.map((item) => (
                    (item.customerId || item.id) === customerId ? { ...item, ...updated, active: true } : item
                )));
                toast.success('Đã mở khóa tài khoản khách hàng.');
            } catch (err) {
                toast.error(err.message || 'Không thể mở khóa tài khoản.');
            } finally {
                setStatusSaving(false);
            }
            return;
        }
        setPendingDelete(customer);
    };

    const confirmDelete = async () => {
        if (!pendingDelete) return;
        const customer = pendingDelete;
        const customerId = customer.customerId || customer.id;

        try {
            setDeleting(true);
            await apiRequest(`/customers/${encodeURIComponent(customerId)}`, {
                method: 'DELETE',
            });

            setCustomers((previous) => previous.map((item) => (
                (item.customerId || item.id) === customerId ? { ...item, active: false } : item
            )));
            toast.success('Đã khóa tài khoản. Dữ liệu và lịch sử đơn hàng được giữ nguyên.');
            setPendingDelete(null);
        } catch (err) {
            toast.error(err.message || 'Không thể xóa khách hàng.');
        } finally {
            setDeleting(false);
        }
    };

    return (
        <>
            <PageHeader>
                <div>
                    <h1>Quản lý khách hàng</h1>
                    <p>Xem thông tin và quản lý tài khoản khách hàng.</p>
                </div>
            </PageHeader>

            <Panel>
                <CustomerToolbar
                    keyword={keyword}
                    setKeyword={setKeyword}
                    onOpenCreate={openCreateForm}
                />

                {loading ? (
                    <p>Đang tải danh sách khách hàng...</p>
                ) : (
                    <PaginatedList items={filteredCustomers}>
                        {(pageCustomers) => (
                            <CustomerTable
                                customers={pageCustomers}
                                onEdit={openEditForm}
                                onSetStatus={handleSetStatus}
                            />
                        )}
                    </PaginatedList>
                )}
            </Panel>

            {showCreateModal && (
                <CustomerCreateModal
                    form={form}
                    saving={saving}
                    onChange={handleChange}
                    onSubmit={handleSubmit}
                    onClose={() => {
                        setShowCreateModal(false);
                    }}
                />
            )}

            {showEditModal && (
                <CustomerEditModal
                    form={form}
                    saving={saving}
                    onChange={handleChange}
                    onSubmit={handleSubmit}
                    onClose={() => {
                        setShowEditModal(false);
                        setEditingId(null);
                    }}
                />
            )}
            <AdminConfirmDialog
                open={Boolean(pendingDelete)}
                title="Khóa tài khoản khách hàng?"
                message={`Tài khoản "${pendingDelete?.fullName || ''}" sẽ không thể đăng nhập. Dữ liệu và đơn hàng được giữ nguyên.`}
                loading={deleting || statusSaving}
                onCancel={() => setPendingDelete(null)}
                onConfirm={confirmDelete}
            />
        </>
    );
}