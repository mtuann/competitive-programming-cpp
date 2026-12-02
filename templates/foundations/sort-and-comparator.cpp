// Template: sort records by several keys with an explicit tie rule; sort indices (argsort).
// Use when: the solution needs one canonical order (by end time, by value, by key then tie-break),
//           or the output needs original positions after sorting.
// Assumes: the comparator is a strict weak ordering (it answers "must lhs come strictly before rhs?").
// Exposes: Item + item_before, sorted_order(a), is_strict_weak_ordering(v, cmp) (debug helper).
// Complexity: O(n log n) comparisons for a sort; the debug check is O(n^3), small n only.
// Main trap: `<=` or a non-transitive rule as a comparator (undefined behaviour in std::sort).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/foundations/patterns/sorting/
//   Note:  https://mtuann.github.io/competitive-programming-cpp/practice/ladders/foundations/sorting/moviefestival/
//   Note:  https://mtuann.github.io/competitive-programming-cpp/practice/ladders/foundations/sorting/ferriswheel/

#include <algorithm>
#include <iostream>
#include <numeric>
#include <vector>

using namespace std;

struct Item {
    long long key1;  // main key: ascending
    long long key2;  // first tie rule: descending
    int id;          // original position: last tie rule, makes the order unique
};

// "Must lhs come strictly before rhs?" Equal items must give false, so never use <= here.
bool item_before(const Item &lhs, const Item &rhs) {
    if (lhs.key1 != rhs.key1) return lhs.key1 < rhs.key1;
    if (lhs.key2 != rhs.key2) return lhs.key2 > rhs.key2;
    return lhs.id < rhs.id;
}

// Indices 0..n-1 ordered by a[i]; equal values keep their index order.
// order[k] = original position of the k-th smallest value.
vector<int> sorted_order(const vector<long long> &a) {
    vector<int> order(a.size());
    iota(order.begin(), order.end(), 0);
    sort(order.begin(), order.end(), [&](int i, int j) {
        if (a[i] != a[j]) return a[i] < a[j];
        return i < j;
    });
    return order;
}

// Debug helper: does cmp behave like "<" on these values? O(n^3), use on small samples only.
// Checks irreflexivity, transitivity, and transitivity of "neither comes first" (equivalence).
template <class T, class Cmp>
bool is_strict_weak_ordering(const vector<T> &v, Cmp cmp) {
    int n = (int)v.size();
    for (int i = 0; i < n; ++i) {
        if (cmp(v[i], v[i])) return false;
    }
    for (int i = 0; i < n; ++i) {
        for (int j = 0; j < n; ++j) {
            for (int k = 0; k < n; ++k) {
                if (cmp(v[i], v[j]) && cmp(v[j], v[k]) && !cmp(v[i], v[k])) return false;
                bool eq_ij = !cmp(v[i], v[j]) && !cmp(v[j], v[i]);
                bool eq_jk = !cmp(v[j], v[k]) && !cmp(v[k], v[j]);
                bool eq_ik = !cmp(v[i], v[k]) && !cmp(v[k], v[i]);
                if (eq_ij && eq_jk && !eq_ik) return false;
            }
        }
    }
    return true;
}

int main() {
    vector<Item> items = {{2, 5, 0}, {1, 7, 1}, {2, 3, 2}, {2, 5, 3}};
    sort(items.begin(), items.end(), item_before);
    for (const Item &x : items) cout << x.key1 << ' ' << x.key2 << ' ' << x.id << '\n';
    // 1 7 1 / 2 5 0 / 2 5 3 / 2 3 2

    vector<long long> a = {30, 10, 20, 10};
    for (int i : sorted_order(a)) cout << i << ' ';
    cout << '\n';  // 1 3 2 0

    cout << is_strict_weak_ordering(a, [](long long x, long long y) { return x < y; }) << ' '
         << is_strict_weak_ordering(a, [](long long x, long long y) { return x <= y; }) << '\n';  // 1 0
    return 0;
}
