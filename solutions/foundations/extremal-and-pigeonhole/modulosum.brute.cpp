// Brute force for Codeforces 577B Modulo Sum. It does not use the pigeonhole argument.
// n <= 18: try every non-empty subset of positions and test its sum (exact, in long long).
// Larger n (edge cases only): the set of remainders of non-empty subsets, grown item by item
// with std::set, O(n * m log m); always for every n, never stopping early.
#include <iostream>
#include <set>
#include <vector>

using namespace std;

int main() {
    int n, m;
    cin >> n >> m;
    vector<long long> a(n);
    for (auto &x : a) cin >> x;
    bool ok = false;
    if (n <= 18) {
        for (int mask = 1; mask < (1 << n) && !ok; ++mask) {
            long long s = 0;
            for (int i = 0; i < n; ++i)
                if (mask >> i & 1) s += a[i];
            if (s % m == 0) ok = true;
        }
    } else {
        set<int> sums;  // remainders of non-empty subsets of the items seen so far
        for (long long x : a) {
            set<int> grown = sums;
            grown.insert((int)(x % m));
            for (int s : sums) grown.insert((int)((s + x) % m));
            sums = grown;
        }
        ok = sums.count(0) > 0;
    }
    cout << (ok ? "YES" : "NO") << '\n';
    return 0;
}
