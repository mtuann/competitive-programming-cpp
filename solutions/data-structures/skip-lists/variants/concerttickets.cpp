// Problem: Concert Tickets
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1091
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/foundations/stl/concerttickets/
// n, m <= 2e5 tickets and customers, prices 1..1e9. Each customer takes the most expensive ticket that is at
// most their limit (or prints -1). Equal prices are made distinct by the key price * 2^18 + i (i < 2^18), so
// the set skip list works as a multiset: the customer's ticket is floor(t * 2^18 + 2^18 - 1).

#include <chrono>
#include <cstdint>
#include <cstdio>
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
    int n, m;
    if (scanf("%d %d", &n, &m) != 2) return 0;
    const int SH = 18;  // 2^18 = 262144 > 2e5
    SkipList s;
    for (int i = 0; i < n; ++i) {
        long long p;
        scanf("%lld", &p);
        s.insert(p << SH | i);
    }
    while (m--) {
        long long t;
        scanf("%lld", &t);
        int v = s.floor(t << SH | ((1 << SH) - 1));
        if (!v) { puts("-1"); continue; }
        long long k = s.key[v];
        printf("%lld\n", k >> SH);
        s.erase(k);
    }
    return 0;
}
