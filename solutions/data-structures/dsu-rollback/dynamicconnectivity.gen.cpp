// Test generator for CSES 2133 Dynamic Connectivity (2 <= n <= 10^5, 1 <= m, k <= 10^5, no self-loops, at most one
// edge per pair; an added edge is new, a removed edge exists).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n m k, the m edges, then k events "t a b".
//   small  2 <= n <= 7, 1 <= m, 1 <= k <= 12; events add a missing edge or remove an alive one; every edge and every
//          event is printed in a random orientation (a removal may name the edge as "b a")
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = m = k = 10^5 (m = n - 1 where a tree is needed), shape by seed % 5: 0 random graph, random events;
//          1 a path 1-2-...-n, random removals and re-adds (deep DSU trees); 2 one edge removed and re-added k times
//          (k short intervals); 3 a star, every edge removed, then re-added; 4 only additions (long intervals)
// Edge cases:
//   1. the CSES sample
//   2. n = 2: the only edge is removed ("1 2")
//   3. one edge removed and re-added three times, every removal names it reversed
//   4. an edge added and removed at once: alive in exactly one state
//   5. no removals at all: every edge alive until the end
//   6. removing an edge of a cycle (the count does not change), then a bridge (it does)
//   7. a star on 6 vertices, every edge removed (answers 1 2 3 4 5 6)
//   8. the path-compression trap: a find inside a short-lived union compresses 2 straight to 3; after the rollback a
//      compressing DSU still thinks 2 is with 3 (expected 2 1 1 1 2 1)
//   9. vertices with no edges at all (n = 6, one edge toggled)
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <map>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

struct Ev {
    int t, a, b;
};
void print(int n, const vector<pair<int, int>>& e, const vector<Ev>& ev) {
    cout << n << ' ' << e.size() << ' ' << ev.size() << '\n';
    for (auto [a, b] : e) cout << a << ' ' << b << '\n';
    for (auto x : ev) cout << x.t << ' ' << x.a << ' ' << x.b << '\n';
}

// alive edge set with O(1) random pick and O(log) removal
struct Alive {
    vector<pair<int, int>> list;
    map<pair<int, int>, int> pos;
    static pair<int, int> norm(int a, int b) { return {min(a, b), max(a, b)}; }
    bool has(int a, int b) const { return pos.count(norm(a, b)) > 0; }
    void add(int a, int b) {
        pos[norm(a, b)] = (int)list.size();
        list.push_back(norm(a, b));
    }
    void remove(int a, int b) {
        auto key = norm(a, b);
        int i = pos[key];
        pos[list.back()] = i;
        list[i] = list.back();
        list.pop_back();
        pos.erase(key);
    }
};
pair<int, int> orient(pair<int, int> e) { return rng() % 2 ? e : make_pair(e.second, e.first); }

// random events: add a missing edge with probability pAdd (or when nothing is alive), else remove an alive one
vector<Ev> random_events(int n, int k, Alive& al, int pAdd) {
    vector<Ev> ev;
    long long maxEdges = 1LL * n * (n - 1) / 2;
    for (int i = 0; i < k; ++i) {
        bool add = al.list.empty() || ((long long)al.list.size() < maxEdges && (int)rnd(1, 100) <= pAdd);
        if (add) {
            int a, b;
            do a = (int)rnd(1, n), b = (int)rnd(1, n);
            while (a == b || al.has(a, b));
            al.add(a, b);
            ev.push_back({1, a, b});
        } else {
            auto e = al.list[rnd(0, (long long)al.list.size() - 1)];
            al.remove(e.first, e.second);
            auto o = orient(e);
            ev.push_back({2, o.first, o.second});
        }
    }
    return ev;
}

bool edge(int k) {
    switch (k) {
        case 1: print(5, {{1, 4}, {2, 3}, {3, 5}}, {{1, 2, 5}, {2, 3, 5}, {1, 1, 2}}); return true;
        case 2: print(2, {{1, 2}}, {{2, 1, 2}}); return true;
        case 3: print(3, {{1, 2}}, {{2, 2, 1}, {1, 1, 2}, {2, 2, 1}, {1, 2, 1}, {2, 2, 1}, {1, 1, 2}}); return true;
        case 4: print(4, {{1, 2}}, {{1, 3, 4}, {2, 4, 3}, {1, 2, 3}}); return true;
        case 5: print(5, {{1, 2}, {4, 5}}, {{1, 2, 3}, {1, 5, 3}, {1, 1, 3}}); return true;
        case 6: print(4, {{1, 2}, {2, 3}, {3, 1}, {3, 4}}, {{2, 1, 3}, {2, 4, 3}, {2, 1, 2}}); return true;
        case 7: print(6, {{1, 2}, {1, 3}, {1, 4}, {1, 5}, {1, 6}}, {{2, 1, 2}, {2, 3, 1}, {2, 1, 4}, {2, 5, 1}, {2, 1, 6}}); return true;
        case 8:  // 2 hangs below 1; 1 is attached under 3 only in states 1..2, where find(2) runs; then 2-4 must still join
            print(5, {{1, 2}, {3, 4}, {3, 5}}, {{1, 1, 3}, {1, 2, 4}, {2, 1, 3}, {2, 2, 4}, {1, 2, 5}});
            return true;
        case 9: print(6, {{2, 5}}, {{2, 2, 5}, {1, 5, 2}, {2, 5, 2}}); return true;
    }
    return false;
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    Alive al;
    vector<pair<int, int>> init;
    vector<Ev> ev;
    if (mode == "max") {
        const int n = 100000, k = 100000;
        int shape = (int)(seed % 5);
        if (shape == 0 || shape == 4) {
            while ((int)init.size() < 100000) {
                int a = (int)rnd(1, n), b = (int)rnd(1, n);
                if (a != b && !al.has(a, b)) al.add(a, b), init.push_back({a, b});
            }
            ev = random_events(n, k, al, shape == 4 ? 101 : 50);
        } else if (shape == 1) {
            for (int i = 1; i < n; ++i) al.add(i, i + 1), init.push_back({i, i + 1});
            ev = random_events(n, k, al, 45);
        } else if (shape == 2) {
            for (int i = 1; i < n; ++i) al.add(i, i + 1), init.push_back({i, i + 1});
            int x = (int)rnd(1, n - 1);
            for (int i = 0; i < k; ++i) ev.push_back(i % 2 == 0 ? Ev{2, x + 1, x} : Ev{1, x, x + 1});
        } else {
            for (int i = 2; i <= n; ++i) init.push_back({1, i});
            for (int i = 2; i <= n && (int)ev.size() < k; ++i) ev.push_back({2, i, 1});
            for (int i = 2; i <= n && (int)ev.size() < k; ++i) ev.push_back({1, 1, i});
            ev.push_back({1, 1, 2});  // pad to k events: re-add one edge removed above (the second loop stopped at k - 1)
            ev.resize(k);
        }
        for (auto& e : init) e = orient(e);
        print(n, init, ev);
        return 0;
    }
    int n = (int)rnd(2, 7);
    long long maxEdges = 1LL * n * (n - 1) / 2;
    int m = (int)rnd(1, min<long long>(maxEdges, 6));
    while ((int)init.size() < m) {
        int a = (int)rnd(1, n), b = (int)rnd(1, n);
        if (a != b && !al.has(a, b)) al.add(a, b), init.push_back(orient({a, b}));
    }
    ev = random_events(n, (int)rnd(1, 12), al, 50);
    for (auto& x : ev) if (rng() % 2) swap(x.a, x.b);
    print(n, init, ev);
    return 0;
}
