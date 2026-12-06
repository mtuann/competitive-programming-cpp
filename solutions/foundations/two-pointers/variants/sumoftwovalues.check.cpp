// Checker for CSES 1640 Sum of Two Values: any valid pair is accepted.
// Usage: ./check <input> <solution-output> <brute-output>   exit code 0 = accepted.
// Accepts when the solution says IMPOSSIBLE exactly when no pair exists, and otherwise prints
// two different 1-based positions whose values add up to x. Whether a pair exists is decided here
// from the input (sorted values, two pointers), so an empty <brute-output> (max tests) is fine; when
// the brute force did answer, its IMPOSSIBLE / pair verdict must agree too.
#include <algorithm>
#include <fstream>
#include <iostream>
#include <string>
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
    for (int i = 1; i <= n; ++i) in >> a[i];

    vector<long long> s(a.begin() + 1, a.end());
    sort(s.begin(), s.end());
    bool exists = false;
    for (int l = 0, r = n - 1; l < r && !exists;) {
        if (s[l] + s[r] == x) exists = true;
        else if (s[l] + s[r] < x) ++l;
        else --r;
    }
    string expected, got;
    if (brute >> expected && (expected == "IMPOSSIBLE") == exists) return reject("the brute force disagrees on whether a pair exists");
    if (!(sol >> got)) return reject("empty output");
    if (got == "IMPOSSIBLE") {
        if (exists) return reject("IMPOSSIBLE, but a pair exists");
    } else {
        if (!exists) return reject("a pair printed, but none exists");
        string second;
        if (!(sol >> second)) return reject("expected two positions");
        long long i, j;
        try {
            i = stoll(got);
            j = stoll(second);
        } catch (...) {
            return reject("positions are not numbers");
        }
        if (i < 1 || i > n || j < 1 || j > n || i == j) return reject("bad positions");
        if (a[i] + a[j] != x) return reject("the two values do not add up to x");
    }
    string extra;
    if (sol >> extra) return reject("extra output");
    return 0;
}
