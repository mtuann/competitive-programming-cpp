// Brute force for Codeforces 835D: for every substring work out the largest k for which it is a
// k-palindrome, straight from the definition, and count occurrences. O(n^2 log n) with string
// copies, exact up to about n = 300.
#include <iostream>
#include <string>
#include <vector>

using namespace std;

bool is_pal(const string &t) {
    for (int i = 0, j = (int)t.size() - 1; i < j; ++i, --j)
        if (t[i] != t[j]) return false;
    return true;
}

int kmax(const string &t) {
    if (!is_pal(t)) return 0;
    int m = (int)t.size() / 2;
    if (m == 0) return 1;
    string left = t.substr(0, m), right = t.substr(t.size() - m, m);
    if (left != right) return 1;
    return 1 + kmax(left);
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    string s;
    if (!(cin >> s)) return 0;
    int n = (int)s.size();

    vector<long long> ans(n + 2, 0);
    for (int i = 0; i < n; ++i)
        for (int j = i; j < n; ++j) {
            int k = kmax(s.substr(i, j - i + 1));
            if (k > 0) ans[k] += 1;
        }
    for (int k = n; k >= 1; --k) ans[k] += ans[k + 1];

    for (int k = 1; k <= n; ++k) cout << ans[k] << " \n"[k == n];
    return 0;
}
