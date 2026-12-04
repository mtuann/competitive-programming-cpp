// Brute force for Makespan: the exact optimum by trying every assignment (n <= 10), with two prunings that
// keep it exact: a branch stops when a load reaches the best makespan so far, and a job never goes to a
// second empty machine (empty machines are interchangeable). Prints OPT, then one optimal assignment.
#include <algorithm>
#include <climits>
#include <cstdio>
#include <vector>
using namespace std;

int n, m;
vector<long long> p, load;
vector<int> cur, best;
long long bestT = LLONG_MAX;

void go(int j, long long t) {
    if (t >= bestT) return;
    if (j == n) { bestT = t, best = cur; return; }
    for (int k = 0; k < m; ++k) {
        load[k] += p[j], cur[j] = k;
        go(j + 1, max(t, load[k]));
        load[k] -= p[j];
        if (load[k] == 0) break;
    }
}

int main() {
    if (scanf("%d %d", &n, &m) != 2) return 0;
    p.resize(n), load.assign(m, 0), cur.assign(n, 0);
    for (auto& x : p) scanf("%lld", &x);
    go(0, 0);
    printf("%lld\n", bestT);
    for (int j = 0; j < n; ++j) printf("%d%c", best[j] + 1, j + 1 == n ? '\n' : ' ');
    return 0;
}
