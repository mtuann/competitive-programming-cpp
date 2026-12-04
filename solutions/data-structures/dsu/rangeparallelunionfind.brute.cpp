// Brute force for Library Checker Range Parallel Unionfind: add the k edges one by one to a plain labeling
// (relabel the second component), then recompute X = sum of x_i x_j over all pairs i < j in one component
// from scratch. O(N^2) per query: obviously correct, only for small N.
#include <iostream>
#include <vector>

using namespace std;

int main() {
    const long long MOD = 998244353;
    int n, q;
    cin >> n >> q;
    vector<long long> x(n);
    for (auto &v : x) cin >> v;
    vector<int> comp(n);
    for (int i = 0; i < n; ++i) comp[i] = i;
    while (q--) {
        int k, a, b;
        cin >> k >> a >> b;
        for (int i = 0; i < k; ++i) {
            int from = comp[b + i], to = comp[a + i];
            if (from == to) continue;
            for (int y = 0; y < n; ++y)
                if (comp[y] == from) comp[y] = to;
        }
        long long X = 0;
        for (int i = 0; i < n; ++i)
            for (int j = i + 1; j < n; ++j)
                if (comp[i] == comp[j]) X = (X + x[i] * x[j]) % MOD;
        cout << X << '\n';
    }
    return 0;
}
