// Brute force for AtCoder ABC217 H - Snuketoon: DP over every reachable position p in [-T_N, T_N],
// one second at a time (stay, left or right), adding the damage of each shot. O(T_N^2); used when T_N <= 3000.
#include <algorithm>
#include <climits>
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<long long> T(n), X(n);
    vector<int> D(n);
    for (int i = 0; i < n; ++i) cin >> T[i] >> D[i] >> X[i];
    long long W = T[n - 1];
    const long long INF = LLONG_MAX / 4;
    vector<long long> f(2 * W + 1, INF), g;
    f[W] = 0;  // position 0 at time 0
    long long now = 0;
    for (int i = 0; i < n; ++i) {
        for (; now < T[i]; ++now) {
            g.assign(f.size(), INF);
            for (long long p = 0; p <= 2 * W; ++p)
                for (long long q = max(0LL, p - 1); q <= min(2 * W, p + 1); ++q) g[p] = min(g[p], f[q]);
            f = g;
        }
        for (long long p = 0; p <= 2 * W; ++p) {
            if (f[p] >= INF) continue;
            long long pos = p - W;
            if (D[i] == 0 && pos < X[i]) f[p] += X[i] - pos;
            if (D[i] == 1 && pos > X[i]) f[p] += pos - X[i];
        }
    }
    cout << *min_element(f.begin(), f.end()) << '\n';
    return 0;
}
