// Template: Freivalds' check of A · B == C in O(n^2) per round (randomised, one-sided error)
// Signal: "is C the product of A and B?" for n up to a few thousand, where computing A · B (n^3) is too slow;
//   or a self-check of a fast product in a stress test.
// Assumes: 0-based rows and columns, A is n x m, B is m x p, C is n x p, as vector<vector<long long>>; entries are
//   residues in [0, MOD) with MOD < 2^31 prime (integer matrices: compare residues modulo MOD, see the topic page).
// Exposes: freivalds(A, B, C, rounds): false = certainly A · B != C; true = equal, or wrong with probability
//   at most (1 / MOD)^rounds (random vector r with entries in [0, MOD)).
// Complexity: O(rounds · (n m + m p + n p)) time, O(n + m + p) extra memory.
// Main trap: a fixed or badly seeded random vector (an adversarial test can then hide the error), and
//   overflow in the row sums (each product is below 2^62: reduce after every product).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/math/matrix-multiplication/

#include <chrono>
#include <iostream>
#include <random>
#include <vector>

using namespace std;

const long long MOD = 998244353;
using Mat = vector<vector<long long>>;

// y = M · x mod MOD (M is r x c, x has c entries).
static vector<long long> mul_vec(const Mat& M, const vector<long long>& x) {
    vector<long long> y(M.size(), 0);
    for (size_t i = 0; i < M.size(); ++i)
        for (size_t j = 0; j < x.size(); ++j) y[i] = (y[i] + M[i][j] * x[j]) % MOD;
    return y;
}

bool freivalds(const Mat& A, const Mat& B, const Mat& C, int rounds = 2) {
    static mt19937_64 rng(chrono::steady_clock::now().time_since_epoch().count());
    size_t p = B[0].size();
    for (int it = 0; it < rounds; ++it) {
        vector<long long> r(p);
        for (auto& x : r) x = (long long)(rng() % MOD);
        if (mul_vec(A, mul_vec(B, r)) != mul_vec(C, r)) return false;  // A (B r) versus C r
    }
    return true;
}

int main() {
    Mat A = {{1, 2}, {3, 4}}, B = {{5, 6}, {7, 8}};
    Mat C = {{19, 22}, {43, 50}}, D = {{19, 22}, {43, 51}};
    cout << freivalds(A, B, C) << ' ' << freivalds(A, B, D) << '\n';  // 1 0
    return 0;
}
