// Problem: Conflicting Meetings (repo benchmark for the interval tree)
// Judge: Repo benchmark
// Source URL: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/interval-trees/
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/interval-trees/conflictingmeetings/
// Idea: offline. Every meeting that is ever added appears in the input, so sort the distinct (l, r) keys once and
// keep a max segment tree over their ranks: value = r while the meeting is stored, -1 otherwise. A query [ql, qr)
// wants the smallest key with l < qr and r > ql: the keys with l < qr are a prefix [0, bound) of the ranks, and the
// first rank in it whose value exceeds ql is found by one descent (leftmost index with value > ql).
// Complexity: O(q log q) time, O(q) memory.

#include <algorithm>
#include <cstdio>
#include <string>
#include <utility>
#include <vector>

using namespace std;

int sz;
vector<long long> mx;  // max over the node's ranks of the stored r (or -1)

void update(int pos, long long val) {
    pos += sz;
    mx[pos] = val;
    for (pos >>= 1; pos; pos >>= 1) mx[pos] = max(mx[2 * pos], mx[2 * pos + 1]);
}

// leftmost index in [0, bound) with value > x, or -1
int first_greater(int node, int nl, int nr, int bound, long long x) {
    if (nl >= bound || mx[node] <= x) return -1;
    if (nr - nl == 1) return nl;
    int mid = (nl + nr) / 2;
    int res = first_greater(2 * node, nl, mid, bound, x);
    if (res != -1) return res;
    return first_greater(2 * node + 1, mid, nr, bound, x);
}

int main() {
    int q;
    if (scanf("%d", &q) != 1) return 0;
    vector<char> op(q);
    vector<long long> L(q), R(q);
    vector<pair<long long, long long>> keys;
    for (int i = 0; i < q; ++i) {
        char s[2];
        scanf("%1s %lld %lld", s, &L[i], &R[i]);
        op[i] = s[0];
        if (op[i] == '+') keys.push_back({L[i], R[i]});
    }
    sort(keys.begin(), keys.end());
    keys.erase(unique(keys.begin(), keys.end()), keys.end());
    int m = max<int>(1, keys.size());
    sz = 1;
    while (sz < m) sz <<= 1;
    mx.assign(2 * sz, -1);

    string out;
    for (int i = 0; i < q; ++i) {
        if (op[i] == '+' || op[i] == '-') {
            int k = lower_bound(keys.begin(), keys.end(), make_pair(L[i], R[i])) - keys.begin();
            update(k, op[i] == '+' ? R[i] : -1);
        } else {
            // keys with l < qr: ranks [0, bound)
            int bound = lower_bound(keys.begin(), keys.end(), make_pair(R[i], -1LL)) - keys.begin();
            int k = first_greater(1, 0, sz, bound, L[i]);
            if (k == -1) out += "-1\n";
            else out += to_string(keys[k].first) + ' ' + to_string(keys[k].second) + '\n';
        }
    }
    fputs(out.c_str(), stdout);
    return 0;
}
