// Template: divide and conquer for static range queries (offline, split every query at a midpoint)
// Signal: a static array, q offline queries [l, r]; the summary of a range is a big state (a knapsack row, a
// vector of K counts) that is cheap to extend by one element at either end, and one prefix state plus one suffix
// state give the answer cheaply, but merging two arbitrary states (what a segment tree needs) is expensive.
// Assumes: positions 1..n, queries [l, r] inclusive with 1 <= l <= r <= n, ids 0..q-1 in input order.
// S is copyable and `empty` is the state of the empty range. push_front(s, i) turns the state of a[i+1..m] into
// the state of a[i..m]; push_back(s, j) turns the state of a[m..j-1] into the state of a[m..j];
// answer(left, right, id) gets left = state of a[l..mid], right = state of a[mid+1..r] (empty when r = mid)
// and stores the answer of query id itself.
// Exposes: static_range_dc(n, ql, qr, empty, push_front, push_back, answer).
// Complexity: a node [lo, hi] with queries builds hi - lo + 1 states with one push each; the recursion has
// about log2(n) levels, so O(n log n * push + q * (log n + answer)) time and O(n * |S| + q) memory (one state
// per position, reused by every level). Nodes with no query are skipped.
// Main trap: answering a query at a node whose midpoint it does not contain, and keeping states of all levels.
// Demo: 0/1 knapsack on a range (Luogu P6240 shape): items (h, w), query (l, r, t) = best total w with total
// h <= t using items l..r; on the first sample of P6240 it prints 566 484 489 495 202.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/divide-and-conquer-over-array/

#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

template <class S, class PushFront, class PushBack, class Answer>
void static_range_dc(int n, const vector<int>& ql, const vector<int>& qr, const S& empty, PushFront push_front,
                     PushBack push_back, Answer answer) {
    vector<S> st(n + 2, empty);  // st[i]: a[i..mid] for i <= mid, a[mid+1..i] for i > mid (current node)
    vector<int> ids(ql.size());
    for (int j = 0; j < (int)ids.size(); ++j) ids[j] = j;
    // explicit stack of (lo, hi, first, last): the node's queries are ids[first..last)
    struct Node { int lo, hi, first, last; };
    vector<Node> stack = {{1, n, 0, (int)ids.size()}};
    vector<int> left_ids, right_ids;
    while (!stack.empty()) {
        Node node = stack.back();
        stack.pop_back();
        if (node.first == node.last || node.lo > node.hi) continue;  // no query: skip the whole subtree
        int mid = (node.lo + node.hi) / 2;
        st[mid] = empty;
        push_front(st[mid], mid);
        for (int i = mid - 1; i >= node.lo; --i) st[i] = st[i + 1], push_front(st[i], i);
        if (mid + 1 <= node.hi) {
            st[mid + 1] = empty;
            push_back(st[mid + 1], mid + 1);
            for (int i = mid + 2; i <= node.hi; ++i) st[i] = st[i - 1], push_back(st[i], i);
        }
        left_ids.clear(), right_ids.clear();
        for (int k = node.first; k < node.last; ++k) {
            int j = ids[k];
            if (qr[j] < mid) left_ids.push_back(j);
            else if (ql[j] > mid) right_ids.push_back(j);
            else answer(st[ql[j]], qr[j] == mid ? empty : st[qr[j]], j);  // l <= mid <= r: crosses mid
        }
        int p = node.first;  // the children's queries go back into the same slice of ids
        for (int j : left_ids) ids[p++] = j;
        int split = p;
        for (int j : right_ids) ids[p++] = j;
        stack.push_back({node.lo, mid - 1, node.first, split});
        stack.push_back({mid + 1, node.hi, split, p});
    }
}

int main() {
    // Luogu P6240 sample 1: n = 8 items (h, w), queries (l, r, t), h and t <= 200
    int n = 8, T = 200;
    vector<int> h = {0, 10, 31, 36, 30, 36, 24, 29, 29}, w = {0, 59, 152, 284, 202, 282, 156, 277, 212};
    vector<int> ql = {3, 4, 7, 1, 4}, qr = {5, 5, 8, 3, 4}, qt = {81, 75, 71, 92, 95};
    vector<long long> ans(ql.size());
    // state: dp[c] = best value with total weight <= c (a 0/1 knapsack row); both directions add one item
    auto add = [&](vector<long long>& dp, int i) {
        for (int c = T; c >= h[i]; --c) dp[c] = max(dp[c], dp[c - h[i]] + w[i]);
    };
    static_range_dc(n, ql, qr, vector<long long>(T + 1, 0), add, add,
                    [&](const vector<long long>& L, const vector<long long>& R, int j) {
                        long long best = 0;
                        for (int c = 0; c <= qt[j]; ++c) best = max(best, L[c] + R[qt[j] - c]);
                        ans[j] = best;
                    });
    for (long long x : ans) cout << x << ' ';  // 566 484 489 495 202
    cout << '\n';
    return 0;
}
