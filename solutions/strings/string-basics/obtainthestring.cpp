// Codeforces 1295C Obtain The String: append subsequences of s to an empty z until z = t; the fewest appends, or -1.
// Idea: nxt[i][c] = the first position j >= i with s[j] = c. Match t greedily from left to right; when s has no
//       more c to the right, start a new copy of s (one more append). Impossible exactly when some letter of t
//       does not occur in s at all.
// Complexity: O(26 |s| + |t|) time per test, 104 (|s| + 1) bytes of table (10.4 MB for |s| = 1e5).
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/strings/string-basics/
#include <array>
#include <iostream>
#include <string>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int tests;
    cin >> tests;
    while (tests--) {
        string s, t;
        cin >> s >> t;
        int n = (int)s.size();

        vector<array<int, 26>> nxt(n + 1);
        nxt[n].fill(n);
        for (int i = n - 1; i >= 0; --i) {
            nxt[i] = nxt[i + 1];
            nxt[i][s[i] - 'a'] = i;
        }

        int appends = 1, pos = 0;
        for (char ch : t) {
            int c = ch - 'a';
            if (nxt[0][c] == n) {  // the letter is not in s
                appends = -1;
                break;
            }
            if (nxt[pos][c] == n) {  // not in s[pos, n): start a new copy
                ++appends;
                pos = 0;
            }
            pos = nxt[pos][c] + 1;
        }
        cout << appends << '\n';
    }
    return 0;
}
