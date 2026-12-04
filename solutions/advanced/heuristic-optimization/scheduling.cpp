// Problem: AtCoder Contest Scheduling
// Judge: AtCoder (Introduction to Heuristics Contest, problem A; scored: max(10^6 + S, 0) per test, 50 tests)
// Source URL: https://atcoder.jp/contests/intro-heuristics/tasks/intro_heuristics_a
// Topic: advanced, heuristic optimization (greedy start, local search with O(log D) delta evaluation, simulated annealing)
// Idea: start from the day-by-day greedy; then repeat "change one day" or "swap two days at most 16 apart", keep the
// change when the satisfaction S does not drop, and when it drops by |delta| keep it with probability exp(delta / T),
// where the temperature T falls from 2000 to 600 during the time budget. The penalty of a type is a sum over the gaps
// between the days it is held, so a change touches two gaps of two types: O(log D) with one std::set per type.
// Limits: D = 365, 26 types, 0 <= c_i <= 100, 0 <= s_{d,i} <= 20000; any valid schedule is accepted; 2 s.
// Budget: 1.0 s at D = 365 (a 1 s margin under the 2 s limit), scaled by D / 365 (smaller D only in the kit's tests).
// Convention: days 1..D (day 0 and day D + 1 are sentinels in the sets); types 0..25 inside, printed as 1..26.

#include <algorithm>
#include <chrono>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <random>
#include <set>
#include <vector>

using namespace std;

const int K = 26;
int D;
long long c[K];
vector<vector<long long>> s;  // s[d][i], d = 1..D

// Simulated annealing driver, as in templates/advanced/simulated-annealing.cpp.
struct Annealer {
    double t0, t1, seconds;
    long long max_iters;
    mt19937_64 rng;
    long long iters = 0;
    double temp;
    chrono::steady_clock::time_point start = chrono::steady_clock::now();
    Annealer(double t0_, double t1_, double seconds_, long long max_iters_ = 0, uint64_t seed = 1)
        : t0(t0_), t1(t1_), seconds(seconds_), max_iters(max_iters_), rng(seed), temp(t0_) {}
    double elapsed() const { return chrono::duration<double>(chrono::steady_clock::now() - start).count(); }
    double progress() const {
        double p = 0;
        if (seconds > 0) p = fmax(p, elapsed() / seconds);
        if (max_iters > 0) p = fmax(p, (double)iters / (double)max_iters);
        return p;
    }
    bool step() {
        if (max_iters > 0 && iters >= max_iters) return false;
        if ((iters & 127) == 0) {
            double p = progress();
            if (p >= 1) return false;
            temp = t0 * pow(t1 / t0, p);
        }
        ++iters;
        return true;
    }
    bool accept(double delta) { return delta >= 0 || uniform() < exp(delta / temp); }
    double uniform() { return (double)(rng() >> 11) * 0x1.0p-53; }
    int randint(int lo, int hi) { return lo + (int)(rng() % (uint64_t)(hi - lo + 1)); }
};

// Satisfaction at the end of day D, from scratch: O(26 D). The definition of the statement, used once.
long long full_score(const vector<int>& t) {
    long long S = 0, last[K] = {};
    for (int d = 1; d <= D; ++d) {
        last[t[d]] = d;
        S += s[d][t[d]];
        for (int i = 0; i < K; ++i) S -= c[i] * (d - last[i]);
    }
    return S;
}

// Penalty of one gap: the type is held on days a and b and not in between: days a+1..b-1 lose 1, 2, ..., b-a-1.
long long gap(int a, int b) { return (long long)(b - a) * (b - a - 1) / 2; }

struct State {
    vector<int> t;     // t[d] = type held on day d
    set<int> days[K];  // days on which each type is held, plus the sentinels 0 and D + 1
    long long score;   // satisfaction at the end of day D
    explicit State(const vector<int>& t0) : t(t0) {
        for (int i = 0; i < K; ++i) days[i] = {0, D + 1};
        for (int d = 1; d <= D; ++d) days[t[d]].insert(d);
        score = full_score(t);
    }
    // Hold type q on day d instead of t[d]; updates score in O(log D).
    void change(int d, int q) {
        int p = t[d];
        if (p == q) return;
        auto it = days[p].find(d);
        int a = *prev(it), b = *next(it);
        score += c[p] * (gap(a, d) + gap(d, b) - gap(a, b));  // p loses day d: gaps a..d and d..b merge
        days[p].erase(it);
        it = days[q].insert(d).first;
        a = *prev(it), b = *next(it);
        score -= c[q] * (gap(a, d) + gap(d, b) - gap(a, b));  // q gains day d: gap a..b splits
        score += s[d][q] - s[d][p];
        t[d] = q;
    }
};

// Day by day, the type that maximizes the satisfaction at the end of that day (problem B's "next step").
vector<int> greedy() {
    vector<int> t(D + 1, 0);
    long long last[K] = {};
    for (int d = 1; d <= D; ++d) {
        int best = 0;
        for (int i = 1; i < K; ++i)
            if (s[d][i] + c[i] * (d - last[i]) > s[d][best] + c[best] * (d - last[best])) best = i;
        t[d] = best, last[best] = d;
    }
    return t;
}

int main() {
    if (scanf("%d", &D) != 1) return 0;
    for (int i = 0; i < K; ++i) scanf("%lld", &c[i]);
    s.assign(D + 1, vector<long long>(K));
    for (int d = 1; d <= D; ++d)
        for (int i = 0; i < K; ++i) scanf("%lld", &s[d][i]);

    State st(greedy());
    vector<int> best_t = st.t;
    long long best = st.score;
    Annealer sa(2000, 600, 1.0 * D / 365, 0, 1);
    while (sa.step()) {
        long long before = st.score;
        if (D == 1 || sa.randint(0, 1) == 0) {  // move 1: change the type of one day
            int d = sa.randint(1, D), q = sa.randint(0, K - 2), old = st.t[d];
            if (q >= old) ++q;  // a type different from the current one
            st.change(d, q);
            if (!sa.accept((double)(st.score - before))) st.change(d, old);
        } else {  // move 2: swap two days at most 16 apart (keeps how often each type is held)
            int d1 = sa.randint(1, D - 1), d2 = sa.randint(d1 + 1, min(D, d1 + 16));
            int a = st.t[d1], b = st.t[d2];
            if (a == b) continue;
            st.change(d1, b), st.change(d2, a);
            if (!sa.accept((double)(st.score - before))) st.change(d1, a), st.change(d2, b);
        }
        if (st.score > best) best = st.score, best_t = st.t;
    }
    for (int d = 1; d <= D; ++d) printf("%d\n", best_t[d] + 1);
}
