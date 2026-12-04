// Problem: How to Paint? (ICPC Vietnam National 2018, problem H)
// Judge: Kattis
// Source URL: https://open.kattis.com/problems/howtopaint
// Topic: standard Young tableaux, the hook length formula, factorials modulo a prime p <= n
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/combinatorics/special-counting-sequences/howtopaint/
// Idea: the blue cells grow as a Young diagram (column heights c_1 >= ... >= c_N) and the red cells
//       as another one seen from the top-right corner (heights M - c_N >= ... >= M - c_1). An order
//       of painting = one standard Young tableau of each shape, interleaved after the first step:
//           C(p + q - 2, p - 1) * f(blue) * f(red),  f(shape) = |shape|! / (product of hook lengths)
//       = (p + q - 2)! * p * q / (all hook lengths), p = |blue|, q = |red| (the statement
//       guarantees p, q >= 1). Hooks are at most N + M - 1 < 100003, so only the factorials hold the
//       prime: count its exponent X separately and keep the rest modulo 100003. O(N M).

#include <iostream>
#include <vector>

using namespace std;

const long long P = 100003;

long long power(long long b, long long e) {
    long long r = 1;
    b %= P;
    while (e > 0) {
        if (e & 1) r = r * b % P;
        b = b * b % P;
        e >>= 1;
    }
    return r;
}

long long X = 0, num = 1;  // numerator = P^X * num

void multiply(long long x) {
    while (x % P == 0) {
        ++X;
        x /= P;
    }
    num = num * (x % P) % P;
}

// Product of the hook lengths of the diagram with column heights h[0] >= h[1] >= ... (mod P).
long long hook_product(const vector<int> &h) {
    int top = h.empty() ? 0 : h[0];
    vector<int> row(top + 1, 0);  // row[i] = number of columns with height >= i
    for (int x : h)
        for (int i = 1; i <= x; ++i) ++row[i];
    long long prod = 1;
    for (int j = 1; j <= (int)h.size(); ++j)
        for (int i = 1; i <= h[j - 1]; ++i) {
            long long hook = (h[j - 1] - i) + (row[i] - j) + 1;  // cells above + cells to the right + itself
            prod = prod * hook % P;
        }
    return prod;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, m;
    cin >> n >> m;
    vector<int> blue(n), red(n);
    long long p = 0;
    for (int j = 0; j < n; ++j) {
        cin >> blue[j];
        p += blue[j];
    }
    for (int j = 0; j < n; ++j) red[j] = m - blue[n - 1 - j];  // seen from the top-right corner
    long long q = 1LL * n * m - p;

    for (long long i = 2; i <= p + q - 2; ++i) multiply(i);
    multiply(p);
    multiply(q);
    long long den = hook_product(blue) * hook_product(red) % P;
    cout << X << ' ' << num * power(den, P - 2) % P << '\n';
    return 0;
}
