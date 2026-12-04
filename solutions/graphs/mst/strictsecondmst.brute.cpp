// Brute force for Luogu P4180: enumerate every subset of n - 1 edges, keep the spanning trees, and print the smallest
// weight strictly above the minimum. Exponential in m: small inputs only (m <= 16).
#include <iostream>
#include <numeric>
#include <vector>
using namespace std;

int main() {
    int n, m;
    cin >> n >> m;
    vector<int> a(m), b(m);
    vector<long long> w(m);
    for (int i = 0; i < m; ++i) cin >> a[i] >> b[i] >> w[i];
    vector<long long> weights;
    for (int mask = 0; mask < (1 << m); ++mask) {
        if (__builtin_popcount(mask) != n - 1) continue;
        vector<int> p(n + 1);
        iota(p.begin(), p.end(), 0);
        auto find = [&](int x) {
            while (p[x] != x) x = p[x];
            return x;
        };
        bool ok = true;
        long long s = 0;
        for (int i = 0; i < m && ok; ++i)
            if (mask >> i & 1) {
                int x = find(a[i]), y = find(b[i]);
                if (x == y) ok = false;
                else p[x] = y, s += w[i];
            }
        if (ok) weights.push_back(s);
    }
    long long mn = weights[0];
    for (long long s : weights) mn = min(mn, s);
    long long second = -1;
    for (long long s : weights)
        if (s > mn && (second == -1 || s < second)) second = s;
    cout << second << '\n';
    return 0;
}
