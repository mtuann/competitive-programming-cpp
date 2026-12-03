// Generator for Persistent List: ./gen <seed> [small|edge|max]
// Limits: 1 <= n <= 1e5, values 1..1e9, 1 <= m <= 1e5; "merge i j" (i = j allowed), "head i", "tail i" on existing
// lists; head / tail never create an empty list (so they are only applied to lists of size >= 2).
// Edge cases (./gen k edge, k = 1..9; exit code 3 after the last):
//   1  the official sample
//   2  n = 1, x = 1e9, "merge 1 1": a list merged with itself, sum 2e9 mod 1e9+7
//   3  n = 1, x = 1e9, 16 self-merges (size 65536), then head / tail of the big list and of its parts
//   4  n = 2: head and tail of a 2-element list (both parts are singletons), then the parts merged back reversed
//   5  1000 values 1e9 chained into one list (sums overflow 32 bits), then peeled from the front by head
//   6  1000 values merged as a balanced tree of merges, then peeled from the back by tail
//   7  branching: head and tail of the SAME old list again and again, mixed with merges of old lists
//   8  a list merged with its own parts: merge(L, rest(L)), merge(init(L), L), merge(L, L)
//   9  n = 3, every list merged with every list, including itself, then heads and tails of all of them
// Max shapes (n = m = 1e5, by seed % 4): 0 random operations on random lists; 1 a chain of 50000 merges, then
// 50000 heads / tails peeling the newest pieces; 2 a 1000-list doubled 60 times (2^70 elements, sizes saturate),
// then random operations on the big lists; 3 branching: every head / tail is taken from one old list of 50000.
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <random>
#include <string>
#include <vector>

using namespace std;

mt19937_64 rng;
vector<uint64_t> sz(1);  // saturating sizes of the lists, to keep head / tail legal
vector<string> ops;
const uint64_t CAP = uint64_t(1) << 62;

