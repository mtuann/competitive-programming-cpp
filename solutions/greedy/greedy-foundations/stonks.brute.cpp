// Brute force for ABC250 G Stonks: dynamic programming over (day, units held). best[k] = the most money
// after the days so far while holding k units; each day buy, sell or wait. Stock left at the end is
// worth 0, so the answer is the maximum over all k. O(N^2); no heap, no regret.
#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

int main() {
    int n;
    cin >> n;
    const long long NONE = -(1LL << 62);
    vector<long long> best(n + 1, NONE);
    best[0] = 0;
    for (int i = 0; i < n; ++i) {
        long long p;
        cin >> p;
        vector<long long> nxt = best;  // wait
        for (int k = 0; k <= n; ++k) {
            if (best[k] == NONE) continue;
            if (k + 1 <= n) nxt[k + 1] = max(nxt[k + 1], best[k] - p);  // buy
            if (k >= 1) nxt[k - 1] = max(nxt[k - 1], best[k] + p);      // sell
        }
        best = nxt;
    }
    cout << *max_element(best.begin(), best.end()) << '\n';
    return 0;
}
