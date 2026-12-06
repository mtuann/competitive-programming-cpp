// Test generator for Layout (Luogu P4878 = POJ 3169): 2 <= N <= 1000, 1 <= ML, MD <= 1e4, every line "A B D" with
// 1 <= A < B <= N and 1 <= D <= 1e6; the ML "like" lines (distance <= D) come first, then the MD "dislike" lines
// (distance >= D).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  N <= 6, ML, MD <= 4, D <= 5 (the brute force tries every placement); half of them are built
//          around a hidden placement with steps 0..2, so finite answers are common
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = 1000, ML = MD = 1e4; shape by seed % 4: 0 hidden placement, likes and dislikes all true (finite
//          answer); 1 the same, but no like starts at cow 1 (-2); 2 likes only between cows 2..N plus one
//          contradiction among them (-1, cycle not reachable from cow 1); 3 like lines only between neighbors, D = 1e6, listed
//          from the far end back (answer 999 000 000; the run from cow 1 needs all N - 1 rounds)
// Edge cases:
//   1. the sample (27)
//   2. cows 2, 3: like D = 1 and dislike D = 5, cow 1 tied to nobody: -1 (a run from cow 1 alone says -2)
//   3. dislike (1, 2, 5), like (1, 3, 1): only the line order x_2 <= x_3 makes it impossible (-1)
//   4. dislike (1, 2, 1), like (2, 3, 4): cow 1 can move left forever (-2)
//   5. N = 2, like and dislike both 5 (5)
//   6. N = 2, like 3 and dislike 4 (-1)
//   7. N = 2, like (1, 2, 1e6), dislike (1, 2, 1): the largest D (1000000); the max shape 3 checks 999 000 000
//   8. like (1, 3, 1), dislike (2, 3, 1): cows 1 and 2 share a place (1)
//   9. N = 2, like (1, 2, 1e6) twice, dislike (1, 2, 1e6): 1000000 (parallel lines, equality)
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <tuple>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }
using T = tuple<int, int, long long>;

void print(int n, const vector<T> &like, const vector<T> &dis) {
    cout << n << ' ' << like.size() << ' ' << dis.size() << '\n';
    for (auto [a, b, d] : like) cout << a << ' ' << b << ' ' << d << '\n';
    for (auto [a, b, d] : dis) cout << a << ' ' << b << ' ' << d << '\n';
}

bool edge(int k) {
    const long long M = 1000000;
    switch (k) {
        case 1: print(4, {{1, 3, 10}, {2, 4, 20}}, {{2, 3, 3}}); return true;
        case 2: print(4, {{2, 3, 1}}, {{2, 3, 5}}); return true;
        case 3: print(3, {{1, 3, 1}}, {{1, 2, 5}}); return true;
        case 4: print(3, {{2, 3, 4}}, {{1, 2, 1}}); return true;
        case 5: print(2, {{1, 2, 5}}, {{1, 2, 5}}); return true;
        case 6: print(2, {{1, 2, 3}}, {{1, 2, 4}}); return true;
        case 7: print(2, {{1, 2, M}}, {{1, 2, 1}}); return true;
        case 8: print(3, {{1, 3, 1}}, {{2, 3, 1}}); return true;
        case 9: print(2, {{1, 2, M}, {1, 2, M}}, {{1, 2, M}}); return true;
    }
    return false;
}

// a random pair a < b, both in [lo, n]
pair<int, int> pr(int lo, int n) {
    int a = rnd(lo, n - 1), b = rnd(a + 1, n);
    return {a, b};
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<T> like, dis;
    if (mode == "max") {
        const int n = 1000, K = 10000;
        const long long M = 1000000;
        int shape = seed % 4;
        if (shape == 3) {
            for (int i = n - 1; i >= 1; --i) like.emplace_back(i, i + 1, M);
            while ((int)like.size() < K) {  // repeated chain links, then all sorted from the far end back
                int a = rnd(1, n - 1);
                like.emplace_back(a, a + 1, M);
            }
            sort(like.begin(), like.end(), [](const T &l, const T &r) { return get<0>(l) > get<0>(r); });
            while ((int)dis.size() < K) {
                auto [a, b] = pr(1, n);
                dis.emplace_back(a, b, rnd(1, M));
            }
            print(n, like, dis);
            return 0;
        }
        // hidden placement: strictly increasing positions, steps 1..1000 (all gaps between 1 and 999 000)
        vector<long long> pos(n + 1, 0);
        for (int i = 2; i <= n; ++i) pos[i] = pos[i - 1] + rnd(1, 1000);
        int lo = shape == 0 ? 1 : 2;
        while ((int)like.size() < K) {
            auto [a, b] = pr(lo, n);
            like.emplace_back(a, b, min(M, pos[b] - pos[a] + rnd(0, 50)));
        }
        while ((int)dis.size() < K) {
            auto [a, b] = pr(1, n);
            long long g = pos[b] - pos[a];
            dis.emplace_back(a, b, max(1LL, min(M, g - rnd(0, 50))));
        }
        if (shape == 2) {  // one contradiction among cows 2..N: like gap - 1
            auto [a, b] = pr(2, n);
            long long g = pos[b] - pos[a];
            like.back() = {a, b, max(1LL, g - 1)};
            dis.back() = {a, b, g};
        }
        shuffle(like.begin(), like.end(), rng);
        shuffle(dis.begin(), dis.end(), rng);
        print(n, like, dis);
        return 0;
    }
    int n = rnd(2, 6);
    int ml = rnd(1, 4), md = rnd(1, 4);
    bool fair = rng() % 2;  // half of the inputs fit a hidden placement (so they are feasible)
    vector<long long> pos(n + 1, 0);
    for (int i = 2; i <= n; ++i) pos[i] = pos[i - 1] + rnd(0, 2);
    for (int i = 0; i < ml; ++i) {
        auto [a, b] = pr(1, n);
        long long g = pos[b] - pos[a];
        like.emplace_back(a, b, fair ? min(5LL, max(1LL, g + rnd(0, 1))) : rnd(1, 5));
    }
    for (int i = 0; i < md; ++i) {
        auto [a, b] = pr(1, n);
        long long g = pos[b] - pos[a];
        dis.emplace_back(a, b, fair && g >= 1 ? rnd(1, g) : rnd(1, 5));
    }
    print(n, like, dis);
    return 0;
}
