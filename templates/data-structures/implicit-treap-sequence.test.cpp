// Stress test: ImplicitTreap (implicit-treap-sequence.cpp) against a plain vector: random insert, erase, reverse,
// cut_paste_to_end, range_sum, get and split/merge round trips on short sequences (n = 1 included), with pending
// reverse tags left in place between operations so that a missing push is seen; then 2 * 10^5
// elements with 2 * 10^5 random operations, where the depth must stay small (expected < 2 ln n + 1, checked < 4 ln n).
#define main template_demo_main
#include "implicit-treap-sequence.cpp"
#undef main

#include <algorithm>
#include <cassert>
#include <cmath>

mt19937 trng(7);

int depth(const ImplicitTreap &t, int v) { return v ? 1 + max(depth(t, t.lc[v]), depth(t, t.rc[v])) : 0; }

int main() {
    {  // the CSES 2072 sample
        ImplicitTreap t(8);
        for (char c : string("AYBABTU")) t.push_back(c);
        t.cut_paste_to_end(3, 5);
        t.cut_paste_to_end(3, 5);
        string got;
        for (long long c : t.to_vector()) got += char(c);
        assert(got == "AYABTUB");
    }
    for (int round = 0; round < 3000; ++round) {
        int n = 1 + (int)(trng() % 12);
        ImplicitTreap t(n + 80);
        vector<long long> a;
        for (int i = 0; i < n; ++i) a.push_back(trng() % 100), t.push_back(a.back());
        for (int op = 0; op < 40; ++op) {
            int type = (int)(trng() % 7);
            int m = (int)a.size();
            int l = 1 + (int)(trng() % max(1, m)), r = 1 + (int)(trng() % max(1, m));
            if (l > r) swap(l, r);
            if (type == 0) {
                int pos = 1 + (int)(trng() % (m + 1));
                long long v = trng() % 100;
                t.insert(pos, v);
                a.insert(a.begin() + pos - 1, v);
            } else if (m == 0) {
                continue;
            } else if (type == 1 && m > 1) {
                t.erase(l);
                a.erase(a.begin() + l - 1);
            } else if (type == 2) {
                t.reverse(l, r);
                std::reverse(a.begin() + l - 1, a.begin() + r);
            } else if (type == 3) {
                t.cut_paste_to_end(l, r);
                vector<long long> b(a.begin(), a.begin() + l - 1);
                b.insert(b.end(), a.begin() + r, a.end());
                b.insert(b.end(), a.begin() + l - 1, a.begin() + r);
                a = b;
            } else if (type == 4) {
                long long s = 0;
                for (int i = l; i <= r; ++i) s += a[i - 1];
                assert(t.range_sum(l, r) == s);
            } else if (type == 5) {
                assert(t.get(l) == a[l - 1]);
            } else {  // split at every k and merge back: nothing changes
                int k = (int)(trng() % (m + 1)), x, y;
                t.split(t.root, k, x, y);
                assert(t.sz[x] == k && t.sz[y] == m - k);
                t.root = t.merge(x, y);
            }
            // to_vector pushes every tag; reading it after every operation would hide a split or merge that reads
            // children before push, so compare the whole sequence only now and then (and always at the end)
            if (trng() % 6 == 0) assert(t.to_vector() == a);
            assert(t.sz[t.root] == (int)a.size());
        }
        assert(t.to_vector() == a);
    }
    {
        int n = 200000;
        ImplicitTreap t(n);
        for (int i = 1; i <= n; ++i) t.push_back(i);  // sorted insertion order: still a random shape
        for (int op = 0; op < 200000; ++op) {
            int l = 1 + (int)(trng() % n), r = 1 + (int)(trng() % n);
            if (l > r) swap(l, r);
            if (op % 2) t.reverse(l, r);
            else t.cut_paste_to_end(l, r);
        }
        assert(t.range_sum(1, n) == 1LL * n * (n + 1) / 2);
        assert(depth(t, t.root) < 4 * log(n));
    }
    cout << "ok\n";
    return 0;
}
