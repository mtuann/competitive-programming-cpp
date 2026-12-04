// Stress test for ski-rental-threshold.cpp:
//  1. evaluate_ski_rental against a day-by-day simulation of "rent on days 1..B-1, buy on day B";
//  2. the threshold rule is (2B - 1)/B-competitive: online <= (2 - 1/B) * offline for every horizon d >= 1, with
//     equality at d = B; worst_ratio returns that fraction in lowest terms;
//  3. no deterministic rule does better: for every "buy on day j" (j = 1..3B) some horizon d gives a ratio
//     >= (2B - 1)/B, and never buying has an unbounded ratio;
//  4. the randomized rule "buy on day j with probability proportional to (1 - 1/B)^(B - j)" has expected ratio
//     exactly 1 / (1 - (1 - 1/B)^B) for every horizon d <= B, below 2 - 1/B for B >= 2, and below e / (e - 1).
#define main template_demo_main
#include "ski-rental-threshold.cpp"
#undef main

#include <cmath>

long long simulate(long long B, long long d, long long buy_day) {  // buy_day = 0 means never buy
    long long cost = 0;
    bool owned = false;
    for (long long day = 1; day <= d; ++day) {
        if (owned) continue;
        if (day == buy_day) owned = true, cost += B;
        else cost += 1;
    }
    return cost;
}

int main() {
    for (long long B = 1; B <= 60; ++B) {
        auto [num, den] = worst_ratio(B);
        assert(num * B == den * (2 * B - 1));  // 2. lowest terms of (2B - 1)/B
        assert(gcd(num, den) == 1);
        for (long long d = 0; d <= 4 * B + 3; ++d) {
            SkiRentalOutcome o = evaluate_ski_rental(B, d);
            assert(o.online_cost == simulate(B, d, B));  // 1.
            assert(o.offline_cost == min(d, B));
            if (d >= 1) assert(o.online_cost * B <= o.offline_cost * (2 * B - 1));  // 2.
            if (d == B) assert(o.online_cost * B == o.offline_cost * (2 * B - 1));
        }
        for (long long j = 1; j <= 3 * B; ++j) {  // 3. every deterministic threshold has a bad horizon
            bool bad = false;
            for (long long d = 1; d <= 4 * B && !bad; ++d) bad = simulate(B, d, j) * B >= min(d, B) * (2 * B - 1);
            assert(bad);
        }
        assert(simulate(B, 100 * B, 0) == 100 * B);  // never buying: ratio 100 at d = 100 B, unbounded
        // 4. the optimal randomized threshold
        vector<double> p(B + 1);
        double s = 0;
        for (long long j = 1; j <= B; ++j) s += p[j] = pow(1.0 - 1.0 / B, (double)(B - j));
        double rho = 1.0 / (1.0 - pow(1.0 - 1.0 / B, (double)B));
        for (long long d = 1; d <= B + 2; ++d) {
            double e = 0;
            for (long long j = 1; j <= B; ++j) e += p[j] / s * (double)simulate(B, d, j);
            double ratio = e / (double)min(d, B);
            assert(ratio <= rho + 1e-9);
            if (d <= B) assert(fabs(ratio - rho) < 1e-9);
        }
        if (B >= 2) assert(rho < 2.0 - 1.0 / B);
        assert(rho < exp(1.0) / (exp(1.0) - 1));  // increases toward e / (e - 1) from below
    }
    cout << "ski rental: all tests passed\n";
    return 0;
}
