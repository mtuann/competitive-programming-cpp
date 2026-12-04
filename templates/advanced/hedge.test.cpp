// Stress test for hedge.cpp:
//  1. probs() equals the definition p_i = e^{-eta L_i} / sum_j e^{-eta L_j} (small losses, no underflow) and stays
//     finite after 10^5 rounds of loss 1 for one expert (the min-shift);
//  2. the regret bound: sum_t <p_t, l_t> - min_i L_i <= ln n / eta + eta T / 2 (and the sharper ln n / eta + eta T / 8)
//     on random, adversarial (loss 1 on the most likely expert) and alternating loss sequences in [0, 1];
//  3. the small-loss bound: sum_t <p_t, l_t> <= (eta L* + ln n) / (1 - e^{-eta});
//  4. weighted majority: mistakes <= (ln n + m* ln(1/beta)) / ln(2/(1+beta)); with two experts that always disagree,
//     an adversary forces a mistake every round while the better expert has at most T/2 mistakes;
//  5. solve_zero_sum: lower <= upper, the gap is at most ln(rows)/(eta T) + eta/2, x and y are distributions, and the
//     value of matching pennies (1/2) and of a game with a saddle point are bracketed.
#define main template_demo_main
#include "hedge.cpp"
#undef main

#include <cassert>
#include <random>

mt19937_64 trng(20261203);
double rnd01() { return (double)(trng() >> 11) / 9007199254740992.0; }
int rnd(int lo, int hi) { return lo + (int)(trng() % (unsigned long long)(hi - lo + 1)); }

int main() {
    // 1. definition
    for (int it = 0; it < 200; ++it) {
        int n = rnd(1, 6);
        double eta = 0.05 + rnd01();
        Hedge h(n, eta);
        for (int t = 0; t < 5; ++t) {
            vector<double> l(n);
            for (double& x : l) x = rnd01();
            h.update(l);
        }
        vector<double> p = h.probs();
        double s = 0;
        for (int i = 0; i < n; ++i) s += exp(-eta * h.L[i]);
        for (int i = 0; i < n; ++i) assert(fabs(p[i] - exp(-eta * h.L[i]) / s) < 1e-12);
    }
    {
        Hedge h(3, 1.0);
        for (int t = 0; t < 100000; ++t) h.update({1.0, 0.0, 1.0});
        vector<double> p = h.probs();
        assert(isfinite(p[0]) && fabs(p[1] - 1.0) < 1e-12);
    }
    // 2-3. regret and small-loss bounds
    for (int it = 0; it < 3000; ++it) {
        int n = rnd(1, 8), T = rnd(1, 300), kind = it % 3;
        double eta = it % 2 ? sqrt(2.0 * log(max(n, 2)) / T) : 0.02 + 2 * rnd01();
        Hedge h(n, eta);
        double alg = 0;
        for (int t = 0; t < T; ++t) {
            vector<double> l(n);
            if (kind == 0) for (double& x : l) x = rnd01() < 0.5 ? rnd01() : (double)rnd(0, 1);
            else if (kind == 1) {  // adversary: loss 1 on the expert with the largest probability, 0 elsewhere
                vector<double> p = h.probs();
                int j = (int)(max_element(p.begin(), p.end()) - p.begin());
                l[j] = 1;
            } else for (int i = 0; i < n; ++i) l[i] = (i + t) % 2;
            alg += h.update(l);
        }
        double best = *min_element(h.L.begin(), h.L.end());
        double ln = log((double)n);
        assert(alg - best <= ln / eta + eta * T / 2 + 1e-9);
        assert(alg - best <= ln / eta + eta * T / 8 + 1e-9);
        assert(alg <= (eta * best + ln) / (1 - exp(-eta)) + 1e-9);
    }
    // 4. weighted majority
    for (int it = 0; it < 2000; ++it) {
        int n = rnd(1, 9), T = rnd(1, 200);
        double beta = 0.05 + 0.9 * rnd01();
        WeightedMajority wm(n, beta);
        vector<double> q(n);
        for (double& x : q) x = rnd01();  // expert i is right with probability q_i
        int mistakes = 0;
        for (int t = 0; t < T; ++t) {
            int outcome = rnd(0, 1);
            vector<int> v(n);
            for (int i = 0; i < n; ++i) v[i] = rnd01() < q[i] ? outcome : 1 - outcome;
            mistakes += wm.predict(v) != outcome;
            wm.update(v, outcome);
        }
        int best = *min_element(wm.wrong.begin(), wm.wrong.end());
        assert(mistakes <= (log((double)n) + best * log(1 / beta)) / log(2 / (1 + beta)) + 1e-9);
    }
    for (int T = 1; T <= 200; ++T) {  // the factor 2 lower bound for any deterministic rule
        WeightedMajority wm(2, 0.5);
        int mistakes = 0;
        for (int t = 0; t < T; ++t) {
            vector<int> v = {0, 1};
            int outcome = 1 - wm.predict(v);
            mistakes += wm.predict(v) != outcome;
            wm.update(v, outcome);
        }
        assert(mistakes == T && min(wm.wrong[0], wm.wrong[1]) <= T / 2);
    }
    // 5. zero-sum games
    for (int it = 0; it < 300; ++it) {
        int r = rnd(1, 5), c = rnd(1, 5), T = rnd(1, 2000);
        vector<vector<double>> A(r, vector<double>(c));
        for (auto& row : A) for (double& x : row) x = it % 2 ? rnd01() : (double)rnd(0, 1);
        GameSolution g = solve_zero_sum(A, T);
        double eta = sqrt(2.0 * log(max(r, 2)) / T);
        assert(g.lower <= g.upper + 1e-12);
        assert(g.upper - g.lower <= log(max(r, 2)) / (eta * T) + eta / 2 + 1e-9);
        double sx = 0, sy = 0;
        for (double v : g.x) assert(v >= 0), sx += v;
        for (double v : g.y) assert(v >= 0), sy += v;
        assert(fabs(sx - 1) < 1e-9 && fabs(sy - 1) < 1e-9);
    }
    {
        GameSolution g = solve_zero_sum({{1, 0}, {0, 1}}, 20000);  // matching pennies: value 1/2
        assert(g.lower <= 0.5 + 1e-12 && 0.5 <= g.upper + 1e-12 && g.upper - g.lower < 0.02);
        GameSolution s = solve_zero_sum({{0.3, 0.6}, {0.8, 0.9}}, 5000);  // saddle point: row 0 / column 1, value 0.6
        assert(s.lower <= 0.6 + 1e-12 && 0.6 <= s.upper + 1e-12 && s.upper - s.lower < 0.05);
    }
    cout << "hedge: all tests passed\n";
    return 0;
}
