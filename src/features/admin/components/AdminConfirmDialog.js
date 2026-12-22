import React, { useEffect, useRef } from 'react';
import './AdminConfirmDialog.css';

export default function AdminConfirmDialog({
    open,
    title,
    message,
    confirmLabel = 'Xóa',
    loadingLabel = 'Đang xóa...',
    loading = false,
    onCancel,
    onConfirm,
}) {
    const confirmButtonRef = useRef(null);

    useEffect(() => {
        if (!open) return undefined;
        confirmButtonRef.current?.focus();

        const handleKeyDown = (event) => {
            if (event.key === 'Escape' && !loading) onCancel();
        };
        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [open, loading, onCancel]);

    if (!open) return null;

    return (
        <div
            className="admin-confirm-backdrop"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget && !loading) onCancel();
            }}
        >
            <section
                className="admin-confirm-dialog"
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="admin-confirm-title"
                aria-describedby="admin-confirm-message"
            >
                <h2 id="admin-confirm-title">{title}</h2>
                <p id="admin-confirm-message">{message}</p>
                <div className="admin-confirm-actions">
                    <button type="button" onClick={onCancel} disabled={loading}>
                        Hủy
                    </button>
                    <button
                        ref={confirmButtonRef}
                        type="button"
                        className="admin-confirm-danger"
                        onClick={onConfirm}
                        disabled={loading}
                    >
                        {loading ? loadingLabel : confirmLabel}
                    </button>
                </div>
            </section>
        </div>
    );
}
