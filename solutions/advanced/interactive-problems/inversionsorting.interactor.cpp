// Interactor (local judge) for CSES 3140 Inversion Sorting.
//   judge -> solution:  n (1 <= n <= 1000)
//   solution -> judge:  "i j" (reverse a[i..j]; reply: the inversion count after it; at most 4n operations)
// The run ends with "accepted" when a reply is 0. The statement does not say whether i > j is allowed; this
// judge asks 1 <= i <= j <= n (the solution never sends i > j). The judge is not adaptive: the permutation is
// fixed by the test file.
// Usage: ./interactor <test-file> [-v] [--no-limit]
//   test file: n on the first line, the permutation a_1 .. a_n on the second
//   -v prints the transcript to stderr; --no-limit lifts the 4n budget (for the brute force).
// Exit code: 0 accepted, 2 protocol error (bad operation, over the budget, stopped before sorting), 3 bad test file.
// scripts/run_cpp_tests.py runs `./interactor <test-file>` against inversionsorting.cpp through two pipes.

#include <algorithm>
#include <cstring>
#include <fstream>
#include <iostream>
#include <string>
#include <vector>

using namespace std;

long long inversions(const vector<int> &a, int n) {  // Fenwick tree, O(n log n)
    vector<int> bit(n + 1, 0);
    long long inv = 0;
    for (int i = n; i >= 1; --i) {
        for (int x = a[i] - 1; x > 0; x -= x & -x) inv += bit[x];
        for (int x = a[i]; x <= n; x += x & -x) ++bit[x];
    }
    return inv;
}

int main(int argc, char **argv) {
    bool verbose = false, no_limit = false;
    vector<string> args;
    for (int i = 1; i < argc; ++i) {
        if (strcmp(argv[i], "-v") == 0) verbose = true;
        else if (strcmp(argv[i], "--no-limit") == 0) no_limit = true;
        else args.push_back(argv[i]);
    }
    if (args.size() != 1) { cerr << "usage: ./interactor <test-file> [-v] [--no-limit]\n"; return 3; }
    ifstream in(args[0]);
    int n;
    if (!(in >> n) || n < 1 || n > 1000) { cerr << "bad test file\n"; return 3; }
    vector<int> a(n + 1);
    vector<bool> seen(n + 1, false);
    for (int i = 1; i <= n; ++i) {
        if (!(in >> a[i]) || a[i] < 1 || a[i] > n || seen[a[i]]) { cerr << "bad test file\n"; return 3; }
        seen[a[i]] = true;
    }
    const long long limit = no_limit ? 1000000000LL : 4LL * n;
    long long ops = 0;
    cout << n << endl;
    int i, j;
    while (cin >> i >> j) {
        if (++ops > limit || i < 1 || j > n || i > j) {
            cerr << "protocol error: operation " << ops << " (" << i << ", " << j << ") is invalid or over the budget of "
                 << limit << '\n';
            return 2;
        }
        reverse(a.begin() + i, a.begin() + j + 1);
        long long inv = inversions(a, n);
        cout << inv << endl;
        if (verbose) cerr << i << ' ' << j << "  ->  " << inv << '\n';
        if (inv == 0) {
            cerr << "accepted: sorted after " << ops << " operations (budget " << 4LL * n << ")\n";
            return 0;
        }
    }
    cerr << "protocol error: the solution stopped before the array was sorted\n";
    return 2;
}
