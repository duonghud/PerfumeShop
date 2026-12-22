import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PageHeader, Panel, PaginatedList } from '../components/AdminUI';
import AdminConfirmDialog from '../components/AdminConfirmDialog';
import { useToast } from '../../../shared/components/ToastProvider';
import { apiRequest } from '../../../shared/api/api';

// Import các component con
import AdminToolbar from './AdminToolbar';
import AdminTable from './AdminTable';
import AdminCreateModal from './AdminCreateModal';
import AdminEditModal from './AdminEditModal';
import { updateAdminStatus } from '../../../shared/api/adminApi';

const initialForm = {
    fullName: '',
    email: '',
    password: '',
};

export default function AdminsPage() {
    const [admins, setAdmins] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [pendingDelete, setPendingDelete] = useState(null);
    const [keyword, setKeyword] = useState('');
    const toast = useToast();
    const savingRef = useRef(false);

    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState(initialForm);

    // 1. Tải danh sách quản trị viên (GET /admins)
    const loadAdmins = useCallback(async () => {
        try {
            setLoading(true);

            const data = await apiRequest('/admins');

            if (Array.isArray(data)) {
                setAdmins(data);
            } else if (data && Array.isArray(data.content)) {
                setAdmins(data.content);
            } else if (data && Array.isArray(data.data)) {
                setAdmins(data.data);
            } else {
                setAdmins([]);
                toast.error('Dữ liệu API quản trị viên trả về không đúng định dạng.');
            }
        } catch (err) {
            console.error('Lỗi tải quản trị viên:', err);
            toast.error(err.message || 'Không thể tải danh sách quản trị viên.');
        } finally {
            setLoading(false);
        }
    }, [toast]);

    useEffect(() => {
        loadAdmins();
    }, [loadAdmins]);

    // 2. Tìm kiếm quản trị viên theo từ khóa
    const filteredAdmins = useMemo(() => {
        const value = keyword.trim().toLowerCase();
        if (!value) return admins;

        return admins.filter((item) =>
            [
                item.fullName,
                item.email,
                item.adminId || item.id,
            ].some((val) =>
                String(val ?? '').toLowerCase().includes(value)
            )
        );
    }, [admins, keyword]);

    const openCreateForm = () => {
        setForm(initialForm);
        setShowCreateModal(true);
    };

    const openEditForm = (item) => {
        const id = item.adminId || item.id;
        setEditingId(id);
        setForm({
            fullName: item.fullName ?? '',
            email: item.email ?? '',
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

    // 3. Thêm mới hoặc Cập nhật quản trị viên (POST / PUT)
    const handleSubmit = async (event) => {
        event.preventDefault();
        if (savingRef.current) return;

        const fullName = form?.fullName ?? '';
        const email = form?.email ?? '';

        if (!fullName.trim() || !email.trim()) {
            toast.error('Vui lòng nhập đầy đủ họ tên và email.');
            return;
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
            toast.error('Vui lòng nhập địa chỉ email hợp lệ.');
            return;
        }

        const payload = {
            fullName: fullName.trim(),
            email: email.trim(),
        };

        // Chỉ kiểm tra và gửi password nếu là THÊM MỚI (!editingId)
        if (!editingId) {
            const password = form?.password ?? '';
            if (!password.trim()) {
                toast.error('Vui lòng nhập mật khẩu cho quản trị viên mới.');
                return;
            }
            payload.password = password;
        }

        savingRef.current = true;
        try {
            setSaving(true);

            const url = editingId
                ? `/admins/update/${encodeURIComponent(editingId)}`
                : '/admins/create';
            const method = editingId ? 'PUT' : 'POST';

            await apiRequest(url, {
                method: method,
                body: JSON.stringify(payload),
            });

            if (editingId) {
                toast.success('Cập nhật quản trị viên thành công.');
                setShowEditModal(false);
            } else {
                toast.success('Thêm quản trị viên thành công.');
                setShowCreateModal(false);
            }

            setForm(initialForm);
            setEditingId(null);
            await loadAdmins();
        } catch (err) {
            toast.error(err.message || 'Không thể lưu quản trị viên.');
        } finally {
            savingRef.current = false;
            setSaving(false);
        }
    };

    // 4. Xóa quản trị viên (DELETE /admins/{id})
    const handleDelete = (item, activating = false) => {
        if (activating) {
            updateAdminStatus(item.adminId || item.id, true)
                .then(() => {
                    setAdmins(current => current.map(admin => (
                        (admin.adminId || admin.id) === (item.adminId || item.id)
                            ? { ...admin, active: true }
                            : admin
                    )));
                    toast.success('Đã kích hoạt tài khoản quản trị viên.');
                })
                .catch(err => toast.error(err.message || 'Không thể kích hoạt quản trị viên.'));
            return;
        }
        setPendingDelete(item);
    };

    const confirmDelete = async () => {
        if (!pendingDelete) return;
        const item = pendingDelete;
        const id = item.adminId || item.id;

        try {
            setDeleting(true);
            await apiRequest(`/admins/${encodeURIComponent(id)}`, {
                method: 'DELETE',
            });

            setAdmins(previous => previous.map(admin => (
                (admin.adminId || admin.id) === id ? { ...admin, active: false } : admin
            )));
            toast.success('Đã vô hiệu hóa tài khoản quản trị viên.');
            setPendingDelete(null);
        } catch (err) {
            toast.error(err.message || 'Không thể xóa quản trị viên.');
        } finally {
            setDeleting(false);
        }
    };

    return (
        <>
            <PageHeader>
                <div>
                    <h1>Quản lý Quản trị viên</h1>
                    <p>Quản lý tài khoản và thông tin các quản trị viên hệ thống.</p>
                </div>
            </PageHeader>

            <Panel>
                <AdminToolbar
                    keyword={keyword}
                    setKeyword={setKeyword}
                    onOpenCreate={openCreateForm}
                />

                {loading ? (
                    <p>Đang tải danh sách quản trị viên...</p>
                ) : (
                    <PaginatedList items={filteredAdmins}>
                        {(pageAdmins) => (
                            <AdminTable
                                admins={pageAdmins}
                                onEdit={openEditForm}
                                onDelete={handleDelete}
                            />
                        )}
                    </PaginatedList>
                )}
            </Panel>

            {showCreateModal && (
                <AdminCreateModal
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
                <AdminEditModal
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
                title="Vô hiệu hóa quản trị viên?"
                message={`Bạn có chắc muốn vô hiệu hóa tài khoản "${pendingDelete?.fullName || ''}" không?`}
                loading={deleting}
                onCancel={() => setPendingDelete(null)}
                onConfirm={confirmDelete}
            />
        </>
    );
}