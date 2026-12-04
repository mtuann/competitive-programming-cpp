// Problem: yyy loves Maths VI (mode)
// Judge: Luogu
// Source URL: https://www.luogu.com.cn/problem/P2397
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/advanced/streaming-sketches/majorityvote/
// Limits (checked against the saved statement 2026-12-03): 1 <= n <= 2*10^6 + 1, 1 <= a_i < 2^31, a value occurring
// more than n/2 times is guaranteed; time 1 s, memory 5 MB (2*10^6 ints alone would take 8 MB).
// Boyer-Moore majority vote in one pass and O(1) memory; input read through a 64 KB buffer.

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
    long long n, x, cand = 0, cnt = 0;
    if (!read_int(n)) return 0;
    for (long long i = 0; i < n && read_int(x); ++i) {
        if (cnt == 0) cand = x, cnt = 1;
        else if (cand == x) ++cnt;
        else --cnt;
    }
    printf("%lld\n", cand);
    return 0;
}
