const MAX_INVENTORY_QUANTITY = 2147483647;

export function parseInventoryQuantity(value) {
    if (typeof value !== 'string' && typeof value !== 'number') return null;
    if (typeof value === 'string' && value.trim() === '') return null;

    const quantity = Number(value);
    if (!Number.isSafeInteger(quantity) || quantity < 0 || quantity > MAX_INVENTORY_QUANTITY) {
        return null;
    }
    return quantity;
}
