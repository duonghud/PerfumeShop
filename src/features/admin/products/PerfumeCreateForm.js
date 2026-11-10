import React, { useCallback, useEffect, useState } from 'react';
import { getPerfumeFormHeaders, loadPerfumeFormOptions } from './perfumeFormOptions';

export default function PerfumeCreateForm({ onBack, onSuccess }) {
    // State thông tin Perfume
    const [name, setName] = useState('');
    const [price, setPrice] = useState('');
    const [perfumeTypeId, setPerfumeTypeId] = useState('');

    // State thông tin PerfumeDetail
    const [detailName, setDetailName] = useState('');
    const [brand, setBrand] = useState('');
    const [gender, setGender] = useState('Unisex');
    const [volume, setVolume] = useState('');
    const [concentration, setConcentration] = useState('EDP');
    const [description, setDescription] = useState('');
    const [fragranceId, setFragranceId] = useState('');

    // State danh sách Dropdown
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

        // Cấu trúc payload kết hợp Perfume và PerfumeDetail
        const payload = {
            name: name.trim(),
            price: Number(price),
            perfumeType: {
                perfumeTypeId: Number(perfumeTypeId)
            },
            perfumeDetail: {
                name: detailName.trim() || name.trim(),
                brand: brand.trim(),
                gender: gender,
                volume: volume ? Number(volume) : null,
                concentration: concentration,
                description: description.trim(),
                fragrance: fragranceId ? { fragranceId: Number(fragranceId) } : null
            }
        };

        try {
            setSaving(true);
            setError('');

            const response = await fetch('http://localhost:8080/perfumes', {
                method: 'POST',
                headers: getPerfumeFormHeaders(),
                body: JSON.stringify(payload),
            });

            if (!response.ok) {
                throw new Error(`Lỗi HTTP! Trạng thái: ${response.status}`);
            }

            alert('Thêm nước hoa thành công.');
            onSuccess();
        } catch (err) {
            setError(err.message || 'Không thể lưu nước hoa.');
        } finally {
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
                        <label className="perfume-form-field" htmlFor="perfume-create-name">
                            Tên nước hoa <span>*</span>
                            <input id="perfume-create-name" value={name} onChange={(e) => setName(e.target.value)} required />
                        </label>

                        <label className="perfume-form-field" htmlFor="perfume-create-price">
                            Giá bán (VNĐ) <span>*</span>
                            <input id="perfume-create-price" type="number" min="0" step="1" value={price} onChange={(e) => setPrice(e.target.value)} required />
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

                        <label className="perfume-form-field" htmlFor="perfume-create-detail-name">
                            Tên hiển thị chi tiết
                            <input id="perfume-create-detail-name" value={detailName} onChange={(e) => setDetailName(e.target.value)} placeholder="Mặc định dùng tên nước hoa" />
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