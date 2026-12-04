// Problem: Lyndon Factorization
// Judge: Library Checker
// Source URL: https://judge.yosupo.jp/problem/lyndon_factorization
// Topic: Lyndon factorization by Duval's algorithm
// Task: print 0 = a_0 < a_1 < ... < a_k = N so that S[a_0, a_1), ..., S[a_{k-1}, a_k) is the Lyndon
//       factorization of S (non-increasing Lyndon words); 1 <= N <= 5 * 10^5, lowercase letters.
// Idea: Duval's loop of templates/strings/lyndon.cpp; s[i, j) = w^t w' with |w| = j - k.
// Convention: 0-based std::string, half-open pieces, like the template.

#include <cstdio>
#include <iostream>
#include <string>
#include <vector>

using namespace std;

vector<int> lyndon_factorization(const string &s) {
    int n = static_cast<int>(s.size());
    vector<int> cut = {0};
    int i = 0;
    while (i < n) {
        int j = i + 1, k = i;
        while (j < n && s[k] <= s[j]) {
            if (s[k] < s[j]) k = i;
            else ++k;
            ++j;
        }
        while (i <= k) {
            i += j - k;
            cut.push_back(i);
        }
    }
    return cut;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    string s;
    cin >> s;
    vector<int> cut = lyndon_factorization(s);
    string out;
    out.reserve(cut.size() * 7);
    for (size_t q = 0; q < cut.size(); ++q) {
        if (q) out += ' ';
        out += to_string(cut[q]);
    }
    out += '\n';
    fwrite(out.data(), 1, out.size(), stdout);
    return 0;
}
