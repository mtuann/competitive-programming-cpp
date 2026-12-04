// Problem: It's Mooin' Time (USACO 2024 December, Platinum, problem 2)
// Judge: USACO
// Source URL: https://usaco.org/index.php?page=viewproblem2&cpid=1453
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/dp/monge-smawk/itsmoointime/
// Topic: merging convex answer sequences (min-plus convolution of convex arrays) inside divide and conquer
// Idea: B[s] = cost to turn the window s..s+L-1 into M O..O (s = 0..N-L). The answer for k is
//   f(k) = min cost of k window starts with pairwise distance >= L (costs are >= 0, so "at least k" = "exactly k").
//   f is convex in k (exchange proof on the topic page), and so is the same function on any range of starts
//   with a few starts forbidden at each end. Divide and conquer on the range of starts: dp[x][y] = the answer
//   sequence of the range with its first x and last y starts forbidden (0 <= x, y <= L - 1). A pick at the left
//   half's end and one at the right half's start must be >= L apart; with j = 0..L-1 the pair
//   (left forbids j at its right end, right forbids L - 1 - j at its left end) covers every valid way, so
//   dp[x][y] = pointwise min over j of merge(left[x][j], right[L-1-j][y]), where merge is the min-plus
//   convolution of two convex sequences: walk both difference lists in increasing order, O(length).
// Convention: 0-based starts, a range [l, r) of starts; an answer sequence s has s[k] = best cost with k picks.
// Complexity: O(L^2 N log N) (L^2 states, L merges each, sequences of length about len / L); N <= 3 * 10^5.
//   Costs reach 3 * 10^5 * 10^8 = 3 * 10^13: long long.

#include <algorithm>
#include <array>
#include <climits>
#include <iostream>
#include <string>
#include <vector>

using namespace std;
using Seq = vector<long long>;

int L;
vector<long long> B;

// a, b convex: out[k] = min(out[k], (a (min,+) b)[k]) for every k, out grown with LLONG_MAX (= no value yet)
void merge_into(Seq &out, const Seq &a, const Seq &b) {
    size_t need = a.size() + b.size() - 1;
    if (out.size() < need) out.resize(need, LLONG_MAX);
    size_t i = 0, j = 0;
    long long cur = a[0] + b[0];
    for (size_t k = 0;; ++k) {
        out[k] = min(out[k], cur);
        bool canA = i + 1 < a.size(), canB = j + 1 < b.size();
        if (!canA && !canB) break;
        if (canA && (!canB || a[i + 1] - a[i] <= b[j + 1] - b[j])) cur += a[i + 1] - a[i], ++i;
        else cur += b[j + 1] - b[j], ++j;
    }
}

using Info = array<array<Seq, 3>, 3>;  // dp[x][y], x, y < L <= 3

Info solve(int l, int r) {
    Info res;
    if (r - l == 1) {
        for (int x = 0; x < L; ++x)
            for (int y = 0; y < L; ++y) res[x][y] = (x == 0 && y == 0) ? Seq{0, B[l]} : Seq{0};
        return res;
    }
    int m = (l + r) / 2, lenL = m - l, lenR = r - m;
    Info A = solve(l, m), C = solve(m, r);
    for (int x = 0; x < L; ++x)
        for (int y = 0; y < L; ++y) {
            if (x >= lenL) res[x][y] = C[x - lenL][y];       // the whole left half is forbidden
            else if (y >= lenR) res[x][y] = A[x][y - lenR];  // the whole right half is forbidden
            else
                for (int j = 0; j < L; ++j) merge_into(res[x][y], A[x][j], C[L - 1 - j][y]);
        }
    return res;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int N;
    cin >> L >> N;
    string S;
    cin >> S;
    vector<long long> c(N);
    for (auto &v : c) cin >> v;
    B.assign(N - L + 1, 0);
    for (int s = 0; s + L <= N; ++s)
        for (int t = 0; t < L; ++t)
            if (S[s + t] != (t == 0 ? 'M' : 'O')) B[s] += c[s + t];
    Seq ans = solve(0, N - L + 1)[0][0];
    string out;
    for (int k = 1; k <= N / L; ++k) out += to_string(ans[k]) + '\n';
    cout << out;
    return 0;
}
