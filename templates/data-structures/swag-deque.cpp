// Template: deque with fold (two stacks, split in half when one side runs empty), O(1) amortized per operation
// Signal: "push or pop at BOTH ends, ask the fold of everything inside" for an associative operation without an
//         inverse (composition of affine maps, matrix product, gcd with other fields); for a queue (push back, pop
//         front only) swag.cpp is enough.
// Assumes: op is associative, op(x, y) means "x first, then y" (deque order, front to back); e is its identity;
//          pop_front() / pop_back() are called only on a non-empty deque.
// Exposes: SwagDeque<T, Op>(e, op), push_front(x), push_back(x), pop_front(), pop_back(),
//          fold() = op of the elements from front to back (e when empty), size(), empty().
// Complexity: push and fold O(1); pop O(1) amortized: a pop on an empty side moves half of the other side
//             (potential |front stack size - back stack size|, see the Amortized Analysis page); memory O(size).
// Main trap: moving ALL elements to the empty side (instead of half) is O(n) per pop on alternating pops from both
//            ends; and the front stack must fold in deque order, op(x, older fold), not op(older fold, x).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/foundations/amortized-analysis/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/foundations/amortized-analysis/dequeoperateallcomposite/

#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

template <class T, class Op>
struct SwagDeque {
    T e;
    Op op;
    vector<T> L, R;    // deque = L.back(), ..., L[0], R[0], ..., R.back()
    vector<T> FL, FR;  // FL[i] = fold of L[i], ..., L[0]; FR[i] = fold of R[0], ..., R[i] (both in deque order)

    SwagDeque(T e, Op op) : e(e), op(op) {}

    void push_front(const T &x) { L.push_back(x); FL.push_back(FL.empty() ? x : op(x, FL.back())); }
    void push_back(const T &x) { R.push_back(x); FR.push_back(FR.empty() ? x : op(FR.back(), x)); }

    void rebuild() {
        FL.clear();
        FR.clear();
        for (const T &x : L) FL.push_back(FL.empty() ? x : op(x, FL.back()));
        for (const T &x : R) FR.push_back(FR.empty() ? x : op(FR.back(), x));
    }

    // `from` is not empty, `to` is empty: move the ceil(k/2) elements of `from` nearest to `to`'s end.
    void split(vector<T> &from, vector<T> &to) {
        int k = (int)from.size(), keep = k / 2;
        to.assign(from.rbegin() + keep, from.rend());  // reversed: the old bottom of `from` becomes the top of `to`
        from.erase(from.begin(), from.end() - keep);   // `from` keeps its top `keep` elements
        rebuild();
    }

    void pop_front() {
        if (L.empty()) split(R, L);
        L.pop_back();
        FL.pop_back();
    }
    void pop_back() {
        if (R.empty()) split(L, R);
        R.pop_back();
        FR.pop_back();
    }

    T fold() const {
        if (FL.empty()) return FR.empty() ? e : FR.back();
        return FR.empty() ? FL.back() : op(FL.back(), FR.back());
    }

    int size() const { return (int)(L.size() + R.size()); }
    bool empty() const { return L.empty() && R.empty(); }
};

int main() {
    // Composition of affine maps x -> a x + b modulo 998244353: (a1, b1) then (a2, b2) = (a1 a2, a2 b1 + b2).
    const long long MOD = 998244353;
    using F = pair<long long, long long>;
    auto compose = [&](const F &f, const F &g) { return F{f.first * g.first % MOD, (g.first * f.second + g.second) % MOD}; };
    SwagDeque<F, decltype(compose)> d(F{1, 0}, compose);
    d.push_back({4, 5});
    F f = d.fold();
    cout << (f.first * 3 + f.second) % MOD << '\n';  // 17
    d.push_front({2, 1});
    f = d.fold();
    cout << (f.first * 2 + f.second) % MOD << '\n';  // 25 = 4 * (2 * 2 + 1) + 5
    d.pop_back();                                    // R = [(4, 5)] is not empty: no split
    d.pop_back();                                    // R is empty: split L = [(2, 1)], k = 1 moves it, then pop it
    d.push_back({2, 1});
    f = d.fold();
    cout << (f.first * 3 + f.second) % MOD << '\n';  // 7
    return 0;
}