int add_list(uint64_t s) {
    sz.push_back(s < CAP ? s : CAP);
    return int(sz.size()) - 1;
}
int merge_(int i, int j) {
    ops.push_back("merge " + to_string(i) + " " + to_string(j));
    return add_list(sz[i] + sz[j]);
}
pair<int, int> cut(int i, bool head) {  // requires sz[i] >= 2
    ops.push_back(string(head ? "head " : "tail ") + to_string(i));
    int a = add_list(head ? 1 : sz[i] - 1);
    int b = add_list(head ? sz[i] - 1 : 1);
    return {a, b};
}
void random_op(int lo) {  // one random legal operation on lists numbered >= lo
    int k = int(sz.size()) - 1;
    int i = lo + int(rng() % (k - lo + 1));
    if (sz[i] >= 2 && rng() % 2) {
        cut(i, rng() % 2);
    } else {
        int j = lo + int(rng() % (k - lo + 1));
        merge_(i, j);
    }
}
void print(const vector<long long>& a) {
    printf("%d\n", int(a.size()));
    for (size_t i = 0; i < a.size(); ++i) printf("%lld%c", a[i], i + 1 == a.size() ? '\n' : ' ');
    printf("%d\n", int(ops.size()));
    for (auto& s : ops) printf("%s\n", s.c_str());
}
vector<long long> init(int n, long long hi) {
    vector<long long> a(n);
    for (auto& x : a) x = 1 + (long long)(rng() % hi), add_list(1);
    return a;
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed * 1000003ULL + 17);
    const long long BIG = 1000000000;
    if (mode == "edge") {
        vector<long long> a;
        if (seed == 1) {
            a = {1, 2, 3, 4};
            for (int i = 0; i < 4; ++i) add_list(1);
            merge_(1, 2), merge_(3, 4), merge_(6, 5), cut(7, true), cut(9, false), merge_(2, 3), merge_(1, 1);
        } else if (seed == 2) {
            a = {BIG}, add_list(1);
            merge_(1, 1);
        } else if (seed == 3) {
            a = {BIG}, add_list(1);
            int r = 1;
            for (int d = 0; d < 16; ++d) r = merge_(r, r);
            auto [h, rest] = cut(r, true);
            auto [init_, last] = cut(r, false);
            cut(rest, false), cut(init_, true), merge_(last, h), merge_(rest, init_);
        } else if (seed == 4) {
            a = {5, 7}, add_list(1), add_list(1);
            int r = merge_(1, 2);
            auto [h, t] = cut(r, true);
            auto [i2, l2] = cut(r, false);
            merge_(t, h), merge_(l2, i2);
        } else if (seed == 5 || seed == 6) {
            a.assign(1000, BIG);
            for (int i = 0; i < 1000; ++i) add_list(1);
            int r;
            if (seed == 5) {
                r = 1;
                for (int i = 2; i <= 1000; ++i) r = merge_(r, i);
            } else {
                vector<int> cur;
                for (int i = 1; i <= 1000; ++i) cur.push_back(i);
                while (cur.size() > 1) {
                    vector<int> nxt;
                    for (size_t i = 0; i + 1 < cur.size(); i += 2) nxt.push_back(merge_(cur[i], cur[i + 1]));
                    if (cur.size() % 2) nxt.push_back(cur.back());
                    cur = nxt;
                }
                r = cur[0];
            }
            while (sz[r] >= 2) r = seed == 5 ? cut(r, true).second : cut(r, false).first;
        } else if (seed == 7) {
            a = {3, 1, 4, 1, 5, 9, 2, 6};
            for (int i = 0; i < 8; ++i) add_list(1);
            int r = 1;
            for (int i = 2; i <= 8; ++i) r = merge_(r, i);
            for (int k = 0; k < 6; ++k) {
                auto [h, t] = cut(r, k % 2 == 0);
                merge_(t, h);
                merge_(r, k % 2 ? h : t);
            }
        } else if (seed == 8) {
            a = {BIG, 1, BIG - 1, 2, 999999999};
            for (int i = 0; i < 5; ++i) add_list(1);
            int r = 1;
            for (int i = 2; i <= 5; ++i) r = merge_(r, i);
            auto [h, rest] = cut(r, true);
            auto [in, z] = cut(r, false);
            int x = merge_(r, rest);
            int y = merge_(in, r);
            int w = merge_(r, r);
            cut(x, false), cut(y, true), cut(w, true), cut(w, false), merge_(h, z);
        } else if (seed == 9) {
            a = {BIG, BIG - 1, 2};
            for (int i = 0; i < 3; ++i) add_list(1);
            for (int i = 1; i <= 3; ++i)
                for (int j = 1; j <= 3; ++j) merge_(i, j);
            for (int k = 4; k <= 12; ++k) cut(k, k % 2), cut(k, k % 2 == 0);
        } else {
            return 3;
        }
        print(a);
        return 0;
    }
    if (mode == "max") {
        const int N = 100000, M = 100000;
        int shape = int(seed % 4);
        vector<long long> a;
        if (shape == 0) {
            a = init(N, BIG);
            while ((int)ops.size() < M) random_op(1);
        } else if (shape == 1) {
            a = init(N, BIG);
            int r = 1;
            for (int i = 2; i <= M / 2 + 1; ++i) r = merge_(r, i);
            int lo = r;
            while ((int)ops.size() < M) {
                int k = lo + int(rng() % (sz.size() - lo));  // a recent piece of the chain
                if (sz[k] < 2) k = r;
                auto pr = cut(k, rng() % 2);
                if (sz[pr.second] >= 2) r = pr.second;
            }
        } else if (shape == 2) {
            a = init(N, BIG);
            int r = 1;
            for (int i = 2; i <= 1000; ++i) r = merge_(r, i);
            for (int d = 0; d < 60; ++d) r = merge_(r, r);
            int lo = r;
            while ((int)ops.size() < M) random_op(lo);
        } else {
            a = init(N, BIG);
            int r = 1;
            for (int i = 2; i <= 50000; ++i) r = merge_(r, i);
            vector<int> made;
            while ((int)ops.size() < M) {
                if (made.size() < 2 || rng() % 3) {
                    auto [x, y] = cut(r, rng() % 2);
                    made.push_back(x), made.push_back(y);
                } else {
                    merge_(made[rng() % made.size()], made[rng() % made.size()]);
                }
            }
        }
        print(a);
        return 0;
    }
    // small: n <= 5, m <= 10, values small or near 1e9
    int n = 1 + int(rng() % 5), m = 1 + int(rng() % 10);
    vector<long long> a = init(n, rng() % 3 ? 10 : BIG);
    while ((int)ops.size() < m) random_op(1);
    print(a);
    return 0;
}
