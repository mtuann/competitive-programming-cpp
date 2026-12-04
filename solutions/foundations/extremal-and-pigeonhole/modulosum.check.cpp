// Checker for Codeforces 577B Modulo Sum (one correct answer, YES or NO).
// Usage: ./check <input> <solution-output> <brute-output>   exit code 0 = accepted.
// The answer is computed here independently of both programs and without the pigeonhole shortcut:
// a bitset of the remainders reached by non-empty subsets, rotated by each item, O(n * m / 64), fast
// enough for n = 1e6. So max tests (empty <brute-output>) are judged too; when the brute force did
// answer, it must agree.
#include <bitset>
#include <fstream>
#include <iostream>
#include <string>

using namespace std;

int reject(const string &why) {
    cout << "rejected: " << why << '\n';
    return 1;
}

int main(int argc, char **argv) {
    if (argc < 4) return reject("usage: check <input> <solution-output> <brute-output>");
    ifstream in(argv[1]), sol(argv[2]), brute(argv[3]);
    int n, m;
    in >> n >> m;
    bitset<1000> reach, mask;
    for (int s = 0; s < m; ++s) mask[s] = 1;
    for (int i = 0; i < n; ++i) {
        long long x;
        in >> x;
        int r = (int)(x % m);
        bitset<1000> next = reach;
        next[r] = 1;
        if (r == 0) next |= reach;
        else next |= ((reach << r) | (reach >> (m - r))) & mask;
        reach = next;
    }
    string expected = reach[0] ? "YES" : "NO", got, other;
    if (brute >> other && other != expected) return reject("the brute force says " + other + ", expected " + expected);
    if (!(sol >> got)) return reject("empty output");
    if (got != expected) return reject("got " + got + ", expected " + expected);
    if (sol >> other) return reject("extra output");
    return 0;
}
