import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, CloudArrowUp, Image as ImageIcon, X } from 'react-bootstrap-icons';
import { getProductImageUrl } from '../../../shared/api/products/normalizeProduct';
import ProductImage from '../../../shared/components/ProductImage';

const MAX_IMAGES = 5;
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ACCEPTED_TYPES = new Set(['image/jpeg', 'image/png', 'image/gif', 'image/webp']);

export default function ProductImageField({
    initialImages = [],
    onChange,
    disabled,
}) {
    const [files, setFiles] = useState([]);
    const [removedImageIds, setRemovedImageIds] = useState([]);
    const [removeLegacyImage, setRemoveLegacyImage] = useState(false);
    const [orderKeys, setOrderKeys] = useState(null);
    const [error, setError] = useState('');
    const nextFileKey = useRef(0);
    const previewUrls = useMemo(() => files.map(item => URL.createObjectURL(item.file)), [files]);
    const retainedImages = initialImages.filter(image => image.legacy
        ? !removeLegacyImage
        : !removedImageIds.includes(image.imageId));
    const savedItems = retainedImages.map(image => ({
        key: image.legacy ? `legacy:${image.imageUrl}` : `image:${image.imageId}`,
        kind: image.legacy ? 'legacy' : 'saved',
        image,
    }));
    const newItems = files.map(item => ({ ...item, kind: 'new' }));
    const availableItems = [
        ...savedItems.filter(item => item.kind !== 'legacy'),
        ...newItems,
        ...savedItems.filter(item => item.kind === 'legacy'),
    ];
    const itemByKey = new Map(availableItems.map(item => [item.key, item]));
    const orderedItems = orderKeys
        ? [
            ...orderKeys.map(key => itemByKey.get(key)).filter(Boolean),
            ...availableItems.filter(item => !orderKeys.includes(item.key)),
        ]
        : availableItems;
    const previewByKey = new Map(files.map((item, index) => [item.key, previewUrls[index]]));

    useEffect(() => () => previewUrls.forEach(url => URL.revokeObjectURL(url)), [previewUrls]);

    const notifyChange = (nextFiles, nextRemovedIds, nextRemoveLegacy, nextOrderKeys) => {
        const nextRetainedImages = initialImages.filter(image => image.legacy
            ? !nextRemoveLegacy
            : !nextRemovedIds.includes(image.imageId));
        const nextSavedItems = nextRetainedImages.map(image => ({
            key: image.legacy ? `legacy:${image.imageUrl}` : `image:${image.imageId}`,
            kind: image.legacy ? 'legacy' : 'saved',
            image,
        }));
        const nextNewItems = nextFiles.map(item => ({ ...item, kind: 'new' }));
        const nextAvailableItems = [
            ...nextSavedItems.filter(item => item.kind !== 'legacy'),
            ...nextNewItems,
            ...nextSavedItems.filter(item => item.kind === 'legacy'),
        ];
        const nextItemByKey = new Map(nextAvailableItems.map(item => [item.key, item]));
        const nextOrderedItems = nextOrderKeys
            ? [
                ...nextOrderKeys.map(key => nextItemByKey.get(key)).filter(Boolean),
                ...nextAvailableItems.filter(item => !nextOrderKeys.includes(item.key)),
            ]
            : nextAvailableItems;
        const orderedFiles = nextOrderedItems.filter(item => item.kind === 'new').map(item => item.file);
        const apiOrder = nextOrderKeys
            ? nextOrderedItems.filter(item => item.kind !== 'legacy').map((item, index) => {
                if (item.kind === 'saved') return `image:${item.image.imageId}`;
                const newIndex = nextOrderedItems
                    .slice(0, index)
                    .filter(previous => previous.kind === 'new').length;
                return `new:${newIndex}`;
            })
            : null;

        if (apiOrder) onChange?.(orderedFiles, nextRemovedIds, nextRemoveLegacy, apiOrder);
        else onChange?.(orderedFiles, nextRemovedIds, nextRemoveLegacy);
    };

    const addFiles = event => {
        const selected = Array.from(event.target.files || []);
        event.target.value = '';
        setError('');

        const nextFiles = [...files];
        const maxNewCount = Math.max(0, MAX_IMAGES - retainedImages.length);
        for (const file of selected) {
            const extension = file.name.split('.').pop()?.toLowerCase();
            const hasAllowedExtension = ['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(extension);
            if (!ACCEPTED_TYPES.has(file.type) && !hasAllowedExtension) {
                setError(`${file.name}: chỉ chấp nhận ảnh JPG, PNG, GIF hoặc WEBP.`);
                continue;
            }
            if (file.size > MAX_FILE_SIZE) {
                setError(`${file.name}: dung lượng vượt quá 10 MB.`);
                continue;
            }
            if (nextFiles.some(item => item.file.name === file.name && item.file.size === file.size
                && item.file.lastModified === file.lastModified)) {
                continue;
            }
            if (nextFiles.length >= maxNewCount) {
                setError(`Mỗi sản phẩm được lưu tối đa ${MAX_IMAGES} ảnh.`);
                break;
            }
            nextFiles.push({ key: `new:${nextFileKey.current++}`, file });
        }
        const nextOrderKeys = orderKeys
            ? [...orderKeys, ...nextFiles.filter(item => !files.some(existing => existing.key === item.key)).map(item => item.key)]
            : null;
        setFiles(nextFiles);
        if (nextOrderKeys) setOrderKeys(nextOrderKeys);
        notifyChange(nextFiles, removedImageIds, removeLegacyImage, nextOrderKeys);
    };

    const removeExisting = image => {
        if (image.legacy) {
            const nextOrderKeys = orderKeys?.filter(key => key !== `legacy:${image.imageUrl}`) || null;
            setRemoveLegacyImage(true);
            if (nextOrderKeys) setOrderKeys(nextOrderKeys);
            notifyChange(files, removedImageIds, true, nextOrderKeys);
            return;
        }
        const nextRemovedIds = [...removedImageIds, image.imageId];
        const nextOrderKeys = orderKeys?.filter(key => key !== `image:${image.imageId}`) || null;
        setRemovedImageIds(nextRemovedIds);
        if (nextOrderKeys) setOrderKeys(nextOrderKeys);
        notifyChange(files, nextRemovedIds, removeLegacyImage, nextOrderKeys);
    };

    const removeNew = key => {
        const nextFiles = files.filter(item => item.key !== key);
        const nextOrderKeys = orderKeys?.filter(itemKey => itemKey !== key) || null;
        setFiles(nextFiles);
        if (nextOrderKeys) setOrderKeys(nextOrderKeys);
        notifyChange(nextFiles, removedImageIds, removeLegacyImage, nextOrderKeys);
    };

    const moveImage = (index, direction) => {
        const targetIndex = index + direction;
        if (targetIndex < 0 || targetIndex >= orderedItems.length
            || orderedItems[index].kind === 'legacy' || orderedItems[targetIndex].kind === 'legacy') return;
        const nextItems = [...orderedItems];
        [nextItems[index], nextItems[targetIndex]] = [nextItems[targetIndex], nextItems[index]];
        const nextOrderKeys = nextItems.map(item => item.key);
        setOrderKeys(nextOrderKeys);
        notifyChange(files, removedImageIds, removeLegacyImage, nextOrderKeys);
    };

    return (
        <div className="perfume-image-gallery">
            <label className="perfume-image-gallery__add">
                <input
                    type="file"
                    accept=".jpg,.jpeg,.png,.gif,.webp,image/jpeg,image/png,image/gif,image/webp"
                    multiple
                    onChange={addFiles}
                    disabled={disabled || retainedImages.length + files.length >= MAX_IMAGES}
                />
                <CloudArrowUp aria-hidden="true" />
                <span>Thêm ảnh</span>
                <small>{retainedImages.length + files.length}/{MAX_IMAGES} ảnh · tối đa 10 MB/ảnh</small>
            </label>

            {error && <p className="perfume-image-gallery__error" role="alert">{error}</p>}
            <div className="perfume-image-gallery__grid">
                {orderedItems.map((item, index) => (
                    <figure className="perfume-image-gallery__item" key={item.key}>
                        <ProductImage
                            src={item.kind === 'new'
                                ? previewByKey.get(item.key)
                                : getProductImageUrl({ img: item.image.imageUrl })}
                            alt={item.kind === 'new' ? `Ảnh mới: ${item.file.name}` : `Ảnh sản phẩm ${index + 1}`}
                        />
                        {index === 0 && <figcaption>Ảnh đại diện</figcaption>}
                        <div className="perfume-image-gallery__item-actions">
                            <button
                                type="button"
                                aria-label={`Di chuyển ảnh ${index + 1} lên`}
                                onClick={() => moveImage(index, -1)}
                                disabled={disabled || index === 0 || item.kind === 'legacy' || orderedItems[index - 1]?.kind === 'legacy'}
                            >
                                <ArrowUp />
                            </button>
                            <button
                                type="button"
                                aria-label={`Di chuyển ảnh ${index + 1} xuống`}
                                onClick={() => moveImage(index, 1)}
                                disabled={disabled || index === orderedItems.length - 1 || item.kind === 'legacy' || orderedItems[index + 1]?.kind === 'legacy'}
                            >
                                <ArrowDown />
                            </button>
                            <button
                                type="button"
                                aria-label={item.kind === 'new' ? `Bỏ ảnh mới ${index + 1}` : `Xóa ảnh ${index + 1}`}
                                onClick={() => item.kind === 'new' ? removeNew(item.key) : removeExisting(item.image)}
                                disabled={disabled}
                            >
                                <X />
                            </button>
                        </div>
                    </figure>
                ))}
                {orderedItems.length === 0 && (
                    <div className="perfume-image-gallery__empty">
                        <ImageIcon aria-hidden="true" />
                        <span>Chưa có ảnh. Thêm tối đa {MAX_IMAGES} ảnh sản phẩm.</span>
                    </div>
                )}
            </div>
            <p className="perfume-image-gallery__hint">
                Ảnh cũ được giữ lại cho đến khi bạn chủ động bấm xóa. Dùng mũi tên để chọn ảnh đại diện và sắp xếp gallery.
            </p>
        </div>
    );
}
