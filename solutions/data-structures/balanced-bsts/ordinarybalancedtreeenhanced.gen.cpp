// Test generator for Luogu P6136 (1 <= n <= 10^5 initial values, 1 <= m <= 10^6 operations, 0 <= a_i, x < 2^30;
// op 2 erases a present value, ops 4, 5, 6 always have an answer; the input holds x' = x xor last).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "n m", the n initial values, then m lines "opt x'".
// The generator picks the real operations first, computes every answer offline (Fenwick tree over the compressed
// values), then encrypts each operand with the previous answer of an operation 3-6.
//   small  1 <= n <= 5, 1 <= m <= 10, keys in [0, 6] (duplicates and equal-key queries are likely)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 10^5, m = 10^6, shape by seed % 4: 0 random keys in [0, 2^30); 1 sorted initial values, then increasing
//          inserts mixed with queries (a plain BST becomes a path); 2 keys in [0, 9] (huge counts on few nodes);
//          3 decreasing inserts, 3 of every 4 operations (each one lands at the front of a sorted vector)
// Edge cases:
//   1. the Luogu sample
//   2. n = m = 1: the rank of the only value
//   3. all values equal: five 7s, erase two, rank / k-th / predecessor / successor around 7
//   4. extreme values 0 and 2^30 - 1, answers near 2^30 used as the xor key
//   5. queries on absent values (rank = number smaller + 1, predecessor / successor of a gap)
//   6. predecessor and successor of a stored value (strictly smaller / larger, never the value itself)
//   7. erase every initial value (op 3 on the empty set prints 1), then insert again
//   8. initial values 12, 11, ..., 1 (unsorted input), then k-th for every k
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <random>
#include <set>
#include <string>
#include <vector>
using namespace std;

const long long V = 1LL << 30;
mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

vector<long long> init;
vector<pair<int, long long>> ops;  // real (decrypted) operations
multiset<long long> cur;           // for min / max and validity
vector<long long> pool;            // the current values, for a random erase in O(1)

void start(const vector<long long> &a) {
    init = a;
    for (long long x : a) cur.insert(x), pool.push_back(x);
}
void add(int o, long long x) {
    if (o == 1) cur.insert(x), pool.push_back(x);
    if (o == 2) {
        cur.erase(cur.find(x));
        for (size_t i = pool.size(); i-- > 0;)
            if (pool[i] == x) { swap(pool[i], pool.back()), pool.pop_back(); break; }
    }
    ops.push_back({o, x});
}
void erase_random() {  // erase a random present value in O(1)
    size_t i = (size_t)rnd(0, (long long)pool.size() - 1);
    long long x = pool[i];
    swap(pool[i], pool.back()), pool.pop_back();
    cur.erase(cur.find(x));
    ops.push_back({2, x});
}

void print() {
    vector<long long> vals(init);
    for (auto [o, x] : ops)
        if (o != 4) vals.push_back(x);
    sort(vals.begin(), vals.end());
    vals.erase(unique(vals.begin(), vals.end()), vals.end());
    int K = (int)vals.size(), LOG = 1;
    while ((1 << LOG) <= K) ++LOG;
    vector<int> bit(K + 1, 0);
    auto id = [&](long long x) { return (int)(lower_bound(vals.begin(), vals.end(), x) - vals.begin()) + 1; };
    auto upd = [&](int i, int d) { for (; i <= K; i += i & -i) bit[i] += d; };
    auto pre = [&](int i) { int r = 0; for (; i > 0; i -= i & -i) r += bit[i]; return r; };
    auto kth = [&](int k) {  // value of rank k
        int p = 0;
        for (int b = LOG; b >= 0; --b)
            if (p + (1 << b) <= K && bit[p + (1 << b)] < k) p += 1 << b, k -= bit[p];
        return vals[p];
    };
    for (long long x : init) upd(id(x), 1);
    string out;
    out += to_string(init.size()) + ' ' + to_string(ops.size()) + '\n';
    for (size_t i = 0; i < init.size(); ++i) out += to_string(init[i]) + (i + 1 < init.size() ? ' ' : '\n');
    long long last = 0;
    for (auto [o, x] : ops) {
        out += to_string(o) + ' ' + to_string(x ^ last) + '\n';
        if (o == 1) upd(id(x), 1);
        else if (o == 2) upd(id(x), -1);
        else if (o == 3) last = pre(id(x) - 1) + 1;
        else if (o == 4) last = kth((int)x);
        else if (o == 5) last = kth(pre(id(x) - 1));
        else last = kth(pre(id(x)) + 1);
    }
    cout << out;
}

