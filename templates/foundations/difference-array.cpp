// Template: difference array (offline range add, then one rebuild)
// Use for many range additions when you only need the array after all of them.
// Signal: "add x to every a[i] with l <= i <= r", many times, then print / scan the final array.
// Assumes: 0-based a[0..n-1], inclusive ranges [l, r]; diff[i] = a[i] - a[i-1] with a[-1] = 0; diff[n] is a spare cell.
// Exposes: DifferenceArray with range_add(l, r, x) (0-based, inclusive; l = r + 1 does nothing)
//          and build(), which returns a[0..n-1] = prefix sums of diff.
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
    vector<long long> diff;  // size n + 1: diff[n] absorbs the "-x" of ranges that end at n - 1

    explicit DifferenceArray(int n) : n(n), diff(n + 1, 0) {}

    // Start from a non-zero array a: diff[i] = a[i] - a[i-1].
    explicit DifferenceArray(const vector<long long> &a) : DifferenceArray(static_cast<int>(a.size())) {
        for (int i = 0; i < n; ++i) {
            diff[i] = a[i] - (i > 0 ? a[i - 1] : 0);
        }
    }

    void range_add(int l, int r, long long x) {
        diff[l] += x;      // the effect starts at l
        diff[r + 1] -= x;  // and stops right after r
    }

    vector<long long> build() const {
        vector<long long> a(n);
        long long running = 0;
        for (int i = 0; i < n; ++i) {
            running += diff[i];  // running = diff[0] + ... + diff[i]
            a[i] = running;
        }
        return a;
    }
};

int main() {
    // The worked example on the topic page.
    DifferenceArray d(6);
    d.range_add(1, 3, 2);
    d.range_add(0, 2, 1);
    d.range_add(3, 5, 4);
    vector<long long> a = d.build();
    for (int i = 0; i < 6; ++i) {
        cout << a[i] << " \n"[i + 1 == 6];
    }
    return 0;
}
