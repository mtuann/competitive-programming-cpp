// Problem: Final Exam (ICPC Vietnam National 2019, problem F)
// Judge: Kattis
// Source URL: https://open.kattis.com/problems/finalexam
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/number-theory-basics/finalexam/
// Count (a, b, c) with a from pile A, b from pile B, c from pile C and a^2 + b^2 = c^2 (c is then
// the longest side automatically). Every Pythagorean triple is k * (m^2 - n^2, 2mn, m^2 + n^2) with
// m > n >= 1, gcd(m, n) = 1, m - n odd (Euclid). Enumerate the primitive triples with c <= V = max C,
// then every multiple, and add cntC[c] * (cntA[x] cntB[y] + cntA[y] cntB[x]) for the legs x != y.
// About V / (2 pi) = 4.8e6 primitive and 7.8e7 triples in all for V = 3e7; O(V log V) time, 3 count
// arrays of V + 1 ints (360 MB at the limit; the judge allows 1024 MB). The answer is at most
// (3e5)^3 = 2.7e16: long long.

#include <cstdio>
#include <numeric>
#include <vector>

using namespace std;

static char buf[1 << 16];
size_t buf_len = 0, buf_pos = 0;
int read_int() {
    int c, x = 0;
    do {
        if (buf_pos == buf_len) buf_len = fread(buf, 1, sizeof buf, stdin), buf_pos = 0;
        c = buf_len ? buf[buf_pos++] : -1;
    } while (c != -1 && (c < '0' || c > '9'));
    while (c >= '0' && c <= '9') {
        x = x * 10 + (c - '0');
        if (buf_pos == buf_len) buf_len = fread(buf, 1, sizeof buf, stdin), buf_pos = 0;
        c = buf_len ? buf[buf_pos++] : -1;
    }
    return x;
}

int main() {
    int na = read_int(), nb = read_int(), nc = read_int();
    vector<int> A(na), B(nb), C(nc);
    for (int &x : A) x = read_int();
    for (int &x : B) x = read_int();
    int V = 0;
    for (int &x : C) {
        x = read_int();
        if (x > V) V = x;
    }
    vector<int> cntA(V + 1, 0), cntB(V + 1, 0), cntC(V + 1, 0);
    for (int x : A) if (x <= V) ++cntA[x];  // a leg longer than every c is never used
    for (int x : B) if (x <= V) ++cntB[x];
    for (int x : C) ++cntC[x];

    long long ans = 0;
    for (long long m = 2; m * m + 1 <= V; ++m) {
        for (long long n = (m % 2 == 0) ? 1 : 2; n < m && m * m + n * n <= V; n += 2) {  // m - n odd
            if (gcd(m, n) != 1) continue;
            int a0 = (int)(m * m - n * n), b0 = (int)(2 * m * n), c0 = (int)(m * m + n * n);
            for (int a = a0, b = b0, c = c0; c <= V; a += a0, b += b0, c += c0) {
                if (cntC[c] == 0) continue;
                ans += (long long)cntC[c] * ((long long)cntA[a] * cntB[b] + (long long)cntA[b] * cntB[a]);
            }
        }
    }
    printf("%lld\n", ans);
    return 0;
}
