// Brute force for AtCoder ABC125 C GCD on Blackboard: for every i, recompute the gcd of all the
// other numbers from scratch (O(n^2) gcd calls). Replacing A_i by that gcd itself is optimal.
#include <iostream>
#include <numeric>
#include <vector>

using namespace std;

int main() {
    int n;
    cin >> n;
    vector<long long> a(n);
    for (auto &x : a) cin >> x;
    long long best = 0;
    for (int i = 0; i < n; ++i) {
        long long g = 0;
        for (int j = 0; j < n; ++j)
            if (j != i) g = gcd(g, a[j]);
        best = max(best, g);
    }
    cout << best << '\n';
    return 0;
}
