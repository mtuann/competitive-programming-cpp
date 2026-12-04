// Baseline for AtCoder Contest Scheduling (the "brute" slot of the kit). This is a heuristic problem: no program can
// compute the optimum for D = 365, so the reference is not the best answer but the answer the annealing must beat.
// It is the greedy suggested after problem B: day by day, hold the type that maximizes the satisfaction at the end
// of that day, computed from scratch with the statement's definition (O(26^2 D^2), slow but obviously faithful).
// The checker (scheduling.check.cpp) accepts the solution only if its satisfaction is at least this one's.

#include <cstdio>
#include <vector>

using namespace std;

const int K = 26;
int D;
long long c[K];
vector<vector<long long>> s;

// Satisfaction at the end of day len for the schedule t[1..len], straight from the statement.
long long satisfaction(const vector<int>& t, int len) {
    long long S = 0;
    vector<int> last(K, 0);
    for (int d = 1; d <= len; ++d) {
        last[t[d]] = d;
        S += s[d][t[d]];
        for (int i = 0; i < K; ++i) S -= c[i] * (d - last[i]);
    }
    return S;
}

int main() {
    if (scanf("%d", &D) != 1) return 0;
    for (int i = 0; i < K; ++i) scanf("%lld", &c[i]);
    s.assign(D + 1, vector<long long>(K));
    for (int d = 1; d <= D; ++d)
        for (int i = 0; i < K; ++i) scanf("%lld", &s[d][i]);
    vector<int> t(D + 1, 0);
    for (int d = 1; d <= D; ++d) {
        int best = 0;
        long long best_s = 0;
        for (int i = 0; i < K; ++i) {
            t[d] = i;
            long long v = satisfaction(t, d);
            if (i == 0 || v > best_s) best = i, best_s = v;
        }
        t[d] = best;
    }
    for (int d = 1; d <= D; ++d) printf("%d\n", t[d] + 1);
}
