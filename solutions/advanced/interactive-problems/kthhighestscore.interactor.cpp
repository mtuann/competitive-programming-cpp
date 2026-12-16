// Local interactor (judge) for CSES 3305 K-th Highest Score.
//   judge -> solution:  n k
//   solution -> judge:  "F i" / "S i" (1 <= i <= n; reply: the i-th highest score of Finland / Sweden),
//                       at most 100 of them in total
//                       "! s" (the k-th highest score overall; the run ends)
// Usage: ./interactor <test-file> [--no-limit] [-v]
//   test file: "n k", then the n Finnish scores, then the n Swedish scores (any order; all 2n distinct,
//   1..10^9). --no-limit lifts the 100-query budget (for the brute force); -v prints the transcript.
// scripts/run_cpp_tests.py joins it with the solution through two pipes. By hand:
//   mkfifo pipe && ./sol < pipe | ./interactor test.txt -v > pipe
// Verdict on stderr; exit code 0 = accepted, 1 = wrong answer, 2 = protocol error, 3 = bad test file.

#include <algorithm>
#include <cstring>
#include <fstream>
#include <functional>
#include <iostream>
#include <set>
#include <string>
#include <vector>

using namespace std;

int main(int argc, char **argv) {
    bool verbose = false, limited = true;
    const char *file = nullptr;
    for (int i = 1; i < argc; ++i) {
        if (!strcmp(argv[i], "-v")) verbose = true;
        else if (!strcmp(argv[i], "--no-limit")) limited = false;
        else file = argv[i];
    }
    ifstream in(file ? file : "");
    int n, k;
    if (!file || !(in >> n >> k) || n < 1 || n > 100000 || k < 1 || k > 2 * n) { cerr << "bad test file\n"; return 3; }
    vector<long long> f(n), s(n);
    for (auto &x : f) in >> x;
    for (auto &x : s) in >> x;
    if (!in) { cerr << "bad test file\n"; return 3; }
    set<long long> distinct(f.begin(), f.end());
    distinct.insert(s.begin(), s.end());
    if ((int)distinct.size() != 2 * n || *distinct.begin() < 1 || *distinct.rbegin() > 1000000000) { cerr << "bad test file\n"; return 3; }
    sort(f.rbegin(), f.rend());
    sort(s.rbegin(), s.rend());
    vector<long long> all(distinct.rbegin(), distinct.rend());
    const long long expected = all[k - 1];
    const int LIMIT = 100;
    int queries = 0;
    cout << n << ' ' << k << endl;
    string type;
    while (cin >> type) {
        if (type == "F" || type == "S") {
            int i;
            if (!(cin >> i)) break;
            ++queries;
            if (i < 1 || i > n) { cerr << "protocol error: " << type << ' ' << i << " out of range\n"; return 2; }
            if (limited && queries > LIMIT) { cerr << "protocol error: query " << queries << " is over the budget of 100\n"; return 2; }
            long long reply = (type == "F" ? f : s)[i - 1];
            cout << reply << endl;
            if (verbose) cerr << type << ' ' << i << "  ->  " << reply << '\n';
        } else if (type == "!") {
            long long ans;
            if (!(cin >> ans)) break;
            bool ok = ans == expected;
            cerr << (ok ? "accepted" : "wrong answer") << ": answered " << ans << ", expected " << expected << ", " << queries << " queries\n";
            return ok ? 0 : 1;
        } else {
            cerr << "protocol error: unexpected token '" << type << "'\n";
            return 2;
        }
    }
    cerr << "protocol error: the solution stopped before answering\n";
    return 2;
}
