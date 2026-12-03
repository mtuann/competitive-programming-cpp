// Checker for Library Checker longest_increasing_subsequence: any longest subsequence is accepted.
// Usage: ./check <input> <solution-output> <brute-output>   exit code 0 = accepted.
// Accepts when the solution prints K and then exactly K indices that are in [0, n), strictly increasing,
// with strictly increasing values, and K equals the maximum, which the checker computes itself with patience
// sorting (so max tests, where <brute-output> is empty, are checked too). A brute force's K must agree as well.
#include <algorithm>
#include <fstream>
#include <iostream>
#include <string>
#include <vector>
using namespace std;

int reject(const char *why) {
    cout << "rejected: " << why << '\n';
    return 1;
}

int main(int argc, char **argv) {
    if (argc < 4) return reject("usage: check <input> <solution-output> <brute-output>");
    ifstream in(argv[1]), sol(argv[2]), brute(argv[3]);
    int n;
    in >> n;
    vector<long long> a(n);
    for (auto &x : a) in >> x;

    vector<long long> tails;  // tails[j] = smallest last value of a strictly increasing subsequence of length j + 1
    for (long long x : a) {
        auto it = lower_bound(tails.begin(), tails.end(), x);
        if (it == tails.end()) tails.push_back(x);
        else *it = x;
    }
    long long k;
    if (!(sol >> k)) return reject("no length");
    long long best;
    if (brute >> best && k != best) return reject("the length differs from the brute force's");
    if (k != (long long)tails.size()) return reject("the length is not the maximum");
    if (k < 1 || k > n) return reject("length out of range");
    long long prev = -1;
    for (long long t = 0; t < k; ++t) {
        long long i;
        if (!(sol >> i)) return reject("fewer than K indices");
        if (i < 0 || i >= n) return reject("an index is out of range");
        if (prev >= 0 && i <= prev) return reject("indices are not increasing");
        if (prev >= 0 && a[i] <= a[prev]) return reject("values are not strictly increasing");
        prev = i;
    }
    string extra;
    if (sol >> extra) return reject("extra output");
    return 0;
}
