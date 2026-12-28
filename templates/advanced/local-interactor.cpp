// Template: local interactor (judge) for Codeforces 1520F1 "Guess the K-th Zero (Easy version)"
// Signal: you have an interactive solution and want to run it on your own machine before you submit.
// Assumes: positions are 1-based and inclusive. judge -> solution: "n t" (t = 1), then k. solution -> judge: "? l r" (reply: the
//          sum of a[l..r], or -1 for a bad query / more than 20 queries) or "! x" (the position of the k-th zero; the run ends).
// Exposes: a program with the usage below; struct Judge {query(l, r), kth_zero()} is the part to change for another problem.
// Complexity: O(n) to load the hidden array, O(1) per query.
// Main trap: a judge reply without a flush blocks both programs.
// Usage:
//   ./interactor <test-file> [-v]     test file: "n k" on the first line, the hidden array as a 0/1 string on the second
//   ./interactor --seed S [n] [-v]    random hidden array (n default 20) and k from seed S
//   -v prints the transcript (every query and reply) to stderr.
// Connect it to a solution with one named pipe (Linux / macOS; on Windows use WSL):
//   mkfifo pipe
//   ./sol < pipe | ./interactor test.txt > pipe
// The interactor's stdout goes into the pipe, which is the solution's stdin; the solution's stdout is the
// interactor's stdin. The verdict is printed to stderr; the exit code is 0 = accepted, 1 = wrong answer,
// 2 = protocol error (bad query, over the budget, or the solution stopped talking).

#include <cstdlib>
#include <cstring>
#include <fstream>
#include <iostream>
#include <random>
#include <string>
#include <vector>

using namespace std;

struct Judge {
    int n, k, limit, queries = 0;
    vector<int> pre;  // pre[i] = a[1] + ... + a[i]

    Judge(const string &bits, int k_, int limit_ = 20) : n((int)bits.size()), k(k_), limit(limit_), pre(n + 1, 0) {
        for (int i = 1; i <= n; ++i) pre[i] = pre[i - 1] + (bits[i - 1] == '1');
    }
    // The reply to "? l r": the sum, or -1 for a bad range or a query over the budget.
    long long query(int l, int r) {
        if (++queries > limit || l < 1 || r > n || l > r) return -1;
        return pre[r] - pre[l - 1];
    }
    int kth_zero() const {
        for (int i = 1, seen = 0; i <= n; ++i)
            if (pre[i] == pre[i - 1] && ++seen == k) return i;
        return -1;
    }
};

int main(int argc, char **argv) {
    bool verbose = false;
    vector<string> args;
    for (int i = 1; i < argc; ++i) (strcmp(argv[i], "-v") == 0 ? (void)(verbose = true) : args.push_back(argv[i]));
    string bits;
    int k = 0;
    if (args.size() >= 2 && args[0] == "--seed") {
        mt19937_64 rng(stoull(args[1]));
        int n = args.size() >= 3 ? stoi(args[2]) : 20;
        do {
            bits.clear();
            for (int i = 0; i < n; ++i) bits += char('0' + rng() % 2);
        } while (bits.find('0') == string::npos);
        int zeros = 0;
        for (char c : bits) zeros += c == '0';
        k = 1 + (int)(rng() % zeros);
    } else if (args.size() == 1) {
        ifstream in(args[0]);
        int n;
        if (!(in >> n >> k >> bits) || (int)bits.size() != n) { cerr << "bad test file\n"; return 3; }
    } else {
        cerr << "usage: ./interactor <test-file> [-v]  or  ./interactor --seed S [n] [-v]\n";
        return 3;
    }

    Judge judge(bits, k);
    cout << judge.n << " 1\n" << k << endl;  // flush: the solution is waiting for this
    if (verbose) cerr << "judge: n = " << judge.n << ", k = " << k << ", hidden " << bits << '\n';
    string type;
    while (cin >> type) {
        if (type == "?") {
            int l, r;
            if (!(cin >> l >> r)) break;
            long long reply = judge.query(l, r);
            cout << reply << endl;
            if (verbose) cerr << "? " << l << ' ' << r << "  ->  " << reply << '\n';
            if (reply == -1) {
                cerr << "protocol error: query " << judge.queries << " (" << l << ", " << r << ") is invalid or over the budget of "
                     << judge.limit << '\n';
                return 2;
            }
        } else if (type == "!") {
            int x;
            if (!(cin >> x)) break;
            bool ok = x == judge.kth_zero();
            cerr << (ok ? "accepted" : "wrong answer") << ": answered " << x << ", expected " << judge.kth_zero() << ", "
                 << judge.queries << " queries\n";
            return ok ? 0 : 1;
        } else {
            cerr << "protocol error: unexpected token '" << type << "'\n";
            return 2;
        }
    }
    cerr << "protocol error: the solution stopped before answering\n";
    return 2;
}
