// Stress test for persistent-treap-list-sum.cpp.
// 1. Random merge / split / split_back on many versions against plain vectors; after every operation the new roots
//    are checked (in-order, size, sum, size and sum of every node). At the end EVERY version is read again and must
//    equal its vector: an operation that wrote into an old node fails here.
// 2. Self-merge: a 1000-element list merged with itself 60 times (size 2^69.97) must keep height at most
//    3 * log2(size) + 20 (stored priorities reach depth 131092 after 17 doublings and crash).
// 3. Saturated sizes: 100 more doublings; head / last element and sums are still exact.
#define main template_demo_main
#include "persistent-treap-list-sum.cpp"
#undef main

#include <algorithm>
#include <cassert>
#include <cmath>
#include <cstdio>
#include <unordered_map>

static long long modsum(const vector<int>& a) {
    long long s = 0;
    for (int x : a) s = (s + x) % PersistentTreapList::MOD;
    return s;
}

// height of the DAG below v, memoized by node id (nodes never change, so a memo stays valid)
static int height(const PersistentTreapList& pt, int v, unordered_map<int, int>& memo) {
    if (!v) return 0;
    auto it = memo.find(v);
    if (it != memo.end()) return it->second;
    int h = 1 + max(height(pt, pt.t[v].left, memo), height(pt, pt.t[v].right, memo));
    memo[v] = h;
    return h;
}

// every node below v: size and sum agree with its children (memoized, so shared subtrees are checked once)
static void check_nodes(const PersistentTreapList& pt, int v, unordered_map<int, int>& seen) {
    if (!v || seen.count(v)) return;
    seen[v] = 1;
    const auto& x = pt.t[v];
    check_nodes(pt, x.left, seen);
    check_nodes(pt, x.right, seen);
    uint64_t s = 1 + pt.t[x.left].size + pt.t[x.right].size;
    assert(x.size == min(s, PersistentTreapList::CAP));
    assert(x.sum == (0LL + x.value + pt.t[x.left].sum + pt.t[x.right].sum) % PersistentTreapList::MOD);
}

int main() {
    mt19937_64 rng(7);
    // 1. random operations against vectors
    for (int round = 0; round < 300; ++round) {
        PersistentTreapList pt;
        vector<int> roots;
        vector<vector<int>> lists;
        int n = 1 + int(rng() % 6);
        for (int i = 0; i < n; ++i) {
            long long x = (long long)(rng() % 2000000000ULL) - 1000000000LL;
            roots.push_back(pt.make(x));
            lists.push_back({int(((x % PersistentTreapList::MOD) + PersistentTreapList::MOD) % PersistentTreapList::MOD)});
        }
        roots.push_back(0);
        lists.push_back({});  // the empty list is a version too
        unordered_map<int, int> seen;
        auto verify = [&](int r, const vector<int>& want) {
            assert(pt.to_vector(r) == want);
            assert(pt.size(r) == want.size());
            assert(pt.sum(r) == modsum(want));
            check_nodes(pt, r, seen);
        };
        int ops = 1 + int(rng() % 60);
        for (int op = 0; op < ops; ++op) {
            int i = int(rng() % roots.size());
            int kind = int(rng() % 3);
            if (kind == 0 && lists[i].size() > 300) kind = 1 + int(rng() % 2);  // keep the vectors small
            if (kind == 0) {
                int j = int(rng() % roots.size());
                if (rng() % 4 == 0) j = i;  // self-merge
                vector<int> c = lists[i];
                c.insert(c.end(), lists[j].begin(), lists[j].end());
                roots.push_back(pt.merge(roots[i], roots[j]));
                lists.push_back(c);
                verify(roots.back(), c);
            } else {
                uint64_t k = rng() % (lists[i].size() + 1);
                auto [a, b] = kind == 1 ? pt.split(roots[i], k) : pt.split_back(roots[i], k);
                size_t cut = kind == 1 ? k : lists[i].size() - k;
                vector<int> L(lists[i].begin(), lists[i].begin() + cut), R(lists[i].begin() + cut, lists[i].end());
                roots.push_back(a), lists.push_back(L), verify(a, L);
                roots.push_back(b), lists.push_back(R), verify(b, R);
            }
        }
        for (size_t v = 0; v < roots.size(); ++v) assert(pt.to_vector(roots[v]) == lists[v]);  // old versions intact
    }

    // 2. self-merge keeps the depth logarithmic in the size
    {
        PersistentTreapList pt;
        int r = 0;
        long long s = 0;
        for (int i = 1; i <= 1000; ++i) r = pt.merge(r, pt.make(i)), s += i;
        double log2size = log2(1000.0);
        int worst = 0;
        for (int d = 1; d <= 60; ++d) {
            r = pt.merge(r, r);
            log2size += 1;
            unordered_map<int, int> memo;
            int h = height(pt, r, memo);
            worst = max(worst, h);
            assert(h <= 3 * log2size + 20);
        }
        // the first and last elements of 1..1000 doubled 60 times
        auto [a, rest] = pt.split(r, 1);
        auto [init, z] = pt.split_back(r, 1);
        assert(pt.to_vector(a) == vector<int>{1});
        assert(pt.to_vector(z) == vector<int>{1000});
        (void)rest, (void)init;
        long long want = s % PersistentTreapList::MOD;
        for (int d = 0; d < 60; ++d) want = want * 2 % PersistentTreapList::MOD;
        assert(pt.sum(r) == want);
        printf("self-merge: height %d after 60 doublings of a 1000-list (log2 size %.2f), %zu nodes\n", worst, log2size,
               pt.node_count());

        // 3. 100 more doublings: sizes saturate, cuts from either end stay exact
        for (int d = 0; d < 100; ++d) r = pt.merge(r, r), want = want * 2 % PersistentTreapList::MOD;
        assert(pt.size(r) == PersistentTreapList::CAP);
        assert(pt.sum(r) == want);
        auto [h3, t3] = pt.split(r, 3);
        assert(pt.to_vector(h3) == (vector<int>{1, 2, 3}));
        assert(pt.sum(t3) == (want - 6 + PersistentTreapList::MOD) % PersistentTreapList::MOD);
        auto [i3, l3] = pt.split_back(r, 3);
        assert(pt.to_vector(l3) == (vector<int>{998, 999, 1000}));
        assert(pt.sum(i3) == (want - 2997 % PersistentTreapList::MOD + PersistentTreapList::MOD) % PersistentTreapList::MOD);
        unordered_map<int, int> memo;
        printf("after 160 doublings: height %d, %zu nodes\n", height(pt, r, memo), pt.node_count());
    }
    puts("persistent-treap-list-sum: all tests passed");
    return 0;
}
