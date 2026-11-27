// Binary min-heap priority queue implemented over a flat array.
// Index math for 0-based array:
//   parent(i) = Math.floor((i - 1) / 2)
//   left(i)   = 2 * i + 1
//   right(i)  = 2 * i + 2
// Time complexity: push O(log n), pop O(log n), peek O(1).

export class MinHeap {
    constructor(comparator = (a, b) => (typeof a === 'number' ? a - b : a.key - b.key)) {
        this.data = [];
        this.compare = comparator;
    }

    get size() {
        return this.data.length;
    }

    get isEmpty() {
        return this.data.length === 0;
    }

    peek() {
        return this.data.length > 0 ? this.data[0] : undefined;
    }

    push(item) {
        this.data.push(item);
        this._siftUp(this.data.length - 1);
    }

    pop() {
        if (this.data.length === 0) return undefined;
        const top = this.data[0];
        const last = this.data.pop();
        if (this.data.length > 0) {
            this.data[0] = last;
            this._siftDown(0);
        }
        return top;
    }

    _siftUp(index) {
        let i = index;
        while (i > 0) {
            const parent = (i - 1) >> 1;
            if (this.compare(this.data[i], this.data[parent]) >= 0) break;
            [this.data[i], this.data[parent]] = [this.data[parent], this.data[i]];
            i = parent;
        }
    }

    _siftDown(index) {
        let i = index;
        const n = this.data.length;
        while (true) {
            const left = 2 * i + 1;
            const right = 2 * i + 2;
            let smallest = i;

            if (left < n && this.compare(this.data[left], this.data[smallest]) < 0) {
                smallest = left;
            }
            if (right < n && this.compare(this.data[right], this.data[smallest]) < 0) {
                smallest = right;
            }
            if (smallest === i) break;

            [this.data[i], this.data[smallest]] = [this.data[smallest], this.data[i]];
            i = smallest;
        }
    }
}
