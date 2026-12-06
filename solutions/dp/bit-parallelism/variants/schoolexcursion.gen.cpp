// Test generator for CSES 1706 School Excursion (1 <= n <= 1e5, 0 <= m <= 1e5, 1 <= a, b <= n).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n m, then m pairs a b.
//   small  n = 1..16, m = 0..2n random pairs (self-pairs a = b and repeated pairs included)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 1e5; shape by seed % 7: 0 random pairs (m = 1e5), 1 all isolated (m = 0),
//          2 distinct sizes 1, 2, ..., 446 (the most distinct sizes) + 319 isolated, 3 one path (m = n - 1),
//          4 50 000 pairs (one size, c = 50 000), 5 sizes 1..257 three times each (many pieces),
//          6 random component sizes with self-pairs and repeated pairs, m = 1e5
// Edge cases (component sizes in brackets):
//   1. n = 1, m = 0 -> "1"                      2. n = 1, the self-pair 1 1 -> "1"
//   3. the sample 5 3 [4, 1] -> 10011           4. all isolated, n = 8 [1 x 8] -> all ones
//   5. one path of 10 [10] -> 0000000001        6. repeated pairs and self-pairs only, n = 6 [3, 2, 1]
//   7. five pairs, n = 10 [2 x 5] -> even k only
//   8. worked example, n = 15 [2 x 5, 5]: splitting 5 as 1, 2, 4 copies fails here
//   9. five isolated children and a group of ten, n = 15 [1 x 5, 10]
//  10. distinct sizes, n = 15 [1, 2, 3, 4, 5]  11. three triangles, n = 9 [3 x 3] -> 001001001
//  12. top bit = n with a gap, n = 16 [7, 9]   13. six pairs and one child, n = 13 [2 x 6, 1]
//  14. a star given in both directions, n = 7 [5, 1, 1]
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <utility>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }
template <class T> void shuffle_vec(vector<T> &v) {
    for (int i = (int)v.size() - 1; i > 0; --i) swap(v[i], v[rnd(0, i)]);
}

void print(int n, const vector<pair<int, int>> &e) {
    string s = to_string(n) + " " + to_string(e.size()) + "\n";
    for (auto [a, b] : e) s += to_string(a) + " " + to_string(b) + "\n";
    cout << s;
}

// Children get shuffled labels; each component of size s is joined by a random tree (s - 1 pairs, random
// direction); `extra` more pairs go inside random components (repeats and self-pairs allowed).
void from_sizes(const vector<int> &sizes, int extra = 0, bool shuffle_labels = true) {
    int n = 0;
    for (int s : sizes) n += s;
    vector<int> label(n);
    for (int i = 0; i < n; ++i) label[i] = i + 1;
    if (shuffle_labels) shuffle_vec(label);
    vector<pair<int, int>> e;
    vector<pair<int, int>> range;  // [first, first + s) in label order
    int at = 0;
    for (int s : sizes) {
        range.push_back({at, s});
        for (int i = 1; i < s; ++i) {
            int a = label[at + i], b = label[at + (int)rnd(0, i - 1)];
            if (rnd(0, 1)) swap(a, b);
            e.push_back({a, b});
        }
        at += s;
    }
    for (int k = 0; k < extra; ++k) {
        auto [first, s] = range[rnd(0, (int)range.size() - 1)];
        e.push_back({label[first + (int)rnd(0, s - 1)], label[first + (int)rnd(0, s - 1)]});
    }
    shuffle_vec(e);
    print(n, e);
}

bool edge(int k) {
    switch (k) {
        case 1: print(1, {}); return true;
        case 2: print(1, {{1, 1}}); return true;
        case 3: print(5, {{1, 2}, {2, 3}, {1, 5}}); return true;
        case 4: print(8, {}); return true;
        case 5: {
            vector<pair<int, int>> e;
            for (int i = 1; i < 10; ++i) e.push_back({i, i + 1});
            print(10, e);
            return true;
        }
        case 6: print(6, {{1, 2}, {2, 1}, {1, 2}, {3, 3}, {4, 5}, {5, 6}, {4, 4}, {6, 5}}); return true;
        case 7: print(10, {{1, 2}, {3, 4}, {5, 6}, {7, 8}, {9, 10}}); return true;
        case 8: print(15, {{1, 2}, {3, 4}, {5, 6}, {7, 8}, {9, 10}, {11, 12}, {12, 13}, {13, 14}, {14, 15}}); return true;
        case 9: print(15, {{6, 7}, {7, 8}, {8, 9}, {9, 10}, {10, 11}, {11, 12}, {12, 13}, {13, 14}, {14, 15}}); return true;
        case 10: from_sizes({1, 2, 3, 4, 5}); return true;
        case 11: print(9, {{1, 2}, {2, 3}, {3, 1}, {4, 5}, {5, 6}, {6, 4}, {7, 8}, {8, 9}, {9, 7}}); return true;
        case 12: from_sizes({7, 9}); return true;
        case 13: from_sizes({2, 2, 2, 2, 2, 2, 1}); return true;
        case 14: print(7, {{1, 2}, {3, 1}, {1, 4}, {5, 1}, {2, 1}, {1, 3}}); return true;
        default: return false;
    }
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        const int N = 100000, M = 100000;
        int shape = (int)(seed % 7);
        if (shape == 0) {
            vector<pair<int, int>> e(M);
            for (auto &[a, b] : e) a = (int)rnd(1, N), b = (int)rnd(1, N);
            print(N, e);
        } else if (shape == 1) {
            print(N, {});
        } else if (shape == 2) {
            vector<int> sizes;
            int sum = 0;
            for (int s = 1; sum + s <= N; ++s) sizes.push_back(s), sum += s;  // 1..446, sum 99 681
            while (sum < N) sizes.push_back(1), ++sum;
            shuffle_vec(sizes);
            from_sizes(sizes);
        } else if (shape == 3) {
            from_sizes({N});
        } else if (shape == 4) {
            from_sizes(vector<int>(N / 2, 2));
        } else if (shape == 5) {
            vector<int> sizes;
            int sum = 0;
            for (int s = 1; sum + 3 * s <= N; ++s) sizes.insert(sizes.end(), 3, s), sum += 3 * s;  // 1..257
            while (sum < N) sizes.push_back(1), ++sum;
            shuffle_vec(sizes);
            from_sizes(sizes);
        } else {
            vector<int> sizes;
            int sum = 0, tree_edges = 0;
            while (sum < N) {
                int s = (int)min<long long>(N - sum, rnd(1, rnd(0, 3) ? 20 : 2000));
                sizes.push_back(s), sum += s, tree_edges += s - 1;
            }
            from_sizes(sizes, M - tree_edges);
        }
        return 0;
    }
    int n = (int)rnd(1, 16);
    int m = (int)rnd(0, 2 * n);
    vector<pair<int, int>> e(m);
    int hi = rnd(0, 2) ? n : max(1, n / 3);  // sometimes pairs only among the first children
    for (auto &[a, b] : e) a = (int)rnd(1, hi), b = (int)rnd(1, rnd(0, 4) ? hi : n);
    print(n, e);
    return 0;
}
