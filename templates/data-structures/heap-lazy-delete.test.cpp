// Stress test: LazyMinHeap (push / erase by value / top / empty) vs a sorted multiset, with duplicates.
#define main template_demo_main
#include "heap-lazy-delete.cpp"
#undef main

#include <cassert>
#include <random>
#include <set>
#include <vector>

int main() {
    // The template's demo and the lazy-deletion example on the topic page.
    {
        LazyMinHeap<int> h;
        h.push(5), h.push(2), h.push(7);
        h.erase(2);
        assert(h.top() == 5);
        h.erase(5);
        h.erase(7);
        assert(h.empty());
    }
    // Duplicates: erasing one copy of 3 leaves the other copy visible.
    {
        LazyMinHeap<int> h;
        h.push(3), h.push(3), h.push(8);
        h.erase(3);
        assert(h.top() == 3);
        h.erase(3);
        assert(h.top() == 8);
    }
    // An erased value that is not on top stays in in_heap until it surfaces.
    {
        LazyMinHeap<int> h;
        h.push(1), h.push(4), h.push(6);
        h.erase(4);
        assert(h.top() == 1 && h.in_heap.size() == 3);
        h.erase(1);
        assert(h.top() == 6 && h.in_heap.size() == 1);
    }
    mt19937 rng(20261202);
    for (int round = 0; round < 3000; ++round) {
        LazyMinHeap<long long> h;
        multiset<long long> ref;
        int ops = 1 + rng() % 60;
        long long span = (round % 2) ? 4 : 1000000000000LL;
        for (int op = 0; op < ops; ++op) {
            int kind = rng() % 3;
            if (kind == 0 || ref.empty()) {
                long long x = (long long)(rng() % (2 * span + 1)) - span;
                h.push(x), ref.insert(x);
            } else if (kind == 1) {
                // erase a live value (the template's precondition), chosen anywhere in the order
                auto it = ref.begin();
                advance(it, rng() % ref.size());
                h.erase(*it), ref.erase(it);
            }
            assert(h.empty() == ref.empty());
            if (!ref.empty()) assert(h.top() == *ref.begin());
        }
    }
    return 0;
}
