import React, { useCallback, useEffect, useRef, useState } from 'react';
import { loadPerfumeFormOptions } from './perfumeFormOptions';
import { parseInventoryQuantity } from './inventoryQuantity';
import ProductImageField from './ProductImageField';
import { updateProduct } from '../../../shared/api/products/updateProduct';
import { getProductImages } from '../../../shared/api/products/normalizeProduct';
import { useToast } from '../../../shared/components/ToastProvider';

export default function PerfumeEditForm({ perfume, onBack, onSuccess }) {
    const id = perfume.perfumeId || perfume.id;
    const detail = perfume.perfumeDetail || {};

    const [name, setName] = useState(perfume.name || '');
    const [price, setPrice] = useState(perfume.price ?? '');
    const [quantity, setQuantity] = useState(perfume.quantity ?? 0);
    const [perfumeTypeId, setPerfumeTypeId] = useState(
        perfume.perfumeType?.perfumeTypeId || perfume.perfumeType?.id || ''
    );
    const [brand, setBrand] = useState(detail.brand || '');
    const [gender, setGender] = useState(detail.gender || 'Unisex');
    const [volume, setVolume] = useState(detail.volume ?? '');
    const [concentration, setConcentration] = useState(detail.concentration || 'EDP');
    const [description, setDescription] = useState(detail.description || '');
    const [fragranceId, setFragranceId] = useState(
        detail.fragrance?.fragranceId || detail.fragrance?.id || ''
    );
    const [imageSelection, setImageSelection] = useState({
        files: [],
        removedImageIds: [],
        removeLegacyImage: false,
        imageOrder: null,
    });
    const initialImages = getProductImages(perfume, { deduplicate: false });

    const [perfumeTypes, setPerfumeTypes] = useState([]);
    const [fragrances, setFragrances] = useState([]);
    const [optionsFailed, setOptionsFailed] = useState(false);
    const [loadingOptions, setLoadingOptions] = useState(true);
    const [saving, setSaving] = useState(false);
    const savingRef = useRef(false);
    const toast = useToast();

    const loadOptions = useCallback(async () => {
        setLoadingOptions(true);
        setOptionsFailed(false);
        try {
            const options = await loadPerfumeFormOptions();
            setPerfumeTypes(options.perfumeTypes);
            setFragrances(options.fragrances);
            if (options.errors.length) {
                setOptionsFailed(true);
                toast.error(options.errors.join(' '));
            }
        } catch (err) {
            setOptionsFailed(true);
            toast.error(err.message || 'Không thể tải danh mục cho sản phẩm.');
        } finally {
            setLoadingOptions(false);
        }
    }, [toast]);

    useEffect(() => {
        loadOptions();
    }, [loadOptions]);

    const handleSubmit = async (event) => {
        event.preventDefault();
        if (savingRef.current) return;

        const stockQuantity = parseInventoryQuantity(quantity);
        const validVolume = volume === '' || (Number.isInteger(Number(volume)) && Number(volume) >= 0);
        if (!name.trim() || price === '' || !perfumeTypeId || !Number.isInteger(Number(price)) || Number(price) < 0
            || stockQuantity === null || !validVolume) {
            toast.error('Vui lòng nhập tên, giá, tồn kho và dung tích hợp lệ, đồng thời chọn loại nước hoa.');
            return;
        }

        const payload = {
            name: name.trim(),
            price: Number(price),
            quantity: stockQuantity,
            perfumeType: {
                perfumeTypeId: Number(perfumeTypeId)
            },
            perfumeDetail: {
                perfumeDetailId: detail.perfumeDetailId || null,
                brand: brand.trim(),
                gender,
                volume: volume ? Number(volume) : null,
                concentration,
                description: description.trim(),
                fragrance: fragranceId ? { fragranceId: Number(fragranceId) } : null
            }
        };

        savingRef.current = true;
        try {
            setSaving(true);

            await updateProduct(
                id,
                payload,
                imageSelection.files,
                imageSelection.removedImageIds,
                imageSelection.removeLegacyImage,
                imageSelection.imageOrder
            );

            toast.success('Cập nhật sản phẩm thành công.');
            onSuccess();
        } catch (err) {
            toast.error(err.message || 'Không thể cập nhật sản phẩm.');
        } finally {
            savingRef.current = false;
            setSaving(false);
        }
    };

    return (
        <section className="perfume-form">
            <header className="perfume-form-header">
                <div>
                    <h2>Cập nhật nước hoa</h2>
                    <p>Chỉnh sửa thông tin sản phẩm ID: {id}.</p>
                </div>
                <button className="perfume-button perfume-button-secondary" type="button" onClick={onBack} disabled={saving}>
                    Quay lại danh sách
                </button>
            </header>

            {loadingOptions && <p className="perfume-form-message" role="status">Đang tải loại nước hoa và nhóm hương...</p>}
            {optionsFailed && !loadingOptions && (
                <button className="perfume-button perfume-button-secondary" type="button" onClick={loadOptions}>
                    Thử tải lại danh mục
                </button>
            )}

            <form className="perfume-form-body" onSubmit={handleSubmit} noValidate>
                <section className="perfume-form-section">
                    <h3>Thông tin sản phẩm</h3>
                    <div className="perfume-form-grid">
                        <label className="perfume-form-field" htmlFor="perfume-edit-name">
                            Tên nước hoa <span>*</span>
                            <input id="perfume-edit-name" value={name} onChange={(e) => setName(e.target.value)} required />
                        </label>

                        <label className="perfume-form-field" htmlFor="perfume-edit-price">
                            Giá bán (VNĐ) <span>*</span>
                            <input id="perfume-edit-price" type="number" min="0" step="1" value={price} onChange={(e) => setPrice(e.target.value)} required />
                        </label>

                        <label className="perfume-form-field" htmlFor="perfume-edit-quantity">
                            Tồn kho <span>*</span>
                            <input id="perfume-edit-quantity" type="number" min="0" max="2147483647" step="1" value={quantity} onChange={(e) => setQuantity(e.target.value)} required />
                        </label>

                        <label className="perfume-form-field" htmlFor="perfume-edit-type">
                            Loại nước hoa <span>*</span>
                            <select
                                id="perfume-edit-type"
                                value={perfumeTypeId}
                                onChange={(e) => setPerfumeTypeId(e.target.value)}
                                required
                                disabled={loadingOptions || perfumeTypes.length === 0}
                            >
                                <option value="">
                                    {perfumeTypes.length ? 'Chọn loại nước hoa' : 'Chưa có loại nước hoa'}
                                </option>
                                {perfumeTypes.map((type) => {
                                    const typeId = type.perfumeTypeId ?? type.id;
                                    return <option key={typeId} value={typeId}>{type.name}</option>;
                                })}
                            </select>
                        </label>

                        <label className="perfume-form-field" htmlFor="perfume-edit-brand">
                            Thương hiệu
                            <input id="perfume-edit-brand" value={brand} onChange={(e) => setBrand(e.target.value)} />
                        </label>

                    </div>
                </section>

                <section className="perfume-form-section">
                    <h3>Thông số nước hoa</h3>
                    <div className="perfume-form-grid">
                        <label className="perfume-form-field" htmlFor="perfume-edit-gender">
                            Đối tượng
                            <select id="perfume-edit-gender" value={gender} onChange={(e) => setGender(e.target.value)}>
                                <option value="Nam">Nam</option>
                                <option value="Nữ">Nữ</option>
                                <option value="Unisex">Unisex</option>
                            </select>
                        </label>

                        <label className="perfume-form-field" htmlFor="perfume-edit-volume">
                            Dung tích (ml)
                            <input id="perfume-edit-volume" type="number" min="0" step="1" value={volume} onChange={(e) => setVolume(e.target.value)} />
                        </label>

                        <label className="perfume-form-field" htmlFor="perfume-edit-concentration">
                            Nồng độ
                            <select id="perfume-edit-concentration" value={concentration} onChange={(e) => setConcentration(e.target.value)}>
                                <option value="EDP">Eau de Parfum (EDP)</option>
                                <option value="EDT">Eau de Toilette (EDT)</option>
                                <option value="Parfum">Parfum</option>
                                <option value="EDC">Eau de Cologne (EDC)</option>
                            </select>
                        </label>

                        <label className="perfume-form-field" htmlFor="perfume-edit-fragrance">
                            Nhóm hương
                            <select id="perfume-edit-fragrance" value={fragranceId} onChange={(e) => setFragranceId(e.target.value)} disabled={loadingOptions}>
                                <option value="">Không chọn</option>
                                {fragrances.map((fragrance) => {
                                    const fragranceOptionId = fragrance.fragranceId ?? fragrance.id;
                                    return <option key={fragranceOptionId} value={fragranceOptionId}>{fragrance.name}</option>;
                                })}
                            </select>
                        </label>

                        <label className="perfume-form-field perfume-form-field-full" htmlFor="perfume-edit-description">
                            Mô tả chi tiết
                            <textarea id="perfume-edit-description" rows="4" value={description} onChange={(e) => setDescription(e.target.value)} />
                        </label>
                    </div>
                </section>

                <section className="perfume-form-section">
                    <h3>Hình ảnh sản phẩm</h3>
                    <ProductImageField
                        initialImages={initialImages}
                        onChange={(files, removedImageIds, removeLegacyImage, imageOrder = null) => setImageSelection({
                            files,
                            removedImageIds,
                            removeLegacyImage,
                            imageOrder,
                        })}
                        disabled={saving}
                    />
                </section>

                <div className="perfume-form-actions">
                    <button className="perfume-button perfume-button-primary" type="submit" disabled={saving || loadingOptions || perfumeTypes.length === 0}>
                        {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
                    </button>
                    <button className="perfume-button perfume-button-secondary" type="button" onClick={onBack} disabled={saving}>
                        Hủy
                    </button>
                </div>
            </form>
        </section>
    );
}
