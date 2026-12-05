// Problem: yyy loves Maths VI (mode)
// Judge: Luogu
// Source URL: https://www.luogu.com.cn/problem/P2397
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/advanced/streaming-sketches/majorityvote/
// Limits: 1 <= n <= 2*10^6 + 1, 1 <= a_i < 2^31, a value occurring more than n/2 times is guaranteed; time 1 s,
// memory 5 MB.
// Idea (bit by bit): for every bit b < 31 count how many numbers have bit b set. The majority value m occurs more
// than n/2 times, so if bit b of m is 1 the count is above n/2, and if it is 0 the count is below n/2 (the copies of
// m alone leave fewer than n/2 numbers). So bit b of the answer is 1 exactly when count[b] * 2 > n.
// One pass, 31 counters, O(31 n) time; the same memory as Boyer-Moore, a different invariant.

#include <cstdio>

static char buf[1 << 16];
static int len = 0, pos = 0;

int next_char() {
    if (pos == len) {
        len = (int)fread(buf, 1, sizeof buf, stdin);
        pos = 0;
        if (len <= 0) return -1;
    }
    return buf[pos++];
}

bool read_int(long long& x) {
    int c = next_char();
    while (c != -1 && (c < '0' || c > '9')) c = next_char();
    if (c == -1) return false;
    x = 0;
    while (c >= '0' && c <= '9') x = x * 10 + (c - '0'), c = next_char();
    return true;
}

int main() {
    long long n, x, cnt[31] = {0};
    if (!read_int(n)) return 0;
    for (long long i = 0; i < n && read_int(x); ++i)
        for (int b = 0; b < 31; ++b) cnt[b] += (x >> b) & 1;
    long long ans = 0;
    for (int b = 0; b < 31; ++b)
        if (cnt[b] * 2 > n) ans |= 1LL << b;
    printf("%lld\n", ans);
    return 0;
}
