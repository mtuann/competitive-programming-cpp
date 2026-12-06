// Stress test: expected_value_dp (self-loops solved by algebra per action, then min / max) vs value iteration on the
// Bellman equation itself, on random forward-moving instances; plus closed forms (a die until a six, ABC280 E sample,
// the topic page's worked example, the reroll threshold values).
#define main template_demo_main
#include "expected-value-dp.cpp"
#undef main

#include <cassert>
#include <cmath>
#include <random>

// Value iteration state by state (x from n - 1 down): e <- best over a of cost + stay * e + rest, from e = 0, until it
// stops changing. No algebra: an independent check of rest / (1 - stay) and of "min of the solved values".
static vector<double> value_iteration(int n, const vector<vector<Action>>& acts, bool minimize) {
    vector<double> e(n, 0.0);
    for (int x = n - 1; x >= 0; --x) {
        if (acts[x].empty()) continue;
        double cur = 0;
        for (int it = 0; it < 100000; ++it) {
            double best = minimize ? 1e300 : -1e300;
            for (const Action& a : acts[x]) {
                double v = a.cost;
                for (auto [p, y] : a.out) v += p * (y == x ? cur : e[y]);
                best = minimize ? min(best, v) : max(best, v);
            }
            if (fabs(best - cur) < 1e-13 * max(1.0, fabs(best))) { cur = best; break; }
            cur = best;
        }
        e[x] = cur;
    }
    return e;
}

static bool close(double a, double b, double eps = 1e-9) { return fabs(a - b) <= eps * max(1.0, fabs(b)); }

int main() {
    // Worked example of the topic page: E = 2.75, 2, 1.5, 1 for x = 0..3.
    {
        const int M = 4;
        vector<pair<double, vector<int>>> wheels = {{1, {1, 2}}, {1, {0, 3}}};
        auto actions = [&](int x) {
            vector<Action> acts;
            if (x == M) return acts;
            for (auto& [c, faces] : wheels) {
                Action a{c, {}};
                for (int f : faces) a.out.push_back({1.0 / faces.size(), min(x + f, M)});
                acts.push_back(a);
            }
            return acts;
        };
        auto e = expected_value_dp(M + 1, actions);
        assert(close(e[0], 2.75) && close(e[1], 2) && close(e[2], 1.5) && close(e[3], 1) && e[4] == 0);
        // Fixed rules: always A costs 23/8, always B costs 4.
        auto onlyA = expected_value_dp(M + 1, [&](int x) { auto v = actions(x); if (!v.empty()) v.resize(1); return v; });
        auto onlyB = expected_value_dp(M + 1, [&](int x) { auto v = actions(x); if (!v.empty()) v.erase(v.begin()); return v; });
        assert(close(onlyA[0], 23.0 / 8) && close(onlyB[0], 4));
    }
    // Throws of a fair die until a six: one state with a self-loop of 5/6, E = 6.
    {
        auto e = expected_value_dp(2, [](int x) {
            vector<Action> acts;
            if (x == 0) acts.push_back({1, {{5.0 / 6, 0}, {1.0 / 6, 1}}});
            return acts;
        });
        assert(close(e[0], 6));
    }
    // ABC280 E sample 1 (stamina 3, a hit removes 2 with probability 1/10): 281/100 attacks. State = damage done.
    {
        const int N = 3;
        auto e = expected_value_dp(N + 1, [&](int x) {
            vector<Action> acts;
            if (x < N) acts.push_back({1, {{0.1, min(x + 2, N)}, {0.9, x + 1}}});
            return acts;
        });
        assert(close(e[0], 2.81));
    }
    // Reroll a fair die, at most 3 rolls, keep the last face (maximize): V_3 = 14/3, V_2 = 4.25. State 0 = before the
    // first roll; state 1 + 6 (r - 1) + (f - 1) = roll r (1..3) showed f; state 19 = end. Stopping earns f.
    {
        const int R = 3, n = 1 + 6 * R + 1;
        auto id = [](int r, int f) { return 1 + 6 * (r - 1) + (f - 1); };
        auto e = expected_value_dp(n, [&](int s) {
            vector<Action> acts;
            if (s == n - 1) return acts;
            int r = s == 0 ? 0 : (s - 1) / 6 + 1, f = s == 0 ? 0 : (s - 1) % 6 + 1;
            if (r > 0) acts.push_back({(double)f, {}});  // stop: earn f, the process ends
            if (r < R) {                                 // roll (again)
                Action a{0, {}};
                for (int g = 1; g <= 6; ++g) a.out.push_back({1.0 / 6, id(r + 1, g)});
                acts.push_back(a);
            }
            return acts;
        }, false);
        assert(close(e[0], 14.0 / 3));
        assert(close(e[id(1, 1)], 4.25) && close(e[id(1, 5)], 5) && close(e[id(2, 3)], 3.5));
    }
    // Empty and trivial inputs.
    {
        auto e0 = expected_value_dp(0, [](int) { return vector<Action>{}; });
        assert(e0.empty());
        auto e1 = expected_value_dp(1, [](int) { return vector<Action>{}; });
        assert(e1.size() == 1 && e1[0] == 0);
    }
    // Random instances, both directions, against value iteration.
    mt19937_64 rng(20261205);
    auto rnd = [&](int lo, int hi) { return lo + (int)(rng() % (unsigned long long)(hi - lo + 1)); };
    for (int iter = 0; iter < 3000; ++iter) {
        int n = rnd(1, 8);
        bool minimize = iter % 2 == 0;
        vector<vector<Action>> acts(n);
        for (int x = 0; x + 1 < n; ++x) {
            if (x > 0 && rnd(0, 5) == 0) continue;  // some extra end states
            int k = rnd(1, 3);
            for (int a = 0; a < k; ++a) {
                Action act{(double)rnd(minimize ? 1 : 0, 10), {}};
                int outs = rnd(1, 4);
                vector<int> w(outs);
                int total = 0;
                for (int& v : w) total += v = rnd(1, 5);
                for (int o = 0; o < outs; ++o) {
                    int y = rnd(x, n - 1);
                    if (o == 0 && y == x) y = rnd(x + 1, n - 1);  // at least one outcome leaves x
                    act.out.push_back({(double)w[o] / total, y});
                }
                // keep the self-loop probability at most 0.9 so value iteration converges fast
                double stay = 0;
                for (auto [p, y] : act.out) stay += y == x ? p : 0;
                if (stay > 0.9) continue;
                if (!minimize && rnd(0, 3) == 0) act.out.clear();  // a stop action
                acts[x].push_back(act);
            }
        }
        auto got = expected_value_dp(n, [&](int x) { return acts[x]; }, minimize);
        auto want = value_iteration(n, acts, minimize);
        for (int x = 0; x < n; ++x) assert(close(got[x], want[x], 1e-8));
    }
    // Large: a chain of 2e5 states with a self-loop of 1/2 each, cost 1: E(0) = 2 * (n - 1).
    {
        int n = 200001;
        auto e = expected_value_dp(n, [&](int x) {
            vector<Action> acts;
            if (x + 1 < n) acts.push_back({1, {{0.5, x}, {0.5, x + 1}}});
            return acts;
        });
        assert(close(e[0], 2.0 * (n - 1)));
    }
    cout << "expected-value-dp: all tests passed\n";
    return 0;
}
