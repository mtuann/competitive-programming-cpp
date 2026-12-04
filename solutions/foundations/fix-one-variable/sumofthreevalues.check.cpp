// Checker for CSES 1641 Sum of Three Values: any valid triple is accepted.
// Usage: ./check <input> <solution-output> <brute-output>   exit code 0 = accepted.
// Whether a triple exists is decided here from the input, independently of both programs: for every
// pair of positions j < k, look up x - a_j - a_k in a count map of all values, minus the copies at j
// and k themselves (O(n^2) expected). So an empty <brute-output> (max tests) is fine; when the brute
// force did answer, its IMPOSSIBLE / triple verdict must agree too.
#include <fstream>
#include <iostream>
#include <set>
#include <string>
#include <unordered_map>
#include <vector>

using namespace std;

int reject(const string &why) {
    cout << "rejected: " << why << '\n';
    return 1;
}

int main(int argc, char **argv) {
    if (argc < 4) return reject("usage: check <input> <solution-output> <brute-output>");
    ifstream in(argv[1]), sol(argv[2]), brute(argv[3]);
    int n;
    long long x;
    in >> n >> x;
    vector<long long> a(n + 1);
    unordered_map<long long, int> cnt;
    cnt.reserve(2 * n + 1);
    for (int i = 1; i <= n; ++i) {
        in >> a[i];
        ++cnt[a[i]];
    }
    bool exists = false;
    for (int j = 1; j <= n && !exists; ++j)
        for (int k = j + 1; k <= n && !exists; ++k) {
            long long need = x - a[j] - a[k];
            auto it = cnt.find(need);
            if (it == cnt.end()) continue;
            int c = it->second - (a[j] == need) - (a[k] == need);
            if (c > 0) exists = true;
        }

    string expected, got;
    if (brute >> expected && (expected == "IMPOSSIBLE") == exists) return reject("the brute force disagrees on whether a triple exists");
    if (!(sol >> got)) return reject("empty output");
    if (got == "IMPOSSIBLE") {
        if (exists) return reject("IMPOSSIBLE, but a triple exists");
    } else {
        if (!exists) return reject("a triple printed, but none exists");
        string s2, s3;
        if (!(sol >> s2 >> s3)) return reject("expected three positions");
        long long p[3];
        try {
            p[0] = stoll(got);
            p[1] = stoll(s2);
            p[2] = stoll(s3);
        } catch (...) {
            return reject("positions are not numbers");
        }
        set<long long> seen;
        for (long long q : p) {
            if (q < 1 || q > n) return reject("position out of range");
            seen.insert(q);
        }
        if (seen.size() != 3) return reject("positions are not distinct");
        if (a[p[0]] + a[p[1]] + a[p[2]] != x) return reject("the three values do not add up to x");
    }
    string extra;
    if (sol >> extra) return reject("extra output");
    return 0;
}
