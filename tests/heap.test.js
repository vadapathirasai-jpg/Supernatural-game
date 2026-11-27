import { MinHeap } from '../src/algorithms/heap.js';

describe('MinHeap', () => {
    test('pops items in ascending order', () => {
        const heap = new MinHeap();
        [5, 2, 9, 1, 7, 3].forEach((n) => heap.push(n));
        expect(heap.size).toBe(6);
        expect(heap.peek()).toBe(1);

        const out = [];
        while (!heap.isEmpty) out.push(heap.pop());
        expect(out).toEqual([1, 2, 3, 5, 7, 9]);
        expect(heap.size).toBe(0);
    });

    test('handles duplicate values', () => {
        const heap = new MinHeap();
        [4, 2, 4, 1, 2, 1].forEach((n) => heap.push(n));
        const out = [];
        while (!heap.isEmpty) out.push(heap.pop());
        expect(out).toEqual([1, 1, 2, 2, 4, 4]);
    });

    test('pop and peek on empty heap return undefined', () => {
        const heap = new MinHeap();
        expect(heap.isEmpty).toBe(true);
        expect(heap.peek()).toBeUndefined();
        expect(heap.pop()).toBeUndefined();
    });

    test('sorts 1000 random numbers', () => {
        const heap = new MinHeap();
        const nums = Array.from({ length: 1000 }, () => Math.random() * 10000);
        nums.forEach((n) => heap.push(n));

        const out = [];
        while (!heap.isEmpty) out.push(heap.pop());

        const expected = [...nums].sort((a, b) => a - b);
        expect(out).toEqual(expected);
    });
});
