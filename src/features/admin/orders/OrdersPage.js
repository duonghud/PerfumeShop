import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  EmptyState,
  Muted,
  PageHeader,
  Panel,
  PrimaryButton,
  SearchInput,
  TableWrap,
} from '../components/AdminUI';
import AdminConfirmDialog from '../components/AdminConfirmDialog';
import OrderDetailsModal from './OrderDetailsModal';
import CreateOrderModal from './CreateOrderModal';
import { sortOrdersByStatus } from './orderSorting';
import {
  getAdminOrdersApi,
  hideOrderFromAdminApi,
  restoreOrderForAdminApi,
  updateOrderStatusApi,
} from '../../../shared/api/api';
import { useToast } from '../../../shared/components/ToastProvider';

const STATUS_LABELS = {
  PENDING: 'Chờ xác nhận',
  CONFIRMED: 'Đã xác nhận',
  PROCESSING: 'Đang giao hàng',
  SHIPPING: 'Đang giao hàng',
  SHIPPED: 'Đang giao hàng',
  DELIVERED: 'Đã giao hàng',
  COMPLETED: 'Hoàn tất',
  CANCELLED: 'Đã hủy',
};

const CANCELLER_LABELS = {
  CUSTOMER: 'Khách hàng',
  ADMIN: 'Quản trị viên',
};

const NEXT_STATUSES = {
  PENDING: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['SHIPPING', 'CANCELLED'],
  PROCESSING: ['SHIPPING'],
  SHIPPING: ['DELIVERED'],
  SHIPPED: ['DELIVERED'],
  DELIVERED: ['COMPLETED'],
  COMPLETED: [],
  CANCELLED: [],
};

const formatCurrency = value => new Intl.NumberFormat('vi-VN', {
  style: 'currency',
  currency: 'VND',
}).format(value || 0);

