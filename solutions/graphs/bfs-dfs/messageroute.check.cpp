// Checker for CSES 1667 Message Route: any shortest route is accepted.
// Usage: ./check <input> <solution-output> <brute-output>   exit code 0 = accepted.
// Accepts "IMPOSSIBLE" only when the brute force also prints it; otherwise the route must start at 1,
// end at n, use only existing connections, have exactly k computers, and k must equal the brute force's
// k (the minimum). If <brute-output> is empty (max tests), the route itself is validated, and
// "IMPOSSIBLE" is confirmed with a union-find over the connections.
#include <algorithm>
#include <fstream>
#include <iostream>
#include <string>
#include <utility>
#include <vector>
using namespace std;

int reject(const char *why) {
    cout << "rejected: " << why << '\n';
    return 1;
}

int main(int argc, char **argv) {
    if (argc < 4) return reject("usage: check <input> <solution-output> <brute-output>");
    ifstream in(argv[1]), sol(argv[2]), brute(argv[3]);
    int n, m;
    in >> n >> m;
    vector<pair<int, int>> e(m);
    for (auto &[a, b] : e) {
        in >> a >> b;
        if (a > b) swap(a, b);
    }
    sort(e.begin(), e.end());
    string first, bfirst;
    if (!(sol >> first)) return reject("empty output");
    bool hasBrute = static_cast<bool>(brute >> bfirst);
    if (first == "IMPOSSIBLE") {
        if (hasBrute && bfirst != "IMPOSSIBLE") return reject("a route exists but the solution says IMPOSSIBLE");
        if (!hasBrute) {
            vector<int> root(n + 1);
            for (int v = 0; v <= n; ++v) root[v] = v;
            auto find = [&](int v) {
                while (root[v] != v) v = root[v] = root[root[v]];
                return v;
            };
            for (auto [a, b] : e) root[find(a)] = find(b);
            if (find(1) == find(n)) return reject("1 and n are connected but the solution says IMPOSSIBLE");
        }
        return 0;
    }
    if (hasBrute && bfirst == "IMPOSSIBLE") return reject("printed a route, but no route exists");
    long long k = stoll(first);
    if (hasBrute && k != stoll(bfirst)) return reject("the route is not the shortest");
    if (k < 2 || k > n) return reject("k out of range");
    vector<int> r(k);
    for (auto &x : r)
        if (!(sol >> x)) return reject("fewer than k computers");
    string extra;
    if (sol >> extra) return reject("extra output");
    if (r.front() != 1 || r.back() != n) return reject("the route must go from 1 to n");
    for (int i = 0; i + 1 < k; ++i) {
        pair<int, int> p = {min(r[i], r[i + 1]), max(r[i], r[i + 1])};
        if (!binary_search(e.begin(), e.end(), p)) return reject("two consecutive computers are not connected");
    }
    return 0;
}
