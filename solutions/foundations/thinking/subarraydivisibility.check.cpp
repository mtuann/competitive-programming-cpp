// Checker for CSES 1662 Subarray Divisibility: ./check <in> <sol-out> <brute-out>; exit 0 = accept.
// With a brute-force answer: compare the two numbers. Without one (max tests): when every a_i equals
// the same v, a subarray of length L works exactly when L * v is divisible by n, i.e. when L is a
// multiple of p = n / gcd(v mod n, n); the prefix indices 0..n split into p classes by index mod p,
// and the answer is the number of pairs inside each class. Other max inputs are only checked for a number.
#include <fstream>
#include <iostream>
#include <numeric>
#include <vector>

using namespace std;

int main(int argc, char **argv) {
    if (argc < 4) return 2;
    ifstream in(argv[1]), sol(argv[2]), ref(argv[3]);
    long long got;
    if (!(sol >> got)) return 1;
    long long want;
    if (ref >> want) return got == want ? 0 : 1;
    int n;
    in >> n;
    vector<long long> a(n);
    for (auto &x : a) in >> x;
    for (int i = 1; i < n; ++i)
        if (a[i] != a[0]) return got >= 1 ? 0 : 1;  // never 0: n + 1 prefixes, n remainders
    long long r = ((a[0] % n) + n) % n;
    long long p = n / gcd(r, (long long)n);  // gcd(0, n) = n gives p = 1
    long long expect = 0;
    for (long long c = 0; c < p; ++c) {
        long long size = (n - c) / p + 1;  // indices c, c + p, ... up to n
        expect += size * (size - 1) / 2;
    }
    if (got != expect) {
        cerr << "expected " << expect << ", got " << got << '\n';
        return 1;
    }
    return 0;
}
