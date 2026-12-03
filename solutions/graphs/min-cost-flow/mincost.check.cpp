// Checker for VNOJ MINCOST: any optimal transport plan is accepted.
// Usage: ./check <in> <sol-out> <brute-out>; exit 0 = accept.
// The solution prints the cost (or -1), then lines "u v i" ending with "0 0 0". Accepted iff:
// every line names an input edge (either direction) at most once with 0 < i <= its capacity, the
// plan sends exactly S from s to f with every other vertex balanced, the sum of c * i equals the
// printed cost, and (with a brute output) the printed cost equals the brute force's optimum.
// For max tests (<brute-out> empty) optimality is not checked, only the validity of the plan.
// Parallel roads never occur (the statement guarantees each road at most once, and gen.cpp keeps pairs
// distinct), so a pair printed twice is rejected.
#include <fstream>
#include <iostream>
#include <map>
#include <string>
#include <utility>
#include <vector>
using namespace std;

int fail(const string &why) {
    cerr << "WRONG: " << why << '\n';
    return 1;
}

int main(int argc, char **argv) {
    if (argc < 4) return 2;
    ifstream in(argv[1]), so(argv[2]), bo(argv[3]);
    int n, m, s, f;
    long long need;
    in >> n >> m >> need >> s >> f;
    map<pair<int, int>, pair<long long, long long>> edge;  // (min, max) -> (cost, cap)
    for (int i = 0; i < m; ++i) {
        int u, v;
        long long c, d;
        in >> u >> v >> c >> d;
        edge[{min(u, v), max(u, v)}] = {c, d};
    }
    long long cost;
    if (!(so >> cost)) return fail("no cost");
    long long best;
    bool have_brute = static_cast<bool>(bo >> best);
    if (have_brute && cost != best) return fail("cost " + to_string(cost) + ", optimum " + to_string(best));
    if (cost == -1) {
        string extra;
        if (so >> extra) return fail("output after -1");
        return 0;
    }
    vector<long long> net(n + 1, 0);
    map<pair<int, int>, int> used;
    long long total = 0;
    while (true) {
        long long u, v, i;
        if (!(so >> u >> v >> i)) return fail("missing the final 0 0 0");
        if (u == 0 && v == 0 && i == 0) break;
        if (u < 1 || u > n || v < 1 || v > n) return fail("vertex out of range");
        pair<int, int> key{(int)min(u, v), (int)max(u, v)};
        auto it = edge.find(key);
        if (it == edge.end()) return fail("not an edge: " + to_string(u) + " " + to_string(v));
        if (used[key]++) return fail("edge printed twice: " + to_string(u) + " " + to_string(v));
        if (i <= 0 || i > it->second.second) return fail("bad amount on " + to_string(u) + " " + to_string(v));
        net[u] += i, net[v] -= i;
        total += it->second.first * i;
    }
    string extra;
    if (so >> extra) return fail("output after 0 0 0");
    for (int v = 1; v <= n; ++v) {
        long long want = (v == s ? need : 0) - (v == f ? need : 0);
        if (net[v] != want) return fail("vertex " + to_string(v) + " is not balanced");
    }
    if (total != cost) return fail("printed cost " + to_string(cost) + ", plan costs " + to_string(total));
    return 0;
}
