// Checker for VNOJ VMCOINS: any valid move sequence that ends exactly on the target is accepted.
// Usage: ./check <input> <solution-output> <brute-output>   exit code 0 = accepted.
// The solution prints K <= 10^6, then K moves "x y u v". Each move must take a coin from an occupied
// cell (x, y) to an empty cell (u, v) that, after the coin has left (x, y), has at least two
// occupied neighbours (|dx| + |dy| = 1). After the K moves the coins must equal the target exactly.
// The statement also allows a translate of the target, but the VNOJ checker does not (a translate
// gets Wrong Answer, observed 2026-12-02), so this checker is as strict as the judge. <brute-output> (small and edge tests only; empty on max tests) cross-checks the
// generator: the brute force must find a plan too, since every generated input is solvable.
#include <algorithm>
#include <fstream>
#include <iostream>
#include <set>
#include <string>
#include <utility>
#include <vector>
using namespace std;
typedef long long ll;
typedef pair<ll, ll> P;

int reject(const string &why) {
    cout << "rejected: " << why << '\n';
    return 1;
}

int main(int argc, char **argv) {
    if (argc < 4) return reject("usage: check <input> <solution-output> <brute-output>");
    ifstream in(argv[1]), sol(argv[2]), brute(argv[3]);
    int n;
    in >> n;
    vector<P> start(n), target(n);
    for (auto &p : start) in >> p.first >> p.second;
    for (auto &p : target) in >> p.first >> p.second;
    ll k, brute_k;
    if (brute >> brute_k && brute_k < 0) return reject("the brute force found no plan: the generator broke the promise");
    if (!(sol >> k)) return reject("no move count printed");
    if (k < 0 || k > 1000000) return reject("move count " + to_string(k) + " outside 0..10^6");
    set<P> cur(start.begin(), start.end());
    const int DX[4] = {1, -1, 0, 0}, DY[4] = {0, 0, 1, -1};
    for (ll i = 1; i <= k; ++i) {
        P a, b;
        if (!(sol >> a.first >> a.second >> b.first >> b.second)) return reject("fewer than K moves");
        string where = "move " + to_string(i) + " (" + to_string(a.first) + "," + to_string(a.second) + ") -> (" +
                       to_string(b.first) + "," + to_string(b.second) + "): ";
        if (!cur.count(a)) return reject(where + "no coin at the source");
        if (cur.count(b)) return reject(where + "destination occupied");
        cur.erase(a);
        int nb = 0;
        for (int d = 0; d < 4; ++d) nb += cur.count({b.first + DX[d], b.second + DY[d]});
        if (nb < 2) return reject(where + "destination has " + to_string(nb) + " neighbour(s)");
        cur.insert(b);
    }
    string extra;
    if (sol >> extra) return reject("extra output after K moves: " + extra);
    vector<P> got(cur.begin(), cur.end());
    sort(target.begin(), target.end());
    if (got != target) {
        ll dx = got[0].first - target[0].first, dy = got[0].second - target[0].second;
        for (int i = 0; i < n; ++i)
            if (got[i].first - target[i].first != dx || got[i].second - target[i].second != dy)
                return reject("final coins are not the target (not even a translate)");
        return reject("final coins are a translate of the target, not the target itself (the judge rejects this)");
    }
    return 0;
}
