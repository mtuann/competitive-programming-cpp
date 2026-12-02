// Template: difference array (offline range add, then one rebuild)
// Use for many range additions when you only need the array after all of them.
// Signal: "add x to every a[i] with l <= i <= r", many times, then print / scan the final array.
// Assumes: 1-based a[1..n], inclusive ranges [l, r] (1 <= l <= r + 1 <= n + 1); diff[i] = a[i] - a[i-1] with a[0] = 0;
//   diff has n + 2 cells: diff[0] is unused and diff[n + 1] is the spare cell for ranges that end at n.
// Exposes: DifferenceArray with range_add(l, r, x) (1-based, inclusive; l = r + 1 does nothing)
//          and build(), which returns a[0..n] with a[0] = 0 and a[i] = diff[1] + ... + diff[i].
// Complexity: O(1) per range_add, O(n) per build, O(n) memory.
// Main trap: forgetting the -x at r + 1, or needing values between updates (then use a Fenwick tree).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/foundations/patterns/difference-arrays/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/foundations/difference-arrays/rangeupdatequeries/

#include <iostream>
#include <vector>

using namespace std;

struct DifferenceArray {
    int n;
    vector<long long> diff;  // diff[1..n], plus the spare diff[n + 1] that absorbs the "-x" of ranges ending at n

    explicit DifferenceArray(int n) : n(n), diff(n + 2, 0) {}

    // Start from a non-zero array a[1..n] (a.size() = n + 1, a[0] unused): diff[i] = a[i] - a[i-1].
    explicit DifferenceArray(const vector<long long> &a) : DifferenceArray(static_cast<int>(a.size()) - 1) {
        for (int i = 1; i <= n; ++i) {
            diff[i] = a[i] - (i > 1 ? a[i - 1] : 0);
        }
    }

    void range_add(int l, int r, long long x) {
        diff[l] += x;      // the effect starts at l
        diff[r + 1] -= x;  // and stops right after r
    }

    vector<long long> build() const {
        vector<long long> a(n + 1, 0);
        long long running = 0;
        for (int i = 1; i <= n; ++i) {
            running += diff[i];  // running = diff[1] + ... + diff[i]
            a[i] = running;
        }
        return a;
    }
};

int main() {
    // The worked example on the topic page.
    DifferenceArray d(6);
    d.range_add(2, 4, 2);
    d.range_add(1, 3, 1);
    d.range_add(4, 6, 4);
    vector<long long> a = d.build();
    for (int i = 1; i <= 6; ++i) {
        cout << a[i] << " \n"[i == 6];
    }
    return 0;
}
