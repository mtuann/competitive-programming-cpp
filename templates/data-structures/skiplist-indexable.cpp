// Template: indexable skip list: a sequence with access, insert and erase by position (1-based), each link
//   storing its width (how many level-0 steps it jumps).
// Signal: "remove the element at position p" / "insert at position p" / "the k-th remaining" on a list
//   (CSES List Removals, Josephus Problem II); the same widths give rank and k-th in an ordered skip list.
// Assumes: positions are 1-based: at(k) and erase_at(k) need 1 <= k <= size(), insert_at(k, x) needs
//   1 <= k <= size() + 1 (x becomes the k-th element). Node 0 is the head (position 0); the end of every
//   level counts as position size() + 1. Erased nodes are not reused.
// Exposes: IndexableSkipList s(seed); s.insert_at(k, x); s.erase_at(k) -> value; s.at(k) -> value; s.size().
// Complexity: expected O(log n) per operation; expected 2 links (next + width) per element.
// Main trap: a link that jumps over position k changes its width on EVERY level, also the levels above the
//   new node's height (+1 on insert, -1 on erase). Links that end at "no node" keep width = n + 1 - pos so
//   the invariant has no exception, but the walk never reads them.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/skip-lists/

#include <chrono>
#include <cstdint>
#include <iostream>
#include <random>
#include <vector>

using namespace std;

struct IndexableSkipList {
    static constexpr int MAXH = 32;
    vector<long long> val{0};
    vector<int> h{MAXH}, base{0}, nxt = vector<int>(MAXH, 0), wid = vector<int>(MAXH, 1);
    int top = 1, n = 0;
    mt19937_64 rng;

    explicit IndexableSkipList(uint64_t seed = chrono::steady_clock::now().time_since_epoch().count()) : rng(seed) {}

    int& next(int v, int l) { return nxt[base[v] + l]; }
    int& width(int v, int l) { return wid[base[v] + l]; }  // position(next) - position(v); end = n + 1
    int size() const { return n; }

    int walk(int k, int* upd, int* upos) {  // the last node at a position < k, on every level
        int v = 0, pos = 0;
        for (int l = top - 1; l >= 0; --l) {
            while (next(v, l) && pos + width(v, l) < k) pos += width(v, l), v = next(v, l);
            if (upd) upd[l] = v, upos[l] = pos;
        }
        return v;
    }

    long long at(int k) { return val[next(walk(k, nullptr, nullptr), 0)]; }

    void insert_at(int k, long long x) {
        int upd[MAXH], upos[MAXH];
        walk(k, upd, upos);
        int hv = 1 + __builtin_ctzll(rng() | 1ULL << (MAXH - 1));
        while (top < hv) upd[top] = 0, upos[top] = 0, width(0, top) = n + 1, ++top;
        int v = val.size();
        val.push_back(x), h.push_back(hv), base.push_back(nxt.size());
        nxt.resize(nxt.size() + hv), wid.resize(wid.size() + hv);
        for (int l = 0; l < top; ++l) {
            if (l < hv) {
                int end = upos[l] + width(upd[l], l);       // old position of the node after the link
                next(v, l) = next(upd[l], l), width(v, l) = end + 1 - k;
                next(upd[l], l) = v, width(upd[l], l) = k - upos[l];
            } else {
                ++width(upd[l], l);                          // the link jumps over the new element
            }
        }
        ++n;
    }

    long long erase_at(int k) {
        int upd[MAXH], upos[MAXH];
        int v = next(walk(k, upd, upos), 0);
        for (int l = 0; l < top; ++l) {
            if (l < h[v]) width(upd[l], l) += width(v, l) - 1, next(upd[l], l) = next(v, l);
            else --width(upd[l], l);
        }
        while (top > 1 && !next(0, top - 1)) --top;
        --n;
        return val[v];
    }
};

int main() {
    IndexableSkipList s(1);
    for (int x : {2, 6, 1, 4, 2}) s.insert_at(s.size() + 1, x);  // the list 2 6 1 4 2
    for (int p : {3, 1, 3, 1, 1}) cout << s.erase_at(p) << ' ';  // CSES List Removals sample: 1 2 2 6 4
    cout << '\n';
    s.insert_at(1, 7), s.insert_at(1, 5), s.insert_at(2, 6);     // 5 6 7
    cout << s.at(1) << s.at(2) << s.at(3) << '\n';               // 567
    return 0;
}
