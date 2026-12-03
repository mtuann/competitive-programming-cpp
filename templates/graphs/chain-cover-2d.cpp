// Template: Dilworth in two dimensions: the fewest chains of points ordered by (a <= a', b <= b') in O(n log n)
// Signal: "items with two parameters; one machine / pass handles a sequence where neither parameter decreases;
//         fewest passes" (Wooden Sticks), "fewest non-increasing groups" after sorting by the other key.
// Assumes: points in a 0-based vector p[0..n-1] (like the LIS page); point i comes before point j in a chain when
//          p[i].first <= p[j].first and p[i].second <= p[j].second (equal points fit in one chain).
// Exposes: ChainCover2D min_chains_2d(p) with count (= the longest sequence of points that pairwise cannot share a
//          chain = the longest strictly decreasing run of second after sorting) and chain[i] in 0..count-1.
// Complexity: O(n log n) time, O(n) memory.
// Main trap: sort ties by the second key ASCENDING; with descending ties two points with equal first keys look
//            incomparable and the count is too large.
// Demo input: n, then n pairs "a b". Demo output: the number of chains, then chain[0..n-1].
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/path-cover-dilworth/

#include <algorithm>
#include <iostream>
#include <numeric>
#include <set>
#include <utility>
#include <vector>

using namespace std;

struct ChainCover2D {
    int count = 0;
    vector<int> chain;  // chain[i] = id of the chain that takes point i
};

ChainCover2D min_chains_2d(const vector<pair<int, int>>& p) {
    int n = static_cast<int>(p.size());
    vector<int> idx(n);
    iota(idx.begin(), idx.end(), 0);
    sort(idx.begin(), idx.end(), [&](int i, int j) { return p[i] < p[j]; });  // first, then second, ascending

    ChainCover2D r;
    r.chain.assign(n, -1);
    multiset<pair<int, int>> tops;  // (second key of the chain's last point, chain id)
    for (int i : idx) {
        int b = p[i].second;
        auto it = tops.upper_bound({b, n});  // first top > b; the one before it is the largest top <= b
        if (it == tops.begin()) {
            r.chain[i] = r.count++;  // no chain can take i: open a new one
        } else {
            --it;
            r.chain[i] = it->second;
            tops.erase(it);
        }
        tops.insert({b, r.chain[i]});
    }
    return r;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    if (!(cin >> n)) return 0;
    vector<pair<int, int>> p(n);
    for (auto& [a, b] : p) cin >> a >> b;
    ChainCover2D r = min_chains_2d(p);
    cout << r.count << '\n';
    for (int i = 0; i < n; ++i) cout << r.chain[i] << (i + 1 < n ? ' ' : '\n');
    return 0;
}
