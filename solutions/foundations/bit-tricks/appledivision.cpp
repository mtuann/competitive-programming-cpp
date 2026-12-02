// CSES 1623 Apple Division: split n <= 20 apples into two groups with minimum weight difference.
// Every split is a subset mask: bit i set = apple i goes to group A. Try all 2^n masks.
// O(n * 2^n) = about 2.1e7 bit tests for n = 20. Sums reach 20 * 1e9: use long long.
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

    long long best = total;  // mask 0: group A empty
    for (int mask = 0; mask < (1 << n); ++mask) {
        long long a = 0;  // weight of group A
        for (int i = 0; i < n; ++i)
            if ((mask >> i) & 1) a += p[i];
        long long diff = total - 2 * a;  // (total - a) - a
        if (diff < 0) diff = -diff;
        if (diff < best) best = diff;
    }
    cout << best << '\n';
    return 0;
}
