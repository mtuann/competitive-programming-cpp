// Generator for Ordered Set (Library Checker ordered_set): ./gen <seed> [small|edge|max]
// Input: N Q, then a_0 < ... < a_{N-1} (0 <= a_i <= 1e9), then Q lines "t x" (t in 0..5, x >= 1 when t = 2).
// Edge cases (./gen k edge, k = 1..9; exit code 3 after the last):
//   1. N = 0: every query on the empty set, then one insert and the same queries
//   2. N = 1: x at 0 and 1e9 (the value bounds), k = 1, 2, 1e9 for the k-th query
//   3. duplicates: insert a present key, erase a missing key, erase twice
//   4. 300 sorted inserts (many splits with t = 16), then queries at every boundary
//   5. 300 keys, erase them all in increasing order (borrows and merges down to an empty root), queries
//   6. 300 keys, erase them in decreasing order, then reinsert in the middle
//   7. 400 keys erased in a scattered order (multiples of 32 and 34 first), k-th and rank checked often
//   8. all queries rank / k-th on a set that grows and shrinks around one key (root split and shrink)
//   9. 6000 keys (three levels with t = 16), 5000 erased in random order with queries: borrows and
//      merges between internal nodes, where child pointers move too
// Max: N = Q = 5e5 in four shapes by seed: random keys and queries; increasing inserts (one query in ten);
//   build 5e5 then erase every key (merge-heavy); keys in a range of 2000 (heavy duplicates) with mixed queries.
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <random>
#include <set>
#include <string>
#include <vector>

using namespace std;

mt19937_64 rng;
const int AMAX = 1000000000;

void print(const vector<int>& a, const vector<pair<int, int>>& qs) {
    printf("%d %d\n", (int)a.size(), (int)qs.size());
    for (size_t i = 0; i < a.size(); i++) printf("%d%c", a[i], i + 1 == a.size() ? '\n' : ' ');
    if (a.empty()) printf("\n");
    for (auto& [t, x] : qs) printf("%d %d\n", t, x);
}

void all_queries(vector<pair<int, int>>& qs, int x, int k) {
    qs.push_back({2, k});
    for (int t = 3; t <= 5; t++) qs.push_back({t, x});
}

int main(int argc, char** argv) {
    unsigned long long seed = argc > 1 ? strtoull(argv[1], 0, 10) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    vector<int> a;
    vector<pair<int, int>> qs;
    if (mode == "edge") {
        if (seed == 1) {
            all_queries(qs, 0, 1);
            all_queries(qs, AMAX, 1);
            qs.push_back({1, 5});
            qs.push_back({0, 5});
            all_queries(qs, 4, 1);
            all_queries(qs, 5, 2);
            all_queries(qs, 6, 1);
        } else if (seed == 2) {
            a = {AMAX};
            for (int x : {0, AMAX - 1, AMAX}) all_queries(qs, x, 1);
            qs.push_back({2, 2});
            qs.push_back({2, AMAX});
            qs.push_back({0, 0});
            for (int x : {0, 1, AMAX}) all_queries(qs, x, 2);
        } else if (seed == 3) {
            a = {3, 7};
            qs = {{0, 3}, {3, 7}, {1, 5}, {3, 7}, {1, 7}, {1, 7}, {3, 7}, {5, 4}, {4, 6}, {2, 2}, {2, 1}};
        } else if (seed == 4) {
            for (int i = 1; i <= 300; i++) qs.push_back({0, 10 * i});
            for (int i = 0; i <= 302; i += 7) all_queries(qs, 10 * i, i == 0 ? 1 : i);
            for (int i = 1; i <= 300; i += 13) all_queries(qs, 10 * i - 1, i);
        } else if (seed == 5 || seed == 6) {
            for (int i = 1; i <= 300; i++) a.push_back(i);
            for (int i = 1; i <= 300; i++) {
                int x = seed == 5 ? i : 301 - i;
                qs.push_back({1, x});
                if (i % 17 == 0) all_queries(qs, 150, 1 + i % 50);
            }
            all_queries(qs, 150, 1);
            if (seed == 6)
                for (int i = 140; i <= 160; i++) qs.push_back({0, i}), all_queries(qs, i, i - 139);
        } else if (seed == 7) {
            for (int i = 1; i <= 400; i++) a.push_back(2 * i);
            vector<int> order;
            for (int i = 1; i <= 400; i++) order.push_back(2 * i);
            // separators of a t = 16 tree sit at multiples of 32 or so: erase those first, then the rest
            stable_partition(order.begin(), order.end(), [](int x) { return x % 32 == 0 || x % 34 == 0; });
            for (int x : order) {
                qs.push_back({1, x});
                if (x % 3 == 0) all_queries(qs, x, 1 + x % 37);
            }
        } else if (seed == 8) {
            for (int r = 0; r < 4; r++) {
                for (int i = 1; i <= 40; i++) qs.push_back({0, 1000 + i}), all_queries(qs, 1000 + i, i);
                for (int i = 1; i <= 40; i++) qs.push_back({1, 1000 + i}), all_queries(qs, 1020, 1);
            }
        } else if (seed == 9) {
            for (int i = 0; i < 6000; i++) a.push_back(3 * i);
            vector<int> order = a;
            shuffle(order.begin(), order.end(), rng);
            for (int i = 0; i < 5000; i++) {
                qs.push_back({1, order[i]});
                if (i % 50 == 0) all_queries(qs, (int)(rng() % 18000), 1 + (int)(rng() % (6000 - i)));
            }
        } else {
            return 3;
        }
        print(a, qs);
        return 0;
    }
    if (mode == "max") {
        int n = 500000, q = 500000, shape = (int)(seed % 4);
        if (shape == 0 || shape == 2) {
            set<int> s;
            while ((int)s.size() < n) s.insert((int)(rng() % (AMAX + 1)));
            a.assign(s.begin(), s.end());
        }
        if (shape == 3) {
            for (int i = 0; i < 1000; i++) a.push_back(2 * i);
            n = 1000;
        }
        for (int i = 0; i < q; i++) {
            int t, x;
            if (shape == 0) {
                t = (int)(rng() % 6);
                x = t == 2 ? 1 + (int)(rng() % (n + 10)) : (int)(rng() % (AMAX + 1));
            } else if (shape == 1) {  // increasing inserts, one query in ten
                t = i % 10 == 9 ? 2 + (int)(rng() % 4) : 0;
                x = t == 2 ? 1 + (int)(rng() % (i + 1)) : i;
            } else if (shape == 2) {  // erase every key in increasing order, one query in ten
                t = i % 10 == 9 ? 2 + (int)(rng() % 4) : 1;
                x = t == 2 ? 1 + (int)(rng() % 1000) : a[i];
            } else {
                t = (int)(rng() % 6);
                x = t == 2 ? 1 + (int)(rng() % 2100) : (int)(rng() % 2000);
            }
            qs.push_back({t, x});
        }
        print(a, qs);
        return 0;
    }
    int range = 1 + (int)(rng() % 40), n = (int)(rng() % 8), q = 1 + (int)(rng() % 25);
    set<int> s;
    for (int i = 0; i < n; i++) s.insert((int)(rng() % range));
    a.assign(s.begin(), s.end());
    for (int i = 0; i < q; i++) {
        int t = (int)(rng() % 6);
        int x = t == 2 ? 1 + (int)(rng() % 12) : (int)(rng() % (range + 2));
        qs.push_back({t, x});
    }
    print(a, qs);
    return 0;
}
