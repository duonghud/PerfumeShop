import React, { useEffect, useState } from 'react';
import ProductImage from '../../../shared/components/ProductImage';
import { getProductImages } from '../../../shared/api/products/normalizeProduct';

export default function PerfumeDetailModal({ perfume, onClose }) {
    const [selectedImage, setSelectedImage] = useState(0);

    useEffect(() => setSelectedImage(0), [perfume]);
    if (!perfume) return null;

    const id = perfume.perfumeId || perfume.id;
    const detail = perfume.perfumeDetail || {};
    const images = getProductImages(perfume, { deduplicate: false });
    const activeImage = images[selectedImage]?.imageUrl || '';

    return (
        <div className="customer-modal-backdrop">
            <div
                className="customer-modal"
                role="dialog"
                aria-modal="true"
                style={{ maxWidth: '600px' }}
            >
                <h2>Chi tiết nước hoa (ID: {id})</h2>
                <div className="perfume-detail-gallery">
                    <ProductImage
                        src={activeImage}
                        alt={perfume.name}
                        className="perfume-detail-gallery__main"
                    />
                    {images.length > 1 && (
                        <div className="perfume-detail-gallery__thumbnails" aria-label="Ảnh sản phẩm">
                            {images.map((image, index) => (
                                <button
                                    type="button"
                                    key={image.imageId ?? image.imageUrl}
                                    className={index === selectedImage ? 'selected' : ''}
                                    onClick={() => setSelectedImage(index)}
                                    aria-label={`Hiển thị ảnh ${index + 1}`}
                                >
                                    <ProductImage src={image.imageUrl} alt="" />
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', textAlign: 'left' }}>
                    <p><strong>Tên nước hoa:</strong> {perfume.name}</p>
                    <p><strong>Giá bán:</strong> {perfume.price ? Number(perfume.price).toLocaleString() + ' đ' : '0 đ'}</p>
                    <p><strong>Loại nước hoa:</strong> {perfume.perfumeType?.name || 'N/A'}</p>
                    <p><strong>Thương hiệu:</strong> {detail.brand || 'N/A'}</p>
                    <p><strong>Số hình ảnh:</strong> {images.length}</p>
                    <p><strong>Số chi tiết:</strong> {Array.isArray(perfume.perfumeDetails) ? perfume.perfumeDetails.length : detail.perfumeDetailId ? 1 : 0}</p>
                    <p><strong>Giới tính:</strong> {detail.gender || 'Unisex'}</p>
                    <p><strong>Dung tích:</strong> {detail.volume ? `${detail.volume} ml` : 'N/A'}</p>
                    <p><strong>Nồng độ:</strong> {detail.concentration || 'N/A'}</p>
                    <p><strong>Nhóm hương:</strong> {detail.fragrance?.name || 'N/A'}</p>
                </div>

                <div style={{ marginTop: '12px', textAlign: 'left' }}>
                    <strong>Mô tả chi tiết:</strong>
                    <p style={{ background: '#f9fafb', padding: '10px', borderRadius: '6px', marginTop: '6px' }}>
                        {detail.description || 'Không có mô tả.'}
                    </p>
                </div>

                <div className="customer-modal-actions" style={{ marginTop: '16px' }}>
                    <button type="button" onClick={onClose}>
                        Đóng
                    </button>
                </div>
            </div>
        </div>
    );
}