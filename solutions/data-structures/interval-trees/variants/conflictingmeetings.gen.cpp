// Test generator for Conflicting Meetings: q <= 2*10^5 operations "+ l r", "- l r", "? l r" with
// 0 <= l < r <= 10^9; "+" adds a meeting not in the set, "-" removes one that is.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  q 1..30, coordinates in 0..10 (many touching and nested meetings), half of the operations adds
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    q = 2*10^5; by seed % 3: random adds, removes and queries over [0, 10^9];
//          meetings added in increasing order of l (a path for an unbalanced BST) with queries that just miss;
//          one huge meeting [0, 10^9) plus many short ones, removed and re-added, queries everywhere
// Edge cases:
//   1. the sample
//   2. a query on an empty set
//   3. touching endpoints: [1, 3) and [3, 5) against [3, 3 + 1) and [0, 1)
//   4. nested meetings: the answer is the smallest (l, r), not the shortest
//   5. equal left ends: [2, 9), [2, 4), [2, 6): the smallest r wins
//   6. remove and re-add the same meeting, query in between
//   7. coordinates 0 and 10^9
//   8. the overlap is only in the right subtree of a meeting that ends before the query
//   9. a left subtree whose max_r equals ql exactly (it must not be entered: [4, 8) only touches [8, 10))
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <random>
#include <set>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }
struct Op { char c; long long l, r; };

void print(const vector<Op> &ops) {
    string out = to_string(ops.size()) + "\n";
    for (auto &o : ops) out += string(1, o.c) + " " + to_string(o.l) + " " + to_string(o.r) + "\n";
    fputs(out.c_str(), stdout);
}

bool edge(int c) {
    switch (c) {
        case 1: print({{'+', 5, 10}, {'+', 1, 3}, {'+', 8, 12}, {'?', 6, 9}, {'?', 12, 15}, {'-', 5, 10}, {'?', 6, 9}}); break;
        case 2: print({{'?', 0, 1000000000}}); break;
        case 3: print({{'+', 1, 3}, {'+', 3, 5}, {'?', 3, 4}, {'?', 0, 1}, {'?', 5, 6}, {'?', 2, 3}}); break;
        case 4: print({{'+', 0, 100}, {'+', 10, 20}, {'+', 12, 13}, {'?', 12, 13}, {'-', 0, 100}, {'?', 12, 13}, {'?', 13, 15}}); break;
        case 5: print({{'+', 2, 9}, {'+', 2, 4}, {'+', 2, 6}, {'?', 5, 7}, {'?', 3, 4}, {'?', 8, 9}}); break;
        case 6: print({{'+', 4, 8}, {'?', 5, 6}, {'-', 4, 8}, {'?', 5, 6}, {'+', 4, 8}, {'?', 5, 6}}); break;
        case 7: print({{'+', 0, 1}, {'+', 999999999, 1000000000}, {'?', 0, 1000000000}, {'?', 1, 999999999}, {'?', 999999999, 1000000000}}); break;
        case 8: print({{'+', 1, 2}, {'+', 3, 4}, {'+', 5, 30}, {'+', 6, 7}, {'+', 8, 9}, {'?', 20, 25}, {'?', 4, 5}, {'?', 7, 8}}); break;
        case 9: print({{'+', 7, 9}, {'+', 5, 6}, {'+', 4, 8}, {'+', 0, 5}, {'?', 8, 10}}); break;
        default: return false;
    }
    return true;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<Op> ops;
    set<pair<long long, long long>> s;
    auto add = [&](long long l, long long r) {
        if (s.insert({l, r}).second) ops.push_back({'+', l, r});
    };
    auto remove_random = [&]() {
        auto it = s.begin();
        advance(it, rng() % s.size());  // fine for small sets; max shapes remove the newest instead
        ops.push_back({'-', it->first, it->second});
        s.erase(it);
    };
    if (mode == "max") {
        int q = 200000, kind = seed % 3;
        const long long C = 1000000000;
        if (kind == 0) {
            vector<pair<long long, long long>> live;
            while ((int)ops.size() < q) {
                int t = rng() % 3;
                if (t == 0 || live.empty()) {
                    long long l = rnd(0, C - 1), r = min(C, l + rnd(1, 2000000));
                    if (s.insert({l, r}).second) ops.push_back({'+', l, r}), live.push_back({l, r});
                } else if (t == 1) {
                    swap(live[rng() % live.size()], live.back());
                    auto v = live.back();
                    live.pop_back(), s.erase(v);
                    ops.push_back({'-', v.first, v.second});
                } else {
                    long long l = rnd(0, C - 1);
                    ops.push_back({'?', l, min(C, l + rnd(1, 1000))});
                }
            }
        } else if (kind == 1) {
            for (int i = 0; i < q / 2; ++i) ops.push_back({'+', 4LL * i, 4LL * i + 2});
            for (int i = 0; (int)ops.size() < q; ++i) ops.push_back({'?', 4LL * (i % (q / 2)) + 2, 4LL * (i % (q / 2)) + 4});
        } else {
            ops.push_back({'+', 0, C});
            for (int i = 0; i < q / 2; ++i) ops.push_back({'+', 1 + 3LL * i, 2 + 3LL * i});
            for (int i = 0; (int)ops.size() < q; ++i) {
                if (i % 4 == 0) ops.push_back({'-', 0, C});
                else if (i % 4 == 2) ops.push_back({'+', 0, C});
                else {
                    long long l = rnd(0, C - 1);
                    ops.push_back({'?', l, l + 1});
                }
            }
        }
        ops.resize(q);
        print(ops);
        return 0;
    }
    int q = (int)rnd(1, 30);
    while ((int)ops.size() < q) {
        int t = rng() % 4;
        if (t <= 1) {
            long long l = rnd(0, 9), r = rnd(l + 1, 10);
            add(l, r);
        } else if (t == 2 && !s.empty()) {
            remove_random();
        } else {
            long long l = rnd(0, 9), r = rnd(l + 1, 10);
            ops.push_back({'?', l, r});
        }
    }
    print(ops);
    return 0;
}
