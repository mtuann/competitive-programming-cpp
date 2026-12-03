// Template: Probability distribution DP on repeated discrete steps (floating point or modulo a prime)
// Signal: one random process with a bounded integer state, repeated independent steps, and the answer is an exact
//         probability or expectation read from the final distribution.
// Assumes: states are the integers 0..max_state and every table is indexed by the value itself: dist[s] = probability
//          that the state equals s, step[d] = probability that one step adds d (d = 0..size - 1). The step distribution
//          is fixed, discrete and finite. T = long double (print with fixed precision) or Mint (the answer P/Q printed as
//          P * Q^-1 modulo the prime MOD; needs MOD not dividing Q).
// Exposes: Mint, advance_distribution(cur, step), repeated_distribution(steps, step), probability_range(dist, l, r),
//          expectation_value(dist).
// Complexity: O(steps * max_state * support) time for repeated_distribution, O(max_state) memory (two layers).
// Main trap: simulating random trials instead of propagating exact probability mass.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/math/probability/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/probability/diceprobability/

#include <algorithm>
#include <iomanip>
#include <iostream>
#include <vector>

using namespace std;

const long long MOD = 998244353;  // a prime

struct Mint {
    long long v = 0;
    Mint(long long x = 0) : v((x % MOD + MOD) % MOD) {}
    Mint operator+(Mint o) const { return Mint(v + o.v); }
    Mint operator-(Mint o) const { return Mint(v - o.v); }
    Mint operator*(Mint o) const { return Mint(v * o.v); }
    Mint& operator+=(Mint o) { return *this = *this + o; }
    bool operator==(Mint o) const { return v == o.v; }
    Mint pow(long long e) const {
        Mint r(1), b = *this;
        for (; e > 0; e >>= 1, b = b * b)
            if (e & 1) r = r * b;
        return r;
    }
    Mint inv() const { return pow(MOD - 2); }  // Fermat; v != 0
    Mint operator/(Mint o) const { return *this * o.inv(); }
};

template <class T>
vector<T> advance_distribution(const vector<T>& cur, const vector<T>& step) {
    vector<T> nxt(cur.size() + step.size() - 1, T(0));
    for (int s = 0; s < (int)cur.size(); ++s) {
        if (cur[s] == T(0)) continue;  // no mass at s
        for (int d = 0; d < (int)step.size(); ++d)
            nxt[s + d] += cur[s] * step[d];  // total probability
    }
    return nxt;
}

template <class T>
vector<T> repeated_distribution(int steps, const vector<T>& step) {
    vector<T> dist(1, T(1));  // before any step: state 0 with probability 1
    for (int i = 0; i < steps; ++i) dist = advance_distribution(dist, step);
    return dist;
}

template <class T>
T probability_range(const vector<T>& dist, int l, int r) {
    l = max(l, 0);
    r = min(r, (int)dist.size() - 1);
    T ans(0);
    for (int s = l; s <= r; ++s) ans += dist[s];
    return ans;
}

template <class T>
T expectation_value(const vector<T>& dist) {
    T ans(0);
    for (int s = 0; s < (int)dist.size(); ++s) ans += T(s) * dist[s];
    return ans;
}

int main() {
    vector<long double> die(7, 0.0L);  // a fair die: step[d] for d = 0..6
    for (int f = 1; f <= 6; ++f) die[f] = 1.0L / 6;
    vector<long double> dist = repeated_distribution(2, die);
    cout << fixed << setprecision(6) << probability_range(dist, 9, 10) << '\n';  // 0.194444 = 7/36
    cout << expectation_value(dist) << '\n';                                     // 7.000000

    vector<Mint> dieM(7);
    for (int f = 1; f <= 6; ++f) dieM[f] = Mint(1) / Mint(6);
    vector<Mint> distM = repeated_distribution(2, dieM);
    cout << probability_range(distM, 9, 10).v << '\n';  // 7 * 36^-1 mod 998244353
    cout << expectation_value(distM).v << '\n';         // 7
    return 0;
}
