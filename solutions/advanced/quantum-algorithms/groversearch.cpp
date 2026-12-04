// Problem: Grover Iteration Planner
// Judge: Repo benchmark
// Source URL: https://arxiv.org/abs/quant-ph/9605043
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/advanced/quantum-algorithms/groversearch/
//
// Input: n M k (1 <= n <= 20, 0 <= M <= 2^n, -1 <= k <= 1e6), then the M distinct marked states in [0, 2^n).
// Grover's algorithm on N = 2^n states starts from the uniform superposition and repeats k times: flip the sign
// of every marked amplitude (oracle), then replace every amplitude a by 2 * mean - a (diffusion).
// If k = -1, use k = k_opt = floor(pi / (4 theta)) with sin(theta) = sqrt(M / N) (k_opt = 0 if M = 0, 1 if M = N/2).
// Output: k and the probability that measuring the final state gives a marked state, with 9 decimals
// (absolute error 1e-6 is accepted).
// Route: all marked amplitudes stay equal (call it a) and so do all unmarked ones (b): two numbers, O(k) time,
// whatever N is. The full 2^n-amplitude simulation is groversearch.brute.cpp; the checker uses sin^2((2k+1)theta).
#include <cmath>
#include <cstdio>
using namespace std;

int main() {
    long long n, M, k;
    if (scanf("%lld %lld %lld", &n, &M, &k) != 3) return 0;
    const long long N = 1LL << n;
    const double PI = acos(-1.0);
    if (k == -1) {
        if (M == 0) k = 0;
        else if (2 * M == N) k = 1;  // pi / (4 theta) = 1 exactly; the double computation gives 0.99999999999999989
        else k = (long long)floor(PI / (4.0 * asin(sqrt((double)M / (double)N))));
    }
    double a = 1.0 / sqrt((double)N), b = a;  // each marked amplitude, each unmarked amplitude
    for (long long it = 0; it < k; ++it) {
        const double flipped = -a;  // oracle
        const double mean = ((double)M * flipped + (double)(N - M) * b) / (double)N;
        a = 2 * mean - flipped;  // diffusion
        b = 2 * mean - b;
    }
    printf("%lld %.9f\n", k, (double)M * a * a);
    return 0;
}
