// Brute force for CSES Counting Grids, independent of the closed-form cycle counts.
// n <= 4: enumerate all 2^(n^2) grids, keep the smallest of the four rotations, count distinct (exact).
// n <= 1000: build the four rotations as permutations of the n^2 cells, walk their cycles, apply Burnside.
#include <algorithm>
#include <iostream>
#include <set>
#include <vector>
using namespace std;
const long long MOD = 1'000'000'007;
long long pw(long long b, long long e) { long long r = 1; b %= MOD; while (e) { if (e & 1) r = r * b % MOD; b = b * b % MOD; e >>= 1; } return r; }
int main() {
    long long n;
    cin >> n;
    int N = (int)(n * n);
    auto rot = [&](int cell) { int r = cell / n, c = cell % n; return (int)(c * n + (n - 1 - r)); };   // 90 degrees
    if (n <= 4) {
        set<unsigned> seen;
        for (unsigned g = 0; g < (1u << N); ++g) {
            unsigned best = g, cur = g;
            for (int t = 0; t < 3; ++t) {
                unsigned nxt = 0;
                for (int cell = 0; cell < N; ++cell)
                    if (cur >> cell & 1) nxt |= 1u << rot(cell);
                cur = nxt;
                best = min(best, cur);
            }
            seen.insert(best);
        }
        cout << seen.size() << '\n';
        return 0;
    }
    vector<int> p(N), q(N);
    for (int i = 0; i < N; ++i) p[i] = i;
    long long sum = 0;
    vector<char> vis(N);
    for (int t = 0; t < 4; ++t) {
        fill(vis.begin(), vis.end(), 0);
        long long cycles = 0;
        for (int s = 0; s < N; ++s) {
            if (vis[s]) continue;
            ++cycles;
            for (int v = s; !vis[v]; v = p[v]) vis[v] = 1;
        }
        sum = (sum + pw(2, cycles)) % MOD;
        for (int i = 0; i < N; ++i) q[i] = rot(p[i]);
        p.swap(q);
    }
    cout << sum * pw(4, MOD - 2) % MOD << '\n';
    return 0;
}
