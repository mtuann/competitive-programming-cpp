// Test generator for Luogu P3369 (1 <= n <= 10^5 operations, |x| <= 10^7; ops 4, 5, 6 always have an answer).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n, then n lines "opt x".
//   small  1 <= n <= 12, keys in [-4, 4] (duplicates and equal-key queries are likely)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 10^5, shape by seed % 4: 0 random keys in [-10^7, 10^7]; 1 sorted inserts 1, 2, 3, ... then queries
//          (a plain BST becomes a path); 2 keys in [0, 9] (huge counts on few nodes); 3 descending inserts with
//          many erases of the current minimum (rebalancing on the way back from deletions)
// Edge cases:
//   1. the Luogu sample
//   2. one insert, then its rank (n = 2)
//   3. all keys equal: insert 7 five times, erase twice, rank / k-th / predecessor / successor around 7
//   4. extreme keys -10^7 and 10^7 and negative numbers
//   5. erase or ask about an absent key (erase is ignored; rank of an absent key = number smaller + 1)
//   6. predecessor and successor of a stored key (strictly smaller / larger, never the key itself)
//   7. sorted inserts 1..12, then k-th for every k (every rotation case of a right-leaning insert)
//   8. erase down to an empty set, then insert again
#include <cstdlib>
#include <iostream>
#include <iterator>
#include <random>
#include <set>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }
vector<pair<int, long long>> ops;
multiset<long long> cur;

void add(int o, long long x) {
    if (o == 1) cur.insert(x);
    if (o == 2 && cur.count(x)) cur.erase(cur.find(x));
    ops.push_back({o, x});
}
void print() {
    cout << ops.size() << '\n';
    for (auto [o, x] : ops) cout << o << ' ' << x << '\n';
}

bool edge(int k) {
    switch (k) {
        case 1:
            for (auto [o, x] : vector<pair<int, long long>>{{1, 106465}, {4, 1}, {1, 317721}, {1, 460929}, {1, 644985}, {1, 84185}, {1, 89851}, {6, 81968}, {1, 492737}, {5, 493598}}) add(o, x);
            break;
        case 2: add(1, 5), add(3, 5); break;
        case 3:
            for (int i = 0; i < 5; ++i) add(1, 7);
            add(2, 7), add(2, 7), add(3, 7), add(4, 1), add(4, 3), add(1, 3), add(1, 9), add(3, 7), add(5, 7), add(6, 7), add(4, 4), add(3, 9);
            break;
        case 4:
            add(1, -10000000), add(1, 10000000), add(1, -3), add(3, 10000000), add(3, -10000000), add(4, 1), add(4, 3),
                add(5, 10000000), add(6, -10000000), add(5, -2), add(6, -3);
            break;
        case 5: add(1, 4), add(1, 8), add(2, 6), add(3, 6), add(5, 6), add(6, 6), add(2, 100), add(4, 2), add(3, 100), add(3, -100); break;
        case 6: add(1, 2), add(1, 5), add(1, 5), add(1, 9), add(5, 5), add(6, 5), add(5, 9), add(6, 2), add(3, 5), add(4, 3); break;
        case 7:
            for (int i = 1; i <= 12; ++i) add(1, i);
            for (int i = 1; i <= 12; ++i) add(4, i);
            break;
        case 8:
            add(1, 3), add(1, 1), add(1, 2), add(2, 3), add(2, 1), add(2, 2), add(2, 2), add(1, 6), add(3, 6), add(4, 1), add(1, 4), add(5, 6), add(6, 4);
            break;
        default: return false;
    }
    print();
    return true;
}

// one random operation whose answer exists; keys in [lo, hi]
void random_op(long long lo, long long hi, int insert_weight) {
    int o = (int)rnd(1, 6 + insert_weight);
    if (o > 6 || cur.empty()) o = 1;
    long long x = rnd(lo, hi);
    if (o == 2 && rnd(0, 2)) x = *next(cur.begin(), (long)rnd(0, (long long)cur.size() - 1));
    if (o == 4) x = rnd(1, (long long)cur.size());
    if (o == 5) {
        if (*cur.begin() >= hi) o = 3;
        else while (*cur.begin() >= x) x = rnd(lo, hi);
    }
    if (o == 6) {
        if (*cur.rbegin() <= lo) o = 3;
        else while (*cur.rbegin() <= x) x = rnd(lo, hi);
    }
    add(o, x);
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    ios::sync_with_stdio(false);
    if (mode != "max") {
        int n = (int)rnd(1, 12);
        while ((int)ops.size() < n) random_op(-4, 4, 2);
    } else {
        const int n = 100000;
        int shape = (int)(seed % 4);
        if (shape == 0) {
            while ((int)ops.size() < n) random_op(-10000000, 10000000, 3);
        } else if (shape == 1) {
            for (int i = 1; i <= n / 2; ++i) add(1, i);
            while ((int)ops.size() < n) random_op(1, n / 2, 0);
        } else if (shape == 2) {
            while ((int)ops.size() < n) random_op(0, 9, 2);
        } else {
            long long x = 10000000;
            while ((int)ops.size() < n) {
                add(1, x--), add(1, x--);
                if ((int)ops.size() < n) add(2, *cur.begin());
                if ((int)ops.size() < n) add(4, rnd(1, (long long)cur.size()));
            }
        }
    }
    print();
    return 0;
}
