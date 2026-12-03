// Checker for CSES 1697 Chess Tournament: ./check <in> <sol-out> <brute-out>; exit 0 = accept.
// A schedule is accepted when it lists exactly k games, every game is two different players in 1..n, no pair plays
// twice, and player i plays exactly x_i games. "IMPOSSIBLE" is accepted only when the Erdos-Gallai inequalities
// fail, which the checker tests itself (directly, in O(n^2) for small n and with a sorted sweep otherwise), so max
// tests (empty <brute-out>) are judged too. When <brute-out> is not empty, its verdict must agree.
#include <algorithm>
#include <fstream>
#include <functional>
#include <iostream>
#include <set>
#include <string>
#include <utility>
#include <vector>
using namespace std;

static bool graphic(vector<long long> a) {  // Erdos-Gallai, a = degrees
    int n = (int)a.size();
    sort(a.begin(), a.end(), greater<long long>());
    long long sum = 0;
    for (long long v : a) sum += v;
    if (sum % 2) return false;
    if (n <= 2000) {  // the definition, term by term
        long long left = 0;
        for (int k = 1; k <= n; ++k) {
            left += a[k - 1];
            long long right = 1LL * k * (k - 1);
            for (int i = k; i < n; ++i) right += min(a[i], (long long)k);
            if (left > right) return false;
        }
        return true;
    }
    // sorted sweep: count of tail values >= k by binary search on the descending array
    vector<long long> suf(n + 1, 0);
    for (int i = n - 1; i >= 0; --i) suf[i] = suf[i + 1] + a[i];
    long long left = 0;
    for (int k = 1; k <= n; ++k) {
        left += a[k - 1];
        int q = (int)(lower_bound(a.begin() + k, a.end(), (long long)k, greater<long long>()) - a.begin());
        // a[k..n-1] descending: lower_bound with greater finds the first index whose value is < k
        long long right = 1LL * k * (k - 1) + 1LL * k * (q - k) + suf[q];
        if (left > right) return false;
    }
    return true;
}

int main(int argc, char **argv) {
    if (argc < 4) return 2;
    ifstream in(argv[1]), sol(argv[2]), bru(argv[3]);
    int n;
    in >> n;
    vector<long long> x(n + 1);
    for (int i = 1; i <= n; ++i) in >> x[i];
    bool ok = graphic(vector<long long>(x.begin() + 1, x.end()));
    string first;
    if (!(sol >> first)) { cout << "rejected: empty output\n"; return 1; }
    string bfirst;
    bool haveBrute = static_cast<bool>(bru >> bfirst);
    if (haveBrute && (bfirst == "IMPOSSIBLE") != (first == "IMPOSSIBLE")) { cout << "rejected: verdict differs from brute\n"; return 1; }
    if (first == "IMPOSSIBLE") {
        if (ok) { cout << "rejected: IMPOSSIBLE but the sequence is graphic\n"; return 1; }
        string extra;
        if (sol >> extra) { cout << "rejected: extra output\n"; return 1; }
        return 0;
    }
    if (!ok) { cout << "rejected: printed games but the sequence is not graphic\n"; return 1; }
    long long k;
    try { k = stoll(first); } catch (...) { cout << "rejected: bad game count\n"; return 1; }
    if (k < 0 || k > 200000) { cout << "rejected: game count out of range\n"; return 1; }
    vector<long long> deg(n + 1, 0);
    set<pair<int, int>> seen;
    for (long long i = 0; i < k; ++i) {
        long long a, b;
        if (!(sol >> a >> b)) { cout << "rejected: too few games\n"; return 1; }
        if (a < 1 || a > n || b < 1 || b > n) { cout << "rejected: player out of range in game " << i + 1 << "\n"; return 1; }
        if (a == b) { cout << "rejected: player " << a << " plays against themself\n"; return 1; }
        if (!seen.insert({(int)min(a, b), (int)max(a, b)}).second) { cout << "rejected: pair " << a << " " << b << " plays twice\n"; return 1; }
        ++deg[a], ++deg[b];
    }
    string extra;
    if (sol >> extra) { cout << "rejected: extra output\n"; return 1; }
    for (int i = 1; i <= n; ++i)
        if (deg[i] != x[i]) { cout << "rejected: player " << i << " plays " << deg[i] << " games, wants " << x[i] << "\n"; return 1; }
    return 0;
}
