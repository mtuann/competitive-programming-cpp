// Problem: Deutsch-Jozsa Oracle Benchmark
// Judge: Repo benchmark
// Source URL: https://ocw.mit.edu/courses/6-845-quantum-complexity-theory-fall-2010/resources/mit6_845f10_lec05/
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/advanced/quantum-algorithms/deutschjozsa/
//
// Input: n (1 <= n <= 20), then the truth table f(0), ..., f(2^n - 1), each 0 or 1. Promise: f is constant or
// balanced (exactly 2^(n-1) ones). Output: CONSTANT or BALANCED.
// Route: after H^n, the phase oracle and H^n, the amplitude of |0...0> is (1 / 2^n) * sum_x (-1)^f(x); this
// program computes only that numerator (the full simulation is deutschjozsa.brute.cpp). It reads all 2^n values:
// no speedup on an explicit truth table, the point is the invariant.
#include <cstdio>
using namespace std;

static char buf[1 << 16];
size_t len = 0, pos = 0;
int next_char() {
    if (pos == len) len = fread(buf, 1, sizeof buf, stdin), pos = 0;
    return pos < len ? buf[pos++] : -1;
}
long long read_int() {  // 2^20 tokens: a buffered reader instead of cin
    int c = next_char();
    while (c != -1 && (c < '0' || c > '9')) c = next_char();
    long long v = 0;
    for (; c >= '0' && c <= '9'; c = next_char()) v = v * 10 + (c - '0');
    return v;
}

int main() {
    const int n = (int)read_int();
    const long long N = 1LL << n;
    long long sum = 0;  // 2^n * (amplitude of |0...0>)
    for (long long x = 0; x < N; ++x) sum += read_int() ? -1 : 1;
    // under the promise sum is +-2^n (constant) or 0 (balanced)
    puts(sum == 0 ? "BALANCED" : "CONSTANT");
    return 0;
}
