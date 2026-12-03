// Template: skip list ordered set of distinct long long keys, array-based, coin-flip heights (p = 1/2).
// Signal: an ordered set (insert, erase, contains, nearest key) you write yourself: no std::set at hand (an
//   interview, a "design a skiplist" task, another language), or the base of the indexable skip list.
//   In a C++ contest, std::set does the same with less risk.
// Assumes: keys are distinct (insert of a present key returns false). Node 0 is the head, next = 0 means
//   "no node"; erased nodes are not reused, so memory grows with the number of inserts.
// Exposes: SkipList s(seed); s.insert(x), s.erase(x) -> bool; s.contains(x); s.ceil(x) -> node of the
//   smallest key >= x, s.floor(x) -> node of the largest key <= x (0 if none); s.key[v]; s.size().
// Complexity: expected O(log n) per operation: about 2 log2 n key comparisons for p = 1/2; expected 2 next
//   links per key. The bounds are over the coin flips, for every input: seed with the clock.
// Main trap: update[l] must be the last node with key < x on EVERY level l < h(new node); levels above the
//   current top start at the head.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/skip-lists/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/skip-lists/skiplistdictionary/

#include <chrono>
#include <cstdint>
#include <iostream>
#include <random>
#include <vector>

using namespace std;

struct SkipList {
    static constexpr int MAXH = 32;              // heights 1..MAXH; P(height >= k) = 2^-(k-1)
    vector<long long> key{0};
    vector<int> h{MAXH}, base{0}, nxt = vector<int>(MAXH, 0);  // links of v: nxt[base[v] .. base[v] + h[v] - 1]
    int top = 1, cnt = 0;                        // levels 0..top-1 are in use
    mt19937_64 rng;

    explicit SkipList(uint64_t seed = chrono::steady_clock::now().time_since_epoch().count()) : rng(seed) {}

    int& next(int v, int l) { return nxt[base[v] + l]; }
    int size() const { return cnt; }

    int find_prev(long long x, int* upd) {       // the last node with key < x, on every level (0 = head)
        int v = 0;
        for (int l = top - 1; l >= 0; --l) {
            while (next(v, l) && key[next(v, l)] < x) v = next(v, l);
            if (upd) upd[l] = v;
        }
        return v;
    }

    bool contains(long long x) { int v = next(find_prev(x, nullptr), 0); return v && key[v] == x; }
    int ceil(long long x) { return next(find_prev(x, nullptr), 0); }
    int floor(long long x) { int p = find_prev(x, nullptr), v = next(p, 0); return v && key[v] == x ? v : p; }

    bool insert(long long x) {
        int upd[MAXH];
        int v = next(find_prev(x, upd), 0);
        if (v && key[v] == x) return false;
        int hv = 1 + __builtin_ctzll(rng() | 1ULL << (MAXH - 1));  // coin flips: 1 + number of heads
        while (top < hv) upd[top++] = 0;
        v = key.size();
        key.push_back(x), h.push_back(hv), base.push_back(nxt.size());
        nxt.resize(nxt.size() + hv);
        for (int l = 0; l < hv; ++l) next(v, l) = next(upd[l], l), next(upd[l], l) = v;
        ++cnt;
        return true;
    }

    bool erase(long long x) {
        int upd[MAXH];
        int v = next(find_prev(x, upd), 0);
        if (!v || key[v] != x) return false;
        for (int l = 0; l < h[v]; ++l) next(upd[l], l) = next(v, l);
        while (top > 1 && !next(0, top - 1)) --top;
        --cnt;
        return true;
    }
};

int main() {
    SkipList s(1);
    for (long long x : {30, 10, 50, 20, 40}) s.insert(x);
    s.erase(20);
    cout << s.contains(30) << ' ' << s.contains(20) << '\n';  // 1 0
    cout << s.key[s.ceil(21)] << ' ' << s.key[s.floor(21)] << '\n';  // 30 10
    cout << (s.floor(5) == 0) << ' ' << s.size() << '\n';     // 1 4
    return 0;
}
