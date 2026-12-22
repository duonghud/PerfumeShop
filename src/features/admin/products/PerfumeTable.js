import React from 'react';
import ProductImage from '../../../shared/components/ProductImage';
import { getProductImageUrl, getProductImages } from '../../../shared/api/products/normalizeProduct';

export default function PerfumeTable({ perfumes, onDetail, onEdit, onDelete, onActivate }) {
    return (
        <div className="customer-table-wrapper">
            <table className="customer-table">
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Ảnh đại diện</th>
                        <th>Tên sản phẩm</th>
                        <th>Số ảnh</th>
                        <th>Chi tiết</th>
                        <th>Giá</th>
                        <th>Loại</th>
                        <th>Thương hiệu</th>
                        <th>Giới tính</th>
                        <th>Dung tích (ml)</th>
                        <th>Trạng thái</th>
                        <th>Thao tác</th>
                    </tr>
                </thead>
                <tbody>
                    {perfumes.map((item) => {
                        const id = item.perfumeId || item.id;
                        const priceFormatted = item.price ? Number(item.price).toLocaleString() + ' đ' : '0 đ';
                        const typeName = item.perfumeType?.name || 'N/A';
                        
                        // Thông tin từ PerfumeDetail (nếu có)
                        const detail = item.perfumeDetail || {};
                        const brand = detail.brand || 'N/A';
                        const gender = detail.gender || 'Unisex';
                        const volume = detail.volume ? `${detail.volume} ml` : 'N/A';
                        const images = getProductImages(item, { deduplicate: false });
                        const detailCount = Array.isArray(item.perfumeDetails)
                            ? item.perfumeDetails.length
                            : item.perfumeDetail ? 1 : 0;

                        return (
                            <tr key={id}>
                                <td>{id}</td>
                                <td>
                                    <button
                                        type="button"
                                        className="perfume-table-image"
                                        onClick={() => onDetail(item)}
                                        aria-label={`Xem ảnh sản phẩm ${item.name}`}
                                    >
                                        <ProductImage
                                            src={getProductImageUrl(item)}
                                            alt={item.name}
                                            style={{ width: 52, height: 52, borderRadius: 8, objectFit: 'cover' }}
                                        />
                                    </button>
                                </td>
                                <td><strong>{item.name}</strong></td>
                                <td>
                                    {images.length} ảnh
                                    {images.length > 1 && (
                                        <button className="perfume-table-gallery-link" type="button" onClick={() => onDetail(item)}>
                                            +{images.length - 1} ảnh
                                        </button>
                                    )}
                                </td>
                                <td>{detailCount}</td>
                                <td>{priceFormatted}</td>
                                <td>{typeName}</td>
                                <td>{brand}</td>
                                <td>{gender}</td>
                                <td>{volume}</td>
                                <td>{item.active === false ? 'Đã ẩn' : 'Đang bán'}</td>
                                <td>
                                    <div className="customer-actions">
                                        <button type="button" onClick={() => onDetail(item)}>
                                            Chi tiết
                                        </button>
                                        <button type="button" onClick={() => onEdit(item)}>
                                            Sửa
                                        </button>
                                        {item.active === false
                                            ? <button type="button" onClick={() => onActivate(item)}>Hiện</button>
                                            : <button type="button" onClick={() => onDelete(item)}>Xóa</button>}
                                    </div>
                                </td>
                            </tr>
                        );
                    })}

                    {perfumes.length === 0 && (
                        <tr>
                            <td colSpan="12" style={{ textAlign: 'center' }}>
                                Không tìm thấy nước hoa nào.
                            </td>
                        </tr>
                    )}
                </tbody>
            </table>
        </div>
    );
}