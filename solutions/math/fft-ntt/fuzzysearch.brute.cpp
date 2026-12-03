// Brute force for Codeforces 528D Fuzzy Search: for every position i and every j, scan the window
// [i + j - k, i + j + k] of S for the letter T[j]. O(|S| |T| k), for small inputs only.
#include <iostream>
#include <string>
using namespace std;
int main() {
    int n, m, k;
    string s, t;
    cin >> n >> m >> k >> s >> t;
    int answer = 0;
    for (int i = 0; i + m <= n; ++i) {
        bool ok = true;
        for (int j = 0; j < m && ok; ++j) {
            bool found = false;
            for (int p = max(0, i + j - k); p <= min(n - 1, i + j + k) && !found; ++p) found = s[p] == t[j];
            ok = found;
        }
        answer += ok;
    }
    cout << answer << '\n';
}
