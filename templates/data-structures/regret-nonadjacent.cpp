// Template: greedy with regret on a line - choose exactly k pairwise non-adjacent items with the smallest sum, for every k.
// Signal: pick items on a line (or gaps between sorted points) with "no two neighbours", answer for k = 1, 2, ...;
//   n up to 2e5, so an O(nk) DP is too slow.
// Assumes: items a[0..m-1] in a 0-based vector; inside, nodes are 1..m in a doubly linked list with sentinels 0 and m + 1;
//   answers for k = 1..(m + 1) / 2 (the most non-adjacent items a line of m can hold).
// Idea: take the smallest node x with neighbours l, r; then replace l, x, r by ONE node of value l + r - x (the regret item):
//   taking it later means "give x back, take l and r instead", which adds exactly l + r - x and keeps the count right.
//   A node next to a sentinel gets value INF (it can never be taken back: the end has no second neighbour).
// Exposes: min_nonadjacent(a) -> best[k - 1] = minimum sum of exactly k non-adjacent items. For a maximum, negate a and the answers.
// Complexity: O(m log m) time, O(m) memory (heap with lazy deletion + linked list).
// Main trap: forgetting the regret item (plain "take the smallest, delete its neighbours" is wrong: 5 1 5 with k = 2).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/heaps-and-ordered-sets/#greedy-with-regret-k-non-adjacent-items

#include <climits>
#include <functional>
#include <iostream>
#include <queue>
#include <utility>
#include <vector>

using namespace std;

vector<long long> min_nonadjacent(const vector<long long> &a) {
    int m = a.size();
    const long long INF = LLONG_MAX / 4;              // "cannot be taken"
    vector<long long> val(m + 2, INF);
    vector<int> L(m + 2), R(m + 2);
    vector<char> dead(m + 2, 0);
    priority_queue<pair<long long, int>, vector<pair<long long, int>>, greater<>> pq;   // (value, node), smallest on top
    for (int i = 0; i <= m + 1; ++i) L[i] = i - 1, R[i] = i + 1;
    for (int i = 1; i <= m; ++i) val[i] = a[i - 1], pq.push({val[i], i});

    vector<long long> best;
    long long total = 0;
    for (int k = 1; k <= (m + 1) / 2; ++k) {
        while (dead[pq.top().second] || pq.top().first != val[pq.top().second]) pq.pop();   // lazy deletion
        auto [v, x] = pq.top();
        pq.pop();
        total += v;                                   // take node x
        best.push_back(total);
        int l = L[x], r = R[x];
        val[x] = (val[l] == INF || val[r] == INF) ? INF : val[l] + val[r] - v;   // the regret item
        if (l >= 1) dead[l] = 1, L[x] = L[l], R[L[x]] = x;     // merge l into x
        if (r <= m) dead[r] = 1, R[x] = R[r], L[R[x]] = x;     // merge r into x
        if (val[x] != INF) pq.push({val[x], x});
    }
    return best;
}

int main() {
    // 5 1 5: k = 1 takes 1; k = 2 takes the regret item 5 + 5 - 1 = 9 (gives 1 back): 10.
    vector<long long> best = min_nonadjacent({5, 1, 5});
    for (long long b : best) cout << b << ' ';
    cout << '\n';   // 1 10
    return 0;
}
