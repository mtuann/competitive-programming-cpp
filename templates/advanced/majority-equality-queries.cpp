// Template: majority with equality queries only. The items are 0..n-1; the only question allowed is
//           same(i, j): "are items i and j in the same class?". Decide whether some class has more than n/2
//           items, in at most 3n/2 queries (pairing rounds, IOI 2015 Towns editorial).
// Signal: an interactive or query-limited task asks "is there a class with more than half of the items?",
//         and the classes are not labels you can read but only a "same or not" test (IOI 2015 Towns: the
//         "same side of the hub" test built from three distances).
// Assumes: same is an equivalence relation (reflexive, symmetric, transitive); n >= 0; 0-based items.
// Exposes: majority_by_equality(n, same) -> an item of the majority class, or -1 if there is none;
//          same_side(ds1, ds2, d12, r) -> the Towns test (see below).
// Guarantees (proved on the page): if a class has more than n/2 items, the candidate belongs to it, and the
//          final count decides; the number of same() calls is at most 3n/2.
// Complexity: O(n) time besides the queries; O(n) memory.
// Main trap: the odd set of a round. Throwing it away can lose the majority (M M X: drop an M, then M and X
//            cancel); it is kept as a spare and becomes the candidate when every other set dies.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/advanced/streaming-sketches/

#include <iostream>
#include <utility>
#include <vector>

using namespace std;

template <class Same>
int majority_by_equality(int n, Same same) {
    // A set is (representative, size); every set is one class, and all alive sets have the same size.
    vector<pair<int, int>> alive, out;  // out: sets that died or were set aside, each verified with one query
    for (int i = 0; i < n; ++i) alive.push_back({i, 1});
    int spare = -1;  // index in out of the last set put aside because a round had an odd number of sets
    while (alive.size() > 1) {
        if (alive.size() % 2 == 1) {
            out.push_back(alive.back());
            alive.pop_back();
            spare = (int)out.size() - 1;
        }
        vector<pair<int, int>> next;
        for (size_t i = 0; i < alive.size(); i += 2) {
            if (same(alive[i].first, alive[i + 1].first)) {
                next.push_back({alive[i].first, alive[i].second * 2});  // equal: merge
            } else {
                out.push_back(alive[i]);  // different: both die (two equal-size sets of different classes)
                out.push_back(alive[i + 1]);
            }
        }
        alive = next;
    }
    int cand, have;
    if (alive.size() == 1) {
        cand = alive[0].first, have = alive[0].second;
    } else if (spare >= 0) {  // every set died: only the last spare can still be the majority
        cand = out[spare].first, have = out[spare].second;
        out.erase(out.begin() + spare);
    } else {
        return -1;  // n == 0, or n even and everything cancelled
    }
    for (auto [rep, size] : out)
        if (same(cand, rep)) have += size;
    return 2 * have > n ? cand : -1;
}

// IOI 2015 Towns. s is one end of the diameter; m is the hub on the path from s, at distance r from s.
// x1 and x2 are small towns whose paths to s leave m in the direction away from s.
// ds1 = d(s, x1), ds2 = d(s, x2), d12 = d(x1, x2). (ds1 + ds2 - d12) / 2 is the distance from s to the point
// where the paths s -> x1 and s -> x2 split; they are in the same piece of the tree without m exactly when
// that point lies beyond m.
bool same_side(long long ds1, long long ds2, long long d12, long long r) { return ds1 + ds2 - d12 > 2 * r; }

int main() {
    // Input: n, then the class of each item. Output: an item of the majority class (or -1) and the queries used.
    int n;
    cin >> n;
    vector<int> cls(n);
    for (int& c : cls) cin >> c;
    int queries = 0;
    int ans = majority_by_equality(n, [&](int i, int j) { ++queries; return cls[i] == cls[j]; });
    cout << ans << ' ' << queries << '\n';
    return 0;
}
