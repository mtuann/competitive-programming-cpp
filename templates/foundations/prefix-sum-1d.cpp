// Template: prefix sum 1D
// Use when the array is static and you need many range sums.
// Signal: many static range queries, no updates between them.
// Assumes: 1-based array a[1..n] (a[0] is unused), inclusive ranges [l, r]; pref[i] = a[1] + ... + a[i], so pref[0] = 0.
// Exposes: PrefixSum1D with sum(l, r) = a[l] + ... + a[r] = pref[r] - pref[l - 1] (1-based, inclusive; l = r + 1 gives 0).
// Complexity: O(n) build and memory, O(1) per range query.
// Main trap: writing pref[r] - pref[l] (drops a[l]); summing into int instead of long long.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/foundations/patterns/prefix-sums/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/foundations/prefix-sums/staticrangesumqueries/

#include <iostream>
#include <vector>

using namespace std;

struct PrefixSum1D {
    vector<long long> pref;  // pref[0..n]

    explicit PrefixSum1D(const vector<long long> &a) : pref(a.size(), 0) {  // a[1..n], a.size() = n + 1 >= 1
        for (int i = 1; i < static_cast<int>(a.size()); ++i) {
            pref[i] = pref[i - 1] + a[i];
        }
    }

    long long sum(int l, int r) const {
        return pref[r] - pref[l - 1];
    }
};

int main() {
    vector<long long> a = {0, 3, 1, 4, 1, 5};  // a[1..5] = 3 1 4 1 5
    PrefixSum1D pref(a);
    cout << pref.sum(2, 4) << '\n';  // 1 + 4 + 1 = 6
    return 0;
}
