// Brute force for EDPC F LCS: try every subsequence of the shorter string (2^len, len <= 10 in the small
// inputs) and keep the longest one that is also a subsequence of the other string. Shares no code with the DP.
#include <iostream>
#include <string>
using namespace std;

bool is_subseq(const string &x, const string &y) {
    size_t p = 0;
    for (char c : y)
        if (p < x.size() && x[p] == c) ++p;
    return p == x.size();
}

int main() {
    string s, t;
    cin >> s >> t;
    const string &a = s.size() <= t.size() ? s : t, &b = s.size() <= t.size() ? t : s;
    string best;
    for (long long mask = 0; mask < (1LL << a.size()); ++mask) {
        string sub;
        for (size_t i = 0; i < a.size(); ++i)
            if (mask >> i & 1) sub += a[i];
        if (sub.size() > best.size() && is_subseq(sub, b)) best = sub;
    }
    cout << best << '\n';
    return 0;
}
