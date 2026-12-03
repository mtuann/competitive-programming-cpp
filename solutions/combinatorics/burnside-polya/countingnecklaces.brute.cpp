// Brute force for CSES Counting Necklaces, independent of the gcd formula.
// m^n <= 2e6: enumerate every colouring, keep its smallest rotation, count the distinct ones (exact).
// Otherwise (n <= 3000): Burnside by walking the cycles of every rotation explicitly, O(n^2).
#include <algorithm>
#include <iostream>
#include <set>
#include <vector>
using namespace std;
const long long MOD = 1'000'000'007;
long long pw(long long b, long long e) { long long r = 1; b %= MOD; while (e) { if (e & 1) r = r * b % MOD; b = b * b % MOD; e >>= 1; } return r; }
int main() {
    long long n, m;
    cin >> n >> m;
    long long total = 1;
    bool small = true;
    for (int i = 0; i < n && small; ++i) { total *= m; if (total > 2000000) small = false; }
    if (small) {
        set<vector<int>> seen;
        vector<int> s(n, 0);
        while (true) {
            vector<int> best = s, t(n);
            for (int r = 1; r < n; ++r) {
                for (int i = 0; i < n; ++i) t[(i + r) % n] = s[i];
                best = min(best, t);
            }
            seen.insert(best);
            int i = 0;
            while (i < n && s[i] == m - 1) s[i++] = 0;
            if (i == n) break;
            ++s[i];
        }
        cout << (long long)seen.size() % MOD << '\n';
        return 0;
    }
    long long sum = 0;
    vector<char> vis(n);
    for (long long r = 0; r < n; ++r) {
        fill(vis.begin(), vis.end(), 0);
        long long cycles = 0;
        for (long long s = 0; s < n; ++s) {
            if (vis[s]) continue;
            ++cycles;
            for (long long v = s; !vis[v]; v = (v + r) % n) vis[v] = 1;
        }
        sum = (sum + pw(m, cycles)) % MOD;
    }
    cout << sum * pw(n, MOD - 2) % MOD << '\n';
    return 0;
}
