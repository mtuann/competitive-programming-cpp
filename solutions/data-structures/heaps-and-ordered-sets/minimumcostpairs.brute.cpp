// Brute force for CSES 3402 Minimum Cost Pairs: try every set of disjoint pairs (any pairs, no sorting), keep the
// cheapest for each number of pairs k. n <= 10.
#include <cstdlib>
#include <iostream>
#include <vector>
using namespace std;

int n;
vector<long long> x, best;

void rec(int i, int used, int k, long long cost) {
    if (i == n) {
        if (k >= 1 && cost < best[k]) best[k] = cost;
        return;
    }
    if (used >> i & 1) return rec(i + 1, used, k, cost);
    rec(i + 1, used, k, cost);                                   // x[i] stays unpaired
    for (int j = i + 1; j < n; ++j)
        if (!(used >> j & 1)) rec(i + 1, used | 1 << j, k + 1, cost + llabs(x[i] - x[j]));
}

int main() {
    cin >> n;
    x.resize(n);
    for (auto &v : x) cin >> v;
    best.assign(n / 2 + 1, -1);
    for (auto &b : best) b = (long long)4e18;
    rec(0, 0, 0, 0);
    for (int k = 1; k <= n / 2; ++k) cout << best[k] << (k < n / 2 ? ' ' : '\n');
    return 0;
}
