// Problem: P4331 [BalticOI 2004] Sequence (Day1)
// Judge: Luogu
// Source URL: https://www.luogu.com.cn/problem/P4331
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/pairing-leftist-heap/sequence/
// Idea: slope trick with one max-heap. Shift u_i = t_i - i so that "z strictly increasing" becomes "w non-decreasing"
// (w_i = z_i - i). For i = 1..n: push u_i; if the heap top exceeds u_i, the cost grows by top - u_i, pop the top
// and push u_i again. After step i the top, opt[i], is an optimal value for w_i given w_1..w_i. A backward pass
// w_n = opt[n], w_i = min(opt[i], w_{i+1}) turns the opt values into one non-decreasing optimal w.
// Complexity: O(n log n) time, O(n) memory. Cost up to about 2e15: long long.

#include <algorithm>
#include <cstdio>
#include <queue>
#include <string>
#include <vector>

using namespace std;

static char buf[1 << 25];
int bufpos = 0, buflen = 0;
long long read_ll() {
    while (bufpos < buflen && (buf[bufpos] < '0' || buf[bufpos] > '9') && buf[bufpos] != '-') ++bufpos;
    bool neg = false;
    if (bufpos < buflen && buf[bufpos] == '-') neg = true, ++bufpos;
    long long x = 0;
    while (bufpos < buflen && buf[bufpos] >= '0' && buf[bufpos] <= '9') x = x * 10 + (buf[bufpos++] - '0');
    return neg ? -x : x;
}

int main() {
    buflen = (int)fread(buf, 1, sizeof(buf), stdin);
    int n = (int)read_ll();
    vector<long long> opt(n + 1);
    priority_queue<long long> pq;
    long long cost = 0;
    for (int i = 1; i <= n; ++i) {
        long long u = read_ll() - i;
        pq.push(u);
        if (pq.top() > u) {
            cost += pq.top() - u;
            pq.pop();
            pq.push(u);
        }
        opt[i] = pq.top();
    }
    for (int i = n - 1; i >= 1; --i) opt[i] = min(opt[i], opt[i + 1]);

    string out;
    out.reserve((size_t)n * 12 + 32);
    out += to_string(cost) + '\n';
    for (int i = 1; i <= n; ++i) {
        out += to_string(opt[i] + i);
        out += '\n';
    }
    fwrite(out.data(), 1, out.size(), stdout);
    return 0;
}