bool edge(int k) {
    switch (k) {
        case 1:
            start({1, 1, 4, 5, 1, 4});
            for (auto [o, x] : vector<pair<int, long long>>{{2, 1}, {1, 9}, {4, 1}, {5, 9}, {3, 8}, {6, 1}, {1, 0}}) add(o, x);
            break;
        case 2: start({0}), add(3, 0); break;
        case 3:
            start({7, 7, 7, 7, 7});
            add(2, 7), add(2, 7), add(3, 7), add(4, 1), add(4, 3), add(1, 3), add(1, 9), add(3, 7), add(5, 7), add(6, 7),
                add(4, 4), add(3, 9), add(3, 10);
            break;
        case 4:
            start({V - 1, 0, V - 1});
            add(4, 3), add(5, V - 1), add(6, 0), add(4, 1), add(3, V - 1), add(6, V - 2), add(1, V - 2), add(5, V - 1),
                add(2, V - 1), add(4, 3), add(3, 0);
            break;
        case 5:
            start({4, 8});
            add(3, 6), add(5, 6), add(6, 6), add(3, 100), add(3, 0), add(4, 2), add(1, 6), add(3, 7), add(5, 7), add(6, 5);
            break;
        case 6:
            start({2, 5, 5, 9});
            add(5, 5), add(6, 5), add(5, 9), add(6, 2), add(3, 5), add(4, 3), add(3, 9), add(4, 4);
            break;
        case 7:
            start({3, 1, 2});
            add(2, 3), add(2, 1), add(2, 2), add(3, 6), add(1, 6), add(3, 6), add(4, 1), add(1, 4), add(5, 6), add(6, 4);
            break;
        case 8: {
            vector<long long> a;
            for (int i = 12; i >= 1; --i) a.push_back(i);
            start(a);
            for (int i = 1; i <= 12; ++i) add(4, i);
            break;
        }
        default: return false;
    }
    print();
    return true;
}

// one random operation whose answer exists; keys in [lo, hi]
void random_op(long long lo, long long hi, int insert_weight) {
    int o = (int)rnd(1, 6 + insert_weight);
    if (o > 6 || pool.empty()) o = 1;
    if (o == 2) return erase_random();
    long long x = rnd(lo, hi);
    if (o == 4) x = rnd(1, (long long)pool.size());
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

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    ios::sync_with_stdio(false);
    if (mode != "max") {
        int n = (int)rnd(1, 5), m = (int)rnd(1, 10);
        vector<long long> a(n);
        for (auto &x : a) x = rnd(0, 6);
        start(a);
        while ((int)ops.size() < m) random_op(0, 6, 2);
    } else {
        const int n = 100000, m = 1000000;
        int shape = (int)(seed % 4);
        vector<long long> a(n);
        if (shape == 0) {
            for (auto &x : a) x = rnd(0, V - 1);
            start(a);
            while ((int)ops.size() < m) random_op(0, V - 1, 3);
        } else if (shape == 1) {
            for (int i = 0; i < n; ++i) a[i] = i + 1;
            start(a);
            long long next = n + 1;
            while ((int)ops.size() < m) {
                if (rnd(0, 1)) add(1, next++);
                else random_op(1, next, 0);
            }
        } else if (shape == 2) {
            for (auto &x : a) x = rnd(0, 9);
            start(a);
            while ((int)ops.size() < m) random_op(0, 9, 2);
        } else {
            for (int i = 0; i < n; ++i) a[i] = V - 1 - i;
            start(a);
            long long x = V - 1 - n;
            while ((int)ops.size() < m) {
                if (ops.size() % 4 == 3) add(4, rnd(1, (long long)pool.size()));
                else add(1, x--);
            }
        }
    }
    print();
    return 0;
}
