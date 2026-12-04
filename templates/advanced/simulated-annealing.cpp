// Template: simulated annealing driver (budget, temperature schedule, acceptance rule)
// Signal: a scored or output-only task ("the higher the score, the more points"), or an NP-hard optimization with a
//         judge that accepts any valid answer: start from a greedy answer, then change it a little, again and again,
//         keeping a change when it improves and sometimes when it does not.
// Assumes: MAXIMIZATION; delta = (score after the move) - (score before), in the problem's own units.
//          Progress p in [0, 1] is the larger of elapsed / seconds and iters / max_iters (a budget <= 0 is unused;
//          give at least one). Temperature T(p) = t0^(1 - p) * t1^p (geometric, from t0 down to t1 > 0).
// Exposes: Annealer sa(t0, t1, seconds, max_iters, seed);
//          while (sa.step()) { propose a move; double delta = ...; if (sa.accept(delta)) keep it; else undo it; }
//          sa.temp, sa.iters, sa.progress(), sa.uniform() in [0, 1), sa.randint(lo, hi) inclusive.
// Complexity: O(1) per step; the clock is read once every 128 steps (reading it costs more than a cheap move).
// Main trap: a time budget makes the run depend on the machine; for a reproducible run (debugging, tests) give
//            max_iters and seconds = 0. The acceptance rule is for maximization: for a cost, pass -delta.
// Demo input: none. Demo output: the best x in [0, 2000] for a bumpy function, found by annealing (deterministic).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/advanced/heuristic-optimization/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/advanced/heuristic-optimization/contest-scheduling/

#include <chrono>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <random>

struct Annealer {
    double t0, t1;        // start and end temperature, t0 >= t1 > 0, in score units
    double seconds;       // time budget; <= 0: none
    long long max_iters;  // iteration budget; <= 0: none
    std::mt19937_64 rng;
    long long iters = 0;
    double temp;
    std::chrono::steady_clock::time_point start = std::chrono::steady_clock::now();

    Annealer(double t0_, double t1_, double seconds_, long long max_iters_ = 0, std::uint64_t seed = 1)
        : t0(t0_), t1(t1_), seconds(seconds_), max_iters(max_iters_), rng(seed), temp(t0_) {}

    double elapsed() const {
        return std::chrono::duration<double>(std::chrono::steady_clock::now() - start).count();
    }
    double progress() const {
        double p = 0;
        if (seconds > 0) p = std::fmax(p, elapsed() / seconds);
        if (max_iters > 0) p = std::fmax(p, (double)iters / (double)max_iters);
        return p;
    }
    // One call per iteration; false when the budget is spent.
    bool step() {
        if (max_iters > 0 && iters >= max_iters) return false;
        if ((iters & 127) == 0) {
            double p = progress();
            if (p >= 1) return false;
            temp = t0 * std::pow(t1 / t0, p);
        }
        ++iters;
        return true;
    }
    // Metropolis rule: always take a move that does not lower the score; take a worse one with probability
    // exp(delta / temp), which is near 1 while hot and near 0 when cold.
    bool accept(double delta) { return delta >= 0 || uniform() < std::exp(delta / temp); }

    double uniform() { return (double)(rng() >> 11) * 0x1.0p-53; }
    int randint(int lo, int hi) { return lo + (int)(rng() % (std::uint64_t)(hi - lo + 1)); }
};

// A bumpy function on 0..2000 with many local maxima; the global maximum is at x = 1919 (f = 3720.087).
static double bumpy(int x) { return 1000 * std::sin(x / 37.0) + 1.5 * x - 0.0009 * (x - 1500.0) * (x - 1500.0); }

int main() {
    Annealer sa(1000, 1, 0, 200000, 7);
    int x = 0, best = 0;
    double cur = bumpy(x), best_score = cur;
    while (sa.step()) {
        int y = x + sa.randint(-20, 20);
        if (y < 0 || y > 2000) continue;
        double delta = bumpy(y) - cur;
        if (sa.accept(delta)) {
            x = y, cur += delta;
            if (cur > best_score) best_score = cur, best = x;
        }
    }
    std::printf("best x = %d, f = %.3f\n", best, best_score);
    return 0;
}
