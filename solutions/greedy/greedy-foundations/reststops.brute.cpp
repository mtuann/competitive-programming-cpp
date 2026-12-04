// Brute force for USACO 2018 Feb Silver Rest Stops: try every integer rest time at every stop.
// R = total rest so far; leaving stop i at time x_i * r_B + R is allowed iff R <= x_i * (r_F - r_B)
// (Bessie is faster between stops, so only the departures matter). Memoized over (stop, R); it knows
// nothing about "tastiest stop ahead". Integer rest times suffice: the constraints are prefix sums of the
// rest times with integer bounds, so an optimal vertex of this linear program is integral.
// Second, independent check: every subset of stops, resting at each chosen stop until Farmer John
// catches up (an optimal vertex has this form). Small inputs run both and assert they agree; inputs with
// a huge L * (r_F - r_B) (the overflow edge case) use the subset search only (N <= 16).
#include <algorithm>
#include <cassert>
#include <iostream>
#include <vector>

using namespace std;

int n;
long long L, rF, rB;
vector<long long> x, c;
vector<vector<long long>> memo;

long long go(int i, long long R) {
    if (i == n) return 0;
    long long &m = memo[i][R];
    if (m >= 0) return m;
    long long cap = x[i] * (rF - rB), best = 0;
    for (long long t = 0; R + t <= cap; ++t) best = max(best, t * c[i] + go(i + 1, R + t));
    return m = best;
}

int main() {
    cin >> L >> n >> rF >> rB;
    x.resize(n);
    c.resize(n);
    for (int i = 0; i < n; ++i) cin >> x[i] >> c[i];
    long long bySubset = 0;
    for (int mask = 0; mask < (1 << n); ++mask) {
        long long total = 0, last = 0;
        for (int i = 0; i < n; ++i)
            if (mask >> i & 1) {
                total += (x[i] - last) * (rF - rB) * c[i];
                last = x[i];
            }
        bySubset = max(bySubset, total);
    }
    if (L * (rF - rB) <= 5000) {
        memo.assign(n, vector<long long>(L * (rF - rB) + 1, -1));
        assert(go(0, 0) == bySubset);
    }
    cout << bySubset << '\n';
    return 0;
}
