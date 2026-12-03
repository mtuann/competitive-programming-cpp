// Problem: List Removals
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1749
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/segment-tree/listremovals/
// n <= 2e5 values; n times, remove the element at position p (1-based, in the current list) and print it.
// The indexable skip list of the template: build by appending, then erase_at(p).

#include <chrono>
#include <cstdint>
#include <cstdio>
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
    int n;
    if (scanf("%d", &n) != 1) return 0;
    IndexableSkipList s;
    for (int i = 1; i <= n; ++i) {
        long long x;
        scanf("%lld", &x);
        s.insert_at(i, x);
    }
    for (int i = 0; i < n; ++i) {
        int p;
        scanf("%d", &p);
        printf("%lld%c", s.erase_at(p), i + 1 < n ? ' ' : '\n');
    }
    return 0;
}
