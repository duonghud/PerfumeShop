import { parseInventoryQuantity } from './inventoryQuantity';

describe('parseInventoryQuantity', () => {
    test.each([
        ['0', 0],
        ['1', 1],
        ['2147483647', 2147483647],
    ])('accepts integer stock value %s', (value, expected) => {
        expect(parseInventoryQuantity(value)).toBe(expected);
    });

    test.each(['', ' ', '-1', '1.5', '2147483648', 'invalid', null, undefined])(
        'rejects invalid stock value %s',
        (value) => {
            expect(parseInventoryQuantity(value)).toBeNull();
        }
    );
});
