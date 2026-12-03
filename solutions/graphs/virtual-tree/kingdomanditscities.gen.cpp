// Test generator for Codeforces 613D Kingdom and its Cities: a tree on n <= 10^5 cities, then
// q <= 10^5 plans "k c_1 ... c_k" with distinct cities and sum of k <= 10^5.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n 1..10 (random parents, path or star), q 1..6 plans with k 1..n (skewed towards small k)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 10^5; by seed % 3: a random tree with plans of k 1..30 until sum k = 10^5; a path
//          (deepest LCA jumps) with plans of k = 1 or 2 until sum k = 10^5; a random tree with
//          two big plans (every vertex at even depth, then 5*10^4 random cities)
// Edge cases:
//   1-2. the statement samples
//   3. n = 1 (answer 0)
//   4. a star: leaves only (capture the centre), centre plus leaves (-1)
//   5. a path with important cities at distance 2, 3 and 1
//   6. a deep binary tree where an important LCA and a non-important LCA both appear
//   7. the topic page's worked example (14 vertices): keys 13 6 2 14 8 (answer 3), 2 6 8 11 13 14 (3), the same
//      without 2 (2), adjacent keys 2 5 and 4 7 14 (-1), keys two apart 1 4 and 2 8 (1), and 1 13 (1)
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <numeric>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

string out;
vector<int> par_of;  // parent (1-based) in the generated shape, before relabelling
vector<int> lab;

// kind: 0 random parent, 1 path, 2 star, 3 binary
void tree(int n, int kind, bool relabel) {
    par_of.assign(n + 1, 0);
    lab.resize(n + 1);
    iota(lab.begin(), lab.end(), 0);
    if (relabel) shuffle(lab.begin() + 1, lab.end(), rng);
    out = to_string(n) + "\n";
    vector<string> lines;
    for (int v = 2; v <= n; ++v) {
        int p = kind == 0 ? (int)rnd(1, v - 1) : kind == 1 ? v - 1 : kind == 2 ? 1 : v / 2;
        par_of[v] = p;
        lines.push_back(to_string(lab[p]) + " " + to_string(lab[v]) + "\n");
    }
    if (relabel) shuffle(lines.begin(), lines.end(), rng);
    for (auto &s : lines) out += s;
}
void plans(const vector<vector<int>> &ps) {  // cities given in the unrelabelled numbering
    out += to_string(ps.size()) + "\n";
    for (auto &p : ps) {
        out += to_string(p.size());
        for (int c : p) out += " " + to_string(lab[c]);
        out += "\n";
    }
    fputs(out.c_str(), stdout);
}
vector<int> stamp;
int stamp_id = 0;
vector<int> pick(int n, int k) {  // k distinct random cities
    if (2 * k > n) {
        vector<int> all(n);
        iota(all.begin(), all.end(), 1);
        shuffle(all.begin(), all.end(), rng);
        all.resize(k);
        return all;
    }
    if ((int)stamp.size() <= n) stamp.assign(n + 1, 0);
    ++stamp_id;
    vector<int> res;
    while ((int)res.size() < k) {
        int c = (int)rnd(1, n);
        if (stamp[c] != stamp_id) stamp[c] = stamp_id, res.push_back(c);
    }
    return res;
}

bool edge(int c) {
    switch (c) {
        case 1:
            out = "4\n1 3\n2 3\n4 3\n", lab = {0, 1, 2, 3, 4};
            plans({{1, 2}, {2, 3, 4}, {1, 2, 4}, {1, 2, 3, 4}});
            break;
        case 2:
            out = "7\n1 2\n2 3\n3 4\n1 5\n5 6\n5 7\n", lab = {0, 1, 2, 3, 4, 5, 6, 7};
            plans({{2, 4, 6, 7}});
            break;
        case 3: tree(1, 0, false), plans({{1}}); break;
        case 4: tree(6, 2, false), plans({{2, 3, 4, 5, 6}, {1, 2, 5}, {1}, {3}, {2, 4}}); break;
        case 5: tree(8, 1, false), plans({{1, 3}, {1, 4, 8}, {3, 4}, {2, 4, 6, 8}, {1, 8}}); break;
        case 6: tree(15, 3, false), plans({{8, 9, 10, 11}, {8, 9, 4, 10, 11}, {8, 12, 15, 3}, {2, 3}, {1, 8, 15}}); break;
        case 7:
            out = "14\n1 2\n1 3\n2 4\n2 5\n4 6\n4 7\n5 8\n3 9\n3 10\n9 11\n9 12\n10 13\n7 14\n";
            lab.resize(15), iota(lab.begin(), lab.end(), 0);
            plans({{13, 6, 2, 14, 8}, {2, 6, 8, 11, 13, 14}, {6, 14, 8, 11, 13}, {2, 5}, {4, 7, 14}, {1, 4}, {2, 8}, {1, 13}});
            break;
        default: return false;
    }
    return true;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<vector<int>> ps;
    if (mode == "max") {
        int n = 100000, kind = seed % 3;
        if (kind == 0) {
            tree(n, 0, true);
            for (int left = n; left > 0;) {
                int k = (int)min<long long>(left, rnd(1, 30));
                ps.push_back(pick(n, k)), left -= k;
            }
        } else if (kind == 1) {
            tree(n, 1, true);
            for (int left = n; left > 0;) {
                int k = (int)min<long long>(left, rnd(1, 2));
                ps.push_back(pick(n, k)), left -= k;
            }
        } else {
            tree(n, 0, true);
            vector<int> depth(n + 1, 0), even;
            for (int v = 2; v <= n; ++v) depth[v] = depth[par_of[v]] + 1;
            for (int v = 1; v <= n; ++v)
                if (depth[v] % 2 == 0) even.push_back(v);
            if ((int)even.size() > n / 2) even.resize(n / 2);
            ps.push_back(even);
            ps.push_back(pick(n, n - (int)even.size()));
        }
        plans(ps);
        return 0;
    }
    int n = (int)rnd(1, 10);
    tree(n, (int)rnd(0, 2), true);
    for (int q = (int)rnd(1, 6); q > 0; --q) ps.push_back(pick(n, (int)rnd(1, rnd(1, n))));
    plans(ps);
    return 0;
}
