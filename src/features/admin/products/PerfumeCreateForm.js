import React, { useCallback, useEffect, useRef, useState } from 'react';
import { loadPerfumeFormOptions } from './perfumeFormOptions';
import { parseInventoryQuantity } from './inventoryQuantity';
import ProductImageField from './ProductImageField';
import { createProduct } from '../../../shared/api/products/createProduct';
import { useToast } from '../../../shared/components/ToastProvider';

export default function PerfumeCreateForm({ onBack, onSuccess }) {
    // State thông tin Perfume
    const [name, setName] = useState('');
    const [price, setPrice] = useState('');
    const [quantity, setQuantity] = useState('0');
    const [perfumeTypeId, setPerfumeTypeId] = useState('');

    // State thông tin PerfumeDetail
    const [brand, setBrand] = useState('');
    const [gender, setGender] = useState('Unisex');
    const [volume, setVolume] = useState('');
    const [concentration, setConcentration] = useState('EDP');
    const [description, setDescription] = useState('');
    const [fragranceId, setFragranceId] = useState('');
    const [imageFiles, setImageFiles] = useState([]);

    // State danh sách Dropdown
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

        // Cấu trúc payload kết hợp Perfume và PerfumeDetail
        const payload = {
            name: name.trim(),
            price: Number(price),
            quantity: stockQuantity,
            perfumeType: {
                perfumeTypeId: Number(perfumeTypeId)
            },
            perfumeDetail: {
                brand: brand.trim(),
                gender: gender,
                volume: volume ? Number(volume) : null,
                concentration: concentration,
                description: description.trim(),
                fragrance: fragranceId ? { fragranceId: Number(fragranceId) } : null
            }
        };

        savingRef.current = true;
        try {
            setSaving(true);

            await createProduct(payload, imageFiles);

            toast.success('Thêm sản phẩm thành công.');
            onSuccess();
        } catch (err) {
            toast.error(err.message || 'Không thể thêm sản phẩm.');
        } finally {
            savingRef.current = false;
            setSaving(false);
        }
    };

    return (
        <section className="perfume-form">
            <header className="perfume-form-header">
                <div>
                    <h2>Thêm nước hoa mới</h2>
                    <p>Nhập thông tin sản phẩm và thông số chi tiết.</p>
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
                        <label className="perfume-form-field" htmlFor="perfume-create-name">
                            Tên nước hoa <span>*</span>
                            <input id="perfume-create-name" value={name} onChange={(e) => setName(e.target.value)} required />
                        </label>

                        <label className="perfume-form-field" htmlFor="perfume-create-price">
                            Giá bán (VNĐ) <span>*</span>
                            <input id="perfume-create-price" type="number" min="0" step="1" value={price} onChange={(e) => setPrice(e.target.value)} required />
                        </label>

                        <label className="perfume-form-field" htmlFor="perfume-create-quantity">
                            Tồn kho <span>*</span>
                            <input id="perfume-create-quantity" type="number" min="0" max="2147483647" step="1" value={quantity} onChange={(e) => setQuantity(e.target.value)} required />
                        </label>

                        <label className="perfume-form-field" htmlFor="perfume-create-type">
                            Loại nước hoa <span>*</span>
                            <select
                                id="perfume-create-type"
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
                                    return (
                                        <option key={typeId} value={typeId}>
                                            {type.name}
                                        </option>
                                    );
                                })}
                            </select>
                        </label>

                        <label className="perfume-form-field" htmlFor="perfume-create-brand">
                            Thương hiệu
                            <input id="perfume-create-brand" value={brand} onChange={(e) => setBrand(e.target.value)} placeholder="Ví dụ: Chanel, Dior..." />
                        </label>

                    </div>
                </section>

                <section className="perfume-form-section">
                    <h3>Thông số nước hoa</h3>
                    <div className="perfume-form-grid">
                        <label className="perfume-form-field" htmlFor="perfume-create-gender">
                            Đối tượng
                            <select id="perfume-create-gender" value={gender} onChange={(e) => setGender(e.target.value)}>
                                <option value="Nam">Nam</option>
                                <option value="Nữ">Nữ</option>
                                <option value="Unisex">Unisex</option>
                            </select>
                        </label>

                        <label className="perfume-form-field" htmlFor="perfume-create-volume">
                            Dung tích (ml)
                            <input id="perfume-create-volume" type="number" min="0" step="1" value={volume} onChange={(e) => setVolume(e.target.value)} placeholder="Ví dụ: 100" />
                        </label>

                        <label className="perfume-form-field" htmlFor="perfume-create-concentration">
                            Nồng độ
                            <select id="perfume-create-concentration" value={concentration} onChange={(e) => setConcentration(e.target.value)}>
                                <option value="EDP">Eau de Parfum (EDP)</option>
                                <option value="EDT">Eau de Toilette (EDT)</option>
                                <option value="Parfum">Parfum</option>
                                <option value="EDC">Eau de Cologne (EDC)</option>
                            </select>
                        </label>

                        <label className="perfume-form-field" htmlFor="perfume-create-fragrance">
                            Nhóm hương
                            <select id="perfume-create-fragrance" value={fragranceId} onChange={(e) => setFragranceId(e.target.value)} disabled={loadingOptions}>
                                <option value="">Không chọn</option>
                                {fragrances.map((fragrance) => {
                                    const id = fragrance.fragranceId ?? fragrance.id;
                                    return <option key={id} value={id}>{fragrance.name}</option>;
                                })}
                            </select>
                        </label>

                        <label className="perfume-form-field perfume-form-field-full" htmlFor="perfume-create-description">
                            Mô tả chi tiết
                            <textarea
                                id="perfume-create-description"
                                rows="4"
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                placeholder="Mô tả đặc điểm và thông tin nổi bật của sản phẩm..."
                            />
                        </label>
                    </div>
                </section>

                <section className="perfume-form-section">
                    <h3>Hình ảnh sản phẩm</h3>
                    <ProductImageField
                        onChange={(files) => setImageFiles(files)}
                        disabled={saving}
                    />
                </section>

                <div className="perfume-form-actions">
                    <button className="perfume-button perfume-button-primary" type="submit" disabled={saving || loadingOptions || perfumeTypes.length === 0}>
                        {saving ? 'Đang lưu...' : 'Thêm sản phẩm'}
                    </button>
                    <button className="perfume-button perfume-button-secondary" type="button" onClick={onBack} disabled={saving}>
                        Hủy
                    </button>
                </div>
            </form>
        </section>
    );
}