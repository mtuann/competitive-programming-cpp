// CSES 1623 Apple Division, variant: subset sums by the lowbit recurrence.
// sum[mask] = sum[mask without its lowest bit] + p[index of that bit], so each of the 2^n sums costs O(1)
// instead of n bit tests. O(2^n) time, 2^n long longs (8 MB for n = 20).
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/foundations/bit-tricks/
#include <iostream>
#include <vector>

using namespace std;

int main() {
    int n;
    cin >> n;
    vector<long long> p(n);
    long long total = 0;
    for (auto &x : p) {
        cin >> x;
        total += x;
    }

    vector<long long> sum(1 << n, 0);  // sum[mask] = weight of group A = apples in mask
    long long best = total;            // mask 0: group A empty
    for (int mask = 1; mask < (1 << n); ++mask) {
        int low = mask & -mask;            // lowest set bit
        int i = __builtin_ctz(low);        // its index
        sum[mask] = sum[mask ^ low] + p[i];
        long long diff = total - 2 * sum[mask];
        if (diff < 0) diff = -diff;
        if (diff < best) best = diff;
    }
    cout << best << '\n';
    return 0;
}
