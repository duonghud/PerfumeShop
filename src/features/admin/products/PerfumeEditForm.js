import React, { useCallback, useEffect, useState } from 'react';
import { getPerfumeFormHeaders, loadPerfumeFormOptions } from './perfumeFormOptions';

export default function PerfumeEditForm({ perfume, onBack, onSuccess }) {
    const id = perfume.perfumeId || perfume.id;
    const detail = perfume.perfumeDetail || {};

    const [name, setName] = useState(perfume.name || '');
    const [price, setPrice] = useState(perfume.price ?? '');
    const [perfumeTypeId, setPerfumeTypeId] = useState(
        perfume.perfumeType?.perfumeTypeId || perfume.perfumeType?.id || ''
    );
    const [detailName, setDetailName] = useState(detail.name || '');
    const [brand, setBrand] = useState(detail.brand || '');
    const [gender, setGender] = useState(detail.gender || 'Unisex');
    const [volume, setVolume] = useState(detail.volume ?? '');
    const [concentration, setConcentration] = useState(detail.concentration || 'EDP');
    const [description, setDescription] = useState(detail.description || '');
    const [fragranceId, setFragranceId] = useState(
        detail.fragrance?.fragranceId || detail.fragrance?.id || ''
    );

    const [perfumeTypes, setPerfumeTypes] = useState([]);
    const [fragrances, setFragrances] = useState([]);
    const [error, setError] = useState('');
    const [optionsError, setOptionsError] = useState('');
    const [loadingOptions, setLoadingOptions] = useState(true);
    const [saving, setSaving] = useState(false);

    const loadOptions = useCallback(async () => {
        setLoadingOptions(true);
        setOptionsError('');
        try {
            const options = await loadPerfumeFormOptions();
            setPerfumeTypes(options.perfumeTypes);
            setFragrances(options.fragrances);
            setOptionsError(options.errors.join(' '));
        } catch (err) {
            setOptionsError(err.message || 'Không thể tải danh mục cho sản phẩm.');
        } finally {
            setLoadingOptions(false);
        }
    }, []);

    useEffect(() => {
        loadOptions();
    }, [loadOptions]);

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (!name.trim() || !price || !perfumeTypeId) {
            setError('Vui lòng nhập đầy đủ tên, giá và loại nước hoa.');
            return;
        }

        const payload = {
            name: name.trim(),
            price: Number(price),
            perfumeType: {
                perfumeTypeId: Number(perfumeTypeId)
            },
            perfumeDetail: {
                perfumeDetailId: detail.perfumeDetailId || null,
                name: detailName.trim() || name.trim(),
                brand: brand.trim(),
                gender,
                volume: volume ? Number(volume) : null,
                concentration,
                description: description.trim(),
                fragrance: fragranceId ? { fragranceId: Number(fragranceId) } : null
            }
        };

        try {
            setSaving(true);
            setError('');

            const response = await fetch(`http://localhost:8080/perfumes/${id}`, {
                method: 'PUT',
                headers: getPerfumeFormHeaders(),
                body: JSON.stringify(payload),
            });

            if (!response.ok) {
                throw new Error(`Lỗi HTTP! Trạng thái: ${response.status}`);
            }

            alert('Cập nhật nước hoa thành công.');
            onSuccess();
        } catch (err) {
            setError(err.message || 'Không thể lưu thay đổi.');
        } finally {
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

            {optionsError && (
                <div className="perfume-form-message error" role="alert">
                    <span>{optionsError}</span>
                    <button type="button" onClick={loadOptions} disabled={loadingOptions}>
                        {loadingOptions ? 'Đang tải...' : 'Thử tải lại'}
                    </button>
                </div>
            )}
            {error && <p className="perfume-form-message error" role="alert">{error}</p>}
            {loadingOptions && <p className="perfume-form-message" role="status">Đang tải loại nước hoa và nhóm hương...</p>}

            <form className="perfume-form-body" onSubmit={handleSubmit}>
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

                        <label className="perfume-form-field" htmlFor="perfume-edit-detail-name">
                            Tên hiển thị chi tiết
                            <input id="perfume-edit-detail-name" value={detailName} onChange={(e) => setDetailName(e.target.value)} />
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
