// Brute force for USACO 1453 It's Mooin' Time: try every target string (2^N of them; fine up to N = 20, the
// samples), count the substrings equal to M O..O (length L) and the cost of the changed positions; for each k
// print the least cost over the strings with at least k moos. No windows, no exchange argument, no convexity.
#include <climits>
#include <iostream>
#include <string>
#include <vector>

using namespace std;

int main() {
    int L, N;
    cin >> L >> N;
    string S;
    cin >> S;
    vector<long long> c(N);
    for (auto &v : c) cin >> v;
    vector<long long> best(N + 1, LLONG_MAX);  // best[k] = least cost of a string with exactly k moos
    for (int mask = 0; mask < (1 << N); ++mask) {
        string T(N, 'O');
        long long cost = 0;
        for (int i = 0; i < N; ++i) {
            if (mask >> i & 1) T[i] = 'M';
            if (T[i] != S[i]) cost += c[i];
        }
        int moos = 0;
        for (int s = 0; s + L <= N; ++s) {
            bool ok = T[s] == 'M';
            for (int t = 1; t < L; ++t) ok = ok && T[s + t] == 'O';
            moos += ok;
        }
        best[moos] = min(best[moos], cost);
    }
    long long suffix = LLONG_MAX;  // at least k = min over exactly k, k + 1, ...
    vector<long long> atLeast(N + 2, LLONG_MAX);
    for (int k = N; k >= 0; --k) atLeast[k] = suffix = min(suffix, best[k]);
    for (int k = 1; k <= N / L; ++k) cout << atLeast[k] << '\n';
    return 0;
}
