// Checker for the Huffman Coding Benchmark: any optimal prefix code is accepted.
// Usage: ./check <input> <solution-output> <brute-output>   exit code 0 = accepted.
// The solution prints a cost C and n codewords ("-" = the empty codeword, allowed only when n = 1).
// Accepted iff: every codeword is a non-empty 0/1 string (n >= 2), no codeword is a prefix of another,
// sum f_i * len_i == C, and C equals the brute force's optimum. For max tests (<brute-output> empty) the
// optimum is recomputed here with a min-heap (the same greedy, proved on the topic page).
#include <algorithm>
#include <fstream>
#include <functional>
#include <iostream>
#include <queue>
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
    in >> n;
    vector<long long> f(n);
    for (auto &v : f) in >> v;
    long long best;
    if (!(brute >> best)) {
        priority_queue<long long, vector<long long>, greater<long long>> pq(f.begin(), f.end());
        best = 0;
        while (pq.size() > 1) {
            long long a = pq.top(); pq.pop();
            long long b = pq.top(); pq.pop();
            best += a + b;
            pq.push(a + b);
        }
    }
    long long cost;
    if (!(sol >> cost)) return reject("no cost printed");
    if (cost != best) return reject("cost " + to_string(cost) + ", optimum " + to_string(best));
    vector<string> code(n);
    long long weighted = 0;
    for (int i = 0; i < n; i++) {
        if (!(sol >> code[i])) return reject("fewer than n codewords");
        if (code[i] == "-") {
            if (n != 1) return reject("empty codeword with n > 1");
            code[i] = "";
        }
        for (char c : code[i])
            if (c != '0' && c != '1') return reject("codeword with a character other than 0/1");
        weighted += f[i] * (long long)code[i].size();
    }
    string extra;
    if (sol >> extra) return reject("extra output");
    if (weighted != cost) return reject("sum f * len = " + to_string(weighted) + " but printed cost " + to_string(cost));
    vector<string> s = code;
    sort(s.begin(), s.end());
    for (int i = 0; i + 1 < n; i++)
        if (s[i + 1].compare(0, s[i].size(), s[i]) == 0) return reject("codeword " + s[i] + " is a prefix of " + s[i + 1]);
    return 0;
}
