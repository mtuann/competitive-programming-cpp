// Problem: Incremental Scoring
// Judge: AtCoder (Introduction to Heuristics Contest, problem C)
// Source URL: https://atcoder.jp/contests/intro-heuristics/tasks/intro_heuristics_c
// Topic: advanced, heuristic optimization (delta evaluation: the score after a one-day change in O(log D))
// Idea: the penalty of type i is c_i * sum over the gaps between consecutive days it is held (with sentinels 0 and
// D + 1) of g (g - 1) / 2, g = the gap length. Changing day d from p to q merges two gaps of p and splits one gap of
// q; with one std::set of days per type the neighbors are found in O(log D). The same change() drives the annealing
// of problem A (scheduling.cpp).
// Limits: D = 365, 26 types, 0 <= c_i <= 100, 0 <= s_{d,i} <= 20000, 1 <= M <= 1e5, q_i != the current type of d_i;
// queries are not reverted. 2 s.

#include <cstdio>
#include <iterator>
#include <set>
#include <vector>

using namespace std;

const int K = 26;
int D;
long long c[K];
vector<vector<long long>> s;  // s[d][i], d = 1..D

long long gap(int a, int b) { return (long long)(b - a) * (b - a - 1) / 2; }

int main() {
    if (scanf("%d", &D) != 1) return 0;
    for (int i = 0; i < K; ++i) scanf("%lld", &c[i]);
    s.assign(D + 1, vector<long long>(K));
    for (int d = 1; d <= D; ++d)
        for (int i = 0; i < K; ++i) scanf("%lld", &s[d][i]);
    vector<int> t(D + 1);
    set<int> days[K];
    for (int i = 0; i < K; ++i) days[i] = {0, D + 1};
    long long score = 0;
    for (int d = 1; d <= D; ++d) {
        scanf("%d", &t[d]);
        --t[d];
        days[t[d]].insert(d);
        score += s[d][t[d]];
    }
    for (int i = 0; i < K; ++i)  // initial penalty: the sum over the gaps of each type
        for (auto it = next(days[i].begin()); it != days[i].end(); ++it) score -= c[i] * gap(*prev(it), *it);

    int M;
    scanf("%d", &M);
    while (M--) {
        int d, q;
        scanf("%d %d", &d, &q);
        --q;
        int p = t[d];
        if (p != q) {
            auto it = days[p].find(d);
            int a = *prev(it), b = *next(it);
            score += c[p] * (gap(a, d) + gap(d, b) - gap(a, b));
            days[p].erase(it);
            it = days[q].insert(d).first;
            a = *prev(it), b = *next(it);
            score -= c[q] * (gap(a, d) + gap(d, b) - gap(a, b));
            score += s[d][q] - s[d][p];
            t[d] = q;
        }
        printf("%lld\n", score);
    }
}
