// Brute force for CSES Distributing Apples: count distributions child by child (no binomials).
// ways[s] = number of ways to give s apples to the children seen so far; a new child takes x = 0..s.
// O(n * m) with a running prefix sum. Small inputs only (n * m up to a few million).
#include <iostream>
#include <vector>
using namespace std;

int main() {
    const long long MOD = 1000000007;
    long long n, m;
    cin >> n >> m;
    vector<long long> ways(m + 1, 0);
    ways[0] = 1;                                     // zero children: only the empty distribution
    for (long long child = 0; child < n; ++child) {
        vector<long long> next(m + 1, 0);
        long long run = 0;                           // sum of ways[0..s]
        for (long long s = 0; s <= m; ++s) {
            run = (run + ways[s]) % MOD;
            next[s] = run;                           // the new child takes s - t apples, t = 0..s
        }
        ways = next;
    }
    cout << ways[m] << '\n';
    return 0;
}
