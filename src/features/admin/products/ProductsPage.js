import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { PageHeader, Panel, PaginatedList } from '../components/AdminUI';
import AdminConfirmDialog from '../components/AdminConfirmDialog';

import PerfumeToolbar from './PerfumeToolbar';
import PerfumeTable from './PerfumeTable';
import PerfumeDetailModal from './PerfumeDetailModal';
import PerfumeCreateForm from './PerfumeCreateForm';
import PerfumeEditForm from './PerfumeEditForm';
import './ProductsPage.css';
import { useToast } from '../../../shared/components/ToastProvider';
import { apiRequest } from '../../../shared/api/api';
import { updateProductStatus } from '../../../shared/api/products/updateProduct';

export default function PerfumesPage() {
    const [perfumes, setPerfumes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [deleting, setDeleting] = useState(false);
    const [pendingDelete, setPendingDelete] = useState(null);
    const [showHidden, setShowHidden] = useState(false);
    const [keyword, setKeyword] = useState('');
    const toast = useToast();

    const [currentView, setCurrentView] = useState('list'); // 'list' | 'create' | 'edit'
    const [selectedPerfume, setSelectedPerfume] = useState(null); // Dành cho View Chi Tiết
    const [editingPerfume, setEditingPerfume] = useState(null);   // Dành cho Form Sửa

    const loadPerfumes = useCallback(async () => {
        try {
            setLoading(true);

            const data = await apiRequest(showHidden ? '/perfumes' : '/perfumes?activeOnly=true');
            if (Array.isArray(data)) setPerfumes(data);
            else if (data && Array.isArray(data.content)) setPerfumes(data.content);
            else if (data && Array.isArray(data.data)) setPerfumes(data.data);
            else throw new Error('Dữ liệu danh sách sản phẩm trả về không đúng định dạng.');
        } catch (err) {
            console.error('Lỗi tải danh sách nước hoa:', err);
            toast.error(err.message || 'Không thể tải danh sách sản phẩm.');
        } finally {
            setLoading(false);
        }
    }, [showHidden, toast]);

    useEffect(() => {
        loadPerfumes();
    }, [loadPerfumes]);

    const filteredPerfumes = useMemo(() => {
        const value = keyword.trim().toLowerCase();
        if (!value) return perfumes;

        return perfumes.filter((item) =>
            [
                item.name,
                item.perfumeId || item.id,
                item.perfumeType?.name,
                item.perfumeDetail?.brand,
                item.perfumeDetail?.gender,
            ].some((val) => String(val ?? '').toLowerCase().includes(value))
        );
    }, [perfumes, keyword]);

    const handleDelete = (item) => {
        setPendingDelete(item);
    };

    const confirmDelete = async () => {
        if (!pendingDelete) return;
        const item = pendingDelete;
        const id = item.perfumeId || item.id;

        try {
            setDeleting(true);
            await updateProductStatus(id, false);

            setPerfumes((prev) => showHidden
                ? prev.map(product => (
                    (product.perfumeId || product.id) === id ? { ...product, active: false } : product
                ))
                : prev.filter(product => (product.perfumeId || product.id) !== id));
            toast.success('Đã ẩn sản phẩm khỏi cửa hàng; dữ liệu và đơn cũ được giữ nguyên.');
            setPendingDelete(null);
        } catch (err) {
            toast.error(err.message || 'Không thể ẩn sản phẩm.');
        } finally {
            setDeleting(false);
        }
    };

    const handleActivate = async item => {
        const id = item.perfumeId || item.id;
        try {
            await updateProductStatus(id, true);
            setPerfumes(current => current.map(product => (
                (product.perfumeId || product.id) === id ? { ...product, active: true } : product
            )));
            toast.success('Đã hiển thị lại sản phẩm trong cửa hàng.');
        } catch (err) {
            toast.error(err.message || 'Không thể kích hoạt sản phẩm.');
        }
    };

    return (
        <>
            <PageHeader>
                <div>
                    <h1>Quản lý Nước hoa</h1>
                    <p>Quản lý toàn bộ danh mục sản phẩm và chi tiết thông số nước hoa.</p>
                </div>
            </PageHeader>

            <Panel>
                {currentView === 'list' && (
                    <>
                        <PerfumeToolbar
                            keyword={keyword}
                            setKeyword={setKeyword}
                            onOpenCreate={() => setCurrentView('create')}
                        />

                        {loading ? (
                            <p>Đang tải danh sách nước hoa...</p>
                        ) : (
                            <PaginatedList items={filteredPerfumes}>
                                {(pagePerfumes) => (
                                    <PerfumeTable
                                        perfumes={pagePerfumes}
                                        onDetail={(item) => setSelectedPerfume(item)}
                                        onEdit={(item) => {
                                            setEditingPerfume(item);
                                            setCurrentView('edit');
                                        }}
                                        onDelete={handleDelete}
                                        onActivate={handleActivate}
                                    />
                                )}
                            </PaginatedList>
                        )}
                    </>
                )}

                {currentView === 'create' && (
                    <PerfumeCreateForm
                        onBack={() => setCurrentView('list')}
                        onSuccess={() => {
                            setCurrentView('list');
                            loadPerfumes();
                        }}
                    />
                )}

                {currentView === 'edit' && (
                    <PerfumeEditForm
                        perfume={editingPerfume}
                        onBack={() => setCurrentView('list')}
                        onSuccess={() => {
                            setCurrentView('list');
                            loadPerfumes();
                        }}
                    />
                )}
            </Panel>

            {/* Modal xem chi tiết */}
            <PerfumeDetailModal
                perfume={selectedPerfume}
                onClose={() => setSelectedPerfume(null)}
            />
            <AdminConfirmDialog
                open={Boolean(pendingDelete)}
                title="Ẩn sản phẩm khỏi cửa hàng?"
                message={`Bạn có chắc muốn ẩn nước hoa "${pendingDelete?.name || ''}" không? Sản phẩm và dữ liệu đơn hàng cũ sẽ được giữ lại.`}
                loading={deleting}
                onCancel={() => setPendingDelete(null)}
                onConfirm={confirmDelete}
            />
        </>
    );
}