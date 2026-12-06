// Problem: P6240 好吃的题目 (0/1 knapsack on a range)
// Judge: Luogu
// Source URL: https://www.luogu.com.cn/problem/P6240
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/divide-and-conquer-over-array/tastyproblem/
// Idea: divide and conquer over the array. A node [lo, hi] with mid = (lo + hi) / 2 builds, for every
// i <= mid, the knapsack row of items i..mid (suffixes that end at mid) and, for every j > mid, the row of
// items mid+1..j (prefixes that start after mid). A query (l, r, t) with l <= mid <= r is answered here by
// max over c of L[l][c] + R[r][t - c]; the others go down to the half that contains them.
// Row: dp[c] = best total taste with total heat <= c, c = 0..200 (non-decreasing in c).
// Convention: items 1..n, queries [l, r] inclusive and 1-based as read, query ids 0..m-1 in input order.
// Complexity: O(n log n * T + m * (log n + T)) time with T = 200 (about 1.7e8 steps at the limits);
// one row per position, reused by every node: (n + 2) * 201 ints = 32 MB.
// Answers fit in int: at most 200 items (heat >= 1, t <= 200), taste <= 1e7, so <= 2e9 < 2^31 - 1.

#include <algorithm>
#include <cstdio>
#include <vector>

using namespace std;

const int T = 200;
int n, m;
vector<int> h, w, ql, qr, qt, ans;
vector<int> st;  // st[i * (T + 1) + c]: the row of position i in the current node

int* row(int i) { return &st[(size_t)i * (T + 1)]; }

// dst = src plus item i (0/1 knapsack, capacities downwards so the item is used at most once)
void add_item(int* dst, const int* src, int i) {
    if (dst != src) copy(src, src + T + 1, dst);
    for (int c = T; c >= h[i]; --c) dst[c] = max(dst[c], dst[c - h[i]] + w[i]);
}

void solve(int lo, int hi, vector<int>& ids) {
    if (ids.empty()) return;  // no query here: skip the whole subtree
    int mid = (lo + hi) / 2;
    fill(row(mid), row(mid) + T + 1, 0);
    add_item(row(mid), row(mid), mid);                               // L[mid] = item mid
    for (int i = mid - 1; i >= lo; --i) add_item(row(i), row(i + 1), i);  // L[i] = L[i + 1] + item i
    if (mid + 1 <= hi) {
        fill(row(mid + 1), row(mid + 1) + T + 1, 0);
        add_item(row(mid + 1), row(mid + 1), mid + 1);                   // R[mid + 1] = item mid + 1
        for (int j = mid + 2; j <= hi; ++j) add_item(row(j), row(j - 1), j);  // R[j] = R[j - 1] + item j
    }
    vector<int> left_ids, right_ids;
    for (int id : ids) {
        if (qr[id] < mid) left_ids.push_back(id);
        else if (ql[id] > mid) right_ids.push_back(id);
        else if (qr[id] == mid) ans[id] = row(ql[id])[qt[id]];  // empty right part
        else {
            const int *L = row(ql[id]), *R = row(qr[id]);
            int t = qt[id], best = 0;
            for (int c = 0; c <= t; ++c) best = max(best, L[c] + R[t - c]);
            ans[id] = best;
        }
    }
    vector<int>().swap(ids);  // free the parent's list before going down
    solve(lo, mid - 1, left_ids);
    solve(mid + 1, hi, right_ids);
}

int main() {
    if (scanf("%d %d", &n, &m) != 2) return 0;
    h.assign(n + 2, 0), w.assign(n + 2, 0);
    for (int i = 1; i <= n; ++i) scanf("%d", &h[i]);
    for (int i = 1; i <= n; ++i) scanf("%d", &w[i]);
    ql.resize(m), qr.resize(m), qt.resize(m), ans.assign(m, 0);
    for (int j = 0; j < m; ++j) scanf("%d %d %d", &ql[j], &qr[j], &qt[j]);
    st.assign((size_t)(n + 2) * (T + 1), 0);
    vector<int> ids(m);
    for (int j = 0; j < m; ++j) ids[j] = j;
    solve(1, n, ids);
    vector<char> out;
    out.reserve((size_t)m * 11);
    char buf[16];
    for (int j = 0; j < m; ++j) {
        int len = snprintf(buf, sizeof buf, "%d\n", ans[j]);
        out.insert(out.end(), buf, buf + len);
    }
    fwrite(out.data(), 1, out.size(), stdout);
    return 0;
}