const formatDate = value => value
  ? new Date(value).toLocaleString('vi-VN')
  : '—';

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [query, setQuery] = useState('');
  const [draftStatuses, setDraftStatuses] = useState({});
  const [pendingUpdate, setPendingUpdate] = useState(null);
  const [pendingHide, setPendingHide] = useState(null);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [creatingOrder, setCreatingOrder] = useState(false);
  const [showHidden, setShowHidden] = useState(false);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);
  const [hidingId, setHidingId] = useState(null);
  const [error, setError] = useState('');
  const savingIdRef = useRef(null);
  const hidingIdRef = useRef(null);
  const toast = useToast();

  const loadOrders = useCallback(async (showLoading = true) => {
    if (showLoading) setLoading(true);
    if (showLoading) setError('');
    try {
      const data = await getAdminOrdersApi(showHidden);
      if (!Array.isArray(data)) throw new Error('Dữ liệu đơn hàng từ backend không hợp lệ.');
      setOrders(data);
      setError('');
    } catch (loadError) {
      setError(loadError.message || 'Không thể tải danh sách đơn hàng.');
    } finally {
      setLoading(false);
    }
  }, [showHidden]);

  useEffect(() => {
    loadOrders();
    const intervalId = window.setInterval(() => loadOrders(false), 10000);
    const refreshOnFocus = () => {
      if (document.visibilityState === 'visible') loadOrders(false);
    };
    window.addEventListener('focus', refreshOnFocus);
    document.addEventListener('visibilitychange', refreshOnFocus);
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', refreshOnFocus);
      document.removeEventListener('visibilitychange', refreshOnFocus);
    };
  }, [loadOrders]);

  const visibleOrders = useMemo(() => {
    const search = query.trim().toLocaleLowerCase('vi');
    const filtered = search
      ? orders.filter(order => [
        order.orderId,
        order.recipientName,
        order.customerEmail,
        order.phone,
        order.address,
      ].some(value => String(value || '').toLocaleLowerCase('vi').includes(search)))
      : orders;

    return sortOrdersByStatus(filtered);
  }, [orders, query]);

  const requestStatusUpdate = order => {
    const status = draftStatuses[order.orderId];
    if (!status || savingIdRef.current != null) return;
    const currentStatus = String(order.status || 'PENDING').toUpperCase();
    const nextStatuses = NEXT_STATUSES[currentStatus] || [];
    if (!nextStatuses.includes(status)) {
      setError('Trạng thái đơn hàng đã thay đổi. Danh sách sẽ được đồng bộ lại.');
      loadOrders(false);
      return;
    }
    setPendingUpdate({ order, status, currentStatus });
  };

  const confirmStatusUpdate = async () => {
    if (!pendingUpdate || savingIdRef.current != null) return;
    const { order, status, currentStatus } = pendingUpdate;
    savingIdRef.current = order.orderId;
    setSavingId(order.orderId);
    setError('');
    try {
      const updated = await updateOrderStatusApi(order.orderId, status, currentStatus);
      setOrders(current => current.map(item => item.orderId === updated.orderId ? updated : item));
      setDraftStatuses(current => {
        const next = { ...current };
        delete next[order.orderId];
        return next;
      });
      setPendingUpdate(null);
      toast.success(status === 'CANCELLED'
        ? `Đã hủy đơn hàng #${order.orderId}. Người hủy: quản trị viên.`
        : `Đã cập nhật đơn hàng #${order.orderId}: ${STATUS_LABELS[status]}.`);
    } catch (saveError) {
      setError(saveError.message || 'Không thể cập nhật trạng thái đơn hàng.');
      toast.error(saveError.message || 'Không thể cập nhật trạng thái đơn hàng.');
      await loadOrders(false);
      setPendingUpdate(null);
    } finally {
      savingIdRef.current = null;
      setSavingId(null);
    }
  };

  const confirmHideOrder = async () => {
    if (!pendingHide || hidingIdRef.current != null) return;
    const orderId = pendingHide.orderId;
    hidingIdRef.current = orderId;
    setHidingId(orderId);
    try {
      await hideOrderFromAdminApi(orderId);
      setOrders(current => showHidden
        ? current.map(order => order.orderId === orderId ? { ...order, adminHidden: true } : order)
        : current.filter(order => order.orderId !== orderId));
      setPendingHide(null);
      toast.success(`Đã ẩn đơn hàng #${orderId} khỏi danh sách Admin. Lịch sử khách hàng được giữ nguyên.`);
    } catch (hideError) {
      toast.error(hideError.message || 'Không thể ẩn đơn hàng khỏi Admin.');
      await loadOrders(false);
      setPendingHide(null);
    } finally {
      hidingIdRef.current = null;
      setHidingId(null);
    }
  };

  const restoreHiddenOrder = async orderId => {
    if (savingIdRef.current != null || hidingIdRef.current != null) return;
    savingIdRef.current = orderId;
    setSavingId(orderId);
    try {
      const restored = await restoreOrderForAdminApi(orderId);
      setOrders(current => current.map(order => order.orderId === orderId ? restored : order));
      toast.success(`Đã khôi phục đơn hàng #${orderId} trong danh sách Admin.`);
    } catch (restoreError) {
      toast.error(restoreError.message || 'Không thể khôi phục đơn hàng.');
      await loadOrders(false);
    } finally {
      savingIdRef.current = null;
      setSavingId(null);
    }
  };

  const isCancelling = pendingUpdate?.status === 'CANCELLED';
  const orderDetails = selectedOrder
    ? orders.find(order => order.orderId === selectedOrder.orderId) || null
    : null;

  return (
    <>
      <PageHeader>
        <div>
          <h1>Quản lý đơn hàng</h1>
          <p>Theo dõi đơn hàng và cập nhật trạng thái giao hàng.</p>
        </div>
        <PrimaryButton type="button" onClick={() => setCreatingOrder(true)}>
          Tạo đơn hàng
        </PrimaryButton>
      </PageHeader>
      <Panel>
        <SearchInput
          aria-label="Tìm đơn hàng"
          placeholder="Tìm mã đơn, khách hàng, email..."
          value={query}
          onChange={event => setQuery(event.target.value)}
        />
        {error && <p role="alert" style={{ color: '#b42318', margin: '14px 0 0' }}>{error}</p>}
        {loading && orders.length === 0 ? (
          <EmptyState>Đang tải đơn hàng...</EmptyState>
        ) : error && orders.length === 0 ? (
          <EmptyState>Không thể tải đơn hàng. Danh sách sẽ tự động thử lại.</EmptyState>
        ) : visibleOrders.length === 0 ? (
          <EmptyState>{orders.length === 0 ? 'Chưa có đơn hàng.' : 'Không tìm thấy đơn hàng phù hợp.'}</EmptyState>
        ) : (
          <TableWrap style={{ marginTop: 16 }}>
            <table>
              <thead>
                <tr>
                  <th>Mã đơn</th>
                  <th>Khách hàng</th>
                  <th>Ngày đặt</th>
                  <th>Sản phẩm</th>
                  <th>Tổng tiền</th>
                  <th>Trạng thái</th>
                  <th>Cập nhật</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {visibleOrders.map(order => {
                  const currentStatus = String(order.status || 'PENDING').toUpperCase();
                  const nextStatuses = NEXT_STATUSES[currentStatus] || [];
                  return (
                    <tr key={order.orderId}>
                      <td>
                        <strong>#{order.orderId}</strong>
                        <br />
                        <button
                          type="button"
                          style={{
                            border: 0,
                            padding: '4px 0',
                            background: 'transparent',
                            color: '#8a6c0a',
                            cursor: 'pointer',
                            font: 'inherit',
                            fontSize: 12,
                            textDecoration: 'underline',
                          }}
                          onClick={() => setSelectedOrder(order)}
                        >
                          Chi tiết
                        </button>
                      </td>
                      <td>
                        <strong>{order.recipientName || '—'}</strong>
                        <br />
                        <Muted>{order.customerEmail || order.phone || '—'}</Muted>
                        {order.adminCreated && <><br /><Muted>Đơn do quản trị viên tạo</Muted></>}
                      </td>
                      <td>{formatDate(order.createdAt)}</td>
                      <td>
                        {(order.items || []).map((item, index) => (
                          <div key={`${item.productId}-${index}`}>
                            {item.name} × {item.quantity}
                          </div>
                        ))}
                      </td>
                      <td>{formatCurrency(order.totalAmount)}</td>
                      <td>
                        {STATUS_LABELS[currentStatus] || currentStatus}
                        {currentStatus === 'CANCELLED' && (
                          <><br /><Muted>Người hủy: {CANCELLER_LABELS[order.cancelledBy] || 'Không xác định'}</Muted></>
                        )}
                      </td>
                      <td>
                        {nextStatuses.length > 0 ? (
                          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                            <select
                              aria-label={`Trạng thái mới cho đơn ${order.orderId}`}
                              value={draftStatuses[order.orderId] || ''}
                              onChange={event => setDraftStatuses(current => ({
                                ...current,
                                [order.orderId]: event.target.value,
                              }))}
                            >
                              <option value="">Chọn trạng thái</option>
                              {nextStatuses.map(status => (
                                <option key={status} value={status}>{STATUS_LABELS[status]}</option>
                              ))}
                            </select>
                            <PrimaryButton
                              type="button"
                              disabled={!draftStatuses[order.orderId] || savingId != null}
                              onClick={() => requestStatusUpdate(order)}
                            >
                              {currentStatus === 'PENDING' && draftStatuses[order.orderId] === 'CONFIRMED'
                                ? 'Phê duyệt'
                                : draftStatuses[order.orderId] === 'CANCELLED'
                                  ? 'Hủy đơn'
                                  : 'Lưu trạng thái'}
                            </PrimaryButton>
                          </div>
                        ) : <Muted>{currentStatus === 'CANCELLED' ? 'Đã hủy' : 'Hoàn tất'}</Muted>}
                      </td>
                      <td>
                        {order.adminHidden ? (
                          <PrimaryButton
                            type="button"
                            disabled={savingId != null || hidingId != null}
                            onClick={() => restoreHiddenOrder(order.orderId)}
                          >
                            Hiện lại
                          </PrimaryButton>
                        ) : (
                          <button
                            type="button"
                            disabled={savingId != null || hidingId != null}
                            onClick={() => setPendingHide(order)}
                            style={{
                              border: '1px solid #b42318',
                              borderRadius: 6,
                              background: '#fff',
                              color: '#b42318',
                              cursor: 'pointer',
                              padding: '7px 10px',
                            }}
                          >
                            {hidingId === order.orderId ? 'Đang ẩn...' : 'Xóa'}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </TableWrap>
        )}
      </Panel>
      <AdminConfirmDialog
        open={Boolean(pendingUpdate)}
        title={isCancelling ? 'Xác nhận hủy đơn hàng' : 'Xác nhận cập nhật trạng thái'}
        message={isCancelling
          ? `Bạn đang hủy đơn #${pendingUpdate?.order.orderId} với tư cách quản trị viên. Hành động này không thể hoàn tác và hệ thống sẽ hoàn kho sản phẩm.`
          : `Xác nhận chuyển đơn #${pendingUpdate?.order.orderId} từ "${STATUS_LABELS[pendingUpdate?.currentStatus] || pendingUpdate?.currentStatus}" sang "${STATUS_LABELS[pendingUpdate?.status]}".`}
        confirmLabel={isCancelling ? 'Xác nhận hủy đơn' : 'Xác nhận cập nhật'}
        loadingLabel="Đang cập nhật..."
        loading={savingId != null}
        onCancel={() => setPendingUpdate(null)}
        onConfirm={confirmStatusUpdate}
      />
      <AdminConfirmDialog
        open={Boolean(pendingHide)}
        title="Ẩn đơn hàng khỏi Admin?"
        message={`Đơn #${pendingHide?.orderId} sẽ không còn xuất hiện trong danh sách Admin. Đơn hàng vẫn được giữ trong cơ sở dữ liệu và lịch sử mua hàng của khách.`}
        confirmLabel="Ẩn đơn"
        loadingLabel="Đang ẩn..."
        loading={hidingId != null}
        onCancel={() => setPendingHide(null)}
        onConfirm={confirmHideOrder}
      />
      <OrderDetailsModal order={orderDetails} onClose={() => setSelectedOrder(null)} />
      {creatingOrder && (
        <CreateOrderModal
          onClose={() => setCreatingOrder(false)}
          onCreated={created => {
            setOrders(current => [created, ...current.filter(order => order.orderId !== created.orderId)]);
            setCreatingOrder(false);
            toast.success(`Đã tạo đơn hàng #${created.orderId} cho khách hàng.`);
          }}
        />
      )}
    </>
  );
}
