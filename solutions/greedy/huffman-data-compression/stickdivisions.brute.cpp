// Brute force for CSES 1161 Stick Divisions (n <= 12): best[S] = cheapest way to cut a stick of length
// sum(S) into exactly the pieces in S = sum(S) + min over the first cut S -> (A, S \ A). No greedy at all.
#include <climits>
#include <iostream>
#include <vector>
using namespace std;

int main() {
    long long x;
    int n;
    cin >> x >> n;
    vector<long long> d(n);
    for (auto &v : d) cin >> v;
    vector<long long> sum(1 << n, 0), best(1 << n, LLONG_MAX);
    for (int s = 1; s < (1 << n); s++) {
        int low = __builtin_ctz(s);
        sum[s] = sum[s & (s - 1)] + d[low];
        if ((s & (s - 1)) == 0) {
            best[s] = 0;
            continue;
        }
        for (int a = (s - 1) & s; a > 0; a = (a - 1) & s)
            if (a >> low & 1) best[s] = min(best[s], best[a] + best[s ^ a]);
        best[s] += sum[s];
    }
    cout << best[(1 << n) - 1] << '\n';
    return 0;
}
