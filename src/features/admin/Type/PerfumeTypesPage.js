import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { PageHeader, Panel, PaginatedList } from '../components/AdminUI';
import AdminConfirmDialog from '../components/AdminConfirmDialog';
import { useToast } from '../../../shared/components/ToastProvider';
import { apiRequest } from '../../../shared/api/api';

// Import các component con
import PerfumeTypeToolbar from './PerfumeTypeToolbar';
import PerfumeTypeTable from './PerfumeTypeTable';
import PerfumeTypeCreateModal from './PerfumeTypeCreateModal';
import PerfumeTypeEditModal from './PerfumeTypeEditModal';
import PerfumeTypeDetailModal from './PerfumeTypeDetailModal';

const initialForm = {
    name: '',
    description: '',
};

export default function PerfumeTypesPage() {
    const [perfumeTypes, setPerfumeTypes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [pendingDelete, setPendingDelete] = useState(null);
    const [keyword, setKeyword] = useState('');
    const toast = useToast();

    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [selectedPerfumeType, setSelectedPerfumeType] = useState(null);
    const [form, setForm] = useState(initialForm);

    // 1. Tải danh sách loại nước hoa (GET /perfume-types)
    const loadPerfumeTypes = useCallback(async () => {
        try {
            setLoading(true);

            const data = await apiRequest('/perfume_types');

            if (Array.isArray(data)) {
                setPerfumeTypes(data);
            } else if (data && Array.isArray(data.content)) {
                setPerfumeTypes(data.content);
            } else if (data && Array.isArray(data.data)) {
                setPerfumeTypes(data.data);
            } else {
                setPerfumeTypes([]);
                toast.error('Dữ liệu loại nước hoa trả về không đúng định dạng.');
            }
        } catch (err) {
            console.error('Lỗi tải loại nước hoa:', err);
            toast.error(err.message || 'Không thể tải danh sách loại nước hoa.');
        } finally {
            setLoading(false);
        }
    }, [toast]);

    useEffect(() => {
        loadPerfumeTypes();
    }, [loadPerfumeTypes]);

    // 2. Tìm kiếm theo từ khóa
    const filteredPerfumeTypes = useMemo(() => {
        const value = keyword.trim().toLowerCase();
        if (!value) return perfumeTypes;

        return perfumeTypes.filter((item) =>
            [
                item.name,
                item.description,
                item.perfumeTypeId || item.id,
            ].some((val) =>
                String(val ?? '').toLowerCase().includes(value)
            )
        );
    }, [perfumeTypes, keyword]);

    const openCreateForm = () => {
        setEditingId(null);
        setForm(initialForm);
        setShowCreateModal(true);
    };

    const openEditForm = (item) => {
        const id = item.perfumeTypeId || item.id;
        setEditingId(id);
        setForm({
            name: item.name ?? '',
            description: item.description ?? '',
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

    const submitForm = async (event, { url, method, successMessage, closeModal }) => {
        event.preventDefault();

        if (!form.name.trim()) {
            toast.error('Vui lòng nhập tên loại nước hoa.');
            return;
        }

        const payload = {
            name: form.name.trim(),
            description: form.description.trim(),
        };

        try {
            setSaving(true);

            await apiRequest(url, {
                method: method,
                body: JSON.stringify(payload),
            });

            toast.success(successMessage);
            closeModal();
            setForm(initialForm);
            setEditingId(null);
            await loadPerfumeTypes();
        } catch (err) {
            toast.error(err.message || 'Không thể lưu loại nước hoa.');
        } finally {
            setSaving(false);
        }
    };

    const handleCreateSubmit = (event) => submitForm(event, {
        url: '/perfume_types/create',
        method: 'POST',
        successMessage: 'Thêm loại nước hoa thành công.',
        closeModal: () => setShowCreateModal(false),
    });
    const handleEditSubmit = (event) => submitForm(event, {
        url: `/perfume_types/${encodeURIComponent(editingId)}`,
        method: 'PUT',
        successMessage: 'Cập nhật loại nước hoa thành công.',
        closeModal: () => setShowEditModal(false),
    });

    // 4. Xóa loại nước hoa (DELETE /perfume-types/{id})
    const handleDelete = (item) => {
        setPendingDelete(item);
    };

    const confirmDelete = async () => {
        if (!pendingDelete) return;
        const item = pendingDelete;
        const id = item.perfumeTypeId || item.id;

        try {
            setDeleting(true);
            await apiRequest(`/perfume_types/${encodeURIComponent(id)}`, {
                method: 'DELETE',
            });

            setPerfumeTypes((previous) =>
                previous.filter((el) => (el.perfumeTypeId || el.id) !== id)
            );
            toast.success('Xóa loại nước hoa thành công.');
            setPendingDelete(null);
        } catch (err) {
            toast.error(err.message || 'Không thể xóa loại nước hoa.');
        } finally {
            setDeleting(false);
        }
    };

    return (
        <>
            <PageHeader>
                <div>
                    <h1>Quản lý loại nước hoa</h1>
                    <p>Quản lý các danh mục phân loại nước hoa trong cửa hàng.</p>
                </div>
            </PageHeader>

            <Panel>
                <PerfumeTypeToolbar
                    keyword={keyword}
                    setKeyword={setKeyword}
                    onOpenCreate={openCreateForm}
                />

                {loading ? (
                    <p>Đang tải danh sách loại nước hoa...</p>
                ) : (
                    <PaginatedList items={filteredPerfumeTypes}>
                        {(pagePerfumeTypes) => (
                            <PerfumeTypeTable
                                perfumeTypes={pagePerfumeTypes}
                                onDetail={(item) => setSelectedPerfumeType(item)}
                                onEdit={openEditForm}
                                onDelete={handleDelete}
                            />
                        )}
                    </PaginatedList>
                )}
            </Panel>

            {showCreateModal && (
                <PerfumeTypeCreateModal
                    form={form}
                    saving={saving}
                    onChange={handleChange}
                    onSubmit={handleCreateSubmit}
                    onClose={() => {
                        setShowCreateModal(false);
                    }}
                />
            )}

            {showEditModal && (
                <PerfumeTypeEditModal
                    form={form}
                    saving={saving}
                    onChange={handleChange}
                    onSubmit={handleEditSubmit}
                    onClose={() => {
                        setShowEditModal(false);
                        setEditingId(null);
                    }}
                />
            )}

            <PerfumeTypeDetailModal
                perfumeType={selectedPerfumeType}
                onClose={() => setSelectedPerfumeType(null)}
            />
            <AdminConfirmDialog
                open={Boolean(pendingDelete)}
                title="Xóa loại nước hoa?"
                message={`Bạn có chắc muốn xóa loại nước hoa "${pendingDelete?.name || ''}" không?`}
                loading={deleting}
                onCancel={() => setPendingDelete(null)}
                onConfirm={confirmDelete}
            />
        </>
    );
}