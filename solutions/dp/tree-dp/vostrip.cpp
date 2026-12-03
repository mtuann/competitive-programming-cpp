#include <algorithm>
#include <cstdio>
#include <iostream>
#include <vector>

using namespace std;

/*
Problem: VOSTRIP - VOSTRIP
Judge: VNOJ
URL: https://oj.vnoi.info/problem/vostrip
Mirror: https://oj.vnoi.info/problem/vostrip
Topic: Trees, path decomposition

Key idea:
- each edge weight is how many path-copies must use that edge
- at a vertex, copies from incident edges can be paired only across two different edges
- minimum unmatched endpoints left at a vertex is:
    max(sum_incident % 2, 2 * max_incident - sum_incident)
- total minimum number of paths is half of the sum of those leftovers
- input is up to 10^6 lines (about 27 MB) under a 1 s limit, so it is read with fread
*/

namespace {

char buf[1 << 16];
size_t buf_len = 0, buf_pos = 0;

int read_char() {
    if (buf_pos == buf_len) {
        buf_len = fread(buf, 1, sizeof(buf), stdin);
        buf_pos = 0;
        if (buf_len == 0) return -1;
    }
    return buf[buf_pos++];
}

long long read_ll() {
    int c = read_char();
    while (c != -1 && (c < '0' || c > '9')) c = read_char();
    long long x = 0;
    while (c >= '0' && c <= '9') {
        x = x * 10 + (c - '0');
        c = read_char();
    }
    return x;
}

}  // namespace

int main() {
    int n = static_cast<int>(read_ll());

    vector<long long> sum_incident(n + 1, 0);
    vector<long long> max_incident(n + 1, 0);

    for (int i = 0; i < n - 1; ++i) {
        int u = static_cast<int>(read_ll());
        int v = static_cast<int>(read_ll());
        long long w = read_ll();

        sum_incident[u] += w;
        sum_incident[v] += w;
        max_incident[u] = max(max_incident[u], w);
        max_incident[v] = max(max_incident[v], w);
    }

    long long endpoint_sum = 0;
    for (int u = 1; u <= n; ++u) {
        long long need = max(sum_incident[u] & 1LL, 2LL * max_incident[u] - sum_incident[u]);
        endpoint_sum += need;
    }

    cout << (endpoint_sum / 2) << '\n';
    return 0;
}
